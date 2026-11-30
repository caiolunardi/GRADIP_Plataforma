// Configuração privada do envio de e-mails do portal real (B1): o público
// do token do adaptador Apps Script, a conta que envia e o "responder para"
// dos avisos. Fica em envios-privado.json, na pasta privada do operador,
// nunca no Git. Sem o arquivo, a publicação não muda nada no envio.
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {sqlValor as q} from './importacao.mjs';

const EMAIL=/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
const AUD=/^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/;
export const ARQUIVO_ENVIOS='envios-privado.json';
const fail=m=>{throw new Error(m);};

export function validarEnvios(e,{clientePortais}={}){
 if(!e||typeof e!=='object'||Array.isArray(e))fail('ENVIOS_INVALIDOS');
 const chaves=Object.keys(e).sort().join(',');if(chaves!=='adaptador_audiencia,conta_execucao,responder_para')fail('ENVIOS_CHAVES_DIVERGENTES');
 const aud=String(e.adaptador_audiencia).trim(),conta=String(e.conta_execucao).trim().toLowerCase(),responder=String(e.responder_para).trim().toLowerCase();
 if(!AUD.test(aud))fail('ENVIOS_AUDIENCIA_INVALIDA');
 // O público do adaptador e o do login dos portais são clientes diferentes (P3-NB-03).
 if(clientePortais&&aud===clientePortais)fail('ENVIOS_AUDIENCIA_IGUAL_AO_LOGIN');
 if(!EMAIL.test(conta)||!conta.endsWith('@usp.br'))fail('ENVIOS_CONTA_INVALIDA');
 if(!EMAIL.test(responder))fail('ENVIOS_RESPONDER_PARA_INVALIDO');
 return {adaptador_audiencia:aud,conta_execucao:conta,responder_para:responder};
}
export function lerEnvios(privada,opcoes){const p=join(privada,ARQUIVO_ENVIOS);if(!existsSync(p))return null;return validarEnvios(JSON.parse(readFileSync(p,'utf8').replace(/^﻿/,'')),opcoes);}

// Só o Worker da equipe recebe o adaptador e manda avisos.
export const varsEnvios=e=>e?{ADAPTADOR_AUDIENCIAS:e.adaptador_audiencia,RESPONDER_PARA_GRADUACAO:e.responder_para}:{};

// Equivale a INT.CLIENTE.SALVAR feito pelo mestre: evento de auditoria,
// alteração com o valor omitido (campos.mjs: OMITE_IDENTIFICACAO) e a conta
// de execução. Idempotente: com a mesma conta e o cliente ativo, não escreve.
export function sqlContaExecucao(e,{identidadeMestre,pessoaMestre,execucao}){
 const now="strftime('%Y-%m-%dT%H:%M:%fZ','now')",conta=q(e.conta_execucao),exec=q(execucao);
 const muda=`EXISTS(SELECT 1 FROM int_clientes WHERE codigo='ADAPTADOR_WORKSPACE' AND (conta_execucao IS NOT ${conta} OR ativo<>1))`;
 return [
  `INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,ator_identidade_id,ator_pessoa_id,canal,entidade_tabela,entidade_id,detalhe_json) SELECT ${exec},${now},'INT.CLIENTE.SALVAR','SUCESSO',${q(identidadeMestre)},${q(pessoaMestre)},'MANUTENCAO','int_clientes','ADAPTADOR_WORKSPACE','{"origem":"operador","ativo":true}' WHERE ${muda} AND NOT EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${exec})`,
  `INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_anterior,valor_novo,valor_omitido) SELECT (SELECT seq FROM aud_eventos WHERE execucao_id=${exec}),'int_clientes','ADAPTADOR_WORKSPACE','conta_execucao','ALTERACAO',NULL,NULL,1 WHERE EXISTS(SELECT 1 FROM int_clientes WHERE codigo='ADAPTADOR_WORKSPACE' AND conta_execucao IS NOT ${conta}) AND EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${exec})`,
  `UPDATE int_clientes SET conta_execucao=${conta},ativo=1 WHERE codigo='ADAPTADOR_WORKSPACE' AND (conta_execucao IS NOT ${conta} OR ativo<>1)`,
 ];
}
