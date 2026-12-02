# Rodada 162 — Anexos na pasta do aluno (conexão com o Drive)

**Executor:** Claude. **Pedido do responsável (01/12/2026, 22h08):** antes de desenvolver mais formulários, acertar a conexão com o Drive, porque o site tem de anexar os arquivos dos alunos nas pastas deles. **Decisões:** DOC-R05 a DOC-R09 (PR #67; DOC-R09 confirmada às 22h08); nome das pastas "Nome completo Nº USP", sem traço, como no legado (22h16).

## O que mudou

1. **Migration 0059 (`docs/banco/ddl/proposta/59_doc.sql`).** Finalidade `RAIZ_ALUNOS` (a pasta dos alunos, uma por ambiente), tipo `DOCUMENTO_ALUNO` (PDF, JPEG e PNG até 10 MB), tabela `doc_solicitacao_documentos` (anexo ligado a um pedido, um pedido por documento; os formulários passam a usá-la no B7) e a operação `DOC.DOCUMENTOS.CONSULTAR` (o titular vê nome, tipo, tamanho, situação e protocolo, nunca o ID do Drive, DOC-R08). Só acrescenta.
2. **DOC-R10 no banco.** Com a pasta dos alunos configurada, `DOC.BILHETE.EMITIR` só aceita o envio se o arquivo tiver para onde ir: pasta do aluno registrada e no Drive, ou nenhuma registrada (com Nº USP no cadastro). Duas pastas no cadastro importado: `PASTA_DO_ALUNO_A_ESCOLHER` até a equipe escolher na ficha. `DOC.BILHETE.USAR` entrega ao adaptador o destino; `DOC.BILHETE.CONCLUIR` registra a pasta nova (com auditoria) e liga o documento a ela, recusando pasta de outra pessoa ou diferente da registrada. Sem a pasta dos alunos, vale o ensaio do P3 (pasta de teste do adaptador).
3. **Adaptador.** Antes de gravar, acha a pasta do aluno: a registrada; a que ele mesmo já criou para a pessoa (propriedade `gradipPessoa`, retomada sem duplicar); a do legado com o Nº USP no nome (número exato; duas recusam com `PASTA_DO_ALUNO_AMBIGUA`); ou cria "Nome completo Nº USP". Só cria pasta com o conteúdo conferido. Manifesto de produção com Drive e o Web App do envio direto (`ANYONE_ANONYMOUS`, executando como a conta do GRADIP; a autorização é o bilhete).
4. **Página.** "Meus documentos" abaixo de Meus pedidos: lista dos próprios documentos e, com o envio aberto, o campo de envio. A página confere formato pelo conteúdo e tamanho, calcula o SHA-256, pede o bilhete e manda o arquivo ao Web App em `text/plain`, sem cookie; numa falha de transporte repete o mesmo bilhete (o adaptador não duplica).
5. **Portal real e operador.** `DOC.BILHETE.EMITIR` só no portal do aluno com `ENVIO_DIRETO_URL` (endereço `/exec` do Web App); as rotas `bilhetes/usar` e `bilhetes/concluir` só no Worker da equipe com `ENVIO_DIRETO=1`. O operador liga os dois e registra a pasta dos alunos a partir de `envio_direto_url` e `pasta_alunos_drive_id` no `envios-privado.json` (opcionais, sempre juntos).

## Fora desta rodada

- Ligar os anexos a cada pedido e mostrar à equipe o link do Drive no gerenciador: entra com o primeiro formulário que pede anexo (B7, colação), usando `doc_solicitacao_documentos`.
- Setor parceiro anexando pelo portal (DOC-R09, Contabilidade no BUSP): com o BUSP.

## Testes locais

- `tests/banco/p4_doc_anexos.test.mjs` (7): núcleo e fachada reais do adaptador com Drive simulado contra a API real no D1 local: pasta criada e registrada, segundo envio na mesma pasta, pasta do legado reaproveitada pelo Nº USP exato, duas candidatas recusadas sem gravar, pasta escolhida na ficha, pasta indisponível, pasta de outra pessoa, ensaio sem pasta dos alunos.
- `tests/frontend/anexos.test.mjs` (4) e operador (`trt-liberacao.test.mjs`, anexos no `envios-privado.json`).
- Suítes completas de banco e frontend no container antes do push.

## Riscos

- O Workspace da USP pode não permitir Web App acessível sem login. A seção 5 do LEIA-ME do adaptador tem a conferência (`curl` sem login); se falhar, o envio direto precisa de outro desenho antes do B7.
- A busca pela pasta do legado usa o Nº USP no nome; pasta do legado sem o número não é achada e uma nova é criada ao lado.
