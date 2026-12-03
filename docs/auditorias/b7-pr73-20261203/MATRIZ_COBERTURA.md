# Matriz de cobertura — auditoria B7 / PR #73

SHA `fa74994d038ccd99829295c61c6f7e47b54b1893`. PASS significa que o cenário rodou nesta auditoria e o resultado confere com o contrato. FALHA significa defeito reproduzido. NÃO AVALIADO significa que não houve prova suficiente.

Simulação comum: D1/SQLite local do Wrangler, contas e arquivos fictícios, Google e Gmail substituídos por dublês. O wrapper exercitado é `laboratorio/trt-demo/worker.mjs`. A fachada de leitura é `adaptador/apps-script/Codigo.js` carregado de verdade, com Drive simulado.

| Bloco | Resultado | O que rodou | Lacuna |
|---|---|---|---|
| A. Entrada e autorização | PASS com ressalva B7-AUD-004 | Suíte de banco 340/340, que inclui guarda de sessão, perfil e revogação. Teste próprio: conta sem cadastro, restrição à Colação, saída da sessão, análise de histórico recusada no portal do aluno. Outro teste próprio: depois da vinculação a outra pessoa, a conta que enviou ainda grava a ficha. | Não reabri cada combinação histórica de perfil fora dessa suíte. |
| B. Protocolo, prazo e versões | PASS | Suíte B7 71/71 e teste próprio da chave reaproveitada com conteúdo diferente. | Cerimônia no ano seguinte está no caso de períodos da suíte de emissão, reexecutada. |
| C. Identificação e contato | PASS | Teste próprio do login alternativo: contato institucional preservado, tipo do alternativo preservado, semestre nulo coberto pela suíte B7. | Incorporação de duas pessoas com processos de colação ficou na suíte de banco, não num caso novo. |
| D. Encaminhamento | PASS com ressalvas B7-AUD-002 e B7-AUD-005 | A falha forçada que preserva protocolo está na suíte reexecutada. O teste próprio mostra retenção sem aviso quando a conferência nasce na janela, e aplicação da correção quando o aluno aponta divergência. | A janela da conferência foi aberta por gatilho, não por dois clientes simultâneos. |
| E. Arquivos e leitura | PASS com ressalva B7-AUD-001 | Arquivo pendente não avança a etapa. Resumo divergente não entrega bytes. Identificador solto não é lido. Bilhete de uso único está na suíte B7. | Documento legível sem resumo não foi obtido pelo fluxo de geração; a fachada mesmo assim entrega se o resumo vier vazio. |
| F. Parser e regras | PASS no sintético; NÃO AVALIADO no Júpiter real | 16 casos de paridade na suíte B7. Teste próprio: zero contra nulo, dois conjuntos sem desempate, contagem de semestres recalculada. | Não houve amostra real do Júpiter nem OCR. Licenciatura manual segue o motor. |
| G. Proveniência | PASS | Casos de proveniência dentro dos 340. A extração enviada pela equipe é recalculada no servidor quanto a semestres e decisão; os totais numéricos vêm da extração. A confirmação humana é exigida para avançar. | Não mede autenticidade do PDF. |
| H. Etapas e cancelamento | PASS | Suíte de emissão 12/12, incluída também nos 340: retorno, tarefa em execução, diploma e datas. | Não repeti cada chamada direta fora dessa suíte. |
| I. Certificado e ofício | PASS no simulado; NÃO AVALIADO no modelo real | A suíte marca o certificado só depois do PDF confirmado, com resumo e tamanho. Cerimônias de períodos diferentes conservam a data. | Modelo, signatário e concordância institucionais não estavam no repositório. |
| J. E-mail e lote | PASS no simulado | Teste próprio: recibo na conta do pedido, convocação só no institucional, declarado ausente, sem cópia. A suíte cobre fila, incerteza e lote por aluno. | Nenhum e-mail saiu da máquina. |
| K. Ensaio | PASS | Teste próprio pelo wrapper: protocolo em ensaio, liberação global, geração recusada, aviso recusado, fora do relatório, processo manual não absorve o pedido. | Não cobre todo formulário fora da Colação. |
| L. Preservação e operador | PASS com ressalva B7-AUD-003 | 28 migrations idênticas. Conferidor 162/162. Operador 28/28. Manifesto de produção ganha só Docs; o acionador não é recriado no roteiro. | Os READMEs de domínio ainda citam 0024/0025. |
| M. Interface | PASS na jornada automatizada; NÃO AVALIADO na campanha completa | Frontend 171/171. Chromium 1/1, com a jornada do teste do produto. CSV próprio neutraliza fórmula. | Não houve inspeção humana de todos os estados em 320 e 1280 px nem auditoria de acessibilidade completa. |

## Testes próprios

Pasta `tests/auditoria-b7/`. Na execução final: 14 testes, 10 aprovações, 4 falhas. As falhas são os achados B7-AUD-001, B7-AUD-002, B7-AUD-004 e B7-AUD-005, não erro de ambiente.

| Arquivo | Papel |
|---|---|
| `regras-ambiguas.test.mjs` | Zero, nulo e dois conjuntos. PASS. |
| `csv-formula.test.mjs` | Exportação da lista. PASS. |
| `leitura-sem-resumo.test.mjs` | Fachada real. Resumo certo e divergente passam. Sem resumo falha de propósito. |
| `jornada-worker.test.mjs` | Wrapper real: sem cadastro, chave, Gmail, pendência e ensaio passam. A vinculação a outra pessoa falha de propósito. |
| `correcao-retida.test.mjs` | Retenção sem aviso ao aluno, e divergência que reescreve a ficha. As duas asserções de contrato falham de propósito. |
