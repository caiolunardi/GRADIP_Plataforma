# Mandato 10 — Correções do P3 após auditoria independente

## Objetivo e base

Corrija os quatro achados bloqueantes da auditoria independente do mandato 09 e responda às três ressalvas. O objeto auditado é o PR #22, HEAD **`61707c90f80066e8ff658eb9d600057336ba9508`**, branch `claude/p3-acesso-adaptador`, base `claude/p2-migrations-nucleo` em `0179512bea7de832b0888031e8e1f505182f625a`. Continue nesse PR em rascunho, sem merge. Confira o HEAD antes de começar e registre eventual mudança de base.

Leia primeiro o parecer independente, a reprodução e as observações JSONL em `docs/auditorias/banco-p3-20261117/` **na branch do auditor `audit/chatgpt-p0-banco-claude-20261115`**. O contexto de revisão é `Contexto/rodadas/2026-11-17-057-banco-p3-auditoria-mandato-09.md`, nessa mesma branch. O parecer não estará automaticamente no seu checkout. Use o conteúdo efetivo dos documentos, em vez de apenas o resumo do chat.

O P2 está aceito. DP-02, DP-09, DP-10 e DP-21 foram aprovadas pelo responsável na chefia do Serviço de Graduação, conforme D-045 e rodada 055 da branch do auditor. Não reabra essas aprovações. Os prazos de sessão/bilhete propostos ainda não foram aprovados; mantenha-os parametrizados e apresentados como propostas. A D-042 determina validação local sem GitHub Actions. A D-040 mantém as operações remotas com o responsável.

## 1. P3-B-01 — Documento gerado só fica pronto depois do preenchimento

O erro já foi reproduzido carregando **Nucleo.js e Codigo.js reais**, com Google simulado: a cópia fica marcada por `gradipTarefa`, a abertura para preenchimento falha, e a repetição devolve SUCESSO sem substituir nenhum campo.

Entregue um estado/protocolo de geração que separe cópia iniciada de conclusão. A mesma tarefa deve retomar ou reconstruir controladamente seu trabalho incompleto e somente devolver sucesso depois do preenchimento/finalização. Não trate a simples existência da cópia marcada como prova suficiente. Se optar por reconstruir, preserve a referência correta, o rastro da tentativa e o tratamento da cópia parcial.

Teste falha imediatamente depois da cópia, depois de parte das substituições e depois da finalização antes da resposta ao Worker. Verifique conteúdo, resultado e quantidade de objetos. Exercite os argumentos da fachada real; um mock atômico de `docs.gerar` não cobre a falha observada. Inclua repetição após conclusão íntegra.

## 2. P3-B-02 — Recuperação do envio direto com bilhete

Hoje uma falha depois de `bilhetes/usar` deixa o documento `AGUARDANDO_TRANSFERENCIA`, o bilhete usado e a repetição impedida por `BILHETE_USADO`. A emissão cria outro documento e não resolve a transferência já iniciada.

Projete e implemente recuperação autenticada para o mesmo documento e intenção. Pode usar reserva/recibo de transferência, conclusão idempotente e/ou reemissão controlada, desde que documente a escolha. Preserve uso único do efeito, titularidade, formato, tamanho, hash, prazo, trilha e validações no batch. Não libere a reutilização irrestrita do token nem confie apenas em estado capturado no adaptador. O resumo do arquivo permitido não pode ser trocado na retomada.

Cubra perda da resposta de consumo, falha antes de criar o arquivo, criação com resposta perdida, conclusão com resposta perdida, duas chamadas concorrentes, repetição depois do sucesso e prazo vencido. Demonstre ausência de duplicatas e um destino explícito para transferências que não possam ser retomadas. Conserve os casos negativos de conteúdo divergente e bilhete de outra intenção. Não exponha token em log ou auditoria.

Se alterar esquema, atualize DDL anotado e gere a migration pelo roteiro oficial. As migrations 0001–0008 já aplicadas na homologação são imutáveis. As 0041–0044 desta entrega ainda não foram aplicadas remotamente, conforme as evidências disponíveis; registre o que mudar e qual revisão deverá ser aplicada. Não altere arquivos/registro de banco compartilhado sem comprovar essa premissa.

## 3. P3-B-03 — Cobertura da reconciliação além da primeira página

O teste independente usa 101 documentos e duas rotinas em dias diferentes. O sistema gera duas páginas idênticas de 100, e nunca inclui o documento mais antigo.

Entregue continuação ou rodízio persistido que cubra o conjunto, com ordenação estável e trabalho limitado por ciclo. Documente quando um ciclo de cobertura termina e como ele recomeça. Inclua pastas e arquivos, empate de datas, novas inclusões durante o ciclo, retomada e deduplicação. Demonstre uma divergência encontrada no registro que antes ficava fora. Preserve o limite de consumo; retirar o LIMIT não atende ao aceite.

## 4. P3-B-04 — Preservar Para, CC e CCO no Gmail

O banco e o Worker distinguem os papéis; o adaptador achata todos em `para`, expondo CCO no campo visível. Corrija núcleo e fachada para preservar os papéis até a chamada real. A lista fechada de destinos da homologação precisa validar Para, CC e CCO. Valide também o caso sem destinatário Para, se ele for suportado pelo contrato; se não for, recuse com código explícito antes de enviar.

O teste deve executar a fachada e verificar os argumentos de `GmailApp.createDraft`, incluindo `cc` e `bcc`. Garanta que CCO não apareça em Para/CC e que nenhum destinatário fora da lista de teste receba. Mantenha marca de envio, estado incerto e proibição de reenvio automático. Se um papel continuar sem suporte, recuse-o explicitamente, documente a limitação e comprove que nada foi enviado.

## 5. Ressalvas que exigem resposta

1. **P3-NB-01:** normalização dos bytes antes de inspecionar o formato. A prova com Array de bytes com sinal aceita PDF e recusa PNG/JPEG; o mock anterior usa Buffer. Exercite as duas representações, PNG com assinatura completa e conteúdo inválido. Registre que a conferência no runtime Google ainda é um passo de homologação, sem inventar essa execução.
2. **P3-NB-02:** atualização da 0042 sobre P2 populado. A migration falha se houver tarefa P2 válida em `EM_EXECUCAO`. Entregue preflight com parada clara e procedimento para ausência/tratamento de reservas antigas, ou transição consistente. Teste caminho permitido e caminho recusado. Não apague tentativas nem reenvie mensagem incerta para liberar a migration.
3. **P3-NB-03:** torne o roteiro de homologação executável antes de pedir ação ao responsável. Com `workers_dev: false` e sem rota, o deploy indicado não produz o endpoint exigido por `WORKER_URL`. Prepare definição parametrizada do alvo/URL e cliente ou receitas de ensaio que cubram login e operações, sem pressupor telas que ainda são protótipos. Preserve confirmação de conta, banco e UUID, ausência de segredos no Git e preparação local verificável. Confira também quais públicos OAuth pertencem ao login dos portais e ao projeto do Apps Script; não suponha que dois clientes distintos tenham o mesmo `aud`.

## 6. Evidência e entrega

- Converta as reproduções em regressões que **falhem no SHA auditado e passem na correção**. Registre para cada achado o caso, o esperado, o obtido e o comando. O programa do auditor sai 0 ao constatar os defeitos; seu exit 0 não é o critério de correção.
- Execute o roteiro completo em D1 local vazio com as migrations, segunda aplicação, FK, catálogo e todos os testes anteriores. Verifique também expansão de banco P2 populado. Preserve C12/C13, conta de setor, disputa/expiração de reserva, selo/âncora, DP-10 e DP-21.
- Use dados fictícios, relógio controlado nos cenários temporais e Google simulado. Nada de Cloudflare remota, deploy, Google real, gatilho real ou envio real nesta rodada. Não adicione CI.
- Atualize a matriz, P3.md, P3_HOMOLOGACAO.md e documentação de integração afetada. Registre SHA inicial, SHA de código testado, SHA final, árvore limpa, versões, comandos, códigos de saída e os limites do simulador. Se as evidências entrarem depois do SHA testado, mostre que a diferença é só documental.
- Registre a próxima rodada disponível depois da 057, atualize ATUAL/PENDENCIAS e cite a auditoria por referência estável. Não marque aceite independente ou aprovação dos prazos em nome do usuário. Não prometa homologação com Google real a partir dos mocks.

Devolva o PR #22 em rascunho, sem merge, com tabela de resposta para P3-B-01 a P3-B-04 e P3-NB-01 a P3-NB-03, provas e pendências remotas delimitadas. A próxima etapa será reauditoria independente; depois dela, o responsável decide os prazos e conduz a homologação segundo a D-040.
