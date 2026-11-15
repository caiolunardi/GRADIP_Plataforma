import { esc } from "../ui/escape.js";
import { renderToggleGroup } from "../ui/toggle-group.js";
import { renderEmptyState } from "../ui/empty-state.js";
// Central de Auditoria — protótipo, nunca conecta nem coleta dados reais.
const ev=(id,quando,origem,sistema,autor,perfil,codigo,tipo,resultado,alvo,mudancas=[],nota="")=>({id,quando,origem,sistema,autor,perfil,codigo,tipo,resultado,alvo,mudancas,nota});
export const eventosAuditoriaDemo=[
 ev("D-014","12/11 16:42","servidor","Gerenciador de Habilitações","Servidora Exemplo B","Administração","PEDIDO.SALVAR","Alteração","Concluído","HAB-DEMO-014",[["Situação","Pendente","Concluído"],["Data de conclusão","—","12/11/2026"]],"Duas alterações ligadas a um evento."),
 ev("D-013","12/11 16:30","aluno","Trancamento Parcial","Aluno Exemplo A","Solicitante","FORMULARIO.ENVIAR","Solicitação","Concluído","TRP-DEMO-008",[],"Apenas metadados do pedido; a justificativa não é copiada."),
 ev("D-012","12/11 16:12","servidor","Gerenciador de Diplomas","Servidor Exemplo C","Administração","DOCUMENTO.CONFERIR","Alteração","Concluído","DOC-DEMO-006",[["Conferência","Aguardando","Conferido"]],"Nenhum conteúdo do arquivo."),
 ev("D-011","12/11 15:56","servidor","Painel dos Servidores","Servidor Exemplo D","Leitor","PERMISSAO.RECUSAR","Recusa","Negado","CONFIG-DEMO",[],"Tentativa negada; nenhum dado alterado."),
 ev("D-010","12/11 15:34","aluno","Pedido de Colação","Aluna Exemplo E","Solicitante","FORMULARIO.ENVIAR","Solicitação","Concluído","COL-DEMO-025",[],"Documentos civis e anexos não aparecem na auditoria."),
 ev("D-009","12/11 15:10","servidor","Estrutura Curricular","Servidora Exemplo B","Administração","RULESET.ATIVAR","Alteração","Concluído","RC-DEMO-004",[["Estado do ruleset","Inativo","Ativo"]],"Revisão vinculada ao evento de auditoria."),
 ev("D-008","12/11 14:48","aluno","Exclusão de Disciplinas","Aluno Exemplo F","Solicitante","FORMULARIO.VALIDAR","Recusa","Negado","EXC-DEMO-021",[],"Validação recusou o envio; nenhum texto de campo foi copiado."),
 ev("D-007","12/11 14:31","servidor","Gerenciador de Trancamento","Servidora Exemplo B","Administração","PEDIDO.SALVAR","Alteração","Concluído","TRT-DEMO-011",[["Situação","Em análise","Concluído"]],"Registro de negócio e trilha de auditoria são distintos."),
 ev("D-006","12/11 14:14","aluno","Abertura de Habilitação","Aluno Exemplo G","Solicitante","FORMULARIO.ENVIAR","Solicitação","Concluído","HAB-DEMO-020",[],"Identidade de produção será conferida no backend."),
 ev("D-005","12/11 13:55","servidor","Gerenciador de Pessoas","Servidor Exemplo C","Administração","PESSOA.CONSULTAR","Leitura","Concluído","PES-DEMO-003",[],"Consulta restrita exige autorização e auditoria proporcional."),
 ev("D-004","12/11 13:21","aluno","Trancamento Total","Aluno Exemplo A","Solicitante","FORMULARIO.ABRIR","Acesso","Concluído","FORM-DEMO",[],"Abertura exemplificativa; nada digitado pelo aluno é capturado."),
 ev("D-003","12/11 12:58","servidor","Grade Horária","Secretária Exemplo H","Editora","GRADE.CAMPO.ALTERAR","Alteração","Concluído","DISC-DEMO-001",[["Dia da semana","Terça-feira","Quarta-feira"]],"Modelo inspirado na edição de célula da grade; em colagem o valor anterior pode ser desconhecido."),
 ev("D-002","12/11 12:41","servidor","Painel dos Servidores","Servidor Exemplo D","Leitor","SISTEMA.ABRIR","Acesso","Concluído","GER-DEMO",[],"Somente identificação do módulo, não a URL."),
 ev("D-001","12/11 12:10","aluno","Pedido de Colação","Aluna Exemplo E","Solicitante","DOCUMENTO.ENVIAR","Solicitação","Concluído","DOC-DEMO-004",[],"Sem cópia do arquivo, nome real ou dados do documento.")
];
const fold=t=>String(t??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export function makeAuditPreviewState(){return {origem:"todos",sistema:"",autor:"",tipo:"",busca:"",id:"D-014",limite:8};}
export function filtrarAuditoriaDemo(s){
 return eventosAuditoriaDemo.filter(e=>(s.origem==="todos"||e.origem===s.origem)&&(!s.sistema||s.sistema===e.sistema)&&(!s.autor||s.autor===e.autor)&&(!s.tipo||s.tipo===e.tipo)&&(!s.busca||fold([e.quando,e.sistema,e.autor,e.codigo,e.alvo,e.tipo,e.resultado].join(" ")).includes(fold(s.busca))));
}
export function acaoAuditoriaDemo(s,acao,arg){
 if(acao==="origem"&&["todos","aluno","servidor"].includes(arg)){Object.assign(s,makeAuditPreviewState(),{origem:arg,id:""});return true;}
 if(acao==="selecionar"&&eventosAuditoriaDemo.some(e=>e.id===arg)){s.id=arg;return true;}
 if(acao==="limpar"){Object.assign(s,makeAuditPreviewState());return true;}
 if(acao==="mais"){s.limite+=8;return true;}
 if(acao==="filtro"&&["sistema","autor","tipo","busca"].includes(arg?.key)){s[arg.key]=String(arg.value??"");s.id="";s.limite=8;return true;}
 return false;
}
const opts=(values,selected,label)=>'<option value="">'+esc(label)+'</option>'+values.map(v=>'<option value="'+esc(v)+'"'+(v===selected?' selected':'')+'>'+esc(v)+'</option>').join("");
const arr=(items,field)=>[...new Set(items.map(e=>e[field]))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
const card=(label,n,description)=>'<div class="aud-stat"><span>'+esc(label)+'</span><strong>'+n+'</strong><small>'+esc(description)+'</small></div>';
function details(e){
 if(!e)return '<aside class="aud-panel"><h3>Detalhe do evento</h3><p>Nenhum evento encontrado.</p></aside>';
 const rows=[["Identificador",e.id],["Data e hora",e.quando],["Quem",e.autor],["Perfil simulado",e.perfil],["Origem",e.origem==="aluno"?"Formulário do aluno":"Gerenciador do servidor"],["Registro",e.alvo],["Código de operação",e.codigo],["Resultado",e.resultado]];
 return '<aside class="aud-panel aud-detail"><span class="aud-kicker">INSPEÇÃO DE EVENTO</span><h3>'+esc(e.codigo)+'</h3><p>'+esc(e.sistema)+'</p><dl>'+rows.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join("")+'</dl><h4>Antes e depois</h4>'+(e.mudancas.length?e.mudancas.map(([campo,antes,depois])=>'<div class="aud-diff"><strong>'+esc(campo)+'</strong><div><span><small>Antes</small>'+esc(antes)+'</span><b>→</b><span><small>Depois</small>'+esc(depois)+'</span></div></div>').join(""):'<p>Este tipo de evento não mostra valores de campos nem conteúdo pessoal.</p>')+'<div class="aud-info">'+esc(e.nota)+'</div><small>Registro inventado exclusivamente para demonstração.</small></aside>';
}
export function renderAuditPreview(state){
 const found=filtrarAuditoriaDemo(state),scopeList=eventosAuditoriaDemo.filter(e=>state.origem==="todos"||e.origem===state.origem);
 const selected=found.find(e=>e.id===state.id)||found[0]||null;
 const counts=[...new Set(found.map(e=>e.sistema))].map(sistema=>({sistema,count:found.filter(e=>e.sistema===sistema).length})).sort((a,b)=>b.count-a.count);
 const maximum=Math.max(1,...counts.map(x=>x.count));
 return '<div class="aud-screen"><header class="aud-head"><div><span class="aud-kicker">GOVERNANÇA · TRANSPARÊNCIA OPERACIONAL</span><h2>Eventos demonstrativos e rastreabilidade</h2><p>Quem fez o quê, quando, em qual serviço e com qual resultado. Acompanhamento inspirado na Grade Horária e na auditoria dos gerenciadores.</p><div><span>Etapa 1 · Prévia conceitual</span><span>Dados totalmente fictícios</span></div></div></header>'+
 '<p class="aud-notice"><strong>Esta é apenas uma demonstração.</strong> A coleta, a identificação institucional, a proteção dos dados pessoais e a gravação de eventos dependerão do backend. Aqui nenhuma ação é registrada.</p>'+
 renderToggleGroup([{id:"todos",label:"Todas as atividades"},{id:"aluno",label:"Formulários dos alunos"},{id:"servidor",label:"Gerenciadores dos servidores"}],state.origem,{className:"aud-tabs",dataAttribute:"data-audit-origin",label:"Origem dos eventos"})+
 '<div class="aud-stats">'+card("Eventos",found.length,"Amostra filtrada")+card("Sistemas",counts.length,"Módulos diferentes")+card("Alterações",found.filter(e=>e.tipo==="Alteração").length,"Escritas exemplificativas")+card("Recusas",found.filter(e=>e.resultado==="Negado").length,"Validação ou permissão")+'</div>'+
 '<div class="aud-columns"><div class="aud-main"><section class="aud-panel"><div class="aud-title"><div><h3>Rastro das atividades</h3><p>Filtre eventos e examine o que aconteceu em cada operação.</p></div><small>'+found.length+' eventos</small></div>'+
 '<div class="aud-filters"><label><span>Buscar</span><input id="aud-busca" data-audit-filter="busca" value="'+esc(state.busca)+'" type="search" placeholder="Operação, registro, pessoa…"></label><label><span>Sistema</span><select data-audit-filter="sistema">'+opts(arr(scopeList,"sistema"),state.sistema,"Todos")+'</select></label><label><span>Pessoa</span><select data-audit-filter="autor">'+opts(arr(scopeList,"autor"),state.autor,"Todas")+'</select></label><label><span>Categoria</span><select data-audit-filter="tipo">'+opts(arr(eventosAuditoriaDemo,"tipo"),state.tipo,"Todas")+'</select></label><button class="btn btn-outline btn-compact" type="button" data-audit-action="limpar">Limpar filtros</button></div>'+
 '<div class="aud-table-wrap" role="region" tabindex="0" aria-label="Eventos demonstrativos de auditoria"><table class="aud-table"><caption>Atividades fictícias do GRADIP</caption><thead><tr><th scope="col">Quando</th><th scope="col">Responsável</th><th scope="col">Módulo</th><th scope="col">Operação</th><th scope="col">Resultado</th><th scope="col"><span class="visually-hidden">Ações</span></th></tr></thead><tbody>'+found.slice(0,state.limite).map(e=>'<tr'+(selected?.id===e.id?' class="aud-active"':'')+'><td>'+esc(e.quando)+'</td><td><strong>'+esc(e.autor)+'</strong><small>'+esc(e.perfil)+'</small></td><td>'+esc(e.sistema)+'</td><td><code>'+esc(e.codigo)+'</code><small>'+esc(e.alvo)+'</small></td><td><span class="aud-status '+(e.resultado==="Negado"?"aud-deny":"aud-ok")+'">'+esc(e.resultado)+'</span></td><td><button type="button" class="aud-link" data-audit-pick="'+esc(e.id)+'">Detalhar</button></td></tr>').join("")+'</tbody></table>'+(found.length?'':'<div class="aud-empty">'+renderEmptyState("no-results","Nenhum evento para os filtros selecionados.")+'</div>')+'</div>'+(found.length>state.limite?'<button class="btn btn-outline aud-more" type="button" data-audit-action="mais">Mostrar mais ('+(found.length-state.limite)+' restantes)</button>':'')+'</section>'+
 '<section class="aud-panel"><h3>Movimento por módulo</h3><p>Distribuição demonstrativa, inspirada no panorama da auditoria da grade.</p><div class="aud-bars">'+counts.slice(0,7).map(item=>'<div><span>'+esc(item.sistema)+' <strong>'+item.count+'</strong></span><div class="aud-track"><i style="width:'+Math.round(item.count/maximum*100)+'%"></i></div></div>').join("")+'</div></section></div>'+
 '<div class="aud-side">'+details(selected)+'<section class="aud-panel aud-verification"><h3>Confiabilidade</h3><dl><div><dt>Integridade</dt><dd>Não verificável na prévia</dd></div><div><dt>Identidade</dt><dd>Não autenticada</dd></div><div><dt>Armazenamento</dt><dd>Desativado</dd></div></dl><p>Em produção, eventos de alteração e mudança de negócio precisam ser gravados atomicamente, com autorização por operação, rastreabilidade e verificações de integridade.</p></section></div></div>'+
 '<p class="aud-footer">Dados, nomes, identificadores e ações inventados. Este portal beta não rastreia navegação nem registra solicitações.</p></div>';
}
