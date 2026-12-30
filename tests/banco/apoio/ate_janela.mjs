// Chamados, etapa 1A: apoio dos ensaios de afastamento e substituição da
// chefia. A mesma pessoa em duas nomeações seguidas (a renovação) e a tela
// Serviços e destinos de verdade, ligada ao serviço e ao banco local, sem
// navegador. Dias de março de 2027, horário de Brasília e inclusivos. As falhas
// de montagem dizem PREPARAÇÃO; as outras são do comportamento avaliado.
import assert from 'node:assert/strict';
import {cenario1A,SETOR,PESSOA,EDITA_TUDO,em,sql,um,ENV_1A} from './ate.mjs';
import {relogio} from './cenario.mjs';
import {criarServico} from '../../../worker/banco/servico.mjs';
import {criarClienteTrt} from '../../../src/modules/trancamento-total.js';
import {telaServicosDestinos,renderServicosDestinos} from '../../../src/modules/servicos-destinos.js';
import {criarTelaAte,inicioDoDia,fimDoDia} from '../../../src/ui/ate.js';
export const G=SETOR.GRAD,BLOQUEIO={...EDITA_TUDO,'gerenciador-trancamento':0};
export const EXIGE='AFASTAMENTO_EXIGE_SUBSTITUICAO';
export const ok=(r,m)=>{assert.equal(r.resposta,'SUCESSO',(m??'')+' '+JSON.stringify(r));return r.resultado;};
export const nao=(r,resposta,motivo,m)=>assert.deepEqual([r.resposta,r.motivo],[resposta,motivo],(m??'')+' '+JSON.stringify(r));
export const pronto=(r,m)=>assert.equal(r.resposta,'SUCESSO','PREPARAÇÃO: '+m+' '+JSON.stringify(r));
export const dia=n=>`2027-03-${String(n).padStart(2,'0')}`,das=n=>inicioDoDia(dia(n)),ate=n=>fimDoDia(dia(n));
export const aoMeioDia=n=>new Date(Date.parse(das(n))+12*3600000).toISOString();
const TABELAS=['ate_chefias','ate_afastamentos','ate_historico'];
export const retrato=async c=>{const f={};for(const t of TABELAS)f[t]=await sql(c.db,`SELECT * FROM ${t} ORDER BY id`);f.trilha=(await um(c.db,'SELECT count(*) AS n FROM aud_alteracoes')).n;return f;};
// Quem substitui a chefia, no papel e de fato, num instante.
export const configura=async(c,quem)=>(await c.op('ATE.CONFIG.CONSULTAR',quem,{unidade_id:G})).resposta==='SUCESSO';
export const semSobreposicao=async c=>assert.deepEqual(await sql(c.db,"SELECT a.id FROM ate_chefias AS a JOIN ate_chefias AS b ON b.unidade_id=a.unidade_id AND b.papel=a.papel AND b.id<>a.id WHERE a.papel='SUBSTITUTA' AND a.fim_em>a.inicio_em AND b.fim_em>b.inicio_em AND a.inicio_em<b.fim_em AND b.inicio_em<a.fim_em"),[],'uma substituta por vez');
export const semSucesso=async(c,exec)=>assert.equal((await um(c.db,"SELECT count(*) AS n FROM aud_eventos WHERE execucao_id=?1 AND resultado='SUCESSO'",exec)).n,0,'nenhum evento de sucesso');
export const recusas=async(c,motivo=EXIGE)=>(await um(c.db,"SELECT count(*) AS n FROM aud_eventos WHERE operacao_codigo='ATE.AFASTAMENTO.GRAVAR' AND resultado='CONFLITO' AND motivo_codigo=?1",motivo)).n;
const agoraDe=async c=>(await um(c.db,'SELECT agora FROM teste_relogio')).agora;

// O que o afastamento pede no setor, como a tela calcula: a primeira nomeação
// ainda sem quem a cubra no trecho todo (ou a primeira, se todas têm).
export async function oQueFalta(c,{pessoa=PESSOA.TITULAR,inicio,fim,setor=G}){
 const agora=await agoraDe(c),linhas=await sql(c.db,'SELECT * FROM ate_chefias WHERE unidade_id=?1 AND fim_em IS NULL OR unidade_id=?1 AND fim_em>max(inicio_em,?2) ORDER BY inicio_em',setor,agora);
 const maior=(...x)=>x.sort().at(-1),trechos=linhas.filter(x=>x.papel==='TITULAR'&&x.pessoa_id===pessoa).map(x=>({titular_chefia_id:x.id,inicio:maior(inicio??agora,x.inicio_em,agora),fim:x.fim_em&&x.fim_em<fim?x.fim_em:fim})).filter(p=>p.inicio<p.fim);
 return trechos.find(p=>!linhas.some(x=>x.titular_chefia_id===p.titular_chefia_id&&x.inicio_em<=p.inicio&&x.fim_em>=p.fim))??trechos[0];
}

// A titular tem a primeira nomeação até 05/03 e a segunda a partir de 06/03.
export async function renovada(t,{primeira=null,segunda=['SUBST',6,9],fora=null,bloquear=false,limite=5}={}){
 const c=await cenario1A(t);let agora=em(0);c.servico=criarServico({env:ENV_1A,db:c.db,agora:()=>agora});c.andar=async quando=>{agora=quando;await relogio(c.db,quando);};
 const p=await c.chefia('TITULAR',G,{fim:ate(limite)}),s=await c.chefia('TITULAR',G,{inicio:das(limite+1)});pronto(p.r,'primeira nomeação');pronto(s.r,'segunda nomeação');Object.assign(c,{primeira:p.id,segunda:s.id});
 const indicar=async(chefia,[pessoa,de,fim],m)=>{const x=await c.substituir(chefia,pessoa,das(de),ate(fim),'MESTRE');pronto(x.r,m);return x.id;};
 if(primeira)c.subPrimeira=await indicar(c.primeira,primeira,'substituição na primeira');if(segunda)c.subSegunda=await indicar(c.segunda,segunda,'substituição na segunda');
 c.linha=id=>um(c.db,'SELECT * FROM ate_chefias WHERE id=?1',id);c.afastamento=id=>um(c.db,'SELECT * FROM ate_afastamentos WHERE id=?1',id);
 // junto: quem substitui, criado no mesmo envio, no trecho que a tela mostraria,
 // ou {pessoa,...} com o trecho dito pelo ensaio. Devolve também os ids do envio.
 const enviar=async(dados,junto,quem='MESTRE')=>{
  const {pessoa,...trecho}=typeof junto==='string'?{pessoa:junto,...await oQueFalta(c,{inicio:dados.inicio??(dados.acao==='ALTERAR'?(await c.afastamento(dados.id)).inicio_em:null),fim:dados.fim})}:junto??{};
  const substituicao=junto?{id:c.novo(),pessoa_id:PESSOA[pessoa],...trecho}:null,exec=c.novo();
  return {id:dados.id,sub:substituicao?.id,exec,dados:{...dados,substituicao},r:await c.op('ATE.AFASTAMENTO.GRAVAR',quem,{...dados,substituicao},exec)};};
 c.registrar=(de,fim,junto,x={},quem)=>enviar({acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:G,pessoa_id:PESSOA.TITULAR,inicio:das(de),fim:ate(fim),cobertura_pessoa_id:null,...x},junto,quem);
 c.alterar=async(de,fim,junto,quem)=>enviar({acao:'ALTERAR',id:c.fora,versao:(await c.afastamento(c.fora)).versao,unidade_id:G,inicio:de===null?null:das(de),fim:ate(fim),cobertura_pessoa_id:null},junto,quem);
 c.bloquear=async(pessoa='SUBST')=>pronto(await c.regras({pessoa:PESSOA[pessoa]},BLOQUEIO),'bloqueio');
 if(fora){const x=await c.registrar(...fora);pronto(x.r,'afastamento');c.fora=x.id;}
 if(bloquear)await c.bloquear();
 return c;
}

// A tela de verdade: o controle, o cliente e a gravação são os do portal. O
// ensaio só faz o papel do navegador (abrir, preencher e confirmar) e o da
// rede: demorar entre preparar e executar, perder uma resposta, não reler.
export async function janelaReal(c,tipo,id=null,quem='MESTRE'){
 globalThis.CSS??={escape:String};
 let s=null,salvando=null,ultima=null;const rede={entre:null,perderResposta:false,falharLeitura:false},ouvir={};
 const fetchImpl=async(url,{body})=>{
  const codigo=url.split('/').at(-1),{execucao_id,dados}=JSON.parse(body),grava=!/CONSULTAR|MEUS/.test(codigo);
  if(!grava&&rede.falharLeitura)throw new Error('sem rede');
  // entre: o que outra sessão faz com este pedido já preparado e ainda não executado.
  const pedido={identidade:c.conta[quem],execucao_id,dados},plano=grava&&rede.entre?await c.servico.preparar(codigo,pedido):null;
  if(plano){assert.ok(plano.plano,'PREPARAÇÃO: o pedido foi preparado '+JSON.stringify(plano));await rede.entre();rede.entre=null;}
  const r=plano?await c.servico.executar(plano.plano):await c.servico.alterar(codigo,pedido);
  if(grava){ultima={r,dados,exec:execucao_id};if(rede.perderResposta){rede.perderResposta=false;throw new Error('resposta perdida');}}
  return {status:200,ok:true,json:async()=>JSON.parse(JSON.stringify(r))};
 };
 const tela={...telaServicosDestinos,carregar(api,x){s=x;x.unidade??=G;return telaServicosDestinos.carregar(api,x);},
  enviar(form,ctx){telaServicosDestinos.enviar(form,Object.create(ctx,{salvar:{value:(...a)=>(salvando=ctx.salvar(...a))}}));}};
 const cliente=criarClienteTrt('https://portal.invalid/',{fetchImpl,novoId:c.novo}),controle=criarTelaAte({config:{api:'https://portal.invalid/'},tela,cliente});
 controle.montar({isConnected:false,querySelector:()=>null,addEventListener:(nome,f)=>{ouvir[nome]=f;}});
 const espera=async()=>{do await new Promise(r=>setImmediate(r));while(s?.carregando);};await espera();
 assert.ok(s.dados,'PREPARAÇÃO: a tela abriu '+s.erroCarga);
 s.aba=tipo.endsWith('afastamento')?'afastamentos':'substituicao';
 const mexer=(campo,valor)=>ouvir.change({target:{tagName:'SELECT',type:'select-one',name:campo,value:valor,dataset:{},closest:()=>true}});
 const j={s,rede,atualizar:async()=>{s.dados=await tela.carregar(cliente,s);},
  abrir(){const b={dataset:{ate:tipo,...(id?{id}:{})},disabled:false};ouvir.click({target:{closest:sel=>sel==='[data-ate]'?b:null}});assert.equal(s.janela?.tipo,tipo,'PREPARAÇÃO: a janela abriu');},
  html:()=>renderServicosDestinos(s),
  preencher:campos=>{for(const [k,v] of Object.entries(campos))mexer(k,v);},
  aviso:()=>j.html().split('data-ate-parcial="substituta">')[1].split('data-ate-parcial="efeito"')[0].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(),
  // Só o que a janela mostra em "Ao salvar".
  previa:()=>j.html().split('data-ate-parcial="efeito">')[1].split('</div>')[0].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(),
  // O campo como está na janela: o valor e se está travado.
  campo:nome=>{const tag=j.html().match(new RegExp(`<input[^>]*name="${nome}"[^>]*>`))[0];return {valor:tag.match(/value="([^"]*)"/)[1],travado:/\sdisabled/.test(tag)};},
  // Confirmar: o pedido, a resposta e o recado que a pessoa lê. Na recusa, a janela continua aberta.
  async salvar(){ultima=null;salvando=null;ouvir.submit({preventDefault(){},target:{id:'ate-form',reportValidity:()=>true}});await salvando;return {...ultima,recado:s.janela?s.erro:s.ok,aberta:Boolean(s.janela)};}};
 j.abrir();return j;
}
