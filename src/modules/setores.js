import {esc} from '../ui/escape.js';
import {criarClienteTrt,trtConfig} from './trancamento-total.js';

// Gerenciador de setores (pedido do Caio em 08/12/2026): criar, editar,
// desativar e excluir setores com nome, sigla, localização, telefone e e-mail.
// Acesso pelo menu Setores do portal: 1 consulta, 2 altera. De saída só o
// administrador mestre o tem; ele libera a outros em Pessoas → Acessos.
export const setoresHost=()=>'<section data-setores-host aria-label="Gerenciador de setores"><p role="status">Carregando setores…</p></section>';
const TIPOS={ADMINISTRATIVO:'Administrativo',DEPARTAMENTO_ACADEMICO:'Departamento acadêmico',SETOR:'Setor',DEPARTAMENTO:'Departamento',SERVICO:'Serviço'};
const opt=(v,texto,atual)=>`<option value="${esc(v)}" ${v===atual?'selected':''}>${esc(texto)}</option>`;
const campo=(nome,rotulo,valor,extra='')=>`<label class="field"><span>${esc(rotulo)}</span><input name="${nome}" aria-label="${esc(rotulo)}" value="${esc(valor??'')}" ${extra}></label>`;
const tipoDe=(codigo)=>TIPOS[codigo]??codigo;
export function nivelSetores(c){if(!c?.confirmada&&c?.portal_acl)return 0;if(c?.mestre)return 2;if(!c?.portal_acl)return 0;return Math.max(0,Math.min(2,Number(c.menus?.setores??0)||0));}
const MENSAGENS={SIGLA_EM_USO:'Essa sigla já pertence a uma unidade do IPUSP, mesmo desativada.',CONTATO_NAO_REMOVIDO:'A caixa institucional já registrada não é apagada por esta tela. Troque por outro e-mail se precisar.',EMAIL_EM_USO:'Esse e-mail já pertence a outro setor.',SETOR_EM_USO:'Este setor já é usado (vínculos, contas, acessos, disciplinas ou grade). Ele não pode ser excluído; desative-o para encerrar o uso.',VERSAO_SUPERADA:'Outra pessoa alterou este setor. A lista foi atualizada; confira e tente de novo.',SETOR_INEXISTENTE:'Este setor já não existe. A lista foi atualizada.',ACESSO_NAO_LIBERADO:'Seu acesso a Setores é só de consulta.',CAMPO_INVALIDO:'Confira os campos: sigla com letras, números ou hífen; telefone com 8 a 40 caracteres; e-mail @usp.br.'};

export function renderSetores(s){
 const avisos=`${s.erro?`<p class="notice notice-warning" role="alert" tabindex="-1" data-setores-erro>${esc(s.erro)}</p>`:''}${s.ok?`<p class="notice notice-info" role="status">${esc(s.ok)}</p>`:''}`;
 if(s.carregando)return '<p role="status">Carregando setores…</p>';
 if(!s.context)return `${avisos}<section class="panel"><h2>Setores</h2><p>Entre com sua conta para abrir o gerenciador de setores.</p></section>`;
 const nivel=nivelSetores(s.context);
 if(nivel<1)return `${avisos}<section class="panel"><h2>Acesso não liberado</h2><p>O gerenciador de setores não foi liberado para esta conta.</p></section>`;
 const altera=nivel>=2,e=s.edicao,lista=s.lista??[];
 const tipoAtual=e?.tipo&&!['ADMINISTRATIVO','DEPARTAMENTO_ACADEMICO'].includes(e.tipo)?opt(e.tipo,tipoDe(e.tipo),e.tipo):'';
 const form=!altera?'':`<form id="setor-cadastro" class="field-grid" novalidate><h3 class="setores-nota">${e?`Editar ${esc(e.sigla)}`:'Novo setor'}</h3>${campo('nome','Nome do setor',e?.nome??'','required minlength="2" maxlength="200"')}${campo('sigla','Sigla',e?.sigla??'','required maxlength="40" pattern="[A-Za-z0-9-]{1,40}" autocapitalize="characters"')}<label class="field"><span>Tipo</span><select name="tipo" aria-label="Tipo" required>${opt('ADMINISTRATIVO','Administrativo',e?.tipo??'ADMINISTRATIVO')}${opt('DEPARTAMENTO_ACADEMICO','Departamento acadêmico',e?.tipo??'ADMINISTRATIVO')}${tipoAtual}</select></label>${campo('localizacao','Localização',e?.localizacao??'','maxlength="200" placeholder="Ex.: Bloco A, sala 10, térreo"')}${campo('telefone','Telefone',e?.telefone??'','type="tel" minlength="8" maxlength="40" placeholder="Ex.: (11) 3091-0000 ramal 123"')}${campo('email_institucional','E-mail do setor',e?.email_institucional??'','type="email" maxlength="254" placeholder="setor@usp.br"')}<label class="trt-check"><input type="checkbox" name="ativo" ${e?.ativo===0?'':'checked'}> Setor ativo</label><p class="setores-nota">Desativar encerra o uso do setor sem apagar o histórico. Excluir só é possível enquanto nada usa o setor (nenhum vínculo, conta, acesso, disciplina ou registro da grade). As pessoas são ligadas ao setor no campo Setor / departamento do vínculo, na ficha de Pessoas.</p><div class="pes-actions"><button class="btn btn-primary" type="submit" ${s.busy?'disabled':''}>${e?'Salvar setor':'Cadastrar setor'}</button>${e?`<button class="btn btn-secondary" type="button" data-setores="cancelar">Cancelar edição</button>`:''}</div></form>`;
 const acoes=x=>!altera?'':`<td class="setores-acoes"><button type="button" class="btn btn-secondary" data-setores="editar" data-id="${esc(x.id)}" aria-label="Editar ${esc(x.sigla)}">Editar</button>${x.em_uso?'':` <button type="button" class="btn btn-secondary" data-setores="excluir" data-id="${esc(x.id)}" aria-label="Excluir ${esc(x.sigla)}">Excluir</button>`}</td>`;
 const linhas=lista.length?`<div class="table-scroll"><table><caption>Setores e departamentos</caption><thead><tr><th scope="col">Sigla</th><th scope="col">Nome</th><th scope="col">Tipo</th><th scope="col">Localização</th><th scope="col">Telefone</th><th scope="col">E-mail</th><th scope="col">Pessoas</th><th scope="col">Situação</th>${altera?'<th scope="col">Ações</th>':''}</tr></thead><tbody>${lista.map(x=>`<tr data-setor="${esc(x.sigla)}"><td class="mono">${esc(x.sigla)}</td><td>${esc(x.nome??'—')}</td><td>${esc(tipoDe(x.tipo))}</td><td>${esc(x.localizacao??'—')}</td><td>${esc(x.telefone??'—')}</td><td>${esc(x.email_institucional??'—')}</td><td>${Number(x.pessoas??0)}</td><td>${x.ativo?'<span class="state state-ok">Ativo</span>':'<span class="state state-warning">Inativo</span>'}</td>${acoes(x)}</tr>`).join('')}</tbody></table></div>`:'<p>Nenhum setor cadastrado ainda.</p>';
 const liberar=s.context.mestre?'<p class="setores-nota">Só você vê este gerenciador. Para liberar a outra pessoa ou a um setor, abra a ficha em Pessoas, “Configurar acessos”, seção Configurações, menu Setores: Consultar ou Alterar.</p>':'';
 return `${avisos}<section class="panel"><header class="panel-head"><div><h2>Setores</h2><p>${altera?'Cadastre, edite, desative ou exclua os setores e departamentos usados nos vínculos das pessoas e nas regras de acesso.':'Consulta dos setores e departamentos. Seu acesso não inclui alterações.'}</p>${liberar}</div></header>${form}<h3>Setores cadastrados</h3>${linhas}</section>`;
}

export function criarControleSetores({config=trtConfig,onDirty=()=>{}}={}){
 let host,geracao=0,dirty=false;const marcar=d=>{dirty=d;onDirty(d);};
 const api=criarClienteTrt(config.api);
 let s={carregando:true,lista:[],edicao:null};
 function paint(){if(!host?.isConnected)return;host.innerHTML=renderSetores(s);if(s.busy)host.querySelectorAll('form input,form select,form button,[data-setores]').forEach(el=>el.disabled=true);}
 const listar=async()=>{s.lista=(await api.operacao('INS.SETORES.CONSULTAR',{})).resultado.setores??[];};
 async function carregar(){const stamp=geracao;s.carregando=true;s.erro='';paint();
  try{const c=(await api.operacao('PES.PORTAL.CONSULTAR')).resultado;if(stamp!==geracao)return;s.context=c;if(nivelSetores(c)<1){s.lista=[];return;}await listar();}
  catch(e){if(stamp!==geracao)return;s.erro=e.message;if(['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE'].includes(e.codigo))s.context=null;}
  finally{if(stamp===geracao){s.carregando=false;paint();}}
 }
 async function executar(op,dados,ok){s.busy=true;s.erro='';s.ok='';paint();
  try{await api.operacao(op,dados);s.edicao=null;s.ok=ok;marcar(false);await listar();}
  catch(e){s.erro=MENSAGENS[e.codigo]??(e.codigo?e.codigo+' — '+(e.message??''):e.message);if(['VERSAO_SUPERADA','SETOR_INEXISTENTE','SETOR_EM_USO'].includes(e.codigo)){try{await listar();}catch{}}}
  finally{s.busy=false;paint();host?.querySelector(s.erro?'[data-setores-erro]':'#setor-cadastro input')?.focus();}
 }
 return {operacaoPendente:()=>Boolean(s.busy),montar(el){if(host===el)return;geracao++;host=el;if(!host){s.edicao=null;return;}
  host.addEventListener('click',e=>{const b=e.target.closest('[data-setores]');if(!b||s.busy)return;const acao=b.dataset.setores;
   if(acao==='cancelar'){if(dirty&&!globalThis.confirm('Descartar a edição deste setor?'))return;s.edicao=null;marcar(false);paint();}
   if(acao==='editar'){if(dirty&&!globalThis.confirm('Descartar a edição em andamento?'))return;s.edicao=s.lista.find(x=>x.id===b.dataset.id)??null;s.ok='';s.erro='';marcar(false);paint();host.querySelector('#setor-cadastro input')?.focus();}
   if(acao==='excluir'){const x=s.lista.find(x=>x.id===b.dataset.id);if(!x)return;if(!globalThis.confirm(`Excluir o setor ${x.sigla} — ${x.nome??''}? Esta ação não pode ser desfeita.`))return;if(s.edicao?.id===x.id){s.edicao=null;marcar(false);}void executar('INS.SETORES.EXCLUIR',{id:x.id,versao:x.versao},`Setor ${x.sigla} excluído.`);}
  });
  host.addEventListener('input',e=>{if(e.target.closest('#setor-cadastro'))marcar(true);});
  host.addEventListener('submit',e=>{e.preventDefault();if(s.busy)return;const form=e.target;if(form.id!=='setor-cadastro'||!form.reportValidity())return;const f=new FormData(form);const txt=k=>String(f.get(k)??'').trim();const ativo=form.querySelector('[name=ativo]').checked;
   void executar('INS.SETORES.SALVAR',{id:s.edicao?.id??crypto.randomUUID(),nome:txt('nome'),sigla:txt('sigla').toUpperCase(),tipo:txt('tipo'),localizacao:txt('localizacao'),telefone:txt('telefone'),email_institucional:txt('email_institucional'),ativo,versao:s.edicao?.versao??0},ativo?'Setor salvo.':'Setor desativado. A unidade permanece no cadastro.');});
  void carregar();}};
}
