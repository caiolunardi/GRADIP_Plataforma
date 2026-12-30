# Rodada 037 — Auditoria do roteiro remoto da P1

**Data** · 16/11/2026  
**Objeto** · PR [#20](https://github.com/caiolunardi/GRADIP_Plataforma/pull/20), `2655abbc2b4af47515351c86039b30a414740ac5`  
**Parecer** · Ensaios locais confirmados. O modo remoto depende de corrigir a validação do alvo e das evidências, registrar G0 e obter autorização específica.  
**Execução** · Responsável no PowerShell, conforme [D-040](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5186231873b434e2156da074c183ad8a40b5994f/Contexto/DECISOES.md#d-040--execução-das-migrations-d1-16112026).

## Evidência independente

Reconstituí e conferi as árvores Git dos três commits do PR. O commit de código testado pelo autor é `4c57bf3`, o commit de relatório e evidências é `ab84f11`, e o checkout limpo usado na reexecução é `2655abb`. Conferi os 54 hashes da prova local e os 100 hashes do ensaio PowerShell publicados pelo autor. [Relatório do autor](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2655abbc2b4af47515351c86039b30a414740ac5/docs/banco/ensaios/P1_REMOTO.md)

| Prova | Resultado |
|---|---|
| D1 local | **41/41**, com 12/12 arquivos equivalentes pelo comparador da entrega. |
| Correções pedidas na rodada 035 | **10/10** controles. A matriz devolveu código 1 nos casos de falha, o erro causal ficou separado de avisos e C9 passou a exigir o efeito esperado de cada motor. |
| Roteiro PowerShell completo | **48/48** nas dez etapas, código 0 e 100 hashes conferidos. SHA-256 da matriz da reexecução `f166f52a425020fc9dedd0293f2ad79ad18acbfde1934baecd2cc4535a28fa99`. |
| G0 ausente | Código 2 antes da primeira etapa do Wrangler. O roteiro exige referência a G0 e confirmação humana. O registro continua pendente no contexto do projeto. |

Node 22.23.4, npm 10.9.9, Wrangler 4.162.0, Miniflare 5.20261113.0-beta, workerd 1.20261113.1 e PowerShell 7.7.0 em Linux x64. A revisão automática bloqueou a primeira sessão PowerShell por possível envio de telemetria. A nova sessão iniciou com a opção oficial de exclusão da coleta e a verificação de atualizações desativada. A prova PowerShell é de Linux. A compatibilidade declarada com Windows PowerShell 5.1 ainda precisa de conferência nesse ambiente. [Opção de telemetria da Microsoft](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_telemetry?view=powershell-7.6#disable-telemetry)

## Correções necessárias antes da execução remota

Os casos abaixo usaram respostas fictícias do Wrangler e arquivos de evidência em diretórios temporários.

1. **A validação confunde o valor usado internamente com o valor ocultado no log.** `whoami` devolveu a conta esperada e o preflight terminou com código 3. O filtro havia trocado o ID pelo marcador `<conta>` antes da comparação. A criação fictícia seguida de `d1 info` com UUID correto também parou com código 3, pelo mesmo motivo. A saída publicada da criação ainda continha o UUID fictício porque foi gravada antes da captura do ID. [Tratamento de saída e conta](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2655abbc2b4af47515351c86039b30a414740ac5/docs/banco/ensaios/p1-remoto/etapa.mjs#L50) · [Criação](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2655abbc2b4af47515351c86039b30a414740ac5/docs/banco/ensaios/p1-remoto/etapa.mjs#L237)
2. **A retomada de etapas destrutivas precisa confirmar o alvo.** O controle isolado da limpeza registrou a chamada de exclusão seguida da listagem, sem consulta prévia da conta e do UUID. A confirmação em tela usa o estado local da prova. O roteiro precisa revalidar o alvo efetivo e exigir sucesso e JSON válido na consulta posterior para aceitar a limpeza. A mesma validação do alvo deve proteger as etapas retomadas que escrevem e restauram. [Limpeza](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2655abbc2b4af47515351c86039b30a414740ac5/docs/banco/ensaios/p1-remoto/etapa.mjs#L434)
3. **A matriz precisa exigir a evidência que comprova o resultado.** A prova fictícia do Time Travel registrou falha na alteração depois do bookmark e ainda marcou a volta ao ponto como aprovada. É preciso comprovar a existência da alteração antes de restaurar e sua ausência depois. Em outro controle, esvaziei a saída obrigatória do preflight numa cópia. O agregador terminou com código 0 e 47/47, tendo omitido a verificação da conta. [Matriz e tratamento das etapas](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2655abbc2b4af47515351c86039b30a414740ac5/docs/banco/ensaios/p1-remoto/matriz_remota.mjs#L17) · [Critérios de recuperação](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2655abbc2b4af47515351c86039b30a414740ac5/docs/banco/ensaios/p1-remoto/matriz_remota.mjs#L120)

## Recuperação e volumetria

**Cópia exportada.** O arquivo como saiu do D1 falhou com `no such table: main.gh_grupos`. A versão reordenada carregou em um D1 local vazio e coincidiu com o ponto escolhido, com 106 tabelas, 438 linhas, integridade `ok` e zero violações de chave estrangeira. SHA-256 da evidência independente `692f0a73d3f8cfd17bca1af9f5e0d749ff81947008c688a630ddee5e347d1db4`. O caso é o esquema local do GRADIP após reconstrução da tabela `gh_grupos`. A ordem validada nesta cópia foi tabelas, dados, índices, gatilhos e visões. A prova de Time Travel segue para o banco descartável. Esse resultado orienta o procedimento de cópia e restauração da DP-25. [Documentação de importação D1](https://developers.cloudflare.com/d1/best-practices/import-export-data/#troubleshooting)

**Volume.** Reproduzi **756,1 MB em dez anos** nas premissas do ensaio e **529,3 MB com ocupação de 100% das páginas**, contra a meta do projeto de 250 MB e o teto publicado de 500 MB por banco no Free. As três tabelas de auditoria somam cerca de 635,9 MB, 84% da estimativa. As amostras nessas tabelas têm de uma a quatro linhas. O modelo atribui um selo e uma alteração a cada evento de auditoria e deixa a tabela de textos restritos fora do total por ausência de amostra. A DP-16 depende de validar as frequências, os tamanhos e a retenção com amostra representativa. [Premissas do cálculo](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2655abbc2b4af47515351c86039b30a414740ac5/docs/banco/ensaios/p1-remoto/volumes_hipotese.json) · [Limites do D1](https://developers.cloudflare.com/d1/platform/limits/)

## Mandato 07 — Corrigir o roteiro remoto e provar os controles localmente

**Para Claude** · Parta de `2655abbc2b4af47515351c86039b30a414740ac5` no PR [#20](https://github.com/caiolunardi/GRADIP_Plataforma/pull/20). Entregue a correção em rascunho para auditoria independente. Trabalhe com respostas fictícias do Wrangler e dados fictícios no D1 local.

1. Interprete a saída original do Wrangler em memória para comparar conta, nome e UUID. Grave as evidências após ocultar identificadores, inclusive o UUID recebido na própria criação. Trate falha de comando, saída ausente e JSON inválido como falha da verificação.
2. Vincule a prova à conta e ao banco descartável confirmados. Reconfirme conta, nome e UUID antes de operações de escrita, restauração e exclusão, inclusive na retomada por `-Etapas`. Demonstre em teste que conta errada, nome coincidente com UUID diferente e consulta de identidade indisponível impedem a operação. A limpeza só passa com exclusão confirmada e nova listagem válida.
3. Registre e verifique a presença da alteração de controle antes de restaurar. Exija esse resultado e a ausência da alteração depois na matriz de Time Travel. Faça a matriz falhar quando um registro obrigatório estiver ausente ou vazio e teste esse caso.
4. Reexecute os 41 itens locais, os 10 controles e as 10 etapas do PowerShell. Inclua testes fictícios da conta correta, do UUID correto, da ocultação de identificadores, da limpeza com alvo divergente, da saída vazia e da restauração com mudança de controle falha. Registre as versões, os códigos e as evidências no PR e no contexto.

A próxima operação na conta institucional segue G0, autorização do responsável e revisão do roteiro. ADR-B004 e ADR-B007 continuam propostos até a prova remota. [Plano P1](https://github.com/caiolunardi/GRADIP_Plataforma/blob/743a406c311c65c085fc40d0fd51a9bc8f36ff15/docs/banco/PLANO_IMPLEMENTACAO.md#4-pacote-p1-prova-técnica-do-d1) · [G0 no plano](https://github.com/caiolunardi/GRADIP_Plataforma/blob/743a406c311c65c085fc40d0fd51a9bc8f36ff15/docs/banco/PLANO_IMPLEMENTACAO.md#11-correspondência-com-o-segundo-parecer)
