import {esc} from '../ui/escape.js';
import {instanteParaLocal,normalizarJanela} from '../../shared/formularios-periodos.mjs';
import {periodoColacao,rotuloColacao} from '../../shared/colacao-recebimento.mjs';

export function rascunhoRecebimentoColacao(c){
 const j=c.recebimento?.janelas.find(j=>j.periodo===c.periodo);
 return {tipo:'COL',codigo:'COL',periodo:rotuloColacao(c.periodo),versao:c.versao,versao_servico:c.recebimento?.versao,ativo:Boolean(c.recebimento?.ativo),janela_periodo:c.periodo??null,janela_id:j?.id??crypto.randomUUID(),janela_versao:j?.versao??0,abertura:instanteParaLocal(j?.abre_em),encerramento:instanteParaLocal(j?.fecha_em)};
}
export function selecionarPeriodoRecebimentoColacao(d,c){
 const p=periodoColacao(d.periodo);if(!p||p===d.janela_periodo)return d;
 const j=c.recebimento?.janelas.find(j=>j.periodo===p);
 return {...d,periodo:rotuloColacao(p),janela_periodo:p,janela_id:j?.id??crypto.randomUUID(),janela_versao:j?.versao??0,abertura:instanteParaLocal(j?.abre_em),encerramento:instanteParaLocal(j?.fecha_em)};
}
export function dadosRecebimentoColacao(d){
 const periodo=periodoColacao(d.periodo);if(!periodo)throw new Error('PERIODO_COLACAO_INVALIDO');
 const janela={id:d.janela_id,versao:d.janela_versao,abertura:d.abertura,encerramento:d.encerramento};normalizarJanela(janela);
 return {periodo,versao:d.versao,recebimento:{versao:d.versao_servico,ativo:d.ativo,janela}};
}
export function previaRecebimentoColacao(d,agora){
 if(!d.ativo)return 'Recebimento desativado. Os pedidos existentes continuam disponíveis.';
 try{const j=normalizarJanela(d);return j.abre_em<=agora&&agora<=j.fecha_em?'Recebimento aberto neste momento, dentro do prazo programado.':agora<j.abre_em?'O recebimento abrirá na data programada.':'O prazo programado já terminou.';}catch{return 'Informe a abertura e o encerramento do recebimento.';}
}
export function renderRecebimentoColacao(c,d,{busy=false,incerto=false,ensaio=false,agora}={}){
 const readonly=!c.editar_recebimento,locked=readonly||busy||incerto,dt=v=>v?new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'';
 return `<section class="panel"><header class="formularios-heading"><div><h2>Pedido de Colação de Grau</h2><p>Configure o prazo de inscrição e o semestre da colação.</p></div><button class="btn btn-secondary" type="button" data-formulario="voltar" ${busy||incerto?'disabled':''}>Voltar aos formulários</button></header>
 ${ensaio?'<p class="notice notice-info">O envio continua em ensaio exclusivo da administração. Configurar o prazo não libera pedidos acadêmicos.</p>':''}${readonly?'<p class="notice notice-info">Esta configuração requer acesso de edição a Formulários e períodos e a Colação e Diplomas.</p>':''}
 <form id="formulario-periodos" novalidate><fieldset class="formularios-fields" ${locked?'disabled':''}><legend class="visually-hidden">Recebimento da Colação de Grau</legend>
 <label class="formularios-check"><input type="checkbox" name="ativo" ${d.ativo?'checked':''}> Recebimento habilitado</label>
 <label class="field"><span>Semestre da colação de grau</span><input name="periodo" type="text" value="${esc(d.periodo)}" placeholder="2026/2" inputmode="text" maxlength="6" required></label>
 <p>Este semestre identifica a colação e define automaticamente o ano de conclusão das habilitações. O aluno não precisa informar esse ano.</p>
 <div class="field-grid"><label class="field"><span>Abertura</span><input name="abertura" type="datetime-local" value="${esc(d.abertura)}" required></label><label class="field"><span>Encerramento</span><input name="encerramento" type="datetime-local" value="${esc(d.encerramento)}" required></label></div>
 <p>O prazo é único e pode atravessar semestres e anos, como dezembro a janeiro. As datas seguem o horário de Brasília; o encerramento inclui o minuto informado.</p>
 <p class="notice notice-info" data-formulario-previa aria-live="polite">${esc(previaRecebimentoColacao(d,agora))}</p>
 ${readonly?'':'<button class="btn btn-primary" type="submit">Salvar configuração</button>'}</fieldset></form>
 ${incerto?'<p class="notice notice-warning">A resposta não foi confirmada. Confira a mesma gravação antes de continuar.</p><button class="btn btn-secondary" type="button" data-formulario="repetir">Confirmar a mesma gravação</button>':''}</section>
 <section class="panel"><h2>Últimas alterações</h2>${c.historico?.length?`<ol class="formularios-history">${c.historico.map(h=>`<li><strong>Colação ${esc(rotuloColacao(h.periodo))}${h.ativo===null?'':h.ativo?' · habilitada':' · desativada'}</strong><span>${esc(dt(h.ocorrido_em))} · ${esc(h.responsavel??'Responsável não registrado')}</span>${h.abre_em?`<small>${esc(dt(h.abre_em))} a ${esc(dt(h.fecha_em))}</small>`:''}</li>`).join('')}</ol>`:'<p>Ainda não há alterações registradas.</p>'}</section>`;
}
