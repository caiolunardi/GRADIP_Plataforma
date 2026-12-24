// Peças comuns das telas de Colação e Diplomas: datas, campos e os nomes que
// a equipe lê no lugar dos códigos do banco.
import {esc} from './escape.js';
import {opcoes} from '../modules/b7-tela.js';
import {HABILITACOES_COLACAO} from '../../shared/colacao.mjs';
export const data=v=>v?new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}):'—';
export const dia=v=>/^\d{4}-\d{2}-\d{2}$/.test(v??'')?v.split('-').reverse().join('/'):'';
export const select=(name,label,itens,value)=>`<label class="field"><span>${esc(label)}</span><select name="${name}">${opcoes(itens,value)}</select></label>`;
export const area=(name,label,value='',max=1000,linhas=2)=>`<label class="field"><span>${esc(label)}</span><textarea name="${name}" rows="${linhas}" maxlength="${max}">${esc(value??'')}</textarea></label>`;
export const submit=t=>`<button class="btn btn-primary" type="submit">${esc(t)}</button>`;
// "20262" é o segundo semestre de 2026.
export const colacaoTexto=p=>/^\d{4}[12]$/.test(p??'')?`${p.slice(0,4)} — ${p.slice(4)}º semestre`:p??'';
export const nomeHabilitacao=h=>HABILITACOES_COLACAO.find(([c])=>c===h.codigo)?.[1]??h.nome??h.codigo;
export const habilitacoesTexto=l=>(l??[]).filter(h=>h.situacao==='CONCLUIDA').sort((a,b)=>String(a.codigo).localeCompare(String(b.codigo))).map(nomeHabilitacao).join(' + ')||'Habilitação não informada';
export const REQUISITOS={APTO:'Apto',NAO_APTO:'Não apto',CONFERIR:'A conferir'};
const DOCUMENTO={NO_DRIVE:['concluido','Recebido'],AGUARDANDO_TRANSFERENCIA:['atencao','Envio não concluído'],FALHA_TRANSFERENCIA:['indeferido','Falha no envio'],INDISPONIVEL:['indeferido','Arquivo não encontrado']};
export function seloDocumento(d){
 const gerando=d.origem==='GERADO'&&d.estado==='AGUARDANDO_TRANSFERENCIA'&&!['FALHA_DEFINITIVA','CANCELADA'].includes(d.transferencia);
 const [classe,texto]=gerando?['pendente','Na fila para gerar']:DOCUMENTO[d.estado]??['pendente',d.estado];
 return `<span class="ficha-selo ficha-selo-${classe}">${esc(texto)}</span>`;
}
const PEDIDO={AGUARDANDO_IDENTIFICACAO:['atencao','Conferir identificação'],RECEBIDO:['pendente','Recebido'],ENCAMINHADO:['concluido','Encaminhado'],BLOQUEADO:['indeferido','Parado: conferir'],REJEITADO_IDENTIFICACAO:['indeferido','Identificação rejeitada'],CANCELADO:['pendente','Cancelado'],CONCLUIDO:['concluido','Concluído']};
export const seloPedidoCol=p=>{const [classe,texto]=PEDIDO[p.estado]??['pendente',p.situacao??p.estado];return `<span class="ficha-selo ficha-selo-${classe}">${esc(texto)}</span>`;};
// Situação do aluno dentro da etapa em que ele está.
export function seloDoProcesso(p){
 const habs=p.habilitacoes.filter(h=>h.situacao==='CONCLUIDA'),todas=f=>habs.length>0&&habs.every(f);let r=['pendente','Pendente'];
 if(p.etapa==='HISTORICO_ESCOLAR'){if(habs.some(h=>h.cumpre_requisitos==='NAO_APTO'))r=['indeferido','Não apto'];else if(todas(h=>h.cumpre_requisitos==='APTO'))r=['concluido','Apto'];}
 if(p.etapa==='COLACAO_ENCERRAMENTO')r=todas(h=>h.colacao_realizada)?['concluido','Colou grau']:['pendente','Aguarda a colação'];
 if(p.etapa==='DIPLOMA')r=p.diploma_expedido?['concluido','Diploma emitido']:['pendente','Aguarda o diploma'];
 return `<span class="ficha-selo ficha-selo-${r[0]}">${r[1]}</span>`;
}
const FINALIDADE={COLACAO:'Convocação da colação',DIPLOMA:'Aviso do diploma',OUTRA:'Outro aviso'},ENVIO={ENVIADO:'Enviado',FALHA:'Falhou',CANCELADA:'Cancelado',PENDENTE:'Na fila',EM_EXECUCAO:'Enviando',FALHA_REPROCESSAVEL:'Na fila (nova tentativa)'};
export const comunicacaoTexto=x=>`${FINALIDADE[x.finalidade]??x.finalidade} — ${ENVIO[x.estado]??'Aguardando'} · ${data(x.registrada_em)}`;
const RESULTADO={ENCAMINHADO:'encaminhado para a etapa 1',CORRECAO_APLICADA:'correção aplicada à ficha',CORRECAO_RETIDA:'correção recebida, mas não aplicada',BLOQUEADO:'não encaminhado'};
export const MOTIVO_ENCAMINHAMENTO={PROCESSO_DA_PESSOA_JA_EXISTENTE:'Esta pessoa já está nesta colação. Confira a vinculação abaixo.',CONFERENCIA_INICIADA:'A correção chegou depois do início da conferência e não foi aplicada à ficha.',DIVERGENCIA_APONTADA:'O aluno apontou uma divergência. A correção não foi aplicada à ficha até a equipe conferir.'};
export const encaminhamentoTexto=e=>`Versão ${e.versao}: ${RESULTADO[e.resultado]??e.resultado} · ${data(e.ocorrido_em)}`;
// Em Diplomas o próprio processo basta (inclusive o de ensaio, que não marca a
// pessoa no resto do portal).
export function seloPsiDoProcesso(p){
 const h=(p.habilitacoes??[]).find(x=>x.codigo==='0000'&&x.situacao==='CONCLUIDA');
 return p.selo_psi??(h?.colacao_realizada?'ENCERRADO':h?.cumpre_requisitos==='APTO'?'APTO':null);
}
export const recolhido=(titulo,html,aberto=false)=>`<details class="dip-recolhido" ${aberto?'open':''}><summary>${esc(titulo)}</summary>${html}</details>`;
export const bloco=(titulo,html,extra='')=>`<section class="dip-bloco" ${extra}><h3>${esc(titulo)}</h3>${html}</section>`;
