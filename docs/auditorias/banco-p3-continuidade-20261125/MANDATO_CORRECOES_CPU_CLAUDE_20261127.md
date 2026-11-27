# Mandato único — correções de trilha/cota e otimização CPU

Destinatário: GPT/Codex ou Claude, como implementador. Projeto GRADIP_Plataforma. Base de produto publicada em homologação:06949b7beeba4d1d2211ad755722e541b3b74e52, runtime37d47335. Contexto vigente no PR35 e evidências no PR36,d46fea32c5d6d130fd52ef8609c0f65e0997a883. Este mandato prepara uma candidata local; nenhuma publicação durante o B5.

O responsável confirmou, segundo o relatório t88u encaminhado: otimizar primeiro; ele contratará Workers Paid na conta institucional antes da produção. O plano atualFree já foi informado. Essa decisão não é contratação realizada, não autoriza merge/deploy e não encerra E7. Não pedir novamente dados ou permissões já fornecidos. Consultar Contexto/ATUAL,DECISOES,PENDENCIAS,critérios e esta revisão antes de implementar.

## Entrega

Uma branch/PR próprios, com commits separados para GRA-AUD-01,GRA-COTA-01 e otimizaçãoCPU; código e testes proporcionais, comparativo local reproduzível, riscos/limites e plano de smoke/reversão posterior em homologação. Registre os SHAs da base e da candidata. Não mesclar branches de evidência inteiras no produto para obter arquivos de laboratório. Preserve GRA-2-A1 e os formatos existentes.

Grok continua operando o PC, as coletas previstas e o B5. Não lhe delegar framework ou geração pesada. Pode executar o gate/smoke quando houver pacote pronto e autorização de publicação separada. Não tocar em produção, Google, D1 remoto, plano,cron,cpu_ms,Worker publicado,segredos ou permissões reais nesta implementação.

## 1. Correções funcionais

GRA-AUD-01: em worker/banco/modulos/ace.mjs, conta Workspace existente PENDENTE recebe pessoa pelo e-mail no login posterior, mas só pessoa_id é registrada em aud_alteracoes. Acrescente vinculacao com anteriorPENDENTE/novoAUTOMATICA no mesmo predicado e unidade transacional que associam a pessoa. Não alterar evento histórico. Testar promoção única, ausência de pessoa/sem promoção, conta jáAUTOMATICA/MANUAL, trilha antes/depois e ausência de dados privados em logs.

GRA-COTA-01: em adaptador/apps-script/Nucleo.js,deErro, os formatos documentados de excesso de chamadas e tempo diário estão saindo ERRO_GOOGLE. O reprodutor REPRO_COTAS_T82U.mjs da revisão129 demonstra dois casos divergentes e um controle de rate correto, sem Google. Amplie a classificação com testes positivos/negativos e mensagens públicas sanitizadas. Preserve o resultado reprocessável e as tentativas limitadas. O fluxo Gmail que já entregou a chamada ao serviço mantém ENVIO_INCERTO; uma exceção ali não autoriza reenvio automático. Não esgotar cota real nem enviar novo e-mail para testar.

Faça os testes reproduzirem os defeitos na base antes de corrigir. Depois da correção, todos os casos de regressão devem passar. Esta etapa não fecha E2: consumo/contadores reais e alcance da prova local continuam distintos.

## 2. Medir antes de otimizar

Usar a coleta E7_TAIL_LOGIN_20261127.jsonl e E7_RECONTAGEM_20261127.json do PR36 como referência remota, sem repetir a campanha. São64 amostras:12CPU>10ms,7crons com selo e5HTTP; cron com selo mediana16,5ms,pico24ms. Os grupos não são um experimento pareado: não atribuir diferença entre medianas a uma função específica sem perfil local.

Perfilar os caminhos em condições controladas: cron sem pendência/com selos, login com verificador fictício, operação200,operação403 e saída. Separar cold start e cache quente, registrar ambiente/runtime/imagem/carga/tamanhos dos journals e quantidade de amostras. Se diário entrar no benchmark, declarar sua carga; a coleta real28/11 ainda está a cargo do Grok.

Métricas mínimas: CPU identificando o processo/runtime observado, tempo de parede, mediana/p95/máximo,n,contagem de consultas/lotes/hashes quando instrumentável sem alterar o produto público. Node process.cpuUsage sozinho pode excluir o workerd que processa a requisição; não apresentá-lo como CPU do Worker. Se não for possível medir a CPU de workerd com confiabilidade nesse ambiente, declare a limitação, use métricas locais auxiliares honestas e mantenha a conclusão remota pendente. Não instalar profiler remoto ou publicar instrumentação por este mandato.

Executar antes/depois no mesmo ambiente, preferindo repetições alternadas e amostras suficientes; não misturar custo de criar fixture/limpar banco ao custo da invocação sem identificá-lo. Meta operacional: reduzir os caminhos acima de10ms com folga; p95≤8ms é sugestão de engenharia, não novo gate formal. Resultado local abaixo de10ms não homologa o limite remoto.

## 3. Otimizações permitidas após localizar custo

Investigar primeiro selar/rotinaFrequente,loteParaSelar,alteracoesPorEvento,hashDoSelo e o custo do lote genérico. Investigar depois montagem repetida do catálogo/importação HMAC e caminhosHTTP. Evitar refatoração ampla sem ganho demonstrável. Não assumir que a verificação RS256 é o gargalo.

É possível avaliar reutilização de estruturas imutáveis, consultas redundantes ou orçamento de lote. Cada mudança precisa de evidência. Cache por isolate deve isolar banco/configuração/segredo e invalidar quando a chave mudar; não pressupor que qualquer env é sempre o mesmo. Catálogo compartilhado não pode receber mutação de requisição. Nunca cachear sessão, perfil,revogação,decisão de autorização ou resultado que dependa do estado transacional.

Redução de lote precisa comprovar progresso, limites de atraso e drenagem do backlog sob carga; não basta melhorar uma invocação abandonando trabalho. Não suprimir evento da rotina ou desativar selo, proteção HMAC, RS256, origens, permissões ou guarda do batch. Não trocar aud-selo/1 nem a forma canônica, nem diminuir a auditabilidade para alcançar CPU.

## 4. Invariantes e comparação correta

Use a base funcional já corrigida em1 para comparar a otimização de2/3 sobre o mesmo journal, instantes e parâmetros. GRA-AUD-01 acrescenta uma alteração legítima e muda o journal de eventos novos; não exigir os mesmos hashes entre journals diferentes. Compare as mesmas entradas canônicas byte a byte, a corrente completa,ordenação e referências antes/depois da otimização. Conferir também correntes históricas geradas pela base antiga, sem reescrever histórico ou mudar o formato.

Preservar respostas/códigos,trilha,impressão,atomicidade,conclusão de lote,retomada,idempotência e GRA-2-A1 para retornos grandes. Incluir testes de configuração/segredo/binding distintos e rotação para qualquer cache introduzido; caches vazios e preenchidos devem produzir os mesmos resultados de autorização e integridade.

Executar suíte banco e demais gates exigidos pelo repositório, testes focados dos defeitos e regressões das otimizações, em laboratório local e Docker sem rede. Distinguir testes locais reais, simulação e prova remota. Preservar falhas iniciais; nenhum skip para obter PASS. Sem repetir baterias de navegador/Google já encerradas.

## 5. Relatório e publicação futura

Entregar diff final, SHAs, comandos, resultados, comparativo CPU/parede por cenário e seus limites. Informar também se a otimização não alcançou a meta; não declarar folga universal por p95. Se houver mudança sem ganho mensurável, explicar por que permanece ou removê-la.

Montar plano de smoke e reversão para depois do B5 e de autorização separada de publicação: mesma conta institucional/alvo privado conferido,medição via coletorPID aceito,login/200/403/saída,cron com selo e diária; verificação de hashes/trilha e preservação de perfis/recursos. Sessões abertas para smoke devem sair normalmente. Contratação Paid pelo responsável antes da produção não substitui esse smoke.

Produto publicado permanece37d47335 até decisão própria. Saldo25 continua até revisão de provas; não fechar E2/E7 por código/teste local ou contratar serviço automaticamente. Não pedir ao responsável novo PowerShell/Console manual para o trabalho que pode ser feito no laboratório.
