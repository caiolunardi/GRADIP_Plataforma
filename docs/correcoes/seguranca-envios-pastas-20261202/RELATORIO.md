# Correções prioritárias S-01 e SEG-007 — entrega para revisão

02/12/2026, São Paulo. Implementação ChatGPT/Codex, autorizada pelo responsável. Base de produto: `d40dfe4a17aefa8da3ea748d3662c379bb5ed397`, árvore `dbb7badc25ae415d3cb10f11d925bb0110d9bda7`. Branch: `fix/seguranca-envios-pastas-20261202`.

## Resultado

Código corrigido e verificado localmente. Revisão independente do Grok e integração/publicação ainda não executadas. Nenhuma migration, escrita remota, uso de conta Google, envio de e-mail real, operação em Drive real, merge ou deploy nesta entrega.

| Item | Antes | Depois |
|---|---|---|
| S-01 — recibo | Contato declarado diferente do login podia entrar em CC sem vínculo com o cadastro | Só entra se for contato atual da mesma pessoa; conferência SQL dentro do batch |
| S-01 — aviso/indeferimento | Contato do pedido era copiado livremente | Mesma conferência, usando a pessoa solicitante, não o servidor que executa |
| S-01 — fila anterior | A remessa incluía todos os destinatários persistidos | O Worker reconfere os CC de mensagens TRT ao entregá-las ao adaptador, incluindo mensagens antigas e contatos removidos depois de enfileirar |
| SEG-007 — pasta legada | Busca apenas da primeira página, sem sinalizar truncamento | Percorre páginas, considera token mesmo em página vazia, deduplica IDs e só então decide ausência/unicidade |
| SEG-007 — busca inconclusiva | Podia interpretar resultado parcial como ausência/unicidade | Recusa `BUSCA_DA_PASTA_INCOMPLETA` por sinal de incompletude, repetição de token ou limite com continuação, sem criar pasta/arquivo |
| S-08/S-14 — conferência | Entrada da API direta é distinta da entrada filtrada do portal | Teste local confirma o manifesto previsto e a recusa de bilhete avulso no portal. Não altera a API direta nem comprova a implantação real |

## Decisões preservadas

O contato informado permanece no pedido; não atualiza o cadastro nem recebe autorização de envio por ser digitado. O destinatário principal permanece o e-mail de envio definido pelo fluxo existente. Contato alternativo válido continua aceito sem restrição nova de domínio. Login alternativo, Gmail e Web App anônimo com bilhete permanecem.

A fila histórica não é apagada ou reescrita. O filtro protege a remessa dos CC de mensagens `trt`; os outros módulos mantêm sua política. A lista estática de homologação não é convertida em lista de todos os alunos em produção. O formulário explica ao aluno a regra de cópia.

A pasta já registrada continua tendo precedência. A comparação exata do Nº USP e a recusa de múltiplas pastas continuam no núcleo. A consulta faz até 100 páginas de até 100 itens; se esse limite for insuficiente, não cria uma pasta por suposição. O simulador agora respeita `pageSize`, `pageToken` e a solicitação de `nextPageToken` na máscara de campos.

## Validação executada

| Grupo final | Resultado | Evidência |
|---|---:|---|
| Banco completo | 298/298, saída zero | `evidencias/banco-completo.log` |
| Interface | 171/171, saída zero | `evidencias/frontend.log` |
| Operador, login alternativo e portal real simulados | 20/20, saída zero | `evidencias/operador.log` |
| Build aluno | Aprovado | `evidencias/build-aluno.log` |
| Build servidores | Aprovado | `evidencias/build-servidores.log` |
| Migrations | 147/147 verificações | `evidencias/migracoes.log` |
| Sintaxe dos dois arquivos Apps Script | Aprovada por `node --check` | Comandos em `evidencias/COMANDOS.md` |
| Whitespace/conflitos do diff | Aprovado por `git diff --check` | Comandos em `evidencias/COMANDOS.md` |

São 489 testes finais aprovados, sem contar novamente os testes direcionados. O banco contém 18 casos novos: nove de destinatários, oito de paginação e um da entrada pública prevista.

A primeira bateria de regressão ainda contra o produto original teve 21 casos: nove passaram e 12 falharam pelas barreiras ausentes. Está em `evidencias/antes.log`. Depois da correção, os 44 testes direcionados passaram; os três controles acrescentados depois dessa bateria estão incluídos nos 298 finais.

Os testes antigos que esperavam CC agora cadastram explicitamente o contato próprio nos seus fixtures positivos. As asserções de cópia foram preservadas. No teste do portal real, o contato livre passa a ser explicitamente excluído e há um segundo envio para o contato institucional da mesma pessoa, mantendo a cópia válida com login alternativo.

### Tentativas anteriores, sem confundir com defeito do produto

- `ambiente-modelo-ausente.log`: o temporário D1 da auditoria havia sido removido. Foi recriado localmente antes da bateria válida.
- `tentativa-fixture.log`: a primeira versão dos testes novos omitia `origem` no cadastro fictício e tentava inserir um destinatário que a versão anterior já havia incluído. O fixture foi corrigido antes da bateria `antes.log` usada como prova.
- `operador-expectativa-antiga.log`: uma asserção antiga exigia a cópia livre que está sendo corrigida. Foi substituída pela exclusão explícita e pela cópia positiva para contato próprio; os 20 testes finais passaram.
- `banco-tentativa-interrompida.log`: a primeira execução completa foi interrompida sem resumo final. A coleta recebeu timeout da revisão automática de permissão; isso não foi uma conclusão de insegurança do teste. A execução local foi repetida e terminou com 298/298. A tentativa incompleta não é contada.
- A primeira chamada de build procurava o executável Vite no diretório que continha apenas as ferramentas do banco. Os builds finais usaram Vite 7.1.0 já disponível, sem instalar ou atualizar dependências.

## Limites e aplicação posterior

A rechecagem de destinatário é na geração e na preparação da remessa. Não revoga mensagem que já foi entregue ao adaptador ou Gmail. A atualização pelo operador deve considerar tarefas já em andamento e publicar o Worker corrigido antes de retomar o consumo. Não há reenvio automático decorrente desta correção.

A parte de destinatários é aplicada no Worker. A parte de paginação exige atualizar também o código e a versão implantada do Web App do adaptador. Atualizar só o Apps Script não aplica S-01; apenas copiar código sem atualizar a versão do Web App pode deixar o envio direto na versão antiga. Nenhuma dessas ações foi executada aqui.

Os testes usam D1 local e Google simulado. Não comprovam ACLs reais, implantação efetiva, cotas, comportamento de duas execuções reais do Google ou entrega real de e-mail. A consulta pública à documentação oficial da API de paginação foi somente leitura de documentação: https://developers.google.com/workspace/drive/api/reference/rest/v3/files/list .

Não foram implementados crons, revisão de erros internos, CSP, limitação de recusas ou os demais refinamentos da auditoria. O desenvolvimento dos formulários pode continuar após a revisão destas correções, mantendo as condições de abertura já registradas.

## Revisão independente

Entregar ao Grok o [roteiro de revisão](REVISAO_GROK.md), o diff do PR e o SHA de seu HEAD. As evidências e os comandos estão nesta pasta. O parecer deve avaliar as correções e regressões, sem usar produção e sem transformar o resultado local em homologação de Google ou Cloudflare.
