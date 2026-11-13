# P3 — Validação no PC de casa ou do trabalho

**Antes de testar:** no checkout existente do GRADIP, estar sem alterações locais pendentes (git status). Não execute deploy da P3 antes de revisão do PR.

~~~powershell
git fetch origin
git switch feat/p3-paginas-ux-20261113
git pull --ff-only
npm install --package-lock=false
npm test
npm run build:aluno
npm run build:servidores
npm run build:laboratorio

# Teste um público por vez:
npm run dev:servidores
# Encerrar com Ctrl+C; depois:
npm run dev:aluno
~~~

| ID | Público e cenário | Aceitação observável |
|---|---|---|
| P3-01 | Servidores → Pessoas: buscar "ANA", "áNA", vínculo Docente | Só linhas compatíveis, contagem correta; zero itens exibe mensagem; outras telas não somem |
| P3-02 | Servidores → Gerenciador Habilitações: aba Pendentes e Concluídos, buscar nome/protocolo | Resultado e contador atualizados por aba; no empty falso ou linha DEMO-006 fabricada |
| P3-03 | Servidores → Gerenc. Trancamento: buscar inexistente | Mensagem clara; botão Atualizar segue demonstrativo |
| P3-04 | Servidores → Estrutura: natureza Obrigatória/Optativa e busca "psicologia" | Itens combinados, nenhum filtro de habilitação fictícia; Currículos mostra limitação, não atalho para ela mesma |
| P3-05 | Servidores → Painel: buscar "auditoria"/"diplomas"/inexistente | Apenas tiles compatíveis filtrados; Configurações e fluxo da Grade não ocultados |
| P3-06 | Servidores → Secretaria Dept.: buscar por docente/código e sem correspondência | Contador/estado vazio e pesquisa com acento operam sem alterar atividades |
| P3-07 | Grade Aluno/Servidores: períodos 2027/1 e 2026/2 | Chip no cabeçalho acompanha seleção e não afirma publicação oficial |
| P3-08 | Grade: Dia/Semestre/Visual, ampliar espaçamento de texto no browser | Agenda mostra nome/código/departamento sem ellipsis; modal contém dados completos |
| P3-09 | Grade: redimensionar desktop→mobile e voltar sem escolha manual; depois escolher "Mapa de calor" | Default adapta; escolha manual preservada ao redimensionar |
| P3-10 | URL inválida (ex.: #/servidor/nao-existe) | Retorno ao painel canônico do público, aviso visível sem ecoar URL arbitrária |
| P3-11 | Grade/Auditoria/Fluxo: percorrer h1/h2 | H1 da página + subtítulo h2 específico, sem cópia redundante |
| P3-12 | Abas, modais, formulário e DirtyGuard da P2 | Sem regressões; nenhum pedido real enviado |
| P3-13 | Tema claro/escuro e 320/390 px; zoom 200/400 | Card/Agenda/tabelas e foco legíveis, sem cortes importantes |
| P3-14 | Laboratório (dev:laboratorio) | Escolha entre públicos e restrição de links simulados funcionam |

Registrar para cada caso PASS/FAIL/OBS, navegador/versão, largura, tema, SHA, capturas apenas de dados fictícios. Quando disponível, axe/AT. Testes de estética/glow e otimização de performance **não são decisões implícitas desta P3**.

Para publicar depois de merge aprovado: usar build+wrangler separado por audiência, conferindo os IDs de versão de ambos. Esta etapa **não autoriza deploy agora**.
