import {MENUS_PORTAL} from '../../shared/portal-acessos.mjs';
import {esc} from './escape.js';
import {montarLoginGoogle} from './google-login.js';
import {codigoVinculo,etiquetaVinculo} from './vinculo.js';
import {criarClienteTrt,trtConfig} from '../modules/trancamento-total.js';
import {renderCentralConta,totalTarefas} from './notificacoes.js';
export const contaHost=()=>'<div data-account-host>'+renderConta({conta:null,painel:''},Boolean(trtConfig.api))+'</div>';
const button=(text,action)=>`<button type="button" class="account-item" data-account="${action}">${esc(text)}</button>`;
export const iniciais=nome=>(String(nome??'').trim().split(/\s+/).filter(Boolean).filter(x=>!['de','da','do','dos','das'].includes(x.toLowerCase())).map(x=>x[0]).filter((_,i,a)=>i===0||i===a.length-1).join('').slice(0,2)||'?').toLocaleUpperCase('pt-BR');
export function renderConta(s,conectado=true){const c=s.conta;const acessos=c?.portal_acl?MENUS_PORTAL.filter(m=>c.menus?.[m.id]>=1).map(m=>({nome:m.nome,perfil:c.menus[m.id]===2?'Consulta e edição':'Somente consulta'})):(c?.acessos??[]);
 const perfil=c?.portal==='EQUIPE'&&c.mestre?'Administração mestre':c?.portal==='ALUNO'?'Portal do aluno':'Portal dos servidores';
 const theme=`<label class="account-theme" for="theme-control"><span>Aparência</span><select id="theme-control" aria-label="Aparência"><option value="system">Sistema</option><option value="light">Claro</option><option value="dark">Escuro</option></select></label>`;
 let body='';
 if(s.painel==='identificacao'&&c){const values=[['Nome',c.nome],['E-mail',c.email],['Número USP',c.numero_usp]];body=`${button('Voltar','voltar')}<h2 tabindex="-1">Minha identificação</h2><dl class="account-data">${values.map(([n,v])=>`<div><dt>${esc(n)}</dt><dd>${esc(v??'Não informado')}</dd></div>`).join('')}${(c.vinculos??[]).map(v=>`<div><dt>${etiquetaVinculo(v.tipo)}</dt><dd>${esc([v.cargo,v.setor_nome||v.setor].filter(Boolean).join(' · ')||'Vínculo cadastrado')}</dd></div>`).join('')}</dl><p class="account-note">Os dados cadastrais são mantidos pela administração do GRADIP.</p>`;}
 else if(s.painel==='acessos'&&c){body=`${button('Voltar','voltar')}<h2 tabindex="-1">Meus acessos</h2>${c.portal==='ALUNO'&&c.ensaio?'<p>Ensaio de trancamento exclusivo da administração, com sua identificação real e sem ato acadêmico.</p>':c.portal==='ALUNO'?'<p>Formulários e acompanhamento das suas próprias solicitações no portal do aluno.</p>':!c.confirmada?'<p>Sua conta aguarda confirmação pela administração.</p>':acessos.length?`<ul class="account-access">${acessos.map(a=>`<li><strong>${esc(a.nome)}</strong><span>${codigoVinculo(a.perfil)?etiquetaVinculo(a.perfil):esc(a.perfil)}${a.setor?' · '+esc(a.setor):''}</span></li>`).join('')}</ul>`:'<p>Nenhum serviço foi liberado para esta conta.</p>'}`;}
 else body=`${c?`<div class="account-identity"><strong>${esc(c.nome)}</strong><span>${esc(c.email)}</span><small>${esc(perfil)}</small>${(c.vinculos??[]).map(v=>`<div class="account-vinculo">${etiquetaVinculo(v.tipo)}${v.cargo||v.setor_nome||v.setor?`<small>${esc([v.cargo,v.setor_nome||v.setor].filter(Boolean).join(' · '))}</small>`:''}</div>`).join('')}</div>${renderCentralConta(s.notificacoes)}${button('Minha identificação','identificacao')}${button('Meus acessos','acessos')}`:`<p class="account-note">${conectado?'Entre com sua conta Google para acessar os serviços autorizados.':'As preferências de aparência estão disponíveis nesta prévia.'}</p>${conectado?'<div data-account-google aria-label="Login com Google"></div>':''}`}${theme}${c?button('Sair da conta','sair')+button('Sair de todos os lugares','sair-todos'):''}`;
 const pendencias=c&&s.notificacoes?.ativo?totalTarefas(s.notificacoes.tarefas??[]):0;
 const rotulo=c?'Conta de '+esc(c.nome)+(pendencias?`, ${pendencias} ${s.notificacoes.publico==='ALUNO'?(pendencias===1?'novidade':'novidades'):(pendencias===1?'pendência':'pendências')+' para fazer'}`:''):'Conta e preferências';
 return `<details class="account-menu"><summary data-account-trigger aria-label="${rotulo}"><span class="account-avatar" aria-hidden="true">${c?esc(iniciais(c.nome)):'○'}${pendencias?`<span class="account-badge" data-account-badge>${pendencias>99?'99+':pendencias}</span>`:''}</span><span class="account-short">${c?esc(c.nome.split(' ')[0]):'Conta'}</span><span aria-hidden="true">⌄</span></summary><div class="account-popover">${s.erro?`<p role="alert" class="account-note">${esc(s.erro)}</p>`:''}${body}</div></details>`;
}
export function criarControleConta({config=trtConfig,antesDeSair=()=>true,aoAtualizarConta=()=>{},aoPedirNotificacoes=()=>{}}={}){
 const api=config.api?criarClienteTrt(config.api):null;let host,abort,consulta=0,ultimaLeitura=0,geracao=0;
 let s={conta:null,painel:''};
 function paint(abrir){if(!host?.isConnected)return;const focused=host.contains(host.ownerDocument.activeElement),active=focused?host.ownerDocument.activeElement:null,key=active?.id||active?.dataset.account,notif=active?.dataset.notif;const open=abrir??host.querySelector('details')?.open??false;
  const stamp=++geracao;host.innerHTML=renderConta(s,Boolean(api));host.querySelector('details').open=open;const theme=host.querySelector('#theme-control');if(theme)theme.value=globalThis.GradipTheme?.getPreference()??'system';if(focused){const target=notif?host.querySelector('[data-notif="'+notif+'"]'):key==='theme-control'?host.querySelector('#theme-control'):key?host.querySelector('[data-account="'+key+'"]'):host.querySelector('summary');target?.focus({preventScroll:true});}
  if(api&&!s.conta)void montarLoginGoogle(host.querySelector('[data-account-google]'),config.googleClient,async credential=>{try{await api.entrar(credential);}catch(e){if(stamp===geracao){s.erro=e.message;paint(true);}}},()=>stamp===geracao&&!s.conta);
 }
 async function atualizar(){if(!api)return;const stamp=++consulta;try{const r=await api.conta();if(stamp!==consulta)return;const mudou=JSON.stringify(s.conta)!==JSON.stringify(r.conta);s.conta=r.conta;s.erro='';ultimaLeitura=Date.now();if(mudou)paint();aoAtualizarConta(s.conta);}
  catch(e){if(stamp!==consulta)return;if(['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE','CONTA_NAO_ADMITIDA'].includes(e.codigo)){const mudou=Boolean(s.conta||s.painel||s.erro);s={conta:null,painel:'',notificacoes:s.notificacoes};ultimaLeitura=Date.now();if(mudou)paint();aoAtualizarConta(null);}else{s.erro='Não foi possível atualizar os dados da conta. Tente novamente.';paint();}}
 }
 function limpar(){consulta++;s={conta:null,painel:'',notificacoes:s.notificacoes};ultimaLeitura=0;paint(false);aoAtualizarConta(null);}
 globalThis.addEventListener?.('gradip-sessao-encerrada',limpar);
 globalThis.addEventListener?.('gradip-sessao-iniciada',()=>{limpar();void atualizar();});
 return {
 definirNotificacoes(n){const antes=JSON.stringify(s.notificacoes);s.notificacoes={...n,tarefas:[...(n?.tarefas??[])]};if(antes!==JSON.stringify(s.notificacoes))paint();},
 montar(el){if(el===host)return;abort?.abort();host=el;if(!host)return;abort=new AbortController();const options={signal:abort.signal};paint();
  host.addEventListener('click',async e=>{const a=e.target.closest('[data-account]'),trigger=e.target.closest('[data-account-trigger]');
   if(trigger){if(host.querySelector('details').open&&s.painel){e.preventDefault();s.painel='';paint(false);host.querySelector('summary').focus();}if(Date.now()-ultimaLeitura>10000)void atualizar();if(!host.querySelector('details').open)aoPedirNotificacoes(false);return;}
   if(e.target.closest('[data-notif-link]')){host.querySelector('details').open=false;return;}
   if(e.target.closest('[data-notif="atualizar"]')){aoPedirNotificacoes(true);return;}
   if(!a)return;
   const action=a.dataset.account;if(action==='sair'||action==='sair-todos'){if(!antesDeSair())return;a.disabled=true;try{await api.sair(action==='sair-todos');globalThis.google?.accounts?.id?.disableAutoSelect();}catch{a.disabled=false;s.erro='Não foi possível confirmar a saída. Tente novamente.';paint(true);}return;}
   s.painel=action==='voltar'?'':action;paint(true);host.querySelector('.account-popover h2, [data-account=identificacao]')?.focus();
  },options);
  host.ownerDocument.addEventListener('keydown',e=>{const d=host?.querySelector('details');if(e.key==='Escape'&&d?.open){s.painel='';paint(false);host.querySelector('summary').focus();}},options);
  host.ownerDocument.addEventListener('click',e=>{if(host?.querySelector('details')?.open&&!e.composedPath().includes(host)){s.painel='';paint(false);}},options);
  void atualizar();
 }};
}
