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

// Anexos (DOC-R10), opcionais e sempre juntos: o endereço /exec do Web App
// do adaptador (o mesmo projeto, implantado como app da Web) e o ID da
// pasta dos alunos no Drive do GRADIP.
const OPCIONAIS=['teste_para','envio_direto_url','pasta_alunos_drive_id'];
const WEBAPP=/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,120}\/exec$/;
const PASTA=/^[A-Za-z0-9_-]{10,200}$/;
export function validarEnvios(e,{clientePortais}={}){
 if(!e||typeof e!=='object'||Array.isArray(e))fail('ENVIOS_INVALIDOS');
 const chaves=Object.keys(e).filter(k=>!OPCIONAIS.includes(k)).sort().join(',');if(chaves!=='adaptador_audiencia,conta_execucao,responder_para')fail('ENVIOS_CHAVES_DIVERGENTES');
 const vazio=v=>v===undefined||v===null||v==='';
 if(vazio(e.envio_direto_url)!==vazio(e.pasta_alunos_drive_id))fail('ENVIOS_ANEXOS_INCOMPLETOS');
 const anexos=vazio(e.envio_direto_url)?null:{envio_direto_url:String(e.envio_direto_url).trim(),pasta_alunos_drive_id:String(e.pasta_alunos_drive_id).trim()};
 if(anexos&&!WEBAPP.test(anexos.envio_direto_url))fail('ENVIOS_WEBAPP_INVALIDO');
 if(anexos&&!PASTA.test(anexos.pasta_alunos_drive_id))fail('ENVIOS_PASTA_ALUNOS_INVALIDA');
 const teste=e.teste_para===undefined||e.teste_para===null||e.teste_para===''?null:String(e.teste_para).trim().toLowerCase();if(teste!==null&&!EMAIL.test(teste))fail('ENVIOS_TESTE_PARA_INVALIDO');
 const aud=String(e.adaptador_audiencia).trim(),conta=String(e.conta_execucao).trim().toLowerCase(),responder=String(e.responder_para).trim().toLowerCase();
 if(!AUD.test(aud))fail('ENVIOS_AUDIENCIA_INVALIDA');
 // O público do adaptador e o do login dos portais são clientes diferentes (P3-NB-03).
 if(clientePortais&&aud===clientePortais)fail('ENVIOS_AUDIENCIA_IGUAL_AO_LOGIN');
 if(!EMAIL.test(conta)||!conta.endsWith('@usp.br'))fail('ENVIOS_CONTA_INVALIDA');
 if(!EMAIL.test(responder))fail('ENVIOS_RESPONDER_PARA_INVALIDO');
 // S-15: o adaptador de produção só aceita Reply-To da USP; recusar aqui evita publicar uma configuração que faria todo aviso falhar.
 if(!/@([a-z0-9-]+\.)*usp\.br$/.test(responder))fail('ENVIOS_RESPONDER_PARA_FORA_DA_USP');
 return {adaptador_audiencia:aud,conta_execucao:conta,responder_para:responder,teste_para:teste,...(anexos?{anexos}:{})};
}
export function lerEnvios(privada,opcoes){const p=join(privada,ARQUIVO_ENVIOS);if(!existsSync(p))return null;return validarEnvios(JSON.parse(readFileSync(p,'utf8').replace(/^﻿/,'')),opcoes);}

// Só o Worker da equipe recebe o adaptador e manda avisos; com os anexos,
// ele também aceita o bilhete (ENVIO_DIRETO) e o do aluno mostra o envio.
export const varsEnvios=e=>e?{ADAPTADOR_AUDIENCIAS:e.adaptador_audiencia,RESPONDER_PARA_GRADUACAO:e.responder_para,...(e.anexos?{ENVIO_DIRETO:'1',ENVIO_DIRETO_URL:e.anexos.envio_direto_url}:{})}:{};
export const varsAnexosAluno=e=>e?.anexos?{ENVIO_DIRETO_URL:e.anexos.envio_direto_url}:{};

// A pasta dos alunos (RAIZ_ALUNOS), uma por ambiente. Entra uma vez; trocar
// por outra exige decisão (as pastas dos alunos ficam dentro dela), então
// uma pasta já registrada com outro ID para a publicação.
export function sqlPastaAlunos(e,{id}){
 if(!e?.anexos)return [];
 const now="strftime('%Y-%m-%dT%H:%M:%fZ','now')",drive=q(e.anexos.pasta_alunos_drive_id);
 return [`INSERT INTO doc_pastas(id,finalidade,nome,drive_pasta_id,estado,criada_em) SELECT ${q(id)},'RAIZ_ALUNOS','Pasta dos alunos',${drive},'NO_DRIVE',${now} WHERE NOT EXISTS(SELECT 1 FROM doc_pastas WHERE finalidade='RAIZ_ALUNOS')`];
}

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

// Mensagem de teste opcional (teste_para): uma só por endereço e conta, para
// conferir o adaptador antes da virada, já que o ensaio do TT não manda e-mail.
export function sqlMensagemTeste(e,{tarefa,mensagem}){
 if(!e?.teste_para)return [];
 const now="strftime('%Y-%m-%dT%H:%M:%fZ','now')",t=q(tarefa),m=q(mensagem);
 const corpo=q('Olá.\n\nEsta é uma mensagem de teste do envio de e-mails do portal GRADIP, enviada pela conta '+e.conta_execucao+'.\nSe ela chegou, o adaptador está funcionando.\n\nServiço de Graduação\nInstituto de Psicologia da USP');
 return [
  `INSERT INTO int_tarefas(id,tipo_codigo,modulo_codigo,entidade_tabela,entidade_id,chave_deduplicacao,estado,disponivel_em,criada_em) SELECT ${t},'GMAIL.MENSAGEM.ENVIAR','int','int_mensagens',${m},'mensagem-'||${m},'PENDENTE',${now},${now} WHERE NOT EXISTS(SELECT 1 FROM int_tarefas WHERE id=${t})`,
  `INSERT INTO int_mensagens(id,modulo_codigo,finalidade,estado,assunto,corpo_texto,responder_para,tarefa_id,criada_em) SELECT ${m},'int','INT.TESTE_DE_ENVIO','PRONTA','Teste do envio de e-mails do portal GRADIP',${corpo},${q(e.responder_para)},${t},${now} WHERE NOT EXISTS(SELECT 1 FROM int_mensagens WHERE id=${m})`,
  `INSERT INTO int_mensagem_destinatarios(mensagem_id,endereco,papel,pessoa_id) SELECT ${m},${q(e.teste_para)},'PARA',NULL WHERE NOT EXISTS(SELECT 1 FROM int_mensagem_destinatarios WHERE mensagem_id=${m})`,
 ];
}
