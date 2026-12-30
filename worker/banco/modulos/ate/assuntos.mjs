// O lado de `ate` de um assunto de chamado (Chamados, etapa 2; projeto, 3.1):
// cada assunto é um serviço das filas. Só este arquivo grava ate_servicos; quem
// decide o que gravar é modulos/cha/configuracao.mjs.
import {INSTANTE,MARCA,ATOR} from '../../unidade.mjs';
import {alteracao} from '../aud.mjs';
import {UUID_SQL} from '../int.mjs';
import {emVigor,impedimentoDoCargo} from '../../ate-regras.mjs';

export const MENU_DOS_CHAMADOS='gerenciador-chamados';
export const E_ASSUNTO=s=>`${s}.codigo GLOB 'CHA.*'`;
// O setor de um assunto mesmo com a chave desligada, quando a visão dos
// serviços ainda não o mostra. s: linha de ate_servicos.
export const setorDoAssunto=s=>`coalesce((SELECT sa.unidade_id FROM ate_servico_setores AS sa WHERE sa.servico_codigo=${s}.codigo AND sa.fim_em IS NULL),(SELECT ua.id FROM ins_unidades AS ua WHERE ua.ambito='IPUSP' AND ua.sigla=${s}.setor_inicial_sigla AND ua.encerrada_em IS NULL))`;
export const comChefia=u=>`EXISTS(SELECT 1 FROM ate_chefias AS cc WHERE cc.unidade_id=${u} AND ${emVigor('cc',INSTANTE)} AND ${impedimentoDoCargo('cc',INSTANTE)} IS NULL)`;
// Alguém distribui, ou a fila daquele assunto está aberta à equipe.
export const assuntoPronto=s=>`(${setorDoAssunto(s)} IS NOT NULL AND (${comChefia(setorDoAssunto(s))} OR EXISTS(SELECT 1 FROM ate_destinos AS da WHERE da.unidade_id=${setorDoAssunto(s)} AND da.servico_codigo=${s}.codigo AND da.fim_em IS NULL AND da.modo_codigo='EQUIPE_DO_SETOR')))`;

// "Outro assunto, ou não sei" fica sempre no fim da lista.
const ULTIMO=99;
export const criarServico=({codigo='$codigo',nome='$nome',setor='$setor'}={})=>[
 `INSERT INTO ate_servicos(codigo,nome,menu_id,lado,segue_calendario,setor_inicial_sigla,ordem,ativo) SELECT ${codigo},${nome},'${MENU_DOS_CHAMADOS}',NULL,0,NULL,min(${ULTIMO-1},coalesce((SELECT max(so.ordem) FROM ate_servicos AS so WHERE ${E_ASSUNTO('so')} AND so.ordem<${ULTIMO}),19)+1),1 WHERE ${MARCA}`,
 `INSERT INTO ate_servico_setores(id,servico_codigo,unidade_id,versao,inicio_em,definido_por_pessoa_id) SELECT ${UUID_SQL},${codigo},${setor},1,${INSTANTE},${ATOR} WHERE ${MARCA}`,
 alteracao({tabela:'ate_servicos',registro:codigo,campo:'nome',operacao:'INCLUSAO',novo:nome}),
];
export const renomearServico=({codigo='$codigo',nome='$nome'}={})=>[
 alteracao({tabela:'ate_servicos',registro:'codigo',campo:'nome',anterior:'nome',novo:nome,de:'ate_servicos',condicao:`codigo=${codigo} AND nome<>${nome}`}),
 `UPDATE ate_servicos SET nome=${nome} WHERE codigo=${codigo} AND nome<>${nome} AND ${MARCA}`,
];
// Os assuntos entram nas filas quando a chave sai de DESLIGADA, e saem quando
// volta. Um assunto fora de uso continua serviço: os pedidos que o têm seguem.
export const ligarAssuntos=ativo=>[`UPDATE ate_servicos SET ativo=${ativo} WHERE codigo GLOB 'CHA.*' AND ativo<>${ativo} AND ${MARCA}`];
