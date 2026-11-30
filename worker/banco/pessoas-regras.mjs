// Regras comuns: vínculo/cargo descrevem a pessoa; só atribuição dá acesso.
export const EQUIPE_SQL="EXISTS(SELECT 1 FROM ace_sessoes WHERE id=$sessao AND portal='EQUIPE')";
export const colaborador=p=>`EXISTS(SELECT 1 FROM pes_vinculos WHERE pessoa_id=${p} AND tipo_codigo IN ('SERVIDOR','DOCENTE') AND encerrado_em IS NULL)`;
export const mestre=p=>`EXISTS(SELECT 1 FROM ace_mestres WHERE pessoa_id=${p})`;
export const MESTRE_ATOR="EXISTS(SELECT 1 FROM ace_mestres AS m JOIN ace_identidades AS i ON i.id=$conta WHERE m.pessoa_id=i.pessoa_id AND m.identidade_id=i.id)";
export const ESCOPO_UNIDADE=`(SELECT CASE WHEN perfil_codigo='PORTAL_GERENCIADO' THEN escopo_unidade_id ELSE coalesce(escopo_unidade_id,unidade_id) END FROM ace_atribuicoes WHERE id=$atribuicao)`;
export const noSetor=p=>`(${ESCOPO_UNIDADE} IS NULL OR EXISTS(SELECT 1 FROM pes_vinculos WHERE pessoa_id=${p} AND unidade_id=${ESCOPO_UNIDADE} AND encerrado_em IS NULL))`;
export const emailUsp=p=>`CASE WHEN EXISTS(SELECT 1 FROM pes_contatos WHERE pessoa_id=${p}) THEN (SELECT email_usp FROM pes_contatos WHERE pessoa_id=${p}) ELSE (SELECT endereco FROM pes_emails WHERE pessoa_id=${p} AND tipo='INSTITUCIONAL' ORDER BY principal DESC,registrado_em DESC,endereco LIMIT 1) END`;
export const emailAlternativo=p=>`CASE WHEN EXISTS(SELECT 1 FROM pes_contatos WHERE pessoa_id=${p}) THEN (SELECT email_alternativo FROM pes_contatos WHERE pessoa_id=${p}) ELSE (SELECT endereco FROM pes_emails WHERE pessoa_id=${p} AND tipo='OUTRO' ORDER BY registrado_em DESC,endereco LIMIT 1) END`;
// Endereço atual e pertencente à pessoa: referências históricas não dão login.
export const pessoaDoEmailAtual=email=>`(SELECT p.id FROM pes_emails AS e JOIN pes_pessoas AS p ON p.id=e.pessoa_id WHERE e.endereco=${email} AND p.incorporada_por_id IS NULL AND p.arquivada_em IS NULL AND ((${emailUsp('p.id')})=${email} OR (${emailAlternativo('p.id')})=${email}))`;
// Contas de login da mesma pessoa (USP, alternativo, anteriores). Os pedidos
// são da pessoa: qualquer login dela vê os mesmos. Conta sem pessoa (setor)
// continua vendo só os próprios.
export const CONTAS_DA_PESSOA="(SELECT o.id FROM ace_identidades AS c JOIN ace_identidades AS o ON o.pessoa_id=c.pessoa_id WHERE c.id=$conta UNION SELECT $conta)";
export const portalEquipe=['portal_equipe','PORTAL_DIVERGENTE',EQUIPE_SQL];
