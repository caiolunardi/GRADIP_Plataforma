// Massa da observação do alcance, posta direto na tabela: serve à leitura, não
// à medição (essa é de alcance_observacao.test.mjs). Usada no banco e no
// navegador. Só combinações que a medição de verdade produz.
import {ALCANCE} from '../../../worker/banco/alcance-declaracoes.mjs';
export const DECISOES=['RECUSARIA','SEM_DADOS','FILTRARIA','JA_NEGADO','PERMITIRIA'];
// Grupos permitidos distintos: operação de pedido ou de lista, papel com o motivo dele e a resposta de hoje.
export const PERMITIDOS=[...ALCANCE].filter(([,d])=>['PEDIDO','CONJUNTO'].includes(d.tipo)).flatMap(([operacao,d])=>[['TITULAR','CHEFIA'],['SUBSTITUTA','CHEFIA'],['MESTRE','MESTRE'],['SERVIDOR','DESTINO_PREVISTO']].flatMap(([papel,motivo])=>['SUCESSO','CONFLITO'].map(resposta=>({operacao,servico:d.servicos[0]??'-',decisao:'PERMITIRIA',motivo,papel,resposta}))));
export const RECUSA={operacao:'TRT.PEDIDO.CONCLUIR',servico:'TRT',decisao:'RECUSARIA',motivo:'DESTINO_DE_OUTRA_PESSOA',papel:'SERVIDOR',resposta:'SUCESSO'};
export const semear=(db,linhas,{dia,instante})=>db.prepare("INSERT INTO ate_observacoes(dia,operacao_codigo,servico_codigo,decisao,motivo,papel,resposta_atual,quantidade,primeira_em,ultima_em,ultima_execucao_id) SELECT json_extract(value,'$.dia'),json_extract(value,'$.operacao'),json_extract(value,'$.servico'),json_extract(value,'$.decisao'),json_extract(value,'$.motivo'),json_extract(value,'$.papel'),json_extract(value,'$.resposta'),json_extract(value,'$.quantidade'),?2,?2,?3 FROM json_each(?1)").bind(JSON.stringify(linhas.map(l=>({dia,quantidade:1,...l}))),instante,crypto.randomUUID()).run();
