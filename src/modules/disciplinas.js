// Catálogo mínimo de disciplinas (B3) no portal dos servidores: lista com
// busca e filtros, ficha com histórico, cadastro manual e edição. A carga
// da planilha DISCIPLINAS é feita pelo operador (ImportarPessoas.ps1
// -Disciplinas), não por esta tela.
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {esc} from '../ui/escape.js';
import {UNIVERSOS,SITUACOES,SITUACOES_DA_FICHA,normalizarCodigo,codigosDoTexto,validarFicha,cargaHoraria,totalCreditos} from '../../shared/disciplinas.mjs';

export const disciplinasHost=()=>'<section data-disciplinas-host aria-label="Catálogo de disciplinas"><p role="status">Carregando o catálogo…</p></section>';
const POR_PAGINA=50;
const data=v=>v?new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'';
const opt=(v,t,sel)=>`<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(t)}</option>`;
const btn=(t,a,extra='')=>`<button type="button" class="btn btn-secondary" data-disc="${a}" ${extra}>${esc(t)}</button>`;
const ROTULOS_CAMPO={codigo:'Código',nome:'Nome',universo:'Universo',departamento:'Departamento',creditos_aula:'Créditos-aula',creditos_trabalho:'Créditos-trabalho',situacao:'Situação',link_jupiter:'Link do Júpiter',codigos_anteriores:'Códigos anteriores',
 departamento_tipo:'Tipo de departamento',ce_estagio:'Estágio (h)',cp_praticas:'Práticas (h)',ext_extensao:'Extensão (h)',atpa:'ATPA (h)',semestre_oferecimento:'Semestre de oferecimento',na_estrutura_atual:'Na estrutura atual do Júpiter',selecionada_para_grade:'Adicionada à grade horária',curso_atendido:'Curso atendido',modalidade:'Modalidade',observacao_grade:'Observação para a grade',observacao_interna:'Observação interna',ativacao_jupiter:'Ativação no Júpiter',desativacao_jupiter:'Desativação no Júpiter',oferta:'Oferta por habilitação',requisitos:'Requisitos'};
const MENSAGENS={
 CODIGO_INVALIDO:'Confira o código: use de 3 a 12 letras ou números, sem espaços.',
 CREDITOS_INVALIDOS:'Os créditos devem ser números inteiros de 0 a 99.',
 CODIGO_ANTERIOR_IGUAL_AO_ATUAL:'O código atual não pode constar entre os códigos anteriores.',
 CODIGO_EM_USO:'Este código já pertence a outra disciplina do catálogo.',
 CODIGO_ANTERIOR_DE_OUTRA:'Este código consta como código anterior de outra disciplina.',
 CODIGO_ANTERIOR_EM_USO:'Um dos códigos anteriores já é usado por outra disciplina.',
 DISCIPLINA_SUBSTITUIDA:'Disciplina substituída: a ficha fica só para consulta.',
 VERSAO_SUPERADA:'Esta disciplina foi alterada em outra sessão. Atualize a ficha antes de salvar.',
 CAMPO_INVALIDO:'Confira os campos da ficha.',
};
const mensagem=e=>MENSAGENS[e?.codigo]??e?.message??'Não foi possível concluir.';
const negado=e=>['SESSAO_AUSENTE','SESSAO_INVALIDA','CONTA_NAO_ADMITIDA','PORTAL_DIVERGENTE','PERFIL_SEM_OPERACAO','ACESSO_NAO_LIBERADO','VINCULO_NAO_CONFIRMADO'].includes(e?.codigo);
const creditos=d=>d.creditos_aula===null&&d.creditos_trabalho===null?'—':`${d.creditos_aula??'—'} + ${d.creditos_trabalho??'—'}`;
const estado=s=>`<span class="state ${s==='ATIVA'?'state-success':s==='SUBSTITUIDA'||s==='EXCLUIDA'?'state-muted':'state-warning'}">${esc(SITUACOES[s]??s)}</span>`;

export function novaDisciplina(novo=()=>crypto.randomUUID()){
 return {id:'disc_'+novo(),versao:0,codigo:'',nome:'',universo:'IP',departamento:'',creditos_aula:'',creditos_trabalho:'',situacao:'ATIVA',link_jupiter:'',codigos_anteriores:''};
}
export function rascunhoDaFicha(f){
 return {id:f.id,versao:f.versao,codigo:f.codigo,nome:f.nome,universo:f.universo,departamento:f.departamento??'',creditos_aula:f.creditos_aula??'',creditos_trabalho:f.creditos_trabalho??'',situacao:f.situacao,link_jupiter:f.link_jupiter??'',codigos_anteriores:(f.codigos_anteriores??[]).join(', ')};
}
// Converte o rascunho do formulário nos dados da operação. Devolve
// {dados} ou {erro} com a mensagem para a pessoa.
export function textoCargaHoraria(draft,ficha){
 const aula=/^[0-9]+$/.test(String(draft.creditos_aula))?Number(draft.creditos_aula):null,trab=/^[0-9]+$/.test(String(draft.creditos_trabalho))?Number(draft.creditos_trabalho):null;
 const total=totalCreditos(aula,trab);
 if(total===null)return 'Informe os créditos-aula e os créditos-trabalho para calcular o total.';
 const formula=cargaHoraria(aula,trab),temGravada=Boolean(ficha&&Number.isInteger(ficha.ch_total));
 const propria=temGravada&&ficha.ch_total!==cargaHoraria(ficha.creditos_aula??null,ficha.creditos_trabalho??null);
 const legado=ficha&&['creditos_aula','creditos_trabalho'].some(k=>Number.isInteger(ficha[k])&&ficha[k]>99&&String(draft[k]??'')===String(ficha[k]));
 const avisoLegado=legado?' Este crédito foi gravado pela Estrutura Curricular, fora de 0 a 99. Ele não impede salvar os outros campos. A faixa única ainda não foi decidida; um crédito novo nesta ficha continua de 0 a 99.':'';
 if(!propria)return `Total: ${total} crédito(s) · ${formula} h (15 h por crédito-aula e 30 h por crédito-trabalho).${avisoLegado}`;
 const nota=formula!==ficha.ch_total?` Pelos créditos informados seriam ${formula} h. A carga horária gravada só muda na Estrutura Curricular.`:'';
 return `Total: ${total} crédito(s) · ${ficha.ch_total} h gravadas.${nota}${avisoLegado}`;
}
export function dadosDaFicha(d,gravados){
 const inteiro=v=>{const t=String(v??'').trim();return t===''?null:/^[0-9]+$/.test(t)?Number(t):NaN;};
 const texto=v=>{const t=String(v??'').trim();return t===''?null:t;};
 const dados={id:d.id,versao:d.versao,codigo:normalizarCodigo(d.codigo),nome:String(d.nome??'').trim(),universo:d.universo,departamento:texto(d.departamento),creditos_aula:inteiro(d.creditos_aula),creditos_trabalho:inteiro(d.creditos_trabalho),situacao:d.situacao,link_jupiter:texto(d.link_jupiter),codigos_anteriores:codigosDoTexto(d.codigos_anteriores)};
 const r=validarFicha(dados,{gravados});
 if(!r)return {dados};
 const rotulo=ROTULOS_CAMPO[r.campo];
 return {erro:MENSAGENS[r.motivo]&&r.motivo!=='CAMPO_INVALIDO'?MENSAGENS[r.motivo]:`Confira o campo ${rotulo??'da ficha'}.${r.campo==='link_jupiter'?' Use um endereço que comece com https://.':''}`};
}

function renderResultados(s){
 const c=s.context,l=c.disciplinas??[];
 if(s.erroBusca)return `<p class="notice notice-warning" role="alert">${esc(s.erroBusca)}</p>`;
 return s.buscando?'<p role="status">Buscando disciplinas…</p>':`<p role="status">${c.total} disciplina(s) encontrada(s) · página ${s.pagina+1}</p><div class="table-scroll"><table><caption>Disciplinas do catálogo</caption><thead><tr><th scope="col">Código</th><th scope="col">Disciplina</th><th scope="col">Créditos (aula + trabalho)</th><th scope="col">Situação</th><th scope="col">Ficha</th></tr></thead><tbody>${l.map(d=>`<tr><td class="mono">${esc(d.codigo)}${d.anteriores?.length?`<small class="muted-block">Antes: ${esc(d.anteriores.join(', '))}</small>`:''}</td><td><strong>${esc(d.nome)}</strong><small class="muted-block">${esc(UNIVERSOS[d.universo]??d.universo)}${d.departamento?' · '+esc(d.departamento):''}</small></td><td>${esc(creditos(d))}</td><td>${estado(d.situacao)}</td><td>${btn('Abrir ficha','abrir',`data-id="${esc(d.id)}" aria-label="Abrir ficha de ${esc(d.codigo)}"`)}</td></tr>`).join('')}</tbody></table></div>${l.length?'':'<p>Nenhuma disciplina encontrada.</p>'}<div class="pes-actions">${btn('Anterior','anterior',s.pagina?'':'disabled')}${btn('Próxima','proxima',(s.pagina+1)*POR_PAGINA<c.total?'':'disabled')}</div>`;
}
function renderLista(s){
 const c=s.context,l=c.disciplinas??[];
 const carga=c.ultima_carga?`Última carga da planilha: ${esc(data(c.ultima_carga.importada_em))} · ${c.ultima_carga.novas} nova(s), ${c.ultima_carga.alteradas} alterada(s), ${c.ultima_carga.iguais} igual(is).`:'Nenhuma carga da planilha registrada ainda.';
 const cont=c.contagens??{total:0,situacao:{}};
 return `<section class="panel"><header class="panel-head"><div><h2>Catálogo de disciplinas</h2><p>${cont.total} disciplina(s) no catálogo · ${cont.situacao?.ATIVA??0} ativa(s). ${carga}</p></div><div class="pes-list-actions">${btn('Atualizar lista','atualizar')}${c.editar?btn('Nova disciplina','nova'):''}</div></header>
 <form id="disciplinas-busca" class="pes-search"><label class="field"><span>Buscar disciplina</span><input type="search" name="termo" maxlength="100" value="${esc(s.termo)}" placeholder="Código, nome ou código anterior"></label><label class="field"><span>Universo</span><select name="universo">${opt('','Todos',s.universo)}${Object.entries(UNIVERSOS).map(([v,t])=>opt(v,t,s.universo)).join('')}</select></label><label class="field"><span>Situação</span><select name="situacao">${opt('','Todas',s.situacao)}${Object.entries(SITUACOES).map(([v,t])=>opt(v,t,s.situacao)).join('')}</select></label><button type="submit" class="btn btn-secondary">Buscar</button></form>
 <div data-disc-resultados aria-busy="${Boolean(s.buscando)}">${renderResultados(s)}</div></section>`;
}
function renderHistorico(f){
 const h=f.historico??[];
 if(!h.length)return '<p>Nenhuma alteração registrada.</p>';
 const valor=(campo,v)=>v===null||v===undefined||v===''?'vazio':campo==='universo'?UNIVERSOS[v]??v:campo==='situacao'?SITUACOES[v]??v:['na_estrutura_atual','selecionada_para_grade'].includes(campo)?(Number(v)?'Sim':'Não'):campo==='modalidade'?MODALIDADES[v]??v:campo==='semestre_oferecimento'?SEMESTRES[v]??v:campo==='departamento_tipo'?TIPOS_DEPARTAMENTO[v]??v:v;
 return `<ol class="formularios-history">${h.map(x=>`<li><strong>${x.operacao==='CRIADA'?'Disciplina cadastrada':esc(ROTULOS_CAMPO[x.campo]??x.campo)}</strong>${x.operacao==='ALTERADA'?`<span>${esc(valor(x.campo,x.antes))} → ${esc(valor(x.campo,x.depois))}</span>`:''}<small>${esc(data(x.registrado_em))} · ${x.origem==='IMPORTACAO'?'Carga da planilha':esc(x.responsavel??'Responsável não registrado')}</small></li>`).join('')}</ol>`;
}
// Dados que vêm só da planilha (migration 0055): só leitura na ficha. A
// planilha continua sendo a fonte; a carga seguinte os atualiza.
const TIPOS_DEPARTAMENTO={DEPARTAMENTO:'Departamento do IP',INTERDEPARTAMENTAL:'Interdepartamental',OUTRA_UNIDADE:'Outra unidade'};
const SEMESTRES={PRIMEIRO:'1º semestre',SEGUNDO:'2º semestre',AMBOS:'1º e 2º semestres'};
const TIPOS_OFERTA={OBRIGATORIA:'Obrigatória',ELETIVA:'Optativa eletiva',LIVRE:'Optativa livre'};
const MODALIDADES={TEORICA:'Teórica',PRATICA:'Prática'};
const horas=v=>v===null||v===undefined?null:`${v} h`;
// Requisitos de uma oferta: grupos "ou" entre parênteses, ligados por "e".
export function textoRequisitos(lista){
 const grupos=new Map();for(const r of lista??[]){const g=grupos.get(r.grupo)??[];g.push(r);grupos.set(r.grupo,g);}
 const nome=r=>r.nome?`${r.codigo} (${r.nome})`:r.codigo;
 return [...grupos.values()].map(g=>g.length>1?'('+g.map(nome).join(' ou ')+')':nome(g[0])).join(' e ');
}
function renderPlanilha(f){
 const c=f.completo??{},o=f.ofertas??[];
 const itens=[['Tipo de departamento',TIPOS_DEPARTAMENTO[c.departamento_tipo]],['Estágio',horas(c.ce_estagio)],['Práticas',horas(c.cp_praticas)],['Extensão',horas(c.ext_extensao)],['ATPA',horas(c.atpa)],
  ['Modalidade',MODALIDADES[c.modalidade]],['Semestre de oferecimento',SEMESTRES[c.semestre_oferecimento]],['Curso atendido',c.curso_atendido],
  ['Na estrutura atual do Júpiter',c.na_estrutura_atual?'Sim':'Não'],['Adicionada à grade horária',c.selecionada_para_grade?'Sim':'Não'],
  ['Ativação no Júpiter',c.ativacao_jupiter],['Desativação no Júpiter',c.desativacao_jupiter],['Observação para a grade',c.observacao_grade],['Observação interna',c.observacao_interna]].filter(([,v])=>v!==null&&v!==undefined&&v!=='');
 const lista=`<dl class="disc-dados">${itens.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
 const ofertas=o.length?`<div class="table-scroll"><table><caption>Oferta por habilitação</caption><thead><tr><th scope="col">Habilitação</th><th scope="col">Tipo</th><th scope="col">Período ideal</th><th scope="col">Requisitos</th></tr></thead><tbody>${o.map(x=>`<tr><td>${esc(x.habilitacao)}<small class="muted-block mono">${esc(x.curriculo)}</small></td><td>${esc(TIPOS_OFERTA[x.tipo]??x.tipo)}</td><td>${x.periodo_ideal?esc(x.periodo_ideal+'º período')+(x.semestre?`<small class="muted-block">${esc(SEMESTRES[x.semestre]??x.semestre)}</small>`:''):'—'}</td><td>${x.requisitos?.length?esc(textoRequisitos(x.requisitos)):'Sem requisitos'}</td></tr>`).join('')}</tbody></table></div>`:'<p>Nenhuma oferta por habilitação registrada.</p>';
 return `<section class="panel"><h2>Dados da planilha</h2><p>Vêm da carga da planilha DISCIPLINAS e são atualizados por ela.</p>${lista}${ofertas}</section>`;
}
function renderFicha(s){
 const d=s.draft,f=s.ficha,nova=!d.versao,substituida=f?.situacao==='SUBSTITUIDA';
 const pode=Boolean((nova?s.context?.editar:f?.editar))&&!substituida,locked=!pode||s.busy||s.incerto;
 const campo=(nome,rotulo,{max=300,required=false,hint='',type='text',mode=''}={})=>`<label class="field"><span>${esc(rotulo)}${required?' *':''}</span><input name="${nome}" type="${type}" value="${esc(d[nome]??'')}" maxlength="${max}" ${required?'required':''} ${mode?`inputmode="${mode}"`:''}>${hint?`<small>${esc(hint)}</small>`:''}</label>`;
 const situacoes=substituida?[f.situacao]:SITUACOES_DA_FICHA;
 return `<section class="panel" tabindex="-1" data-disc-ficha><header class="panel-head"><div><h2>${nova?'Nova disciplina':esc(f.codigo+' — '+f.nome)}</h2><p>${nova?'Cadastro manual. A carga da planilha continua sendo feita pela administração.':`${esc(f.origem_registro??'')}${f.carga?' · carga de '+esc(data(f.carga.importada_em)):''}${f.atualizada_em?' · última alteração em '+esc(data(f.atualizada_em))+(f.atualizada_por?' por '+esc(f.atualizada_por):''):''}`}</p></div><div class="pes-actions">${nova?'':btn('Atualizar ficha','recarregar',s.busy||s.incerto?'disabled':'')}${btn('Voltar à lista','voltar',s.busy||s.incerto?'disabled':'')}</div></header>
 ${substituida?`<p class="notice notice-info">Disciplina substituída${f.substituida_por?' por '+esc(f.substituida_por):''}. A ficha fica só para consulta.</p>`:''}${!pode&&!substituida?'<p class="notice notice-info">Seu perfil permite consultar o catálogo.</p>':''}
 <form id="disciplina-form" novalidate><fieldset class="pes-fields" ${locked?'disabled':''}><legend class="visually-hidden">Dados da disciplina</legend><div class="field-grid">${campo('codigo','Código',{max:12,required:true,hint:nova?'Como no Júpiter, sem espaços.':'Ao trocar o código, o código atual passa para a lista de códigos anteriores.'})}${campo('nome','Nome',{required:true})}
 <label class="field"><span>Universo *</span><select name="universo">${Object.entries(UNIVERSOS).map(([v,t])=>opt(v,t,d.universo)).join('')}</select></label>${campo('departamento','Departamento',{max:60,hint:'Sigla ou nome, como na planilha.'})}
 ${campo('creditos_aula','Créditos-aula',{max:4,mode:'numeric'})}${campo('creditos_trabalho','Créditos-trabalho',{max:4,mode:'numeric'})}
 <label class="field"><span>Situação *</span><select name="situacao">${situacoes.map(v=>opt(v,SITUACOES[v],d.situacao)).join('')}</select></label>${campo('link_jupiter','Link do Júpiter',{max:500,type:'url',hint:'Opcional. Endereço https:// da página da disciplina.'})}
 ${campo('codigos_anteriores','Códigos anteriores',{max:300,hint:'Separe por vírgula. Pedidos antigos com esses códigos continuam localizando a disciplina.'})}</div>
 <p data-disc-calculo aria-live="polite">${esc(textoCargaHoraria(d,f))}</p>
 ${pode?`<div class="pes-actions"><button type="submit" class="btn btn-primary" ${locked?'disabled':''}>${s.busy?'Salvando…':nova?'Cadastrar disciplina':'Salvar ficha'}</button><span>Campos com * são obrigatórios.</span></div>`:''}</fieldset></form></section>
 ${nova?'':renderPlanilha(f)}${nova?'':`<section class="panel"><h2>Histórico da disciplina</h2>${renderHistorico(f)}</section>`}`;
}
export function renderDisciplinas(s){
 if(s.carregando)return '<p role="status">Carregando o catálogo…</p>';
 const avisos=`${s.erro?`<div class="notice notice-warning" role="alert" tabindex="-1" data-disc-error>${esc(s.erro)}</div>`:''}${s.ok?`<p class="notice notice-info" role="status">${esc(s.ok)}</p>`:''}${s.incerto?`<div class="notice notice-warning"><p>A confirmação não chegou. Confirme a mesma gravação antes de continuar.</p>${btn('Confirmar a mesma gravação','repetir',s.busy?'disabled':'')}</div>`:''}`;
 if(!s.context)return `${avisos}<section class="panel"><h2>Catálogo de disciplinas</h2><p>Entre com sua conta no menu do cabeçalho para consultar o catálogo.</p>${btn('Tentar novamente','atualizar')}</section>`;
 return avisos+(s.draft?renderFicha(s):renderLista(s));
}

export function criarControleDisciplinas({config=trtConfig,onDirty=()=>{}}={}){
 const api=criarClienteTrt(config.api);
 let host,abort,geracao=0,consulta=0,espera,dirty=false;
 const inicial=()=>({carregando:true,termo:'',universo:'',situacao:'',pagina:0});
 let s=inicial();
 const marcar=v=>{dirty=v;onDirty(v);};
 const paint=()=>{if(host?.isConnected)host.innerHTML=renderDisciplinas(s);};
 const foco=sel=>host?.querySelector(sel)?.focus();
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{geracao++;consulta++;clearTimeout(espera);s={...inicial(),carregando:false};marcar(false);paint();});
 function perderAcesso(e){if(negado(e)){s.context=null;s.draft=null;s.ficha=null;marcar(false);}}
 async function listar(parcial=false){
  const stamp=geracao,n=++consulta;
  try{
   const r=await api.operacao('EC.DISCIPLINAS.CONSULTAR',{termo:s.termo,universo:s.universo,situacao:s.situacao,pagina:s.pagina});
   if(stamp!==geracao||n!==consulta)return;
   s.context=r.resultado;
   if(s.pagina>0&&s.pagina*POR_PAGINA>=s.context.total){s.pagina=Math.max(0,Math.ceil(s.context.total/POR_PAGINA)-1);return listar(parcial);}
   s.erro='';s.erroBusca='';
  }catch(e){if(stamp!==geracao||n!==consulta)return;if(parcial&&!negado(e))s.erroBusca=mensagem(e);else{s.erro=mensagem(e);perderAcesso(e);}}
  finally{if(stamp===geracao&&n===consulta){s.carregando=false;s.buscando=false;const el=parcial&&s.context&&!s.draft?host?.querySelector('[data-disc-resultados]'):null;if(el){el.setAttribute('aria-busy','false');el.innerHTML=renderResultados(s);}else paint();}}
 }
 function buscar(agora=false){clearTimeout(espera);s.pagina=0;s.buscando=true;const el=host?.querySelector('[data-disc-resultados]');if(el){el.setAttribute('aria-busy','true');el.innerHTML=renderResultados(s);}if(agora)void listar(true);else espera=setTimeout(()=>void listar(true),300);}
 async function abrir(id){
  const stamp=geracao;
  const r=await api.operacao('EC.DISCIPLINAS.CONSULTAR',{id});
  if(stamp!==geracao)return false;
  if(!r.resultado)throw new Error('A disciplina não foi encontrada. Atualize a lista.');
  s.ficha=r.resultado;s.draft=rascunhoDaFicha(s.ficha);marcar(false);return true;
 }
 async function executar(){
  const i=s.intencao;if(!i||s.busy)return;
  const stamp=geracao;s.busy=true;s.erro='';s.ok='';paint();
  try{
   await api.operacao('EC.DISCIPLINA.SALVAR',i.dados,i.exec);
   if(stamp!==geracao)return;
   s.incerto=false;s.intencao=null;marcar(false);
   await abrir(i.dados.id);
   s.ok=i.dados.versao?'Ficha salva.':'Disciplina cadastrada.';
  }catch(e){
   if(stamp!==geracao)return;
   s.erro=mensagem(e);s.incerto=e.codigo==='TRANSPORTE';
   if(!s.incerto)s.intencao=null;
   perderAcesso(e);
  }finally{if(stamp===geracao){s.busy=false;paint();foco('[data-disc-error]');}}
 }
 const podeSair=()=>!s.incerto&&(!dirty||globalThis.confirm('Descartar alterações ainda não salvas?'));
 function lerCampo(t){if(!s.draft||!t.name||!Object.hasOwn(s.draft,t.name))return;s.draft[t.name]=t.value;marcar(true);
  if(['creditos_aula','creditos_trabalho'].includes(t.name)){const el=host.querySelector('[data-disc-calculo]');if(el)el.textContent=textoCargaHoraria(s.draft,s.ficha);}}
 async function acao(e){
  const b=e.target.closest('[data-disc]');if(!b||b.disabled||s.busy)return;
  const a=b.dataset.disc,stamp=geracao;
  if(a==='repetir'){await executar();return;}
  if(s.incerto)return;
  try{
   if(a==='atualizar'){if(!podeSair())return;s.draft=null;s.ficha=null;s.ok='';s.carregando=!s.context;marcar(false);paint();await listar();return;}
   if(a==='nova'){s.draft=novaDisciplina();s.ficha=null;s.ok='';s.erro='';marcar(false);}
   if(a==='abrir'){s.ok='';s.erro='';if(!await abrir(b.dataset.id))return;}
   if(a==='recarregar'){if(!podeSair())return;if(!await abrir(s.draft.id))return;s.ok='Ficha atualizada.';s.erro='';}
   if(a==='voltar'){if(!podeSair())return;s.draft=null;s.ficha=null;s.ok='';s.erro='';marcar(false);paint();await listar();return;}
   if(a==='anterior'||a==='proxima'){clearTimeout(espera);s.pagina+=a==='anterior'?-1:1;s.buscando=true;const el=host.querySelector('[data-disc-resultados]');if(el)el.innerHTML=renderResultados(s);await listar(true);return;}
  }catch(err){if(stamp!==geracao)return;s.erro=mensagem(err);perderAcesso(err);}
  if(stamp===geracao){paint();foco(s.erro?'[data-disc-error]':'[data-disc-ficha]');}
 }
 function submit(e){
  e.preventDefault();if(s.busy||s.incerto)return;
  const form=e.target;
  if(form.id==='disciplinas-busca'){const f=new FormData(form);s.termo=String(f.get('termo')??'');s.universo=String(f.get('universo')??'');s.situacao=String(f.get('situacao')??'');buscar(true);return;}
  if(form.id!=='disciplina-form'||!s.draft)return;
  for(const t of form.elements)lerCampo(t);
  const r=dadosDaFicha(s.draft,s.ficha?{creditos_aula:s.ficha.creditos_aula,creditos_trabalho:s.ficha.creditos_trabalho}:undefined);
  if(r.erro){s.erro=r.erro;s.ok='';paint();foco('[data-disc-error]');return;}
  s.intencao={dados:r.dados,exec:crypto.randomUUID()};
  void executar();
 }
 return {
  operacaoPendente:()=>Boolean(s.busy||s.incerto),
  montar(el){
   if(host===el)return;
   abort?.abort();clearTimeout(espera);geracao++;consulta++;host=el;s=inicial();marcar(false);
   if(!host)return;
   abort=new AbortController();const o={signal:abort.signal};
   host.addEventListener('click',e=>void acao(e),o);
   host.addEventListener('submit',submit,o);
   host.addEventListener('input',e=>{const t=e.target;if(t.closest('#disciplina-form'))lerCampo(t);else if(t.closest('#disciplinas-busca')&&t.name==='termo'){s.termo=t.value;if(!e.isComposing)buscar();}},o);
   host.addEventListener('change',e=>{const t=e.target;if(t.closest('#disciplinas-busca')&&['universo','situacao'].includes(t.name)){s[t.name]=t.value;buscar(true);}else if(t.closest('#disciplina-form'))lerCampo(t);},o);
   void listar();
  }
 };
}
