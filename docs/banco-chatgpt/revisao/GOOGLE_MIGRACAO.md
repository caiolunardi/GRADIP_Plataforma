# Governança, integração e migração de dados — proposta revisada

## Google Workspace e fronteira de efeitos

| Efeito | Unidade no D1 | Executor e reconciliação | Critério de aceite |
| --- | --- | --- | --- |
| Receber anexos | Protocolo, versão e manifesto esperados. Metadados mínimos e classe de acesso. STATUS de recebimento separado da etapa acadêmica. | Guardar cada objeto, confirmar tipo real, tamanho, vínculo e digest de integridade. Verificar quantidade e versão antes de selar. Retomar o mesmo protocolo com chave e mesma titularidade. | Falha parcial não promove pedido a recebido. Duplicata lógica tem o mesmo efeito observável. Endpoints Google e condições D3 ainda exigem ensaio. |
| Gerar Docs/PDF | Vincular entidade, revisão, versão do template, finalidade e chave do efeito. | Gravar chave de correlação em registro externo quando suportado. Antes de repetir, procurar seu efeito e verificar conteúdo/ownership. Conservar a relação com a versão anterior. | Travamento no meio da geração fica pendente de reconciliação. Uma geração nova nunca invalida o original sem decisão confirmada. |
| Mover/arquivar arquivos | Registrar ato, pessoa, escopo, motivo de retenção e relações ativas. | Validar que o objeto realmente pertence ao conjunto sob custódia, observar hold e permissões efetivas. Limite de exclusão é o objeto individual. | Arquivar colação não afeta pasta do aluno, cadastro central nem outras colações. Excluir pasta demanda política de custódia independente. |
| Enviar recibo/aviso | Persistir job no lote do ato. E-mail não participa da transação do pedido. | Capturar destinatário por referência mínima, limitar conteúdo e taxa. Se houver timeout após possível envio via MailApp, marcar incerto, não reenviar automaticamente. Aviso administrativo deliberado é nova operação. | Pedido permanece consultável. Efeito incerto e falhas de reenvio aparecem na fila de reconciliação. |
| Encaminhar a Diplomas | Guardar protocolo, versão elegível e identidade confirmada ou aprovada. Congelar o vínculo do caso. | Reexecutar por versão com chave estável após erro transitório. Sem mudança se dados pessoais já começaram a ser conferidos, até procedimento de exceção aprovado. | Um escritor durante a migração. Caso destino preserva todas as colações da pessoa. |
| Sheets, gatilhos e Júpiter | Manter referências de origem sem IDs operacionais em logs. Trabalhar com snapshots ou exportações, conforme contrato. | Delimitar regras que permanecem em GAS, tarefas periódicas e handoff supervisionado. Importação não constitui autorização de escrita no sistema acadêmico. | Mapear fórmulas, responsáveis, versão do exportador e origem de cada coluna. Nenhum scraping, envio ou operação externa neste laboratório. |

### Protocolo do executor

A chave do job identifica o efeito lógico. A tentativa tem identidade distinta e contador monotônico. Reserva atômica verifica estado liberado, temporizador e escopo do executor; devolve lease e token que só o executor daquele claim pode usar na conclusão. O timeout da origem deve encerrar o efeito ou entrar como incerto. Uma lease expirada não prova que o efeito remoto não ocorreu. Marcar como incerto por reaper, reconciliar a presença pelo identificador externo e abrir reenvio apenas se comprovado que o envio anterior não aconteceu ou se houver operação administrativa autorizada. Fazer backoff com teto e critérios de falha definitiva. Trilha tem correlação e códigos, sem contexto sensível e sem segredo de lease. O banco garante unidade dos efeitos locais com pedido e evento; efeitos Workspace são observáveis e reconciliáveis conforme API, sem promessa de exatamente uma execução. Execução verdadeira de Drive/Docs/Sheets/MailApp fica pendente.

## Migração por ondas

| Ordem | Entrada e transformação | Verificação de saída |
| --- | --- | --- |
| 0 — Contratos | Fixar exportador, chaves lógicas/abas, cabeçalhos, tipos, fórmulas, timezone e versões simultâneas dos Apps Script. Selecionar área autorizada para snapshots. | Aprovação dos responsáveis por cada escritor, origem e data de corte. Uma linha fora do método declarada com causa, destino e impacto. |
| 1 — Identidade | Nº USP como texto. Colisão com conta/e-mail/vínculo vai a fila. Preservar nomes históricos e vínculos com vigência. Links e arquivos ficam por referência. | Comparar totais de pessoas, vínculos e ambiguidades. Não fundir por nome ou e-mail isolado. Registrar identidade canônica e fontes. |
| 2 — Matrizes e regras | Separar programa, estrutura curricular e ruleset de avaliação. Carregar regras, referências, créditos, grupos e aliases como revisões. | Ensaio paralelo de oráculos e requisitos. Versão usada por histórico/documento identificável. |
| 3 — Solicitações e casos | Habilitações/trancamentos/exclusão e colação/diplomas por layout e fase. Agrupar exclusão por Pedido ID quando válido. Em colação, preservar versão, protocolo e caso, nunca agregar só por Nº USP. | Reconciliar origem → grupo → estados/item, datas, envio e eventos. Contagens de cada painel com seu próprio denominador. Tratar textos e documentos como restritos. |
| 4 — Grade e efetivação | Carregar ciclos, ofertas, horários e histórico. Comparar grade visível e revisões atuais explicitamente. Salvar cursor por origem e recapturar delta com hashes e janela de verificação. | Rodar em sombra sem dupla escrita. Congelar escritor original num momento de corte combinado, repetir delta, aprovar reconciliador e trocar escritor sob supervisão. |
| Retorno | Em falha antes do corte, retirar a tentativa do leitor e voltar à fonte. Depois da troca, suspender o novo escritor, exportar efeitos desde o corte e reconciliar antes de restaurar, validando recebimentos e efeitos externos. | Runbook aprovado depois de testar restauração isolada e comparação. Reversão de schema, restauração de dados e retorno de escritor são três decisões e três provas. |

### Formato de entrada e oráculos sintéticos

Para cada extração, usar origem lógica, versão do layout, versão/cursor do extrator, identidade/grupo de origem, carimbo e conteúdo normalizado suficiente para comparar. Elaborar fixture para os casos 1–6 disciplinas, histórico 2021–2022, dois currículos, duas colações, mudança de endereço e nota sob retenção. Duplicidades exatas podem avançar como reaplicação identificada; duplicidades com conflito devem gerar registro e permanecer invisíveis à projeção final. Ausência no recorte significa ausente a conferir, sem exclusão implícita. Em cada onda, reconciliar contagem de linhas lidas, sem chave, conflitantes, importadas/reutilizadas e rejeitadas por motivo. Usar hashes de conteúdo apenas para integridade dentro da trilha restrita.

## Autoridade e avaliação de privacidade

A validação da USP precisa definir custódia, finalidade, retenção de originais e trilhas, revisão de exclusão, responsável por vínculo de egressos e tratamento de acessos administrativos. Os dados de teste são fictícios. A avaliação de residência deve identificar também logs, backup, anexos e operações de suporte, bem como as eventuais transferências. A instituição decide termos, permissões e condições do piloto.

## Prova executada nesta rodada

A transformação da fixture de exclusão passou seis controles em V8. Das 11 linhas, quatro ficaram prontas, incluindo uma duplicata idêntica, seis entraram em conflito e uma foi rejeitada sem chave. A projeção gerou dois pedidos com situações por item. Alterar a segunda linha produziu outro digest e alterou o item correto. [Evidência da transformação](../evidencias/r7-migracao-sintetica.json).

O cenário MIG02 passou em SQLite e D1 local. A fixture carregou o lote e as 11 linhas de linhagem em staging. A falha injetada na última escrita reverteu lote e linhas. Reexecutar o mesmo snapshot preservou um único lote e a mesma linhagem. Os pedidos de destino ficaram fora da carga, pois a identidade, as regras históricas e o procedimento de cutover precisam de validação própria. T06 também confirmou reserva concorrente única e bloqueio de novo claim depois de um resultado externo incerto. A execução de efeitos reais do Workspace permanece pendente. [Suíte e logs](TESTES_E_EVIDENCIAS.md).
