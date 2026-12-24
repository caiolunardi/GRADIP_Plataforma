# Rodada 225 — Formulários do aluno saem do ensaio (24/12/2026)

O responsável mandou tirar os formulários do ensaio, conferir o caminho de cada um de ponta a ponta e trocar o texto confuso da Exclusão. O portal do aluno estreia em janeiro de 2027, com o site novo da Graduação (antes, março).

## O que mudou

- **Liberação:** `VARS_FIXAS` (`laboratorio/pessoas-reais/portais.mjs`) passa a trazer as sete chaves `*_LIBERADO=1`. A próxima publicação libera os oito formulários; o período de cada um continua em Formulários e períodos. A conferência final recusa a publicação se algum formulário ainda estiver em ensaio. Pedidos feitos em ensaio continuam ensaio.
- **Catálogo:** BUSP e Intercambistas usavam o estado do Trancamento total. Cada formulário agora mostra o próprio.
- **Textos:** saem "versão beta", "em teste", "prévia" e "protótipo" do portal conectado, da ajuda e da faixa do topo. A Colação aparecia como protótipo sem conexão.
- **Nada de teste na tela** (segundo pedido do dia): a Auditoria, que só tem eventos inventados, sai do menu no portal conectado e o endereço leva à Central. A Grade horária sem publicação mostra "A grade horária ainda não foi publicada", sem a prévia da planilha nem o semestre fictício. A cópia de reserva da demonstração (`/__beta_fallback/`) não entra mais na montagem do portal real.
- **Sem período, indisponível:** no catálogo do aluno, o formulário sazonal sem período cadastrado aparece como "Indisponível". O servidor já recusava o envio. Regime contínuo recebe enquanto estiver habilitado, e a Habilitação nasce contínua.
- **Exclusão:** o texto fala em período complementar de exclusão do IPUSP, que abre depois da retificação de matrícula no Júpiter. Ciência `EXC-CIENCIA-20261224-v2`.
- **Habilitação:** prazo máximo conforme o Júpiter, por decisão do mesmo dia: 15 semestres para Psicólogo e Licenciatura, 12 para o Bacharelado. Ciência `HAB-CIENCIA-20261224-v2`. É texto do formulário; as regras curriculares cadastradas não mudam.
- **BUSP:** cancelar pela equipe passa a avisar o aluno, com o motivo. Vem marcado e pode ser desmarcado. O legado não avisava. O e-mail da Contabilidade ganha o link do Painel BUSP, que não saía em produção porque o Worker do aluno não conhece o endereço do portal da equipe (`PAINEL_EQUIPE_URL`). Recusas aparecem em texto, não em código.
- **Colação:** cancelar o processo também pode avisar o aluno, com o motivo. Vem marcado quando o processo nasceu de um pedido do aluno. A mensagem fica registrada como "Outro aviso".

## Verificação

`tests/producao/formularios-ponta-a-ponta.test.mjs` usa o Worker real e as variáveis da publicação. Para cada formulário: a aluna envia, o pedido chega à fila, a equipe atende e nega, e o adaptador recebe a mensagem certa para o e-mail dela. Pessoas, Google e banco são fictícios. `laboratorio/pessoas-reais/textos-producao.browser.test.mjs` percorre todas as rotas dos dois portais, antes e depois do login, e falha se aparecer texto de teste, ensaio ou prévia. **Não testado:** envio pelo Gmail e gravação no Drive reais.

## Limites que continuam

- Aluno com mais de uma pasta no cadastro importado não envia o boletim do BUSP até a equipe escolher a pasta em Pessoas (DOC-R10).
- Intercambista só pede exclusão de disciplina incluída pelo portal (regra do legado).
- A equipe pode desmarcar o aviso ao aluno.

## Publicação

Antes, no Apps Script: `AMBIENTE=producao`, sem `DESTINOS_PERMITIDOS`, com o gatilho de 1 minuto. Em homologação, o adaptador recusa os e-mails aos alunos. O código do adaptador não muda. Depois, `publicar.ps1`. Sem migration.
