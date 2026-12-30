# Rodada 229 — CHAMADOS-IMP-A01, Frente A do adaptador

**Candidato para revisão, sem publicação.** Em 27/12/2026 o responsável ratificou a arquitetura e autorizou exclusivamente a Frente A. A entrega para aqui. Continuam pendentes o aceite, a revisão independente do delta, a validação em contêiner, a CI e a homologação Google. Nada foi enviado a destinatários reais. Não houve atualização remota do Apps Script, D1 ou Workers.

## Corte e rastreabilidade

- Base `419cc7a8c790983a16c0943b563282f291cc3ba6` ([PR #152](https://github.com/caiolunardi/GRADIP_Plataforma/pull/152)). O delta desde `af0fcd6` é documental. Não se repetiram auditorias ou capturas da maquete.
- Branch `feat/chamados-imp-a01-adaptador`. [Diff técnico](https://github.com/caiolunardi/GRADIP_Plataforma/compare/419cc7a8c790983a16c0943b563282f291cc3ba6...05ddf3619916fcab7cae1cca86548c275d38aaf4) com 13 arquivos, 825 inclusões e 64 exclusões. Árvore testada `00d7e3a84ec80d295c49f8810c41dc8a04f83653`, idêntica à do commit `05ddf3619916fcab7cae1cca86548c275d38aaf4` no GitHub. O próximo commit contém documentação e evidências.
- [Mandato](../../docs/chamados/rev-02/MANDATO_GPT_FRENTE_A.md), [parecer Dot](../../docs/chamados/rev-02/PARECER_DOT.md), [contrato de integração §7.1](../../docs/banco/INTEGRACOES_GOOGLE.md#71-conferência-de-marcas-e-travas-da-frente-a-candidata) e [registro dos testes](../../docs/chamados/frente-a/TESTES.txt). REV-01, 03, 09 e 10. A ressalva de isolamento de rascunhos por identidade continua para o teste AT-03 da etapa própria.

| Escopo | Arquivos do candidato | Evidência |
|---|---|---|
| Conferência autenticada e restrição ao Worker da equipe | `worker/banco/api.mjs`, `worker/banco/modulos/int.mjs`, `laboratorio/trt-demo/worker.mjs` | `tests/banco/frente_a_worker.test.mjs` e `laboratorio/pessoas-reais/trt-liberacao.test.mjs` |
| Marcas, reserva de espaço, proteção de reenvio, ensaio e travas | `adaptador/apps-script/Nucleo.js`, `Codigo.js`, `worker/banco/modulos/int.mjs` | `tests/banco/frente_a_adaptador.test.mjs`, `frente_a_worker.test.mjs`, `apoio/frente_a_upload.mjs` |
| Fachada de teste, relógio e propriedades | `tests/banco/apoio/google_apps.mjs`, `p3_adaptador.test.mjs`, `p3_correcoes_reconciliacao.test.mjs`, `p3_gra2a1_retorno_conferencia.test.mjs` | Mesmas asserções de idempotência, rodízio e conclusão de página, agora com a fachada de propriedades e reserva autorizada identificada |
| Contexto e evidências | `README.md`, `Contexto/{README,ATUAL,DECISOES,PENDENCIAS}.md`, esta rodada, `docs/chamados/README.md`, `docs/chamados/frente-a/TESTES.txt`, `docs/banco/INTEGRACOES_GOOGLE.md` | Ponto de parada, contrato e reprodução |

## Paridade e decisões preservadas

Fontes conferidas no [acervo](../../acervo/README.md) do legado `01f944dd429880365e681a8cfb2c3746f5243930`, sob `acervo/legado-apps-script/sistemas/`. A limpeza das marcas pertence à plataforma. O legado não tinha o serviço de chamados.

| Regra antiga e fonte | Contrato mantido na plataforma | Prova local |
|---|---|---|
| TRT-03, `trancamento-total/formulario/src/Codigo.gs`, `enviarRecibo_` | Recibo e CC distinto. S-01 limita o CC ao contato atual da própria pessoa. O noReply antigo não substitui a rota Gmail vigente, conforme REV-03 e Dot. | `p4_trt_destinatarios`, TRT no Chromium, AT-05A |
| DIP-04, `emissao-diplomas/src/DiplomasBackend.gs`, `enviarEmailInstitucional_` | Nome, CC, CCO e resposta separados. Rascunho, envio e ID na conta do Serviço. A comunicação só se confirma com o retorno. | AT-05A, P3, DIP e B7 no Chromium |
| Mesmo arquivo, `garantirPastaAlunoCentral_` e `garantirPastaAlunoCentralSemTrava_` | Reutilizar a pasta e evitar trava reentrante. DOC-R10 preserva a ordem de resolução e a pasta provisória do pedido. | AT-04A, `p4_doc_anexos`, `p4_doc_anexos_formulario` |

Não mudaram manifestos, escopos, política dos portais, destinatários, formulários, migrations, infraestrutura ou rotas de consulta dos alunos. Sem Frente B, C, 1A, OTP, cargos ou núcleo de chamados.

## Provas locais

**REV-01.** Com marca ENVIANDO, autorização prévia e exceção de cota apenas na gravação de ENVIADA, reapresentei a mensagem três vezes com reservas distintas. O executor da base fez três envios no simulador e informou três falhas reprocessáveis. O candidato enviou uma vez, devolveu o identificador e impediu os dois envios seguintes. A prova do executor foi complementada pelo fluxo com a API e o D1.

**AT-14A.** O relógio do Worker foi deslocado. O teste de fronteira manteve fixo o instante do SELECT no D1 local e comparou 34, 35, 35 dias mais 1 ms e 36 dias. A rota normal também foi executada com o relógio nativo do D1. O teste de 500 pares chegou ao D1 com três parâmetros. Outro teste repartiu 502 pares em 500 + 2. Foram exercitados recusa de cliente, tipo, ambiente e conta, mensagem desconhecida, divergência de ID, falha, cancelamento, incerteza, resposta malformada, indisponibilidade, releitura, limite de 200 e retomada no mesmo dia. Com espaço insuficiente, o recibo ficou pendente com zero tentativas. Após a limpeza, reprocessar a mensagem enviada foi recusado.

A falha da primeira marca não chamou o Gmail. A da segunda preservou o ID e a conclusão. Houve também expiração antes e depois da entrega, perda da resposta depois de confirmar no D1, Gmail que entrega e lança, autorização prévia com falha da segunda marca e perda da conclusão. No último caso o vencimento levou a ENVIO_INCERTO e uma nova tentativa exigiu outra confirmação humana. Uma marca ENVIANDO residual não é apagada, mesmo se o D1 já tiver registrado sucesso.

**AT-04A.** Seis threads entraram pelo doPost com seis PDFs sintéticos de 10 MiB, cinco pessoas e dois arquivos da mesma pessoa. Barreira de concorrência e índice de pastas compartilhados em memória. Arquivos e bilhetes simulados, SHA-256 calculado sobre os bytes. Houve seis resultados de conteúdo distintos, cinco pastas, uma aquisição por arquivo e uma conclusão de e-mail enquanto o primeiro upload detinha a trava de script. Também foram testados espera esgotada, criação com resposta perdida, movimento fora da trava e ensaio de conclusão perdida. Os testes de bilhete e DOC-R10 usam separadamente a API e o D1 local.

**AT-05A.** A fachada simulada recebeu PARA, CC, CCO, nome, Reply-To presente e ausente, preservou a lista da homologação e devolveu o ID do Gmail no replay, sem segundo rascunho. Verificação de remetente efetivo e cabeçalhos ainda depende de caixa de teste.

### F-11 em 60 dias

O mandato não fixa volume institucional. Adotei **80 mensagens por dia e o dobro** como hipóteses de ensaio. O simulador manteve um diário de entregas independente das propriedades, duas entregas incertas por cenário nos dias 8 e 20, IDs de Gmail sintéticos de 16 caracteres e o Worker indisponível nos dias 42 a 44. O ciclo processou até dez tarefas por minuto simulado enquanto havia fila.

| Mensagens/dia | Entregas distintas | Confirmadas | Incertas retidas | Pico em bytes | Fila após 3 dias | Ciclos para drenar com o dia de retorno |
|---:|---:|---:|---:|---:|---:|---:|
| 80 | 4.800 | 4.798 | 2 | 204.740 | 240 | 32 |
| 160 | 9.600 | 9.598 | 2 | 409.220 | 480 | 64 |

Zero duplicações, zero falhas por espaço e zero mensagens pendentes ao fim. A retomada ocupou 32 e 64 janelas de um minuto, sem medir latência do Workspace. A ocupação final coincidiu com a do dia anterior. A diferença de 142 bytes desde o dia 40 corresponde a duas marcas confirmadas adicionais quando as incertas saíram da janela e continuaram protegidas. Mais incertezas, IDs maiores e outras propriedades reduzem a capacidade. O teste não garante estabilidade sob acúmulo indefinido.

## Validação e pendências

- **222/222** testes em Node 22.24.0 com D1 local do Wrangler 4.170.0, migrations existentes em cópia descartável, Google e tokens de teste. Inclui 21 casos novos, integração pelo Worker da equipe, segurança, fila, reconciliação, anexos, TRT, HAB, EXC, TRP, COL, DIP, MIX e BUSP.
- **3/3** jornadas no Chromium 158, em loopback, com D1 local e Google fictício. Duas de Colação, incluindo configuração, anexos, identificação, documentos e comunicações. Uma de Trancamento Total, incluindo resposta perdida, troca de conta, gerenciador e acessibilidade. O Chromium do sistema estava incompleto e o download do Playwright foi recusado. Usei o executável do pacote `@sparticuz/chromium` 158.0.1 instalado fora do repositório. Sem alteração de dependências.
- `node scripts/verificar.mjs --etapa dados` **falhou**. A cópia limpa de `419cc7a` e o candidato deram as mesmas 22 ocorrências nas mesmas linhas da REV-02, 20 do remetente proposto e duas de exemplos de endereços. Zero introduzidas pelo delta. A lista de permissões e o pacote documental original ficaram intactos.
- `npm run validar:local` **BLOCKED**. O validador conferiu os 3.301 arquivos da árvore técnica contra os blobs, sem divergências. Este executor não dispõe de Docker. As provas direcionadas não substituem a validação em contêiner nem a CI completa. Não integrar enquanto houver pendências.

## Ordem protegida e volta

Ensaio local de compatibilidade com D1 descartável e fachada simulada. Carreguei por `node:vm` os dois JS de `419cc7a`, em seguida o candidato e depois a versão anterior, com o mesmo Worker candidato e as mesmas propriedades. Em cada etapa criei um recibo e executei dois ciclos. Houve uma, duas e três confirmações acumuladas, nenhuma duplicação, sem chamada à rota nova pela versão anterior. A verificação de chaves estrangeiras não encontrou ocorrência. É um ensaio de código, sem publicação ou restauração de banco.

1. Com autorizações próprias, testar antes em ambiente isolado, conta de teste, lista fechada de destinos e arquivos sintéticos. Anotar as versões anteriores do Worker, do projeto e da implantação Web App, o estado do gatilho e o ponto de retorno do banco. Interromper o gatilho e esperar as execuções em curso. Conferir reservas e incertezas sem remover marcas.
2. **Worker antes do Apps Script.** Após revisão e integração autorizadas, seguir o [procedimento do operador](../../docs/portal/PUBLICAR.md). Conferir a rota no Worker da equipe com e sem autenticação e a recusa no portal do aluno. Verificar que o adaptador anterior ainda funciona. Sem migration da Frente A.
3. Só então instalar os dois JS do mesmo SHA com o manifesto do ambiente inalterado e atualizar a implantação Web App correspondente. Conferir conta única do gatilho, versões, ambiente e propriedades. Executar F-11 e AT-04A/05A/14A conforme o [mandato](../../docs/chamados/rev-02/MANDATO_GPT_FRENTE_A.md), medir tempo, ocupação e cotas reais, conferir arquivos, destinatários, remetente, Reply-To, ID, callbacks e ausência de duplicação. Ensaiar a volta na conta de teste. Produção só com evidências e nova autorização.
4. Em falha, parar o gatilho, aguardar os ciclos, repor a versão anterior do script e do Web App e preservar as propriedades. O Worker pode permanecer, com a rota sem uso. Conferir toda reserva vencida e marca em curso, inclusive `ENVIANDO:<reserva_id>`, antes de retomar. A versão anterior tem o defeito reproduzido. Não liberar reenvios em dúvida.
5. **Antes de qualquer recuperação do D1, manter o gatilho parado.** Uma restauração não desfaz entregas do Gmail. Reconciliar fila, tentativas e marcas com os efeitos já ocorridos antes de religar. Incerto só se reenvia com nova decisão humana. Nenhuma recuperação foi executada.

Fontes dos limites técnicos consultadas em 27/12/2026 – [cotas do Apps Script](https://developers.google.com/apps-script/guides/services/quotas) e [limites do D1](https://developers.cloudflare.com/d1/platform/limits/).
