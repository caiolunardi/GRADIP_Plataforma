# Auditoria independente do P3 — mandato 09

17/11/2026, São Paulo. Objeto: PR [#22](https://github.com/caiolunardi/GRADIP_Plataforma/pull/22), branch `claude/p3-acesso-adaptador`, HEAD `61707c90f80066e8ff658eb9d600057336ba9508`, sobre o P2 aceito `0179512bea7de832b0888031e8e1f505182f625a`.

**Veredito: o P3 local precisa de correções antes do aceite e da homologação.** A suíte declarada pelo autor passou na reexecução independente. Quatro falhas adicionais foram reproduzidas em retomada de documentos, envio direto, cobertura da reconciliação e cópia oculta de e-mail. São falhas do código proposto, observadas localmente com dados fictícios. Nenhum envio, vazamento ou incidente em serviço real foi demonstrado.

O aceite do P2 e as aprovações institucionais da DP-02, DP-09, DP-10 e DP-21 permanecem os registrados na D-044 e D-045. Não se pede nova aprovação dessas decisões. [Mandato 09 e decisões aprovadas](https://github.com/caiolunardi/GRADIP_Plataforma/blob/34be828ddadac25fec0969115edbb9bffbeff5e6/Contexto/rodadas/2026-11-17-055-banco-decisoes-p3-mandato-09.md).

## 1. Evidência independente

| Conferência | Obtido |
|---|---|
| `p3-local/reproduzir.sh` | código 0; 128 testes, 128 passam, 0 falham |
| Casos registrados na matriz | 46 |
| Pasta de migrations | 67/67 |
| Catálogo local | 5/5 |
| Aplicação | 12 migrations em D1 local vazio; segunda aplicação sem pendências |
| Provas adicionais | quatro bloqueantes e dois achados condicionais reproduzidos |
| Serviços externos | nenhum D1 remoto, Worker publicado, Google real ou dado institucional |

O autor executou `86db1aac208c6b5c8de6622c49c94ae05b49fa45`. O commit seguinte `61707c9` acrescenta documentação e evidências, sem mudar código, configuração, migrations ou testes. A árvore integral do HEAD foi reconstituída pelo conector GitHub e conferida pelo hash Git `b058cbb6b10672db809d0a87d2beefbc487fd679`. A reexecução final usa esse HEAD com árvore limpa. Versões, comandos, resumos e hashes estão em [REEXECUCAO.md](REEXECUCAO.md). O programa independente está em [provas_adversariais.mjs](provas_adversariais.mjs) e suas observações em [provas_adversariais.jsonl](provas_adversariais.jsonl).

O programa de provas termina com 0 quando reproduz o comportamento descrito neste parecer. Esse código **não** significa que os defeitos estejam corrigidos. Ele deverá ser convertido em testes de regressão que exijam a conduta correta.

## 2. Achados bloqueantes

Os identificadores abaixo pertencem a esta auditoria P3. Não são os B-01/B-02 históricos do P0, já encerrados.

### P3-B-01 — Retomada de geração aprova cópia ainda não preenchida

**Local:** [Nucleo.js, linha 78](https://github.com/caiolunardi/GRADIP_Plataforma/blob/61707c90f80066e8ff658eb9d600057336ba9508/adaptador/apps-script/Nucleo.js#L78) e [Codigo.js, linha 68](https://github.com/caiolunardi/GRADIP_Plataforma/blob/61707c90f80066e8ff658eb9d600057336ba9508/adaptador/apps-script/Codigo.js#L68). Contrato afetado: retomada/idempotência dos sete tipos de tarefa, mandato 09, itens 4 e 5.

A fachada grava `gradipTarefa` ao copiar o modelo. O preenchimento ocorre depois, por `DocumentApp.openById` e `replaceText`. Se houver falha entre a cópia e o preenchimento, a tarefa retorna `FALHA_REPROCESSAVEL`, mas a cópia marcada já existe. Na próxima tentativa, o núcleo encontra a marca e retorna `SUCESSO` sem preencher nem validar o documento.

**Reprodução:** código real das duas camadas em VM, com serviços Google simulados. A cópia tem sucesso; a abertura falha uma vez por cota fictícia. A segunda execução retorna `SUCESSO`, com uma única abertura e **zero campos preenchidos**. Não foi necessário substituir o algoritmo de geração por um mock atômico.

**Correção e aceite:** distinguir cópia iniciada de documento pronto. Retomar o preenchimento ou reconstruir de forma controlada a cópia incompleta; publicar a conclusão somente após finalizar e conferir o resultado. Exercitar falha após a cópia, após uma substituição e depois de finalizar antes da resposta ao Worker. Uma tarefa concluída não pode apontar uma cópia incompleta nem produzir duplicatas na retomada.

### P3-B-02 — Consumo do bilhete deixa envio sem retomada após falha parcial

**Local:** [Nucleo.js, linha 154](https://github.com/caiolunardi/GRADIP_Plataforma/blob/61707c90f80066e8ff658eb9d600057336ba9508/adaptador/apps-script/Nucleo.js#L154), [doc.mjs, linha 138](https://github.com/caiolunardi/GRADIP_Plataforma/blob/61707c90f80066e8ff658eb9d600057336ba9508/worker/banco/modulos/doc.mjs#L138) e migration `0044`. Contrato afetado: ensaio DP-08(c), uso único e consistência da transferência.

O Worker marca o bilhete como usado antes de gravar no Drive. Uma falha na criação do arquivo interrompe o fluxo antes de concluir a transferência. O adaptador gera outra `execucao_id` na repetição, e o Worker responde `BILHETE_USADO`. A API entregue não oferece retomada/reemissão para o mesmo documento; a emissão cria outro documento e `doc_bilhetes.documento_id` é único.

**Reprodução:** API real sobre D1 local, token Google de teste e Drive simulado. Depois de uma única falha na criação, o documento permanece `AGUARDANDO_TRANSFERENCIA`, `usado_em` está preenchido, `concluido_em` está vazio. A repetição retorna `BILHETE_USADO` e não tenta criar o arquivo de novo.

**Correção e aceite:** entregar um protocolo autenticado de retomada, conclusão idempotente e/ou reemissão controlada para o mesmo documento. Conservar vínculo, prazo, conteúdo autorizado e trilha; não transformar o bilhete em autorização irrestrita reutilizável. Cobrir perda da resposta de consumo, falha antes de criar no Drive, arquivo criado com conclusão perdida e repetição após sucesso. Demonstrar que não ficam documento preso, arquivo órfão ou cópia duplicada no caminho recuperável; definir o tratamento explícito dos casos irrecuperáveis.

### P3-B-03 — Reconciliação diária nunca alcança os registros além dos 100 mais recentes

**Local:** [int.mjs, linha 249](https://github.com/caiolunardi/GRADIP_Plataforma/blob/61707c90f80066e8ff658eb9d600057336ba9508/worker/banco/modulos/int.mjs#L249) e [rotinas.mjs, linha 45](https://github.com/caiolunardi/GRADIP_Plataforma/blob/61707c90f80066e8ff658eb9d600057336ba9508/worker/banco/rotinas.mjs#L45). Contrato afetado: reconciliação diária do mandato 09, item 6.

A tarefa usa `ORDER BY quando DESC LIMIT 100`. Não há cursor, continuação ou estado de cobertura. A chave de deduplicação admite uma conferência por dia. Dias seguintes selecionam novamente os mesmos itens mais recentes; os mais antigos podem permanecer sem conferência indefinidamente.

**Reprodução:** 101 documentos fictícios `NO_DRIVE`, com datas distintas, e duas chamadas diárias à rotina. Ambas retornam `SUCESSO` e geram páginas de 100 itens idênticos. A união contém 100 documentos; o mais antigo fica fora.

**Correção e aceite:** paginação ou rodízio persistido com cobertura demonstrável e limite de trabalho por execução. Usar desempate estável para datas iguais. Testar mais de uma página, mistura de pastas e arquivos, retomada, crescimento do conjunto e uma divergência no registro que antes ficava fora. O dimensionamento deve respeitar as cotas; não basta retirar o limite.

### P3-B-04 — Destinatário CCO é colocado no campo visível Para

**Local:** [Nucleo.js, linha 60](https://github.com/caiolunardi/GRADIP_Plataforma/blob/61707c90f80066e8ff658eb9d600057336ba9508/adaptador/apps-script/Nucleo.js#L60), [Codigo.js, linha 82](https://github.com/caiolunardi/GRADIP_Plataforma/blob/61707c90f80066e8ff658eb9d600057336ba9508/adaptador/apps-script/Codigo.js#L82), `int_mensagem_destinatarios.papel` na `0005` e `int.mjs`, linha 81.

O banco distingue `PARA`, `CC` e `CCO`, e o Worker envia o papel ao adaptador. O núcleo transforma todos os destinatários numa única lista `para`. A fachada real passa essa lista como primeiro argumento de `GmailApp.createDraft`, sem `cc` ou `bcc`.

**Reprodução:** mensagem fictícia com um destinatário `PARA` e outro `CCO`, executada pelo núcleo e pela fachada reais com `GmailApp` simulado. O rascunho recebe os dois no argumento visível `para`, não recebe `bcc` e retorna `SUCESSO`. Não houve envio real. A [referência do GmailApp](https://developers.google.com/apps-script/reference/gmail/gmail-app#createDraft(String,String,String,Object)) oferece opções distintas `cc` e `bcc`.

**Correção e aceite:** preservar os três papéis até a chamada real, com a lista de destinos de homologação aplicada a todos. Acrescentar teste que inspecione os argumentos da fachada, inclua CC/CCO e comprove que a retomada não reenvia. Alternativamente, recusar explicitamente os papéis ainda não suportados antes de qualquer envio, documentando a limitação; nunca convertê-los silenciosamente em Para.

## 3. Achados não bloqueantes e condições operacionais

| ID | Evidência e limite | Providência |
|---|---|---|
| P3-NB-01 — bytes com sinal | A simulação com os mesmos bytes em `Array` com sinal reconhece PDF, mas recusa PNG e JPEG. O mock atual usa `Buffer` sem sinal. A fachada usa `Utilities.base64Decode`, cujo contrato é `Byte[]`. A auditoria não executou o runtime Google; o comportamento de integração fica condicionado à conferência nele. | Normalizar os bytes para a inspeção e conferir a assinatura PNG inteira. Acrescentar testes de PDF/PNG/JPEG com as duas representações. Na homologação, registrar o comportamento de bytes fictícios sem conteúdo pessoal. [Utilities](https://developers.google.com/apps-script/reference/utilities/utilities#base64Decode(String)). |
| P3-NB-02 — pré-condição da 0042 | SQLite em memória com as oito migrations P2 e a 0041: a 0042 passa sem tarefa ativa e falha com `CHECK constraint failed` se houver uma tarefa P2 válida em `EM_EXECUCAO`. A nova coluna nasce `NULL` e exige reserva não nula para esse estado. Não foi demonstrado que a homologação atual tenha tarefa nessa situação. | Conferir/registrar ausência de reservas antigas antes da aplicação ou entregar transição preservando a história e o desenlace incerto. Nunca limpar ou reenviar mensagem incerta automaticamente para contornar o CHECK. Testar atualização de banco P2 populado. |
| P3-NB-03 — roteiro remoto ainda não operacional | O passo 2.3 manda publicar, mas a configuração mantém `workers_dev: false` e não define rota/domínio. `WORKER_URL` depende dessa escolha. A criação das atribuições “pela tela” também depende de cliente de ensaio que não acompanha o roteiro. | Preparar configuração local gerada com alvo conferido, URL acessível e cliente/receitas concretas para exercer H-01 a H-40. Conservar IDs e segredos fora do Git. Validar localmente a preparação; a execução remota segue a D-040. |

Esses três itens devem ser respondidos na correção e estar resolvidos ou explicitamente delimitados antes dos passos remotos afetados. O primeiro é uma lacuna de fidelidade do simulador, e o segundo tem pré-condição que pode ser satisfeita sem mudar a migration. Não foram promovidos a incidentes reais nem a novos bloqueios do P2 aceito.

## 4. Acesso, auditoria e decisões do responsável

Os testes de login, cookie, proteção contra requisição forjada, autorização por perfil/recurso, conta de setor, C12/C13, selo, âncora, retenção da navegação e omissão de valores passaram nos cenários locais. A revisão não identificou novo impedimento nesses caminhos dentro do recorte examinado. Isso não homologa o Google, o navegador, o transporte do Web App, a capacidade de produção ou todas as combinações de acesso.

Recomendo manter o token de identidade do Google nesta etapa. Os testes usam chaves RSA fictícias; eles verificam a implementação criptográfica e as recusas, mas não comprovam quais `aud`, `hd`, cotas e latências o Apps Script real terá. A escolha final continua apoiada no ensaio de homologação. O HMAC alternativo do adaptador não se confunde com o HMAC da impressão de idempotência já adotado no núcleo.

| Proposta do Claude | Recomendação do auditor | Situação |
|---|---|---|
| Sessão da equipe de 8 h, absoluta | favorável como ponto inicial | aguarda decisão do responsável |
| Sessão do aluno de 12 h, absoluta | favorável como ponto inicial | aguarda decisão do responsável |
| Último uso a cada 5 min, sem renovar a sessão | favorável; medir escrita real | aguarda decisão do responsável |
| Bilhete por 10 min | favorável ao prazo, com protocolo recuperável do B-02 | aguarda decisão do responsável |

Uma recomendação favorável do auditor não registra aprovação do usuário. Não atribuir a esses prazos o aval institucional já dado às quatro decisões DP.

## 5. Próximo trabalho

O [MANDATO_10.md](MANDATO_10.md) contém o pedido de correção para o Claude, com base congelada, testes de regressão, tratamento das ressalvas e critérios para a reauditoria. A correção deve permanecer local no PR #22 em rascunho. O parecer e o contexto estão na branch independente do auditor; nenhum arquivo da branch do Claude foi alterado nesta revisão.
