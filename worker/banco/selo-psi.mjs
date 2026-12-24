// Selo do psi nos cards (pedido de 23/12/2026): quem a equipe marcou como
// apto a colar grau na Formação de Psicólogo(a), ou já colou, leva o selo em
// qualquer lista da equipe. Fonte única: a conferência em Diplomas. Ensaio e
// processo cancelado não contam. `pessoa` é uma expressão SQL com o id.
// Os conjuntos não dependem da linha, então o banco os monta uma vez só.
const PSICOLOGO=condicao=>`(SELECT dp.pessoa_id FROM dip_processos dp JOIN dip_habilitacoes dh ON dh.processo_id=dp.id JOIN ins_habilitacoes di ON di.id=dh.habilitacao_id
 WHERE dp.cancelado_em IS NULL AND dp.ensaio=0 AND dh.ativa=1 AND dh.situacao_declarada='CONCLUIDA' AND di.codigo_jupiter='0000' AND ${condicao})`;
export const seloPsiSql=pessoa=>`CASE WHEN ${pessoa} IN ${PSICOLOGO('dh.colacao_realizada=1')} THEN 'ENCERRADO' WHEN ${pessoa} IN ${PSICOLOGO("dh.cumpre_requisitos='APTO'")} THEN 'APTO' END`;
