import {esc} from '../ui/escape.js';
import {criarClienteTrt,trtConfig} from './trancamento-total.js';

export const setoresHost=()=>'<section data-setores-host aria-label="Cadastro de setores"><p role="status">Carregando setores…</p></section>';
const TIPOS={ADMINISTRATIVO:'Administrativo',DEPARTAMENTO_ACADEMICO:'Departamento acadêmico',SETOR:'Setor',DEPARTAMENTO:'Departamento',SERVICO:'Serviço'};
const opt=(v,texto,atual)=>`<option value="${esc(v)}" ${v===atual?'selected':''}>${esc(texto)}</option>`;
const campo=(nome,rotulo,valor,extra='')=>`<label class="field"><span>${esc(rotulo)}</span><input name="${nome}" aria-label="${esc(rotulo)}" value="${esc(valor??'')}" ${extra}></label>`;
const tipoDe=(codigo)=>TIPOS[codigo]??codigo;

export function renderSetores(s){
 const avisos=`${s.erro?`<p class="notice notice-warning" role="alert" tabindex="-1" data-setores-erro>${esc(s.erro)}</p>`:''}${s.ok?`<p class="notice notice-info" role="status">${esc(s.ok)}</p>`:''}`;
 if(s.carregando)return '<p role="status">Carregando setores…</p>';
 if(!s.context)return `${avisos}<section class="panel"><h2>Setores</h2><p>Entre com a conta de administrador para cadastrar setores.</p></section>`;
 if(!s.context.mestre)return `${avisos}<section class="panel"><h2>Acesso não liberado</h2><p>Só o administrador cadastra setores.</p></section>`;
 const e=s.edicao,lista=s.lista??[];
 const tipoAtual=e?.tipo&&!['ADMINISTRATIVO','DEPARTAMENTO_ACADEMICO'].includes(e.tipo)?opt(e.tipo,tipoDe(e.tipo),e.tipo):'';
 const form=`<form id="setor-cadastro" class="field-grid" novalidate>${campo('nome','Nome',e?.nome??'','required maxlength="200"')}${campo('sigla','Sigla',e?.sigla??'','required maxlength="40"')}<label class="field"><span>Tipo</span><select name="tipo" aria-label="Tipo" required>${opt('ADMINISTRATIVO','Administrativo',e?.tipo??'ADMINISTRATIVO')}${opt('DEPARTAMENTO_ACADEMICO','Departamento acadêmico',e?.tipo??'ADMINISTRATIVO')}${tipoAtual}</select></label>${campo('email_institucional','E-mail institucional',e?.email_institucional??'','type="email" maxlength="254"')}<label class="trt-check"><input type="checkbox" name="ativo" ${e?.ativo===0?'':'checked'}> Setor ativo</label><p class="setores-nota">Desmarcar ativo encerra o uso do setor. A unidade não é apagada. O e-mail, quando houver, é a caixa institucional já prevista para o setor. O vínculo da pessoa continua no campo Setor do vínculo, na ficha de Pessoas.</p><div class="pes-actions"><button class="btn btn-primary" type="submit" ${s.busy?'disabled':''}>${e?'Salvar setor':'Cadastrar setor'}</button>${e?`<button class="btn btn-secondary" type="button" data-setores="cancelar">Cancelar edição</button>`:''}</div></form>`;
 const linhas=lista.length?`<div class="table-scroll"><table><caption>Unidades e setores</caption><thead><tr><th scope="col">Sigla</th><th scope="col">Nome</th><th scope="col">Tipo</th><th scope="col">E-mail</th><th scope="col">Situação</th><th scope="col">Ação</th></tr></thead><tbody>${lista.map(x=>`<tr><td class="mono">${esc(x.sigla)}</td><td>${esc(x.nome??'—')}</td><td>${esc(tipoDe(x.tipo))}</td><td>${esc(x.email_institucional??'—')}</td><td>${x.ativo?'<span class="state state-ok">Ativo</span>':'<span class="state state-warning">Inativo</span>'}</td><td><button type="button" class="btn btn-secondary" data-setores="editar" data-id="${esc(x.id)}">Editar</button></td></tr>`).join('')}</tbody></table></div>`:'<p>Nenhum setor cadastrado. Esta lista começa vazia: nada aqui vem de um cadastro real.</p>';
 return `${avisos}<section class="panel"><header class="panel-head"><div><h2>Setores</h2><p>Cadastro do administrador sobre as unidades já usadas pelos vínculos e pelas regras do portal. Não abre a grade nem cria secretaria de departamento.</p></div></header>${form}<h3>Setores já cadastrados</h3>${linhas}</section>`;
}

export function criarControleSetores({config=trtConfig,onDirty=()=>{}}={}){
 let host,geracao=0,dirty=false;const marcar=d=>{dirty=d;onDirty(d);};
 const api=criarClienteTrt(config.api);
 let s={carregando:true,lista:[],edicao:null};
 function paint(){if(!host?.isConnected)return;host.innerHTML=renderSetores(s);if(s.busy)host.querySelectorAll('form input,form select,form button').forEach(el=>el.disabled=true);}
 async function carregar(){const stamp=geracao;s.carregando=true;s.erro='';paint();
  try{const c=(await api.operacao('PES.PORTAL.CONSULTAR')).resultado;if(stamp!==geracao)return;s.context=c;if(!c?.mestre){s.lista=[];return;}s.lista=(await api.operacao('INS.SETORES.CONSULTAR',{})).resultado.setores??[];}
  catch(e){if(stamp!==geracao)return;s.erro=e.message;if(['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE'].includes(e.codigo))s.context=null;}
  finally{if(stamp===geracao){s.carregando=false;paint();}}
 }
 async function gravar(dados){s.busy=true;s.erro='';s.ok='';paint();
  try{await api.operacao('INS.SETORES.SALVAR',dados);s.edicao=null;s.ok=dados.ativo?'Setor salvo.':'Setor desativado. A unidade permanece no cadastro.';marcar(false);s.lista=(await api.operacao('INS.SETORES.CONSULTAR',{})).resultado.setores??[];}
  catch(e){const conhecido=e.codigo==='SIGLA_EM_USO'?'Essa sigla já pertence a uma unidade do IPUSP, mesmo desativada.':e.codigo==='CONTATO_NAO_REMOVIDO'?'A caixa institucional já registrada não é apagada por esta tela.':e.codigo==='EMAIL_EM_USO'?'Esse e-mail já pertence a outro setor.':null;s.erro=conhecido??(e.codigo?e.codigo+' — '+(e.message??''):e.message);}
  finally{s.busy=false;paint();host?.querySelector(s.erro?'[data-setores-erro]':'#setor-cadastro input')?.focus();}
 }
 return {operacaoPendente:()=>Boolean(s.busy),montar(el){if(host===el)return;geracao++;host=el;if(!host){s.edicao=null;return;}
  host.addEventListener('click',e=>{const b=e.target.closest('[data-setores]');if(!b||s.busy)return;if(b.dataset.setores==='cancelar'){if(dirty&&!globalThis.confirm('Descartar a edição deste setor?'))return;s.edicao=null;marcar(false);paint();}if(b.dataset.setores==='editar'){s.edicao=s.lista.find(x=>x.id===b.dataset.id)??null;marcar(false);paint();host.querySelector('#setor-cadastro input')?.focus();}});
  host.addEventListener('input',e=>{if(e.target.closest('#setor-cadastro'))marcar(true);});
  host.addEventListener('submit',e=>{e.preventDefault();if(s.busy)return;const form=e.target;if(form.id!=='setor-cadastro'||!form.reportValidity())return;const f=new FormData(form);const email=String(f.get('email_institucional')??'').trim();void gravar({id:s.edicao?.id??crypto.randomUUID(),nome:String(f.get('nome')??''),sigla:String(f.get('sigla')??''),tipo:String(f.get('tipo')??''),email_institucional:email,ativo:form.querySelector('[name=ativo]').checked,versao:s.edicao?.versao??0});});
  void carregar();}};
}
