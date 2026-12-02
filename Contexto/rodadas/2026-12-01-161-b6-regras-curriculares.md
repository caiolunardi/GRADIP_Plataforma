# Rodada 161 — B6: Regras curriculares e contagem de créditos

**Executor:** Claude. **Pedido:** seguir com o B6 depois do deploy do B4/B5. **Orientações do responsável (01/12/2026):** as regras vêm da planilha REGRAS_CURRICULARES; a equipe precisa poder alterá-las (currículos novos, currículos vigentes que mudam, novas versões); as mesmas regras servem à contagem de créditos do aluno, à colação de grau (B7) e à emissão de diplomas.

## O que mudou

1. **Migration 0058 (`docs/banco/ddl/proposta/11_rc.sql`).** Cria o módulo `rc`: campos do histórico (`rc_campos_parser`, com os 15 campos do leitor do legado, como `creditosPorTipo.eletivas.aula` e `cargaHorariaEstagio`), conjuntos de regras por habilitação e currículo (`rc_conjuntos`, com origem PLANILHA/PORTAL, cópia de origem, revisão e concorrência), requisitos numéricos, grupos (uma entre várias, quantidade mínima, créditos mínimos), disciplinas da regra e o histórico das correções (`rc_revisoes`, com o conjunto antes e depois). Um ATIVO por habilitação e currículo; currículos diferentes convivem. Seis operações (`RC.CONJUNTOS.CONSULTAR`, `RC.CONTAGEM.CONSULTAR`, `RC.CONJUNTO.SALVAR`, `.COPIAR`, `.ATIVAR`, `.INATIVAR`), perfis LEITOR e ADMINISTRADOR e o perfil gerenciado pelo portal. Só acrescenta; `-AtualizarPortais` a aplica.
2. **Regras.** RC-R08 a RC-R12: rascunho salvo incompleto, ativação só sem pendências (inativa o ativo anterior do mesmo currículo no mesmo batch), correção do ativo com motivo e histórico, cópia como nova versão ou para outro currículo, descarte do rascunho e carga da planilha sem sobrescrever.
3. **Gerenciador** (Planejamento acadêmico → Regras curriculares). Lista por habilitação; ficha com dados gerais, requisitos (campo do histórico, nome para o aluno, comparação, valor, unidade), grupos e disciplinas (nome pelo catálogo do B3 ou informado), lista de pendências para ativar, revisões e ações: salvar rascunho, ativar, corrigir com motivo, criar nova versão, copiar para outro currículo, descartar ou inativar (com confirmação). A mesma gravação pode ser confirmada depois de falha de transporte.
4. **Contagem de créditos do aluno** (Formação e conclusão → Contagem de créditos). O aluno marca as habilitações, escolhe o currículo quando há mais de um, informa os números do resumo escolar e as disciplinas cumpridas e vê o que falta. A conta é a do painel anterior (`PainelContagemMotor`): excedente de eletivas completa livres só quando o conjunto diz Sim; sem resposta, aviso para confirmar com o Serviço de Graduação. **Feita no navegador:** nada do que o aluno digita é enviado ou gravado. Só conjuntos ATIVOS, sem a observação interna.
5. **Operador `-Regras <planilha.xlsx> [-Plano]`.** Lê CURRICULOS, REQUISITOS_NUMERICOS, DISCIPLINAS, GRUPOS_REGRAS e DICIONARIO. Cada `ruleset_id` vira um conjunto com o mesmo id; curso + habilitação levam à habilitação cadastrada; `estrutura_curricular` precisa ser o currículo de 12 dígitos já carregado pelo `-Disciplinas`; o campo do histórico vem da linha, do `campo_parser=` do DICIONARIO ou do critério do legado (OBRIGATORIAS_AULA, ELETIVAS_AULA, LIVRES_AULA, ESTAGIO, AAC, EXT); operador GTE etc. vira símbolo; `campo_soma` vazio ou de aula soma créditos-aula. Conjunto com qualquer problema fica inteiro de fora, com o motivo no plano; ATIVO incompleto entra como RASCUNHO, com as pendências; linhas com ativo = NAO não entram. Conjunto que já está na base não é tocado. Backup antes, conferência depois, nenhum e-mail.
6. **Login.** As duas telas mostram o botão do Google quando a pessoa ainda não entrou, como os formulários.

## Testes locais

Frontend 166/166 (novo `regras-curriculares.test.mjs`), banco 268/268 (novo `p4_rc.test.mjs`; o único ajuste nos existentes foi a lista de migrations da transição 0042), laboratório 40/40 sem navegador (novo `regras.test.mjs`) e jornada no Chromium (`regras.browser.test.mjs`: a equipe cria, salva e ativa; o aluno simula e nenhuma requisição é feita no cálculo; sem rolagem lateral em 320 px). `migracoes.mjs conferir` e `ddl.mjs conferir` sem pendências.

## Ajuste depois do merge

O plano com a planilha real ("Regras Curriculares — Colação de Grau — IPUSP", 3 conjuntos) recusou os três por `ESTRUTURA_CURRICULAR_NAO_E_CODIGO_DE_12_DIGITOS`: a coluna traz o texto do Júpiter (`47012 - 100 (Psicologia - Bacharelado) - 01/01/2022`). O operador passou a aceitar esse texto quando curso e habilitação conferem e a habilitação tem um único currículo no catálogo, mostrando a ligação no plano.

## Falta

- Revisão e merge do PR (responsável).
- No PC de casa: `-AtualizarPortais` (aplica a 0058), `-Regras <REGRAS_CURRICULARES.xlsx> -Plano`, conferir o plano, a carga sem `-Plano` e a publicação.
- Conferir na tela, com a equipe, cada conjunto carregado e ativar os que entraram como rascunho.
- B7 (colação e diplomas) passa a ler os conjuntos ATIVOS na análise do histórico.
