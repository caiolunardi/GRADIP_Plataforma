// Dados sintéticos da etapa 1A dos chamados (CHAMADOS-IMP-1A01): três setores
// e oito pessoas (a hipótese D-27), nomes inventados e e-mails no domínio
// reservado .invalid. Nenhum nome, permissão ou setor real.
import {cenario,ENV_TESTE,AGORA,INICIO,P,I,S,uuid,sql,um} from './cenario.mjs';
import {criarServico} from '../../../worker/banco/servico.mjs';
import {identidadeDeTeste} from '../../../worker/banco/identidade.mjs';

export const MODULOS_1A=ENV_TESTE.MODULOS_HABILITADOS+',trt,hab,ec,exc,trp,rc,col,dip,busp,mix,gh,ate,cha';
export const ENV_1A=Object.freeze({...ENV_TESTE,PORTAL_REAL:'1',MODULOS_HABILITADOS:MODULOS_1A,CHAMADOS_1A:'observacao'});
export const ENV_DESLIGADA=Object.freeze({...ENV_1A,CHAMADOS_1A:undefined});
export const SETOR={GRAD:uuid(2001),CONT:uuid(2002),SEC:uuid(2003)};
const NOMES={MESTRE:['Pessoa Mestre Fictícia','GRAD'],TITULAR:['Ana Fictícia','GRAD'],SUBST:['Bruno Fictício','GRAD'],SERVIDORA:['Carla Fictícia','GRAD'],SERVIDOR:['Davi Fictício','GRAD'],CONTADORA:['Elisa Fictícia','CONT'],FINANCEIRO:['Fábio Fictício','CONT'],DOCENTE:['Gilda Fictícia','SEC']};
export const PESSOA=Object.fromEntries(Object.keys(NOMES).map((k,i)=>[k,uuid(2101+i)]));
const CONTA=Object.fromEntries(Object.keys(NOMES).map((k,i)=>[k,uuid(2201+i)]));
export const SESSAO=Object.fromEntries(Object.keys(NOMES).map((k,i)=>[k,uuid(2301+i)]));
export const CONTA_SETOR=uuid(2290);const SESSAO_SETOR=uuid(2390);
export const EDITA_TUDO={'gerenciador-trancamento':2,'gerenciador-trancamento-parcial':2,'gerenciador-exclusao':2,'gerenciador-habilitacoes':2,'gerenciador-intercambio':2,diplomas:2,'gerenciador-busp':2,pessoas:2};
export const em=(dias,base=AGORA)=>new Date(new Date(base).getTime()+dias*86400000).toISOString();
const senha=n=>n.toString(16).padStart(64,'0');

export async function semear(db){
 const lote=[
  db.prepare(`INSERT INTO ins_unidades(id,sigla,nome,ambito,tipo_codigo,criada_em,atualizada_em) VALUES('${SETOR.GRAD}','GRADIP','Setor Fictício da Graduação','IPUSP','DEPARTAMENTO','${INICIO}','${INICIO}'),('${SETOR.CONT}','CTBF','Contabilidade Fictícia','IPUSP','DEPARTAMENTO','${INICIO}','${INICIO}'),('${SETOR.SEC}','SECF','Secretaria Fictícia','IPUSP','DEPARTAMENTO','${INICIO}','${INICIO}')`),
 ];
 let n=100;
 for(const [k,[nome,setor]] of Object.entries(NOMES)){n++;const email=`${k.toLowerCase()}@exemplo.invalid`;
  lote.push(db.prepare("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em) VALUES(?1,?2,?3,'EQUIPE',?4,?4)").bind(PESSOA[k],nome,nome.toLowerCase(),INICIO),
   db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES(?1,?2,'INSTITUCIONAL',1,'EQUIPE',?3)").bind(email,PESSOA[k],INICIO),
   db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,?3,?4,'EQUIPE',?5)").bind(uuid(2400+n),PESSOA[k],k==='DOCENTE'?'DOCENTE':'SERVIDOR',SETOR[setor],INICIO),
   db.prepare("INSERT INTO ace_identidades(id,provedor,sujeito,email_login,pessoa_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em) VALUES(?1,'GOOGLE',?2,?3,?4,'MANUAL',?5,?5)").bind(CONTA[k],'sub-1a-'+k,email,PESSOA[k],INICIO),
   db.prepare("INSERT INTO ace_sessoes(id,identidade_id,token_hash,criada_em,expira_em,ultimo_uso_em,portal) VALUES(?1,?2,?3,'2027-03-01T08:00:00.000Z','2028-03-01T20:00:00.000Z',?4,'EQUIPE')").bind(SESSAO[k],CONTA[k],senha(n),AGORA));
 }
 // A conta do próprio setor da Graduação, sem pessoa.
 lote.push(db.prepare("INSERT INTO ace_identidades(id,provedor,sujeito,email_login,unidade_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em) VALUES(?1,'GOOGLE','sub-1a-setor','setor@exemplo.invalid',?2,'MANUAL',?3,?3)").bind(CONTA_SETOR,SETOR.GRAD,INICIO),
  db.prepare("INSERT INTO ace_sessoes(id,identidade_id,token_hash,criada_em,expira_em,ultimo_uso_em,portal) VALUES(?1,?2,?3,'2027-03-01T08:00:00.000Z','2028-03-01T20:00:00.000Z',?4,'EQUIPE')").bind(SESSAO_SETOR,CONTA_SETOR,senha(++n),AGORA));
 lote.push(db.prepare('INSERT INTO ace_mestres VALUES(?1,?2,?3)').bind(PESSOA.MESTRE,CONTA.MESTRE,AGORA));
 await db.batch(lote);
}
export async function cenario1A(t,{env=ENV_1A,semearAcessos=true}={}){
 const c=await cenario({env});t.after(()=>c.fechar());
 await semear(c.db);
 c.conta=Object.fromEntries(Object.keys(NOMES).map(k=>[k,identidadeDeTeste(env,{conta:CONTA[k],sessao:SESSAO[k]})]));
 c.conta.SETOR=identidadeDeTeste(env,{conta:CONTA_SETOR,sessao:SESSAO_SETOR});
 let n=500000;c.novo=()=>uuid(++n);
 c.op=(codigo,quem,dados,exec=c.novo())=>c.servico.alterar(codigo,{identidade:typeof quem==='string'?c.conta[quem]:quem,execucao_id:exec,dados});
 // Regras de acesso pela operação de verdade (que também dá o perfil do
 // portal). Ela encerra as sessões de quem muda; reabrir faz o papel do
 // próximo login. semTrava: monta um ponto de partida que a trava da 1A
 // recusaria, como o que já existia antes da chave.
 const direto=criarServico({env:{...env,CHAMADOS_1A:undefined},db:c.db,agora:()=>AGORA});
 c.reabrir=()=>c.db.prepare("UPDATE ace_sessoes SET encerrada_em=NULL,motivo_encerramento=NULL WHERE motivo_encerramento='REVOGACAO'").run();
 c.regras=async(alvo,r,{semTrava=false,quem='MESTRE'}={})=>{
  const id=alvo.pessoa??alvo.setor,v=(await um(c.db,'SELECT versao FROM ace_portal_acessos WHERE coalesce(pessoa_id,unidade_id)=?1',id))?.versao??0;
  const x=await (semTrava?direto:c.servico).alterar('ACE.PORTAL.CONFIGURAR',{identidade:c.conta[quem],execucao_id:c.novo(),dados:{id,tipo:alvo.pessoa?'PESSOA':'SETOR',regras:r,versao:v,config_nova_id:c.novo()}});
  await c.reabrir();return x;};
 if(semearAcessos)for(const [alvo,r] of [[{setor:SETOR.GRAD},EDITA_TUDO],[{setor:SETOR.CONT},{'painel-financeiro':2}]]){const x=await c.regras(alvo,r,{semTrava:true});if(x.resposta!=='SUCESSO')throw new Error('acesso inicial: '+JSON.stringify(x));}
 // Atalhos: a chefia da Graduação e uma substituição.
 c.chefia=async(pessoa='TITULAR',setor=SETOR.GRAD,extra={})=>{const id=c.novo();const r=await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'CONCEDER',id,versao:0,unidade_id:setor,pessoa_id:PESSOA[pessoa],nome_exibido:'Chefia fictícia',inicio:null,fim:null,...extra});return {id,r};};
 c.substituir=async(titular,pessoa,inicio,fim,quem='TITULAR',setor=SETOR.GRAD)=>{const id=c.novo();const r=await c.op('ATE.CHEFIA.SUBSTITUIR',quem,{acao:'INDICAR',id,versao:0,unidade_id:setor,titular_chefia_id:titular,pessoa_id:PESSOA[pessoa],inicio,fim});return {id,r};};
 return c;
}
export {sql,um,AGORA,INICIO,P,I,S,CONTA,uuid};
