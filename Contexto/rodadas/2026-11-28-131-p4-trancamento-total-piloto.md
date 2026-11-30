# Rodada 131 — primeiro formulário conectado: trancamento total

**Data:** 28/11/2026, America/Sao_Paulo. **Natureza:** implementação e autochecagem local. **Base:** produto do PR #27 em `68e120eab6dd33dd8c0b98de98ccf89d7db7bb3e`. **Autorização:** pedido do responsável para tornar o formulário utilizável, herdando D-039/D-015 e preservação do B5.

## Calibração e resultado

N2-C2 na interface, N3-C2 na sessão, autorização e persistência de dados pessoais/justificativa restrita. Um incremento funcional com testes direcionados, regressão do núcleo e jornada no navegador; sem novo framework de auditoria ou aprovação ritual do escopo já autorizado.

Implementados o recebimento do requerimento, proteção contra duplicação e perda de resposta, consulta própria e atendimento básico da equipe. A justificativa não aparece na outbox nem na trilha de alterações. Rascunhos ficam só em memória e são apagados ao trocar de conta. A versão aceita é a efetivamente exibida pelo build, conferida pelo servidor.

A 0047 cria o subtipo e seu catálogo; não cria contas/atribuições, não abre serviço e não habilita o módulo. A numeração anterior foi preservada. Gerador e dicionário acompanham a fonte anotada. Duas fixtures históricas de upgrade foram ajustadas para manter a prova exclusiva da 0046 e depois avançar ao catálogo de 15 migrations; nenhuma asserção de preservação/autorização foi removida. No export local, os objetos Git originais assinados do `2a904de` e as 13 migrations foram recuperados por SHA para a checagem histórica, sem substituições ou grafts.

## Provas e limites

Banco 192/192; frontend 92/92; comando agrupado do piloto 15/15. Chromium usa os portais reais, HTTP/cookie, Worker e D1/workerd locais; Google/JWKS e contas são fictícios. Oito combinações (aluno/equipe × 320/1280 × claro/escuro), zero violações axe detectadas no escopo e zero overflow global. Três builds Vite. [Resumo e hashes](../../docs/formularios/trancamento-total-validacao/RESUMO.json).

Tentativas intermediárias foram preservadas no workspace: ajuste do teste novo ao contrato existente 422/CONTEUDO_DIVERGENTE; fixtures históricas/histórico Git; importação CommonJS do Playwright; espera de estabilização da transição CSS e seleção determinística do pedido com justificativa. Não houve supressão de cenário ou skip para obter PASS.

Não é recibo Docker, login Google real, prova de entrega de e-mail, homologação integral do banco ou revisão independente. A P4 visual histórica e os critérios remotos P3 não foram reabertos/encerrados. Nenhuma operação no Google/D1 compartilhado, deploy, compra, acionador ou merge.

## Continuidade

Revisar este incremento e seguir o [roteiro de ativação](../../docs/formularios/TRANCAMENTO_TOTAL.md) depois do fecho B5, preservando a versão em ensaio até lá. Publicação e aceite do piloto possuem prova própria. H-39 e demais pendências mantêm os portões vigentes; este incremento só avança o desenvolvimento autorizado.
