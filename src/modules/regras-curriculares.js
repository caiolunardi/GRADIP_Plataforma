// Gerenciador das regras curriculares (B6) no portal dos servidores:
// conjuntos por habilitação e currículo, com rascunho, ativação, correção
// do ativo com motivo, cópia e descarte. As mesmas regras alimentam a
// contagem de créditos do aluno e, no B7, a análise de histórico da
// colação e dos diplomas. A carga da planilha REGRAS_CURRICULARES é feita
// pelo operador (ImportarPessoas.ps1 -Regras), não por esta tela.
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {esc} from '../ui/escape.js';
import {montarLoginGoogle} from '../ui/google-login.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {ESTADOS,OPERADORES,TIPOS_GRUPO,CAMPOS_SOMA,validarConjunto,errosDoConjunto,normalizarCodigo} from '../../shared/regras-curriculares.mjs';

export const regrasHost=()=>'<section data-regras-host aria-label="Regras curriculares"><p role="status">Carregando as regras curriculares…</p></section>';
const data=v=>v?new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'';
const opt=(v,t,sel)=>`<option value="${esc(v)}" ${String(v)===String(sel)?'selected':''}>${esc(t)}</option>`;
const btn=(t,a,extra='',tipo='secondary')=>`<button type="button" class="btn btn-${tipo}" data-rc="${a}" ${extra}>${esc(t)}</button>`;
const estado=s=>`<span class="state ${s==='ATIVO'?'state-success':s==='INATIVO'?'state-muted':'state-warning'}">${esc(ESTADOS[s]??s)}</span>`;
const simNao=v=>v===1?'Sim':v===0?'Não':'Não respondido';
const MENSAGENS={
 VERSAO_SUPERADA:'Este conjunto foi alterado em outra sessão. Atualize antes de continuar.',
 CONJUNTO_INATIVO:'Conjunto inativo não se altera. Crie uma cópia para trabalhar sobre ele.',
 MOTIVO_OBRIGATORIO:'Para corrigir um conjunto ativo, explique o motivo da correção.',
 ATIVO_NAO_MUDA_HABILITACAO_NEM_CURRICULO:'A correção de um conjunto ativo não muda a habilitação nem o currículo. Para isso, copie o conjunto.',
 ATIVO_FICARIA_INCOMPLETO:'A correção deixaria o conjunto ativo incompleto. Confira a lista de pendências.',
 CONJUNTO_INCOMPLETO:'O conjunto ainda tem pendências. Resolva a lista antes de ativar.',
 SO_RASCUNHO_E_ATIVADO:'Só um rascunho pode ser ativado.',
 CURRICULO_DE_OUTRA_HABILITACAO:'O currículo escolhido é de outra habilitação.',
 CAMPO_DO_HISTORICO_INEXISTENTE:'Um requisito usa um campo do histórico que não existe mais.',
 ID_DE_OUTRO_CONJUNTO:'Atualize a página: uma linha pertence a outro conjunto.',
 CRITERIO_REPETIDO:'Há dois requisitos para o mesmo campo do histórico. Deixe um só.',
 DISCIPLINA_REPETIDA:'Uma disciplina aparece duas vezes. Cada disciplina entra uma vez só no conjunto.',
 CODIGO_INVALIDO:'Confira os códigos das disciplinas: de 3 a 12 letras ou números.',
 GRUPO_INEXISTENTE:'Uma disciplina aponta um grupo que foi retirado.',
 SEMESTRES_INVERTIDOS:'Os semestres máximos precisam ser maiores ou iguais aos mínimos.',
 CONJUNTO_INEXISTENTE:'O conjunto não foi encontrado. Atualize a lista.',
 CAMPO_INVALIDO:'Confira os campos do conjunto.',
};
const mensagem=e=>MENSAGENS[e?.codigo]??e?.message??'Não foi possível concluir.';
const negado=e=>['SESSAO_AUSENTE','SESSAO_INVALIDA','CONTA_NAO_ADMITIDA','PORTAL_DIVERGENTE','PERFIL_SEM_OPERACAO','ACESSO_NAO_LIBERADO','VINCULO_NAO_CONFIRMADO'].includes(e?.codigo);
const CAMPOS_ROTULO={'requisitos':'requisito','requisitos.criterio':'campo do requisito','requisitos.valor':'valor de um requisito','requisitos.rotulo':'nome de um requisito','grupos.nome':'nome de um grupo','grupos.valor_minimo':'mínimo de um grupo','disciplinas.codigo':'código de uma disciplina','semestres_minimos':'semestres mínimos','semestres_maximos':'semestres máximos','curriculo_codigo':'currículo','habilitacao_id':'habilitação','motivo':'motivo da correção (de 3 a 1.000 caracteres)'};

// Critério novo, quando a equipe escolhe o campo do histórico pela tela:
// o caminho do campo em maiúsculas (os conjuntos vindos da planilha
// mantêm o critério do legado, como OBRIGATORIAS_AULA).
export const criterioDoCampo=campo=>String(campo??'').replace(/^creditosPorTipo\./,'').replace(/^cargaHoraria/,'CH_').replace(/([a-z])([A-Z])/g,'$1_$2').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'').toUpperCase().slice(0,60);
const novoId=()=>crypto.randomUUID();
export function novoConjunto(context){
 const hab=context?.habilitacoes?.[0]?.id??'';
 return {id:novoId(),versao:0,estado:'RASCUNHO',habilitacao_id:hab,curriculo_codigo:'',versao_regras:'1',vigencia_inicio:'',vigencia_fim:'',selecao_automatica:0,criterio_selecao:null,semestres_minimos:'',semestres_maximos:'',excedente_eletivas_compensa_livres:'',observacao:'',motivo:'',requisitos:[],grupos:[],disciplinas:[]};
}
export function rascunhoDoConjunto(c){
 const t=v=>v===null||v===undefined?'':String(v);
 return {id:c.id,versao:c.versao,estado:c.estado,habilitacao_id:c.habilitacao_id,curriculo_codigo:t(c.curriculo_codigo),versao_regras:t(c.versao_regras),vigencia_inicio:t(c.vigencia_inicio),vigencia_fim:t(c.vigencia_fim),
  selecao_automatica:c.selecao_automatica,criterio_selecao:c.criterio_selecao,semestres_minimos:t(c.semestres_minimos),semestres_maximos:t(c.semestres_maximos),excedente_eletivas_compensa_livres:t(c.excedente_eletivas_compensa_livres),observacao:t(c.observacao),motivo:'',
  requisitos:(c.requisitos??[]).map(r=>({id:r.id,criterio:r.criterio,rotulo:r.rotulo,campo:r.campo,operador:r.operador,valor:t(r.valor),unidade:t(r.unidade),obrigatorio:r.obrigatorio??1,descricao:t(r.descricao)})),
  grupos:(c.grupos??[]).map(g=>({id:g.id,nome:g.nome,tipo:g.tipo,valor_minimo:t(g.valor_minimo),unidade:t(g.unidade),campo_soma:t(g.campo_soma),observacao:t(g.observacao)})),
  disciplinas:(c.disciplinas??[]).map(x=>({id:x.id,codigo:x.codigo,tipo:x.tipo,grupo_id:x.grupo_id??'',nome:x.nome??'',no_catalogo:x.no_catalogo,nome_informado:t(x.nome_informado),status_aceitos:t(x.status_aceitos),observacao:t(x.observacao)}))};
}
// Converte o rascunho da tela nos dados da operação: {dados} ou {erro}.
export function dadosDoConjunto(d){
 const int=v=>{const x=String(v??'').trim();return x===''?null:/^[0-9]+$/.test(x)?Number(x):NaN;};
 const num=v=>{const x=String(v??'').trim().replace(',','.');return x===''?null:Number.isFinite(Number(x))?Number(x):NaN;};
 const txt=v=>{const x=String(v??'').trim();return x===''?null:x;};
 const dados={id:d.id,versao:d.versao,habilitacao_id:d.habilitacao_id,curriculo_codigo:txt(d.curriculo_codigo),versao_regras:txt(d.versao_regras),vigencia_inicio:txt(d.vigencia_inicio),vigencia_fim:txt(d.vigencia_fim),
  selecao_automatica:d.selecao_automatica?1:0,criterio_selecao:d.criterio_selecao??null,semestres_minimos:int(d.semestres_minimos),semestres_maximos:int(d.semestres_maximos),
  excedente_eletivas_compensa_livres:d.excedente_eletivas_compensa_livres===''?null:Number(d.excedente_eletivas_compensa_livres),observacao:txt(d.observacao),
  requisitos:d.requisitos.map(r=>({id:r.id,criterio:r.criterio||criterioDoCampo(r.campo),rotulo:String(r.rotulo??'').trim(),campo:r.campo,operador:r.operador,valor:num(r.valor),unidade:txt(r.unidade),obrigatorio:r.obrigatorio?1:0,descricao:txt(r.descricao)})),
  grupos:d.grupos.map(g=>({id:g.id,nome:String(g.nome??'').trim(),tipo:g.tipo,valor_minimo:num(g.valor_minimo),unidade:txt(g.unidade),campo_soma:g.tipo==='MIN_CREDITS'?txt(g.campo_soma):null,observacao:txt(g.observacao)})),
  disciplinas:d.disciplinas.map((x,i)=>({id:x.id,codigo:normalizarCodigo(x.codigo),tipo:x.tipo,grupo_id:x.tipo==='GRUPO'?x.grupo_id||null:null,nome_informado:txt(x.nome_informado),status_aceitos:txt(x.status_aceitos),ordem:i+1,observacao:txt(x.observacao)}))};
 if(d.estado==='ATIVO')dados.motivo=txt(d.motivo);
 const r=validarConjunto(dados);
 if(!r)return {dados};
 return {erro:MENSAGENS[r.motivo]&&r.motivo!=='CAMPO_INVALIDO'&&r.motivo!=='ID_REPETIDO_OU_INVALIDO'?MENSAGENS[r.motivo]:`Confira o campo ${CAMPOS_ROTULO[r.campo]??r.campo}.`};
}

function renderLista(s){
 const c=s.context,l=c.conjuntos??[];
 const porHab=new Map();for(const x of l){const g=porHab.get(x.habilitacao)??[];g.push(x);porHab.set(x.habilitacao,g);}
 // Revisão de UX, etapa 3 (17/12/2026): conjuntos em cards clicáveis, agrupados por habilitação.
 const cartao=(hab,x)=>`<li><button type="button" class="ger-cartao rc-cartao" data-rc="abrir" data-id="${esc(x.id)}"><span class="ger-cartao-texto"><strong class="ger-cartao-nome"><span class="visually-hidden">Abrir o conjunto ${esc(hab)} </span><span class="rc-curriculo">${esc(x.curriculo_codigo??'Sem currículo')}</span> · versão ${esc(x.versao_regras??'—')}${x.revisao>1?` · revisão ${esc(x.revisao)}`:''}</strong><span class="ger-cartao-linha">${x.requisitos} requisito(s) · ${x.disciplinas} disciplina(s) · ${x.grupos} grupo(s) · alterado em ${esc(data(x.ultima_revisao_em))}${x.ultima_revisao_por?' por '+esc(x.ultima_revisao_por):x.origem==='PLANILHA'?' (carga da planilha)':''}</span></span>${estado(x.estado)}</button></li>`;
 const tabela=(hab,itens)=>`<h3 class="rc-grupo">${esc(hab)}</h3><ul class="ger-cartoes rc-cartoes" aria-label="${esc(hab)}">${itens.map(x=>cartao(hab,x)).join('')}</ul>`;
 const ativos=l.filter(x=>x.estado==='ATIVO').length;
 return `<section class="panel"><header class="panel-head"><div><h2>Regras curriculares</h2><p>${l.length} conjunto(s) · ${ativos} ativo(s). Os ativos valem para a contagem de créditos dos alunos e, depois, para a análise de colação e diplomas.</p></div><div class="pes-list-actions">${btn('Atualizar lista','atualizar')}${c.editar?btn('Novo conjunto','novo'):''}</div></header>
 ${l.length?[...porHab].map(([h,i])=>tabela(h,i)).join(''):'<p>Nenhum conjunto cadastrado. A carga da planilha REGRAS_CURRICULARES é feita pela administração; também é possível criar um conjunto aqui.</p>'}
 <p class="formularios-hint">Um conjunto nasce como rascunho. Ao ser ativado, substitui o ativo da mesma habilitação e do mesmo currículo. O ativo só muda por correção com motivo, que fica registrada.</p></section>`;
}

function renderGerais(s,d,c,leitura){
 const curriculos=(c.curriculos??[]).filter(x=>x.habilitacao_id===d.habilitacao_id);
 const corrigindo=d.estado==='ATIVO';
 const travaEscopo=leitura||corrigindo;
 const campo=(nome,rotulo,{tipo='text',max=40,hint='',mode=''}={})=>`<label class="field"><span>${esc(rotulo)}</span><input name="${nome}" type="${tipo}" value="${esc(d[nome]??'')}" maxlength="${max}" ${mode?`inputmode="${mode}"`:''} ${leitura?'readonly':''}>${hint?`<small>${esc(hint)}</small>`:''}</label>`;
 return `<fieldset class="pes-fields" ${leitura?'disabled':''}><legend>Dados gerais</legend><div class="field-grid">
  <label class="field"><span>Habilitação *</span><select name="habilitacao_id" ${travaEscopo?'disabled':''}>${(c.habilitacoes??[]).map(h=>opt(h.id,h.nome,d.habilitacao_id)).join('')}</select></label>
  <label class="field"><span>Currículo (Júpiter)</span><select name="curriculo_codigo" ${travaEscopo?'disabled':''}>${opt('','Ainda não definido',d.curriculo_codigo)}${curriculos.map(x=>opt(x.codigo,x.codigo+(x.vigente?'':' (fora de uso)'),d.curriculo_codigo)).join('')}</select><small>${curriculos.length?'Currículos carregados no catálogo de disciplinas.':'Nenhum currículo desta habilitação no catálogo. A carga das disciplinas traz os currículos.'}</small></label>
  ${campo('versao_regras','Versão das regras',{hint:'Texto livre, como na planilha (1, 2, 2025…).'})}
  ${campo('semestres_minimos','Semestres mínimos *',{max:2,mode:'numeric'})}${campo('semestres_maximos','Semestres máximos *',{max:2,mode:'numeric'})}
  <label class="field"><span>Excedente de eletivas compensa créditos livres? *</span><select name="excedente_eletivas_compensa_livres">${opt('','Não respondido',d.excedente_eletivas_compensa_livres)}${opt('1','Sim',d.excedente_eletivas_compensa_livres)}${opt('0','Não',d.excedente_eletivas_compensa_livres)}</select><small>Sem resposta, o aluno vê o aviso para confirmar com o Serviço de Graduação.</small></label>
  ${campo('vigencia_inicio','Início da vigência',{tipo:'date',max:10})}${campo('vigencia_fim','Fim da vigência',{tipo:'date',max:10})}
  <label class="field field-wide"><span>Observação interna</span><textarea name="observacao" maxlength="2000" rows="2" ${leitura?'readonly':''}>${esc(d.observacao??'')}</textarea><small>Só a equipe vê. Não vai para o aluno.</small></label></div></fieldset>`;
}
function renderRequisitos(d,c,leitura){
 const campos=c.campos??[];
 const linha=(r,i)=>`<tr><td><select data-lista="requisitos" data-i="${i}" data-campo="campo" aria-label="Campo do histórico">${campos.map(x=>opt(x.codigo,x.rotulo,r.campo)).join('')}</select>${r.criterio?`<small class="muted-block mono">${esc(r.criterio)}</small>`:''}</td>
  <td><input data-lista="requisitos" data-i="${i}" data-campo="rotulo" value="${esc(r.rotulo)}" maxlength="120" aria-label="Nome mostrado ao aluno"></td>
  <td><select data-lista="requisitos" data-i="${i}" data-campo="operador" aria-label="Comparação">${Object.entries(OPERADORES).map(([k,v])=>opt(k,v,r.operador)).join('')}</select></td>
  <td><input data-lista="requisitos" data-i="${i}" data-campo="valor" value="${esc(r.valor)}" inputmode="decimal" maxlength="8" aria-label="Valor exigido"></td>
  <td><input data-lista="requisitos" data-i="${i}" data-campo="unidade" value="${esc(r.unidade)}" maxlength="30" aria-label="Unidade"></td>
  <td>${leitura?'':btn('Retirar','retirar',`data-lista="requisitos" data-i="${i}" aria-label="Retirar o requisito ${esc(r.rotulo)}"`)}</td></tr>`;
 return `<fieldset class="pes-fields" ${leitura?'disabled':''}><legend>Requisitos numéricos</legend><p>Créditos e horas que o aluno precisa ter. As eletivas a mais só cobrem livres quando o conjunto diz Sim acima.</p>
  ${d.requisitos.length?`<div class="table-scroll"><table><caption class="visually-hidden">Requisitos numéricos</caption><thead><tr><th scope="col">Campo do histórico</th><th scope="col">Nome para o aluno</th><th scope="col">Comparação</th><th scope="col">Valor</th><th scope="col">Unidade</th><th scope="col"><span class="visually-hidden">Ações</span></th></tr></thead><tbody>${d.requisitos.map(linha).join('')}</tbody></table></div>`:'<p>Nenhum requisito.</p>'}
  ${leitura?'':btn('Incluir requisito','incluir-requisito')}</fieldset>`;
}
function renderGrupos(d,leitura){
 const linha=(g,i)=>`<tr><td><input data-lista="grupos" data-i="${i}" data-campo="nome" value="${esc(g.nome)}" maxlength="200" aria-label="Nome do grupo"></td>
  <td><select data-lista="grupos" data-i="${i}" data-campo="tipo" aria-label="Tipo do grupo">${Object.entries(TIPOS_GRUPO).map(([k,v])=>opt(k,v,g.tipo)).join('')}</select></td>
  <td><input data-lista="grupos" data-i="${i}" data-campo="valor_minimo" value="${esc(g.valor_minimo)}" inputmode="decimal" maxlength="8" aria-label="Mínimo" placeholder="${g.tipo==='ONE_OF'?'1':''}"></td>
  <td>${g.tipo==='MIN_CREDITS'?`<select data-lista="grupos" data-i="${i}" data-campo="campo_soma" aria-label="Créditos somados">${opt('','Escolha',g.campo_soma)}${Object.entries(CAMPOS_SOMA).map(([k,v])=>opt(k,v,g.campo_soma)).join('')}</select>`:'—'}</td>
  <td>${leitura?'':btn('Retirar','retirar',`data-lista="grupos" data-i="${i}" aria-label="Retirar o grupo ${esc(g.nome)}"`)}</td></tr>`;
 return `<fieldset class="pes-fields" ${leitura?'disabled':''}><legend>Grupos de disciplinas</legend><p>Uma entre várias, um número mínimo de disciplinas ou um mínimo de créditos. As disciplinas de cada grupo ficam na lista abaixo.</p>
  ${d.grupos.length?`<div class="table-scroll"><table><caption class="visually-hidden">Grupos</caption><thead><tr><th scope="col">Nome</th><th scope="col">Tipo</th><th scope="col">Mínimo</th><th scope="col">Soma</th><th scope="col"><span class="visually-hidden">Ações</span></th></tr></thead><tbody>${d.grupos.map(linha).join('')}</tbody></table></div>`:'<p>Nenhum grupo.</p>'}
  ${leitura?'':btn('Incluir grupo','incluir-grupo')}</fieldset>`;
}
function renderDisciplinas(d,leitura){
 const linha=(x,i)=>`<tr><td><input data-lista="disciplinas" data-i="${i}" data-campo="codigo" value="${esc(x.codigo)}" maxlength="12" class="mono" aria-label="Código da disciplina"></td>
  <td>${x.nome&&x.no_catalogo?esc(x.nome):`<input data-lista="disciplinas" data-i="${i}" data-campo="nome_informado" value="${esc(x.nome_informado)}" maxlength="300" aria-label="Nome (só se não estiver no catálogo)" placeholder="Nome, se não estiver no catálogo">`}</td>
  <td><select data-lista="disciplinas" data-i="${i}" data-campo="destino" aria-label="Obrigatória ou grupo">${opt('OBRIGATORIA','Obrigatória',x.tipo==='GRUPO'?'G:'+x.grupo_id:'OBRIGATORIA')}${d.grupos.map(g=>opt('G:'+g.id,'Grupo: '+(g.nome||'sem nome'),x.tipo==='GRUPO'?'G:'+x.grupo_id:'')).join('')}</select></td>
  <td>${leitura?'':btn('Retirar','retirar',`data-lista="disciplinas" data-i="${i}" aria-label="Retirar a disciplina ${esc(x.codigo)}"`)}</td></tr>`;
 return `<fieldset class="pes-fields" ${leitura?'disabled':''}><legend>Disciplinas</legend><p>Obrigatórias exatas e disciplinas dos grupos. O nome vem do catálogo de disciplinas; para disciplina de fora do catálogo, informe o nome.</p>
  ${d.disciplinas.length?`<div class="table-scroll"><table><caption class="visually-hidden">Disciplinas</caption><thead><tr><th scope="col">Código</th><th scope="col">Nome</th><th scope="col">Entra como</th><th scope="col"><span class="visually-hidden">Ações</span></th></tr></thead><tbody>${d.disciplinas.map(linha).join('')}</tbody></table></div>`:'<p>Nenhuma disciplina.</p>'}
  ${leitura?'':btn('Incluir disciplina','incluir-disciplina')}</fieldset>`;
}
function renderRevisoes(f){
 const r=f?.revisoes??[];
 if(!r.length)return '';
 return `<section class="panel"><h2>Correções registradas</h2><ol class="formularios-history">${r.map(x=>`<li><strong>Revisão ${esc(x.revisao)}</strong><span>${esc(x.motivo)}</span><small>${esc(data(x.registrada_em))} · ${esc(x.responsavel??'Responsável não registrado')}</small></li>`).join('')}</ol></section>`;
}
function renderFicha(s){
 const d=s.draft,f=s.ficha,c=f??s.context,novo=!d.versao,pode=Boolean(c?.editar);
 const est=novo?'RASCUNHO':f.conjunto.estado;
 const editando=pode&&(est==='RASCUNHO'||(est==='ATIVO'&&s.corrigindo));
 const leitura=!editando||s.busy||s.incerto;
 const campos=new Set((c.campos??[]).map(x=>x.codigo));
 const erros=novo?errosDoConjunto(dadosParaErros(d),{campos}):f.erros??[];
 const hab=(c.habilitacoes??[]).find(h=>h.id===d.habilitacao_id)?.nome??'';
 const acoes=[];
 if(pode&&!s.busy&&!s.incerto){
  if(est==='RASCUNHO'){acoes.push(btn(novo?'Criar rascunho':'Salvar rascunho','salvar','','primary'));if(!novo){acoes.push(btn('Ativar','ativar',erros.length||s.dirty?'disabled':''));acoes.push(btn(s.confirmar==='descartar'?'Confirmar descarte':'Descartar rascunho','descartar'));}}
  if(est==='ATIVO'&&!s.corrigindo){acoes.push(btn('Corrigir este conjunto','corrigir'),btn('Criar nova versão','copiar'),btn(s.confirmar==='inativar'?'Confirmar inativação':'Inativar','inativar'));}
  if(est==='ATIVO'&&s.corrigindo)acoes.push(btn('Salvar correção','salvar','','primary'),btn('Cancelar correção','cancelar-correcao'));
  if(est==='INATIVO')acoes.push(btn('Copiar como novo rascunho','copiar'));
 }
 const copiar=pode&&!novo&&est!=='RASCUNHO'&&!s.corrigindo?`<div class="pes-actions"><label class="field"><span>Copiar para outro currículo</span><select name="copiar_para">${opt('','Escolha o currículo','')}${(c.curriculos??[]).filter(x=>x.codigo!==d.curriculo_codigo).map(x=>opt(x.codigo,x.codigo+' · '+((c.habilitacoes??[]).find(h=>h.id===x.habilitacao_id)?.nome_curto??''),'')).join('')}</select></label>${btn('Copiar','copiar-outro',s.busy?'disabled':'')}</div>`:'';
 return `<section class="panel" tabindex="-1" data-rc-ficha><header class="panel-head"><div><h2>${novo?'Novo conjunto de regras':esc(hab+' · '+(d.curriculo_codigo||'sem currículo'))}</h2><p>${novo?'Começa como rascunho. Pode ser salvo incompleto.':`${estado(est)} · versão ${esc(d.versao_regras||'—')}${f.conjunto.revisao>1?' · revisão '+esc(f.conjunto.revisao):''}${f.ultima_revisao_em?' · última alteração em '+esc(data(f.ultima_revisao_em))+(f.ultima_revisao_por?' por '+esc(f.ultima_revisao_por):''):''}${f.conjunto.origem==='PLANILHA'?' · veio da planilha':''}${f.copiado_de?' · cópia de '+esc(f.copiado_de.curriculo_codigo??'')+' versão '+esc(f.copiado_de.versao_regras??'—'):''}`}</p></div><div class="pes-actions">${novo?'':btn('Atualizar','recarregar',s.busy||s.incerto?'disabled':'')}${btn('Voltar à lista','voltar',s.busy||s.incerto?'disabled':'')}</div></header>
 ${!pode?'<p class="notice notice-info">Seu perfil permite consultar as regras.</p>':''}
 ${est==='ATIVO'&&!s.corrigindo?'<p class="notice notice-info">Conjunto ativo: vale para a contagem dos alunos. Para mudanças pequenas, use "Corrigir" (com motivo registrado). Para mudanças maiores, crie uma nova versão.</p>':''}
 ${est==='INATIVO'?'<p class="notice notice-info">Conjunto inativo: fica só para consulta.</p>':''}
 ${erros.length&&est!=='INATIVO'?`<div class="notice notice-warning"><p><strong>${est==='ATIVO'?'Pendências do conjunto':'Para ativar, falta:'}</strong></p><ul>${erros.map(e=>`<li>${esc(e)}</li>`).join('')}</ul></div>`:est==='RASCUNHO'&&!novo?'<p class="notice notice-info">Sem pendências: o rascunho pode ser ativado.</p>':''}
 <form id="regras-form" novalidate>${renderGerais(s,d,c,leitura)}${renderRequisitos(d,c,leitura)}${renderGrupos(d,leitura)}${renderDisciplinas(d,leitura)}
 ${est==='ATIVO'&&s.corrigindo?`<label class="field"><span>Motivo da correção *</span><textarea name="motivo" maxlength="1000" rows="2">${esc(d.motivo??'')}</textarea><small>Fica registrado com a cópia do conjunto antes e depois.</small></label>`:''}
 ${acoes.length?`<div class="pes-actions">${acoes.join('')}</div>`:''}</form>${copiar}</section>${novo?'':renderRevisoes(f)}`;
}
// Para a lista de pendências de um conjunto ainda não gravado.
function dadosParaErros(d){
 const n=v=>{const x=String(v??'').trim();return x===''?null:Number(x);};
 return {...d,curriculo_codigo:d.curriculo_codigo||null,semestres_minimos:n(d.semestres_minimos),semestres_maximos:n(d.semestres_maximos),excedente_eletivas_compensa_livres:d.excedente_eletivas_compensa_livres===''?null:Number(d.excedente_eletivas_compensa_livres),
  requisitos:d.requisitos.map(r=>({...r,valor:n(r.valor)})),grupos:d.grupos.map(g=>({...g,valor_minimo:n(g.valor_minimo)})),disciplinas:d.disciplinas.map(x=>({...x,nome:x.nome||x.nome_informado}))};
}
export function renderRegras(s){
 if(s.carregando)return '<p role="status">Carregando as regras curriculares…</p>';
 const avisos=`${s.erro?`<div class="notice notice-warning" role="alert" tabindex="-1" data-rc-error>${esc(s.erro)}</div>`:''}${s.ok?`<p class="notice notice-info" role="status">${esc(s.ok)}</p>`:''}${s.incerto?`<div class="notice notice-warning"><p>A confirmação não chegou. Confirme a mesma gravação antes de continuar.</p>${btn('Confirmar a mesma gravação','repetir',s.busy?'disabled':'')}</div>`:''}`;
 if(!s.context)return `${avisos}<section class="panel"><h2>Regras curriculares</h2>${s.autenticada?'<p>Você está conectado, mas esta conta não tem acesso às regras curriculares. Peça o acesso à administração do GRADIP.</p>':'<p>Entre com sua conta Google habilitada no GRADIP.</p><div data-rc-google></div>'}${btn('Tentar novamente','atualizar')}</section>`;
 return avisos+(s.draft?renderFicha(s):renderLista(s));
}

export function criarControleRegras({config=trtConfig,onDirty=()=>{}}={}){
 const api=criarClienteTrt(config.api);
 let host,abort,geracao=0;
 const inicial=()=>({carregando:true});
 let s=inicial();
 const marcar=v=>{s.dirty=v;onDirty(v);};
 const paint=()=>{if(host?.isConnected){const f=captureFocus(host);host.innerHTML=renderRegras(s);restoreFocus(host,f);if(!s.context&&!s.carregando&&!s.autenticada)void loginButton();}};
 async function loginButton(){const target=host?.querySelector('[data-rc-google]'),stamp=geracao;if(!target)return;
  await montarLoginGoogle(target,config.googleClient,async credential=>{try{await api.entrar(credential);if(stamp!==geracao)return;s.autenticada=true;await listar();}catch(e){if(stamp===geracao){s.erro=e.message;paint();}}},()=>stamp===geracao);}
 globalThis.addEventListener?.('gradip-sessao-iniciada',()=>{if(host?.isConnected&&!s.context)void listar();});
 const foco=sel=>host?.querySelector(sel)?.focus();
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{geracao++;s={...inicial(),carregando:false};marcar(false);paint();});
 function perderAcesso(e){if(negado(e)){s.context=null;s.draft=null;s.ficha=null;marcar(false);}}
 async function listar(){
  const stamp=geracao;
  try{const r=await api.operacao('RC.CONJUNTOS.CONSULTAR',{});if(stamp!==geracao)return;s.context=r.resultado;s.erro='';}
  catch(e){if(stamp!==geracao)return;s.erro=mensagem(e);perderAcesso(e);}
  finally{if(stamp===geracao){s.carregando=false;paint();}}
 }
 async function abrir(id){
  const stamp=geracao;const r=await api.operacao('RC.CONJUNTOS.CONSULTAR',{id});
  if(stamp!==geracao)return false;
  if(!r.resultado)throw new Error('O conjunto não foi encontrado. Atualize a lista.');
  s.ficha=r.resultado;s.draft=rascunhoDoConjunto(s.ficha.conjunto);s.corrigindo=false;s.confirmar='';marcar(false);return true;
 }
 async function executar(){
  const i=s.intencao;if(!i||s.busy)return;
  const stamp=geracao;s.busy=true;s.erro='';s.ok='';paint();
  try{
   const r=await api.operacao(i.op,i.dados,i.exec);
   if(stamp!==geracao)return;
   s.incerto=false;s.intencao=null;marcar(false);
   await abrir(r.resultado?.id??i.dados.id);
   s.ok=i.ok;
  }catch(e){
   if(stamp!==geracao)return;
   s.erro=mensagem(e);s.incerto=e.codigo==='TRANSPORTE';if(!s.incerto)s.intencao=null;perderAcesso(e);
  }finally{if(stamp===geracao){s.busy=false;paint();foco(s.erro?'[data-rc-error]':'[data-rc-ficha]');}}
 }
 const podeSair=()=>!s.incerto&&(!s.dirty||globalThis.confirm('Descartar alterações ainda não salvas?'));
 function lerCampo(t){
  const d=s.draft;if(!d)return;
  if(t.dataset?.lista){const item=d[t.dataset.lista]?.[Number(t.dataset.i)];if(!item)return;
   if(t.dataset.campo==='destino'){item.tipo=t.value==='OBRIGATORIA'?'OBRIGATORIA':'GRUPO';item.grupo_id=t.value.startsWith('G:')?t.value.slice(2):'';}
   else if(t.dataset.campo==='campo'){if(t.value===item.campo)return;const antes=(s.ficha??s.context).campos?.find(x=>x.codigo===item.campo);item.campo=t.value;item.criterio=criterioDoCampo(t.value);if(!item.rotulo||item.rotulo===antes?.rotulo)item.rotulo=(s.ficha??s.context).campos?.find(x=>x.codigo===t.value)?.rotulo??item.rotulo;}
   else item[t.dataset.campo]=t.dataset.campo==='codigo'?normalizarCodigo(t.value):t.value;
   marcar(true);return;}
  if(t.name&&Object.hasOwn(d,t.name)&&t.name!=='id'&&String(d[t.name]??'')!==t.value){if(t.name==='habilitacao_id')d.curriculo_codigo='';d[t.name]=t.value;marcar(true);}
 }
 function lerFormulario(){for(const t of host.querySelectorAll('#regras-form input,#regras-form select,#regras-form textarea'))lerCampo(t);}
 function intencao(op,dados,ok){s.intencao={op,dados,exec:crypto.randomUUID(),ok};void executar();}
 async function acao(e){
  const b=e.target.closest('[data-rc]');if(!b||b.disabled||s.busy)return;
  const a=b.dataset.rc,stamp=geracao;
  if(a==='repetir'){await executar();return;}
  if(s.incerto)return;
  try{
   if(a==='atualizar'){if(!podeSair())return;s.draft=null;s.ficha=null;s.ok='';s.carregando=!s.context;marcar(false);paint();await listar();return;}
   if(a==='novo'){s.draft=novoConjunto(s.context);s.ficha=null;s.ok='';s.erro='';s.corrigindo=false;marcar(false);}
   if(a==='abrir'){s.ok='';s.erro='';if(!await abrir(b.dataset.id))return;}
   if(a==='recarregar'){if(!podeSair())return;if(!await abrir(s.draft.id))return;s.ok='Conjunto atualizado.';s.erro='';}
   if(a==='voltar'){if(!podeSair())return;s.draft=null;s.ficha=null;s.ok='';s.erro='';marcar(false);paint();await listar();return;}
   if(a.startsWith('incluir-')||a==='retirar'){lerFormulario();const d=s.draft;
    if(a==='incluir-requisito'){const campo=(s.ficha??s.context).campos?.[0];d.requisitos.push({id:crypto.randomUUID(),criterio:criterioDoCampo(campo?.codigo),rotulo:campo?.rotulo??'',campo:campo?.codigo??'',operador:'>=',valor:'',unidade:'créditos',obrigatorio:1,descricao:''});}
    if(a==='incluir-grupo')d.grupos.push({id:crypto.randomUUID(),nome:'',tipo:'ONE_OF',valor_minimo:'',unidade:'',campo_soma:'',observacao:''});
    if(a==='incluir-disciplina')d.disciplinas.push({id:crypto.randomUUID(),codigo:'',tipo:'OBRIGATORIA',grupo_id:'',nome:'',no_catalogo:0,nome_informado:'',status_aceitos:'',observacao:''});
    if(a==='retirar'){const lista=d[b.dataset.lista];const [fora]=lista.splice(Number(b.dataset.i),1);if(b.dataset.lista==='grupos')for(const x of d.disciplinas)if(x.grupo_id===fora?.id){x.tipo='OBRIGATORIA';x.grupo_id='';}}
    marcar(true);
   }
   if(a==='salvar'){lerFormulario();const r=dadosDoConjunto(s.draft);if(r.erro){s.erro=r.erro;s.ok='';paint();foco('[data-rc-error]');return;}
    intencao('RC.CONJUNTO.SALVAR',r.dados,s.draft.estado==='ATIVO'?'Correção salva e registrada.':s.draft.versao?'Rascunho salvo.':'Rascunho criado.');return;}
   if(a==='ativar'){intencao('RC.CONJUNTO.ATIVAR',{id:s.draft.id,versao:s.draft.versao},'Conjunto ativado. Ele passa a valer para a contagem dos alunos.');return;}
   if(a==='descartar'||a==='inativar'){if(s.confirmar!==a){s.confirmar=a;paint();return;}s.confirmar='';intencao('RC.CONJUNTO.INATIVAR',{id:s.draft.id,versao:s.draft.versao},a==='descartar'?'Rascunho descartado.':'Conjunto inativado. Ele deixa de valer para a contagem dos alunos.');return;}
   if(a==='corrigir'){s.corrigindo=true;s.ok='';}
   if(a==='cancelar-correcao'){if(!podeSair())return;s.draft=rascunhoDoConjunto(s.ficha.conjunto);s.corrigindo=false;marcar(false);}
   if(a==='copiar'){intencao('RC.CONJUNTO.COPIAR',{id:crypto.randomUUID(),origem_id:s.draft.id},'Cópia criada como rascunho.');return;}
   if(a==='copiar-outro'){const cur=host.querySelector('[name="copiar_para"]')?.value;if(!cur){s.erro='Escolha o currículo de destino da cópia.';paint();foco('[data-rc-error]');return;}intencao('RC.CONJUNTO.COPIAR',{id:crypto.randomUUID(),origem_id:s.draft.id,curriculo_codigo:cur},'Cópia criada como rascunho para o currículo '+cur+'.');return;}
  }catch(err){if(stamp!==geracao)return;s.erro=mensagem(err);perderAcesso(err);}
  if(stamp===geracao){paint();foco(s.erro?'[data-rc-error]':'[data-rc-ficha]');}
 }
 return {
  operacaoPendente:()=>Boolean(s.busy||s.incerto),
  montar(el){
   if(host===el)return;
   abort?.abort();geracao++;host=el;s=inicial();marcar(false);
   if(!host)return;
   abort=new AbortController();const o={signal:abort.signal};
   host.addEventListener('click',e=>void acao(e),o);
   host.addEventListener('submit',e=>e.preventDefault(),o);
   host.addEventListener('input',e=>{if(e.target.closest('#regras-form'))lerCampo(e.target);},o);
   host.addEventListener('change',e=>{if(!e.target.closest('#regras-form'))return;lerCampo(e.target);
    // Mudanças que alteram a tela (tipo do grupo, habilitação, destino,
    // campo): pinta de novo sem reler o formulário, que ainda mostra o
    // rótulo e o currículo anteriores (os eventos input já guardaram o resto).
    if(['tipo','destino','campo'].includes(e.target.dataset?.campo)||e.target.name==='habilitacao_id')paint();},o);
   void listar();
  }
 };
}
