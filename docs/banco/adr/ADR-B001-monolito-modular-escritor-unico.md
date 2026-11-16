# ADR-B001 — Monólito modular, um Worker como único escritor e um banco por ambiente

| Campo | Conteúdo |
|---|---|
| Data e estado | 12/11/2026; APROVADO (16/11/2026, pelo responsável, decisão D-039 do repositório) |

## 1. Contexto

No legado, cada sistema Apps Script lê e grava planilhas, muitas vezes por posição de coluna, e um sistema conversa com outro pela planilha do outro ([INVENTARIO_LEGADO.md](../INVENTARIO_LEGADO.md), seção 4). Não há transação entre planilhas, e por isso a colação legada e a inclusão no Gerenciador de Diplomas gravavam em etapas sem desfazer. O segundo parecer (11/11/2026) recomendou um Worker da Cloudflare como único escritor de um banco D1 e o Apps Script como adaptador do Google. O mandato pede integridade relacional entre domínios e um banco permanentemente extensível; não pede um banco por domínio.

## 2. Problema

Como organizar código e dados para que os módulos evoluam separados e, ao mesmo tempo, uma pessoa, um pedido, uma disciplina e um processo de diploma continuem ligados por chave, com alterações atômicas que atravessam módulos (por exemplo, o encaminhamento da colação ao processo de diploma).

## 3. Alternativas avaliadas

| Alternativa | Avaliação |
|---|---|
| A. Um banco D1 por módulo, cada um com o seu serviço | perde a chave estrangeira entre módulos (pessoa, disciplina, habilitação) e a atomicidade entre eles, porque o D1 não tem transação entre bancos; o encaminhamento da colação voltaria a ser gravação em etapas |
| B. Monólito modular: um código de API organizado por módulo, um banco por ambiente, o Worker como único escritor | chave estrangeira e batch atômico entre módulos; separação lógica por prefixo, dono, contrato e ferramenta |
| C. B, mas com o Apps Script gravando também no banco, pela API HTTP do D1 | duas portas de escrita: autorização, auditoria e idempotência teriam de ser repetidas no Apps Script, e um token com poder de escrita no banco ficaria guardado no Google |
| D. Navegador falando direto com o banco | exigiria expor credencial do banco; descartada sem avaliação adicional |

## 4. Decisão

Alternativa B. Um Worker é o único escritor do D1; toda alteração é uma operação do catálogo `ace_operacoes`, autorizada no servidor e auditada no mesmo batch. Há um banco por ambiente (local, homologação, produção e, se a DP-18 for aprovada, o banco do ensaio da migração). Os módulos são separados por prefixo de tabela, módulo dono, contrato e as regras R1 a R4 da [ARQUITETURA.md](../ARQUITETURA.md), seção 4, conferidas pela ferramenta.

## 5. Justificativa

- A proposta tem 205 chaves estrangeiras, muitas entre módulos ([contratos/README.md](../contratos/README.md), seção 6.1); a mais referenciada, `pes_pessoas (id)`, é usada por onze módulos. Separar os bancos transformaria essas chaves em texto, que é o problema do legado (princípio P3).
- Um batch num banco só pode compor instruções de vários módulos donos (princípio P4), o que dá atomicidade sem distribuir o sistema ([INTEGRIDADE_E_CONCORRENCIA.md](../INTEGRIDADE_E_CONCORRENCIA.md), seção 8).
- Um escritor só concentra autorização (ACE-R05), auditoria (AUD-R01) e idempotência num lugar, com teste.

## 6. Consequências

- Um repositório de acesso a dados por módulo; a operação de um módulo que precisa gravar em outro chama o repositório do dono.
- Todos os módulos dividem os limites do banco: tamanho, linhas lidas e escritas por dia (RI-04).
- A restauração pelo Time Travel volta o banco inteiro, de todos os módulos (RI-09); erro de um módulo se corrige por operação compensatória auditada.
- O adaptador do Google não tem credencial do banco ([ADR-B006](ADR-B006-google-por-adaptador-e-fila.md)).

## 7. Riscos

- **Acoplamento por conveniência:** um módulo passar a ler tabelas internas de outro. Mitigação: regra R3, contratos e a conferência do SQL de cada repositório proposta para o pacote P2 ([contratos/README.md](../contratos/README.md), seção 4).
- **Cota compartilhada:** uma consulta ruim de um módulo pode esgotar a cota diária de todos. Mitigação: índices obrigatórios, planos de consulta conferidos, paginação por chave, medição (DP-16).

## 8. Data e estado de aprovação

Proposto em 12/11/2026, na rodada 1 da arquitetura de dados. Aprovado em 16/11/2026 pelo responsável, que aceitou a recomendação do confronto das três propostas depois da revisão independente (decisão D-039 do repositório).

## 9. Critérios para revisão

- Um módulo passar a exigir isolamento de dados por motivo legal ou institucional (jurisdição ou prazo de guarda diferentes, DP-11 e DP-17).
- As medições dos pacotes P1 e P2 mostrarem que um banco só não cabe no plano escolhido (DP-16).
- Equipes diferentes passarem a publicar módulos em ciclos independentes, com código separado.
