# Validação B10

Candidata local, sem merge, publicação, operação no banco compartilhado ou serviços Google reais. Resultados locais consolidados; logs em [evidencias/](evidencias/resumo.json).

| Verificação | Resultado |
| --- | --- |
| Banco completo | 371/371 |
| B10 direcionado | 40/40 |
| Interface (inclui três casos B10) | 189/189 |
| B7 direcionado | 103/103 |
| Auditoria original B7 | 14/14, testes originais preservados |
| Operador, login, publicação e disciplinas | 36/36 |
| Chromium B10 (jornada integrada + PDF/OCR) | 2/2 |
| Chromium Colação/Diplomas | 2/2 |
| Comparação com algoritmos originais do legado | 14/14, resultados idênticos |
| Migrations | 167/167 verificações; 32 migrations |
| DDL | 51 cenários e 15 planos; dicionário sincronizado |
| Sintaxe | 358 arquivos, zero erros |
| Builds aluno/servidores | Saída 0 |

A jornada B10 configura o semestre pela tela partindo de referência ausente, importa o CSV gerado com dados fictícios, edita dados e observações, persiste a seleção, inclui outro curso, recarrega a página, confere a prévia, navega até os pedidos de Diplomas e retorna. Também perde propositalmente uma resposta depois da gravação: o banco conserva uma única mudança, a tela bloqueia conteúdo/navegação e a retomada repete exatamente a mesma execução/conteúdo.

Os 36 testes do operador incluem os 28 já usados na B7 e mais oito dos planos/cargas de disciplinas. As suítes têm sobreposição (B7 e migrations também fazem parte do banco); as contagens não devem ser somadas como casos independentes.

Todos os cenários usam dados fictícios. Os avisos de tamanho do bundle permanecem avisos; não foram silenciados por aumento artificial do limite. Sintaxe e compilação não são prova isolada do funcionamento, por isso estão acompanhadas das jornadas e testes de domínio.

## Reprodução

```bash
npm ci
npm run test:b10
npm run test:b10:e2e
node --test --test-concurrency=1 tests/banco/*.test.mjs
npm test
node scripts/testar-b7.mjs
node scripts/testar-b7.mjs --auditoria
node scripts/testar-b7.mjs --navegador
node --test --test-concurrency=1 laboratorio/trt-demo/operador.test.mjs laboratorio/pessoas-reais/atualizar-portal.test.mjs laboratorio/pessoas-reais/login-alternativo.test.mjs laboratorio/pessoas-reais/trt-liberacao.test.mjs laboratorio/pessoas-reais/disciplinas.test.mjs laboratorio/pessoas-reais/disciplinas-completas.test.mjs
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir
node docs/banco/ferramentas/migracoes.mjs conferir
```

Os testes usam D1 temporário e serviços Google fictícios. A execução determinística de OCR foi feita em Linux com fontconfig; para reproduzi-la literalmente, use ambiente equivalente (por exemplo, Linux/WSL). O produto continua sendo conferido no navegador da equipe durante a homologação. Instale o Chromium do Playwright; se usar outro executável, informe `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. `GRADIP_MODELO` é opcional e só reutiliza um modelo temporário com as 32 migrations desta revisão. Não reutilize modelo de versão anterior do esquema.

A fixture tipográfica acompanha o teste e tem SHA-256 e licença. O teste de OCR usa navegador, PDF.js, Tesseract e modelo de português reais. Conforme a decisão registrada no legado, fixa o ambiente de fontes/hinting para a comparação determinística; isso não altera o navegador do produto nem resolve a dependência tipográfica do OCR no ambiente natural.

Para comparar os algoritmos com um checkout somente de leitura do legado fixado em `01f944dd429880365e681a8cfb2c3746f5243930`:

```bash
node scripts/comparar-legado-b10.mjs /caminho/do/Sistemas_IPUSP_GoogleScript
```

A comparação cobre CSV, PDF com geometria, normalização, planos/prévias de carga inicial/reimportação/complemento e CSV de unidade válido/malformado. Substitui apenas adaptadores de hash/data/índice do catálogo, sem Google ou Sheets. As assinaturas criptográficas e a confirmação são testadas no Worker novo separadamente.

## Limites e conferência real

- Nenhum CSV/PDF real do Júpiter foi importado nesta rodada. Conferir um relatório real e seu complemento, em especial no Windows/navegador usados pela equipe.
- A concorrência é exercitada com planos preparados antes de uma mudança/revogação e falhas locais no batch. Não se declara uma corrida HTTP real entre dois computadores.
- A implantação, backup/expansão no banco publicado e preservação de dados reais continuam sendo atos do operador. O código inclui a expansão, mas teste local não comprova que ela foi aplicada no ambiente publicado.
- A ficha mínima B3 conserva seu intervalo de créditos de 0 a 99 e seu cálculo de CH. A ficha B10 segue o intervalo de 0 a 9.999 do legado e admite CH própria; para valores fora da capacidade da ficha mínima, a edição deve ser feita pela Estrutura Curricular. Isso não amplia os limites dos formulários de alunos.
- B10 não altera Apps Script nem executa Gmail/Drive/Docs. A validação desses serviços para B7 continua independente.
- Importações antigas da planilha e seus ajustes não foram migrados por este PR. Antes de aposentar o legado, planejar essa carga e conferir identidades, currículos ativos, ajustes/ofertas, códigos anteriores e seleção de grade. Importar relatório do Júpiter não equivale a migrar todos esses dados operacionais.
- O fluxo especial da grade, áreas e permissões de secretarias/docentes, publicação/encerramento e Drive por setor permanecem no B11 adiado.
