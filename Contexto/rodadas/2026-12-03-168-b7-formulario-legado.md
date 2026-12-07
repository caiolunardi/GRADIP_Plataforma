# Rodada 168 — Colação nos moldes do formulário legado

Data: 03/12/2026 (Brasília). Continuação do PR #73, a partir de `9400aa8b9dd5d900a44bd68168b052f792bde032`.

## Pedido humano e decisão

No PDF enviado pelo responsável, foram exigidos prazo único, semestre da colação e escolhas simples de habilitações concluídas/pendentes, como no formulário anterior. A diretriz de entrega completa no app continua obrigatória. A fonte de comparação é `Sistemas_IPUSP_GoogleScript` em `01f944dd429880365e681a8cfb2c3746f5243930`, especialmente ColacaoApp.html, ColacaoConfig.gs e ColacaoPedidos.gs. O PDF e suas capturas não foram incorporados ao Git.

## Implementação

- Configuração única de abertura, encerramento e semestre em Formulários e períodos, com gravação atômica de referência e calendário por `COL.CONFIGURACAO.SALVAR`. Permissões de Formulários e Diplomas preservadas e revalidadas no batch.
- Cursos concluídos em checklist, Sim/Não para permanência/procuração/antecipação e pendências ocultadas/desmarcadas quando incompatíveis. O servidor continua rejeitando habilitação repetida. O ano de conclusão vem do semestre e não do cliente.
- Consulta, catálogo e envio usam a janela da referência atual; uma janela antiga aberta não abre a colação nova. Dados e calendários históricos permanecem. A cerimônia continua independente das datas de recebimento.
- Diplomas mantém modelos, cerimônia e signatário, sem o segundo editor de referência. O mapa de campos de auditoria foi regenerado a partir do DDL existente para registrar a alteração da referência.

## Evidência e limites

Banco 357/357, B7 89/89, interface 180/180, auditoria original 14/14, operador/login 28/28, Chromium 2/2, migrations 162/162 e DDL 51 cenários/15 planos; sintaxe 326/326. A jornada extensa agora começa sem calendário e sem referência, configura pela interface e percorre todas as etapas até emissão/avisos/acompanhamento. A outra comprova recarga, resposta perdida, escolhas exclusivas, procuração e desativação/reabertura no ensaio. Google, Drive, Docs e Gmail são simulados; o parser usa PDF.js real com PDFs sintéticos.

Os 14 testes originais do Grok não foram alterados. Sem migration, DDL, pacote/lockfile ou Apps Script novo nesta rodada, e sem alteração de acionadores. Não houve merge, publicação, banco remoto nem e-mail real. O parecer de `7c19378` continua sendo sobre aquele head. Novo aceite/revisão e homologação real seguem pendentes.

Ver [relatório completo](../../docs/correcoes/b7-formulario-legado-20261203/RELATORIO.md) e [contrato](../../docs/formularios/COLACAO_DIPLOMAS.md).
