# Revisão independente — PRs #25, #27, #28 e #29

Data: 25/11/2026 (America/Sao_Paulo). Rodada 121. Revisor: ChatGPT.

O responsável autorizou a revisão e a continuidade da homologação defensiva do próprio GRADIP. Esta rodada lê as provas do executor, revisa o código e repete testes com dados fictícios no D1 local. Nenhum acesso remoto ao D1/Google, merge ou deploy foi executado pelo revisor.

## Resultado

**H11, H13 e H43 encerrados no alcance das provas declaradas. PR27 aprovado tecnicamente no escopo local revisado, sem autorização de publicação por este parecer.** Não há bloqueante identificado no diff examinado. P3 integral e passagem ao P4 continuam pendentes.

| Objeto | Revisão examinada | Parecer |
|---|---|---|
| Executores PR25 | `fd1a872df0932017103ec79a2cb865e209d473aa`; código `42959f8` | Correção do arquivo Wrangler e validação por lote presentes; 40/40 repetidos pelo revisor |
| GRA-2-A1 PR27 | `06949b7beeba4d1d2211ad755722e541b3b74e52` sobre `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4` | 184/184 banco e 86/86 frontend repetidos pelo revisor; Docker e homologação do patch pendentes |
| Provas PR28 | `030d3b2f2593855d7d4fe2f8f55cff4207d70ada` | Fechos H11/H13/H43 aceitos com limites abaixo |
| Consolidado PR29 | `a6cbc37084491ed6e721b90c95abba85935f8b8a` | Aceito como relatório do executor; corrigir escopo da contagem e descrição do extrato B1 |

## Reexecução independente

Linux x64, Node 24.22.3, Wrangler 4.162.0 já instalado no laboratório. Cópias isoladas; produto original preservado. Snapshot PR27 recomposto do produto original mais os quatro arquivos do diff. Drivers recuperados na revisão fixa; dependências locais do laboratório, sem credencial de serviço usada.

| Suíte | Resultado observado |
|---|---|
| Seis regressões novas GRA-2-A1 | 6/6, zero fail/skip |
| Banco completo do candidato | 184/184, zero fail/skip |
| Frontend Node | 86/86, zero fail/skip |
| Executores B1/B4/B5 contra o produto original | 40/40, zero fail/skip |

As seis regressões estão incluídas nos 184; não somar 6+184 como testes diferentes. Os hashes dos logs estão no [registro estruturado](FECHO_H11_H13_H43_REVISAO.json). Docker/Windows são provas documentadas pelo executor, não reexecuções deste revisor. A comparação Git `42959f8..fd1a872` contém somente RESULTADOS.md.

## Fechos

**H11:** API hospedada aceita a sessão sintética antes do prazo e recusa após cinco minutos com SESSAO_INVALIDA. Negativa auditada, encerramento EXPIRACAO ligado ao cron real e limpeza confirmados no resultado publicado. A fixture curta exercita o prazo persistido; não testa mudar a variável global, que permanece 480 minutos. Não exige outra publicação nem novo login Google.

**H13:** 18 sondas em 18,1 minutos, três mudanças observadas e intervalos de 5,45/5,33/5,33 minutos. Taxa observada de aproximadamente 9,9 atualizações/hora, não uma medição contínua de uma hora. A métrica física complementar informa 27 execuções do UPDATE e quatro linhas escritas na janela de uma hora do banco inteiro. Ela é agregada, não identifica a quarta linha nem fornece contador físico exato por sessão. Código de tocarSessao e amostragem sustentam a limitação por sessão; a agregação sustenta o custo físico declarado. Não atribuir quatro atualizações à sessão H13.

**H43:** D1 atual comprova FALHA_TRANSFERENCIA, uma mudança auditada pela rotina e divergência TRANSFERENCIA_NAO_CONCLUIDA ligada à reconciliação, completando os três itens pendentes no fecho histórico. Reutilizada a ausência de arquivo no Drive provada em 24/11. O SHA-256 da linha D1 compacta foi reproduzido: `8f05b815869319dc71b5f2b387d984973c0093c553e9a2ffdf9d1990af07199d`, 1236 bytes. Não há evidência de nova criação após a prova; o fecho não exige repetir o Drive nem representa a leitura antiga como posterior ao cron.

O incidente local de sobrescrita do resumo histórico foi declarado, com cópia anterior preservada. Não invalida as provas sem mudança do plano. Manter o espelho verificado e não restaurar/sobrescrever os preparos para ajustar a história.

## GRA-2-A1

A exceção de retorno grande é conferida contra tarefa real, reserva/cliente vigentes e itens da página; não apenas pela forma recebida. O resumo cabe no CHECK de 4000, enquanto todas as diferenças são persistidas atomicamente a partir do retorno completo. Revisadas a reação de doc, deduplicação, fronteira, outros tipos e consumidores do resultado. Testes demonstram 41/100 diferenças integrais, avanço/reinício da cobertura, repetição sem duplicação e rollback com falha na 77ª divergência.

Parecer favorável ao candidato exato. Docker desse patch ainda precisa ser executado; o gate 40/40 dos drivers não o substitui. Preparar pacote e plano de publicação em homologação é possível; este parecer não executa nem autoriza merge/deploy. O produto original continua a referência histórica. B5 afetado pelo defeito não ganha fecho enquanto o original estiver publicado; H35/H36 e casos independentes podem seguir.

## Duas correções documentais, sem repetir ensaios

1. O resultado B1 publicado está encapsulado e reformatado, sem o campo `observacoes` gravado pelo fluxo original. O hash do arquivo privado não é reproduzível a partir desse extrato. Corrigir “publicado sem alteração” para “extrato/transcrição”, ou publicar separadamente os bytes do arquivo original após conferência de sanitização. Isso é uma limitação de rastreabilidade do arquivo, não uma constatação de falsificação ou falha do teste. Não bloqueia os fechos apoiados no conjunto apresentado.
2. Os dez critérios do consolidado são o recorte B4/B5. Não representam o saldo integral do P3.

## Saldo integral reconciliado

| Grupo | Total | Encerrados | Pendentes | Parciais | Condicional não acionado |
|---|---:|---:|---:|---:|---:|
| H | 54 | 23 (inclui uma errata já aceita) | 30 | 1 | 0 |
| E | 7 | 1 | 5 | 0 | 1 |

**36 itens não condicionais abertos: 31 H e 5 E.** Dez pertencem ao recorte B4/B5 e 26 estão fora dele. Isso não significa 36 rodadas manuais: reaproveitar provas existentes e automatizar casos compatíveis. PASS local não fecha automaticamente os critérios remotos restantes. E3 mantém a qualificação opcional do encaminhamento; E6 não é acionado. A [matriz única](../banco-p3-20261123/MATRIZ_P3_REMOTA.md) preserva todos os critérios originais.

## Continuidade autorizada

Seguir [o encaminhamento operacional](PROXIMO_ENCAMINHAMENTO_GROKBOT.md). A pasta isolada e os 101 arquivos já estão autorizados; não pedir autorização novamente. Identificação do Apps Script, planilha G7 e conferência da allowlist são dependências de acesso/dados, não falta de autorização. Não tornar toda operação Google manual por convenção do executor. Quando a sessão/acesso necessário não existir, pedir apenas o acesso ou identificador indispensável, de forma consolidada.
