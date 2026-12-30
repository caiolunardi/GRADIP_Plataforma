// Arquivos dos chamados (Chamados, etapa 2; CHA-R03, CHA-R08; seção 8).
// O registro do documento é do módulo doc; aqui fica a ligação à mensagem
// pública e a pasta do chamado, que não é a pasta do aluno. O documento de um
// chamado não leva pessoa: quem o alcança é quem alcança o chamado. Este
// arquivo não importa doc.mjs, que é quem o usa.
import {INSTANTE,MARCA,ATOR} from '../../unidade.mjs';
import {CONTAS_DA_PESSOA} from '../../pessoas-regras.mjs';

// O chamado de um documento. doc: SQL do documento.
export const CHAMADO_DO_DOCUMENTO=doc=>`(SELECT mg.chamado_id FROM cha_mensagem_documentos AS md JOIN cha_mensagens AS mg ON mg.id=md.mensagem_id WHERE md.documento_id=${doc})`;
export const PASTA_DO_CHAMADO=doc=>`(SELECT pt.pasta_id FROM cha_pastas AS pt WHERE pt.chamado_id=${CHAMADO_DO_DOCUMENTO(doc)})`;
export const NOME_DA_PASTA=c=>`${c}.protocolo||' · '||substr(${c}.id,1,8)`;
export const guardarPasta=({pasta,doc,condicao})=>`INSERT INTO cha_pastas(chamado_id,pasta_id) SELECT ${CHAMADO_DO_DOCUMENTO(doc)},${pasta} WHERE ${condicao} AND ${MARCA}`;
// Quem mandou, pela mesma conta ou por outra da mesma pessoa, numa mensagem
// que é dela. É quem pode enviar de novo e abrir.
export const DO_SOLICITANTE=(doc,{conta='$conta',pessoa=ATOR}={})=>`EXISTS(SELECT 1 FROM cha_mensagem_documentos AS md JOIN cha_mensagens AS mg ON mg.id=md.mensagem_id JOIN cha_chamados AS cq ON cq.id=mg.chamado_id WHERE md.documento_id=${doc} AND ((cq.solicitante_pessoa_id IS NOT NULL AND cq.solicitante_pessoa_id=${pessoa}) OR cq.identidade_id IN ${CONTAS_DA_PESSOA.replaceAll('$conta',conta)}))`;
export const ENVIADO_POR_ELE=doc=>`${DO_SOLICITANTE(doc)} AND EXISTS(SELECT 1 FROM cha_mensagem_documentos AS mv JOIN cha_mensagens AS gv ON gv.id=mv.mensagem_id WHERE mv.documento_id=${doc} AND gv.autor_tipo='SOLICITANTE')`;
// Do solicitante, todo arquivo é dele: não há o que classificar (seção 8.2).
export const ligarArquivos=(anexos,{natureza='PESSOAL'}={})=>anexos.map((_,i)=>`INSERT INTO cha_mensagem_documentos(documento_id,mensagem_id,natureza) SELECT $anexo${i},$mensagem,'${natureza}' WHERE ${MARCA}`);
// Os arquivos de uma mensagem, para a tela. O identificador do Drive nunca vai.
export const arquivosDaMensagem=m=>`json((SELECT json_group_array(json(x.o)) FROM (SELECT json_object('id',d.id,'nome',d.nome_arquivo,'formato',d.formato,'tamanho',d.tamanho_bytes,'sha256',d.sha256,'estado',d.estado,'enviado_em',d.recebido_em,'natureza',md.natureza,'reenviar',CASE WHEN d.estado='AGUARDANDO_TRANSFERENCIA' AND ${INSTANTE}<strftime('%Y-%m-%dT%H:%M:%fZ',d.recebido_em,'+24 hours') THEN 1 ELSE 0 END) AS o FROM cha_mensagem_documentos AS md JOIN doc_documentos AS d ON d.id=md.documento_id WHERE md.mensagem_id=${m} ORDER BY d.recebido_em,d.nome_arquivo,d.id) AS x))`;
