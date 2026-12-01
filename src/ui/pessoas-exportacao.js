// Exportação da lista de pessoas (B3, PES-R09): CSV para planilha e página
// de impressão para salvar em PDF. Os dados vêm de PES.PESSOAS.EXPORTAR com
// os mesmos filtros da lista; nada é gravado no servidor além da auditoria.
import {esc} from './escape.js';

const TIPOS={ALUNO:'Aluno',SERVIDOR:'Servidor',DOCENTE:'Docente'};
const COLUNAS=[['nome','Nome'],['numero_usp','Número USP'],['email_usp','E-mail USP'],['vinculos','Vínculos'],['ingresso','Ingresso']];
const vinculos=v=>String(v??'').split(/,\s*/).filter(Boolean).map(t=>TIPOS[t]??t).join(', ');
const valor=(p,k)=>k==='vinculos'?vinculos(p.vinculos):String(p[k]??'');

// Lê o ano e o semestre de ingresso do formulário de busca. Devolve
// {dados} (campos só quando preenchidos) ou {erro}.
export function filtroIngresso(ano,semestre){
 const a=String(ano??'').trim(),s=String(semestre??'').trim();
 if(!a&&!s)return {dados:{}};
 if(!a)return {erro:'Informe o ano de ingresso para filtrar pelo semestre.'};
 if(!/^[0-9]{4}$/.test(a)||Number(a)<1900||Number(a)>2200)return {erro:'Informe o ano de ingresso com quatro dígitos.'};
 if(s&&!['1','2'].includes(s))return {erro:'Escolha o 1º ou o 2º semestre.'};
 return {dados:{ingresso_ano:Number(a),...(s?{ingresso_semestre:Number(s)}:{})}};
}

export function descricaoFiltros({termo='',tipo='',ingresso_ano=null,ingresso_semestre=null}={}){
 const partes=[];
 if(tipo)partes.push('vínculo '+(TIPOS[tipo]??tipo).toLowerCase());
 if(ingresso_ano)partes.push('ingresso em '+ingresso_ano+(ingresso_semestre?'/'+ingresso_semestre:''));
 if(termo.trim())partes.push(`busca "${termo.trim()}"`);
 return partes.length?'Filtros: '+partes.join(', ')+'.':'Sem filtros: todas as pessoas do cadastro.';
}

// CSV com ponto e vírgula e BOM, como o Excel em português abre. Células
// que começam com = + - @ ou tabulação recebem apóstrofo para não virarem
// fórmula na planilha.
export function csvPessoas(r){
 const celula=v=>{let t=String(v??'');if(/^[=+\-@\t\r]/.test(t))t="'"+t;return /[";\n\r]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;};
 const linhas=[COLUNAS.map(([,t])=>t),...(r?.pessoas??[]).map(p=>COLUNAS.map(([k])=>valor(p,k)))];
 return '﻿'+linhas.map(l=>l.map(celula).join(';')).join('\r\n')+'\r\n';
}

export function nomeArquivo(gerado_em,ext){
 const d=String(gerado_em??new Date().toISOString()).slice(0,10);
 return `pessoas-${d}.${ext}`;
}

export function paginaImpressao(r,filtros){
 const quando=r?.gerado_em?new Date(r.gerado_em).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'';
 return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Pessoas — GRADIP</title><style>
body{font:11pt system-ui,sans-serif;margin:1.5cm;color:#111}h1{font-size:15pt;margin:0 0 .2cm}p{margin:.1cm 0}table{border-collapse:collapse;width:100%;margin-top:.4cm}th,td{border:1px solid #999;padding:3px 5px;text-align:left;vertical-align:top}th{background:#eee}tr{page-break-inside:avoid}.mono{font-family:ui-monospace,monospace}@page{size:A4 landscape;margin:1cm}
</style></head><body><h1>Comunidade IPUSP — lista de pessoas</h1><p>Serviço de Graduação do Instituto de Psicologia da USP · GRADIP</p><p>${esc(descricaoFiltros(filtros))} ${r?.total??0} pessoa(s). Gerado em ${esc(quando)}.</p><p>Documento com dados pessoais: uso restrito ao serviço.</p>
<table><thead><tr>${COLUNAS.map(([,t])=>`<th scope="col">${esc(t)}</th>`).join('')}</tr></thead><tbody>${(r?.pessoas??[]).map(p=>`<tr>${COLUNAS.map(([k])=>`<td${k==='numero_usp'?' class="mono"':''}>${esc(valor(p,k))}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
}

export function baixarCsv(r,doc=globalThis.document){
 const url=URL.createObjectURL(new Blob([csvPessoas(r)],{type:'text/csv;charset=utf-8'}));
 const a=doc.createElement('a');a.href=url;a.download=nomeArquivo(r?.gerado_em,'csv');doc.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
