# Parecer independente — B7 / PR #73

Auditoria de código, regras e jornadas, só com reprodução local. Não houve correção do produto, merge, publicação, D1 remoto, Wrangler remoto, clasp, Google real nem e-mail real. Este texto não registra aceite do responsável.

## Alvo

| Item | Valor |
|---|---|
| Repositório | caiolunardi/GRADIP_Plataforma |
| PR | #73, aberto no início e no encerramento da leitura |
| Base fixa | `4a566b511ac8517d7b2ee39e1e206ab2ab45a93c` |
| Head auditado | `fa74994d038ccd99829295c61c6f7e47b54b1893` |
| Árvore do head | `a16bb598202b601879ab333be258748100a422aa` |
| Branch de implementação | `feat/b7-colacao-diplomas-20261203` (não alterada) |

O head do PR no GitHub, lido no início e de novo ao fechar, permaneceu nesse SHA. O parecer vale só para ele.

## Vereditos

**Integração local do PR:** APTO COM RESSALVAS NÃO BLOQUEANTES.

Não há bloqueante comprovado de mistura de identidade, pasta ou destinatário, de perda de protocolo, de exposição de pedido alheio ou de aprovação acadêmica sem confirmação humana. A suíte do produto, reexecutada nesta revisão, passou. Dois achados de código ficam para correção ou aceite explícito; nenhum deles, sozinho, impede integrar o SHA auditado.

**Abertura aos alunos com e-mail real:** não abrir com este parecer.

A homologação dos recursos reais continua por fazer: implantação do Worker e da versão do Web App, escopo Docs, modelos, signatário, cerimônia, conjuntos ativos e uma amostra de históricos reais. Os simuladores não substituem isso. Além disso, o achado B7-AUD-002 deve ser corrigido ou aceito pelo responsável antes da abertura, porque a versão nova do pedido e a ficha podem divergir sem aviso ao aluno.

## Achados

Não há achado bloqueante.

### B7-AUD-001 — Leitura privada entrega bytes quando a autorização não traz resumo

- **Prioridade:** Melhoria.
- **Evidência:** provado por teste local.
- **Origem:** introduzido pela B7.
- **Efeito no PR:** não bloqueia a integração e não impede a abertura por si só.

**Cenário.** A fachada real de `doPost` recebe um bilhete de leitura. O Worker simulado autoriza e devolve o identificador do arquivo sem resumo (nulo, ausente ou vazio). O Drive é simulado.

**Esperado.** Sem resumo conferível, a fachada não entrega bytes. Com resumo divergente, também não entrega. Com resumo igual ao arquivo, entrega e não devolve o identificador.

**Observado.** Resumo divergente recusa, e o caso com resumo certo entrega sem o identificador. Sem resumo, a fachada entrega o conteúdo. A condição trata resumo vazio como “não há o que comparar” e cai no ramo que devolve os bytes.

**Onde.** `adaptador/apps-script/Codigo.js`, linhas 238–241, no SHA auditado. O teste é `tests/auditoria-b7/leitura-sem-resumo.test.mjs`.

**Contrato.** A leitura deve corresponder ao documento autorizado. O fluxo normal de PDF da B7 grava o resumo no mesmo passo em que o documento passa a poder ser lido; esta auditoria não produziu, pela operação de geração, um documento legível sem resumo. O buraco aparece se essa linha existir.

**Limite.** Prova a fachada com Worker e Drive simulados. Não prova um documento de produção já gravado sem resumo.

**Correção.** Recusar quando o resumo não vier ou não bater. O Worker pode recusar a leitura de documento sem resumo. Esforço pequeno, sem dependência externa.

**Como verificar.** O caso “autorização sem resumo não entrega bytes” passa, e o caso de resumo divergente continua recusando.

### B7-AUD-002 — Correção retida grava a versão nova e não avisa o aluno

- **Prioridade:** Importante.
- **Evidência:** provado por teste local.
- **Origem:** introduzido pela B7.
- **Efeito no PR:** não bloqueia a integração. Não é bloqueante de abertura no critério desta auditoria, mas deve ser corrigido ou aceito antes de abrir, porque a ficha usada na emissão pode ficar com o dado anterior.

**Cenário.** O pedido já virou processo. Uma correção grava nova versão. No mesmo banco, um gatilho de teste marca a conferência como iniciada assim que a versão nova entra, antes da reação de encaminhamento. Dados fictícios.

**Esperado.** A ficha em conferência não é reescrita. A resposta ao aluno diz que a correção ficou retida.

**Observado.** A ficha conserva o dado anterior. A versão nova fica gravada. O encaminhamento fica retido, com motivo de conferência já iniciada. A operação responde sucesso e o corpo relido não menciona a retenção. `pedidoGravado` devolve protocolo, estado e versão, não o resultado do encaminhamento.

**Onde.** `worker/banco/modulos/dip/dip-encaminhamento.mjs`, linhas 21–27; `worker/banco/modulos/col.mjs`, operação `COL.PEDIDO.CORRIGIR`, que usa `pedidoGravado` em `worker/banco/modulos/sol.mjs`, linhas 299–301. Teste: `tests/auditoria-b7/correcao-retida.test.mjs`.

**Contrato.** Conferência iniciada não perde o trabalho da equipe. A resposta não deve deixar o aluno tratar a versão nova como já aplicada à ficha.

**Limite.** O gatilho força a janela dentro do lote da correção. Em produção a janela real é o intervalo entre o commit da correção e a transação da reação. O ramo exercitado é o da reação real. Não foi uma corrida com dois clientes HTTP ao mesmo tempo. Se a conferência já estava marcada antes do pedido de correção, a correção é recusada; isso passou na suíte do produto e não é este achado.

**Correção.** Incluir o resultado do encaminhamento na resposta da correção e mostrá-lo ao aluno quando a ficha não absorver a versão. Esforço pequeno. Depende só do contrato já existente de `dip_encaminhamentos`.

**Como verificar.** O teste de correção retida passa na última asserção, e a ficha continua com o valor anterior.

### B7-AUD-003 — Textos de domínio ainda apontam as propostas 24 e 25 como definição futura

- **Prioridade:** Melhoria.
- **Evidência:** demonstrado por inspeção estática.
- **Origem:** documentação ou alegação inexata.
- **Efeito no PR:** não bloqueia.

**Cenário.** Conferir se há duas definições vigentes de Colação e Diplomas.

**Observado.** `docs/banco/ddl/proposta/24_col.sql` e `25_dip.sql` são remissões. O SQL antigo está em `docs/banco/ddl/historico/b7/`. A definição usada pelas migrations 0061 e 0062 está nos arquivos 61 e 62. O dicionário gerado marca 24 e 25 com zero tabelas. Os READMEs de `docs/banco/dominios/colacoes/` e `diplomas/`, e a tabela do plano de implementação, ainda falam da migration futura 0024/0025.

**Limite.** Não há segunda definição executada pelo conferidor. O risco é só alguém seguir o texto antigo.

**Correção.** Atualizar as remissões narrativas para 0061/0062. Esforço pequeno. Não fazer isso neste parecer: os arquivos de contexto do desenvolvimento não foram alterados, e o README de domínio pode ser ajustado na manutenção.

**Como verificar.** Busca pelos números 0024 e 0025 nos textos de domínio aponta a migration que existe.

## O que a revisão confirmou

Estes pontos foram vistos em código e em teste local, com contas fictícias:

- Conta Workspace sem cadastro protocola Colação, não cria pessoa pelo número declarado e não chama outro formulário nem a análise de histórico. Sair da sessão impede nova versão.
- A mesma chave com outro conteúdo não altera o protocolo nem a versão.
- Login alternativo já cadastrado continua no cadastro da pessoa. Com a confirmação explícita de e-mail principal, o endereço alternativo não vira tipo institucional. O aviso de colação vai ao contato institucional. O e-mail só digitado no formulário não aparece em nenhum papel de destinatário. O acompanhamento não mostra nota interna.
- Arquivo ainda pendente não conclui a etapa de dados pessoais.
- Pedido criado em ensaio continua ensaio depois que o serviço é liberado: não gera certificado, não enfileira aviso, não entra no relatório de formandos e não se vincula a um processo manual real.
- Zero crédito não é tratado como ausência; ausência continua em conferência. Dois conjuntos ativos não escolhem o mais novo nem o primeiro.
- A exportação CSV neutraliza célula iniciada por sinal de fórmula.
- As 28 migrations anteriores são idênticas, byte a byte, entre a base e o head. As novas são 0061, 0062 e 0063. O conferidor local fechou 162 itens. O DDL fechou 51 cenários e 15 planos com índice. O dicionário gerado confere.
- As três fontes do legado no tree têm o mesmo SHA-256 do commit `01f944dd429880365e681a8cfb2c3746f5243930` do repositório de referência, não só do arquivo de proveniência.

## Alegações do executor

| Alegação | Juízo | Por quê |
|---|---|---|
| Banco geral 338/338, antes dos dois casos de retorno | Confirmada parcialmente | Não repeti aquele corte. No tree auditado, uma execução única do banco deu 340/340, já com os dois casos. |
| Complemento de emissão 12/12, com dez repetidos | Confirmada | Rodei o arquivo e obtive 12/12. Esses casos também estão nos 340. |
| 340 casos distintos de banco | Confirmada | A execução única desta auditoria contou 340 testes, 340 aprovações. |
| B7 direcionada 71/71 | Confirmada | `npm run test:b7`, 71 aprovações. |
| Interface 171/171 | Confirmada | `npm run test:frontend`. Não é a matriz visual completa. |
| Operador e login 28/28 | Confirmada | Os quatro arquivos pedidos, 28 aprovações, serviços locais. |
| Chromium 1/1 | Confirmada | `npm run test:b7:e2e`, uma jornada, PDF.js real, Google simulado. |
| Migrations 162/162 e 31 arquivos | Confirmada | Conferidor local e comparação byte a byte das 28 anteriores. |
| DDL: 51 cenários e 15 planos com índice | Confirmada | Saída do conferidor local. |
| Dicionário gerado de acordo com o DDL | Confirmada | `ddl.mjs dicionario --conferir`, saída de acordo. |
| 16 casos diferenciais do motor, mais parser | Confirmada | Os 16 nomes estão na suíte B7, que passou. Não é a campanha inteira do Apps Script. |
| Sintaxe de 74 arquivos e dois builds | Confirmada parcialmente | Os dois builds terminaram, com o aviso de bloco acima de 500 kB. `node --check` nesta auditoria cobriu 269 arquivos `.js`/`.mjs` do produto, sem erro. A lista exata dos 74 não foi reconstruída. |
| Ensaio não vira aviso nem documento ao liberar | Confirmada | Teste próprio pelo wrapper, não só pela marca gravada à mão. |
| Destinatário do aviso é o institucional, não o declarado | Confirmada | Teste próprio com login alternativo e convocação real do módulo, fila local. |
| Falha de encaminhamento preserva o protocolo | Confirmada | O caso está na suíte de banco reexecutada. Não foi reescrito aqui. |
| Correção depois da conferência iniciada é barrada | Confirmada | Coberto pela suíte. O achado B7-AUD-002 é a janela em que a marca nasce durante a gravação da versão, não esse caso. |
| Propostas 24/25 arquivadas sem duas definições vigentes | Confirmada parcialmente | Não há duas definições executáveis. Os textos de domínio ainda citam 0024/0025 como futuro. Ver B7-AUD-003. |

## Antes da abertura, primeiras semanas e backlog

**Antes da abertura**

- Implantar Worker e a versão existente do Web App, conceder Docs e conservar o acionador e a URL, como o roteiro de produção descreve. Isso não foi feito aqui e não é defeito de código.
- Configurar período, cerimônia, modelos, signatário e concordância com material institucional, fora deste repositório.
- Conferir conjuntos ativos e uma amostra de históricos reais do Júpiter. Licenciatura e PDF sem texto seguem conferência manual.
- Corrigir ou aceitar B7-AUD-002, para o aluno não tomar a versão retida como já aplicada à ficha.

**Primeiras semanas**

- B7-AUD-001, recusa quando não houver resumo.
- B7-AUD-003, remissões de domínio.

**Backlog**

- Campanha visual e de acessibilidade além da jornada automatizada.
- Volume, backup e migração das planilhas antigas.
- Drive por secretaria, que permanece na B11.

## Limitações de ambiente

A base `4a566b5` não tem lockfile, então `npm ci` nela sai 1. A suíte da base rodou com as dependências já instaladas no head e com um modelo D1 migrado só até as 28 migrations anteriores. O resultado 298/298 do banco e 147/147 das migrations está em `COMANDOS_E_RESULTADOS.md`. Isso não é falha da B7.

## O que esta auditoria não cobriu

- Serviço publicado, CORS real, cotas e comportamento real de Drive, Docs e Gmail.
- Modelos institucionais, assinatura e destinatários reais.
- Amostra representativa de PDFs do Júpiter.
- Corrida HTTP simultânea da correção contra o início da conferência; o B7-AUD-002 usa gatilho local.
- Campanha inteira de acessibilidade, desempenho e todos os temas em todos os formulários.
- Os achados de auditorias anteriores que não cruzam esta entrega. Não foram reabertos.

## Próximo passo

O responsável decide a integração deste SHA e se B7-AUD-002 entra antes da abertura. Esta auditoria não altera `Contexto/ATUAL.md`, `DECISOES.md` nem `PENDENCIAS.md`.
