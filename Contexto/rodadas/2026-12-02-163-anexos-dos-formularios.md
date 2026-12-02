# Rodada 163 — Anexos dos formulários (campo, nome e ficha da equipe)

**Executor:** Claude. **Pedido do responsável (01/12/2026, 23h17):** depois do primeiro envio real (o PDF chegou à pasta "Caio Lunardi 5197566", mas sem nome útil e sem aparecer para a equipe), restringir o anexo ao formulário correspondente, nomear o arquivo pelo campo em que foi enviado, como no app de diplomas do legado, e mostrar o anexo dentro do app do servidor, como no visualizador do Lunaris Licita. **Decisão (23h19, "estou de acordo"):** DOC-R11.

## O que mudou

1. **DOC-R11 (`docs/banco/REGRAS_DE_NEGOCIO.md`).** Anexo só pelo campo do formulário; nome dado pelo servidor no envio, "Rótulo do campo - Nome completo - protocolo.ext", e nunca mudado (DOC-R04); "Meus documentos" só leitura; anexos na ficha da equipe com "Visualizar" e "Abrir no Drive".
2. **Banco (`worker/banco/modulos/doc.mjs`).** Para os formulários: `validarAnexos(anexos, campos)` (campos declarados pelo formulário, cada um um tipo de documento, com obrigatório e máximo) e `anexosNoEnvio(r, anexos)`, que acrescenta ao `recebimento` do pedido, no mesmo batch, cada documento com o nome definitivo (rótulo = `doc_tipos.nome`; nome do cadastro; protocolo do pedido; " (2)" quando o campo aceita mais de um; sem `/ \ : * ? " < > |` nem quebras de linha), a auditoria e a ligação em `doc_solicitacao_documentos`, com as precondições da pasta do aluno (DOC-R10): sem pasta para o arquivo, o pedido inteiro é recusado antes de gravar. Para as fichas: `anexosDoPedido` (equipe, com o ID do arquivo no Drive) e `anexosDoTitular` (sem o ID).
3. **`DOC.ANEXO.LIBERAR` (migration 0060).** Bilhete de um anexo do pedido já gravado: só o titular, documento aguardando, até 24 horas do envio, dentro do limite de tentativas; uma nova chamada troca o bilhete (o anterior deixa de valer), salvo durante uma transferência em curso. A rotina `DOC.BILHETES.ENCERRAR` também encerra o anexo que nunca pediu bilhete em 24 horas ("Não chegou").
4. **Portal real.** `DOC.BILHETE.EMITIR` (envio avulso) sai da lista de operações do Worker do laboratório; entra `DOC.ANEXO.LIBERAR`, aberta só com o envio direto configurado. O operador passa a aplicar a 0060 no `-AtualizarPortais`.
5. **Página (`src/modules/anexos.js`).** Componentes para os formulários: `campoAnexo` (campo com rótulo, obrigatório e máximo), `lerCamposDeAnexo`/`prepararAnexo` (conferência local e SHA-256), `enviarAnexosDoPedido` (bilhete e envio de cada anexo depois do pedido gravado, com a repetição do mesmo bilhete numa falha de transporte) e `urlDeEnvio`. "Meus documentos" ficou só leitura. Para a equipe: `renderAnexosDoPedido` (rótulo, nome, situação, "Visualizar" e "Abrir no Drive") e `ligarVisualizador`, a janela com a prévia do Drive (`/preview`) num iframe, no molde do `FileViewer` do Lunaris Licita: foco no fechar, Tab preso, Esc ou clique fora fecham, foco volta ao botão, tela cheia no celular. O arquivo nunca passa pelo Worker (DOC-R05); a prévia só abre para quem tem acesso à pasta no Drive.

## Fora desta rodada

- Ligar o campo e a ficha a um formulário: B7 (colação: RG ou CIN, certidão), que declara os tipos de documento dos campos na migration dele.
- Os anexos avulsos do teste de 01/12 continuam em "Meus documentos" e na pasta do Drive; nada é apagado (DOC-R04).

## Testes locais

- `tests/banco/p4_doc_anexos_formulario.test.mjs` (5): validação por campo; envio com dois anexos, nome definitivo, bilhete por anexo, gravação pelo adaptador real (Drive simulado) com esse nome na pasta do aluno, ficha da equipe e do titular; nome sem caracteres proibidos; recusa sem gravar (anexo fora do campo, arquivos demais, pasta a escolher); `DOC.ANEXO.LIBERAR` só do titular, troca de bilhete, documento avulso recusado, prazo de 24 horas e rotina.
- `tests/frontend/anexos.test.mjs` (5) e o visualizador conferido no Chromium (abrir, foco, Tab, Esc, clique fora, celular).
- Suítes completas de banco e frontend no container antes do push.
