# Rodada 152 — planejamento da migração funcional

Pedido do responsável: ler o repositório antigo de Apps Script, compreender regras de negócio e estabelecer cronograma para todos os formulários/gerenciadores. Ao implementar um formulário, o gerenciador respectivo precisa funcionar também.

## Entregas

- [Cronograma e definição de entrega conjunta](../../docs/portal/CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md): estado real, ordem, dependências, faixas de rodadas, critérios de aceite, plano de corte e perguntas agrupadas por serviço.
- [Matriz de regras e fontes](../../docs/portal/MATRIZ_REGRAS_MIGRACAO.md): comportamento observado, decisões registradas, propostas e lacunas.
- Roadmap/estado/pendências atualizados; artefatos antigos de arquitetura continuam sendo fonte de desenho, não prova de módulos já implementados.

## Fontes e método

Legado `Sistemas_IPUSP_GoogleScript`, main `01f944dd429880365e681a8cfb2c3746f5243930`; portal `9a614428a52633b1e2cddfd76ecf8285fca39d17`. Produto publicado informado: `057eb8a3aaf2f5122e21fb83621b585e3522f55d`. Leitura dirigida de catálogo, arquitetura, manuais/contratos/fluxos e funções-chave de validação/recebimento, gerenciadores, encaminhamento, regras/análise e preparação da grade. O snapshot de consulta contém 43 documentos e 19 fontes de negócio; não constitui auditoria integral linha a linha ou teste das implantações Google.

Achados que mudam a ordem: EXC/TRP precisam de catálogo mínimo e levantamento dos gerenciadores ausentes; HAB pode ser entregue antes do grande pacote curricular; Colação depende de fila de identificação, documentos, regras/análise e atendimento em quatro etapas; BUSP/Intercâmbio não têm os dois lados versionados. Preservar o Google alternativo já autorizado no portal e tratar especificamente a entrada da Colação sem cadastro, hoje recusada pelo wrapper do piloto.

Estimativa de planejamento: 22–36 rodadas, sendo 15–25 até B9; as faixas de BUSP/Intercâmbio dependem do levantamento. Com 3–4 rodadas semanais, hipótese de 6–12 semanas, não promessa de calendário. Revisar após TRT/HAB. Uma rodada inclui implementação/correções, validação e conferência funcional pertinente; não é um commit ou uma mensagem.

## Validação desta rodada

Conferir referências da matriz contra as árvores fixadas, links locais, soma das faixas e presença dos pares/exceções. Alteração documental: não repetir testes de produto nem alegar nova evidência remota por isso. Registro da verificação em `docs/portal/VALIDACAO_PLANEJAMENTO_MIGRACAO.json`.

Sem alteração no repositório legado, no produto, em migrations ou dados. Nenhuma chamada ao Google/Cloudflare, e-mail, restauração, deploy ou merge. Implementação não iniciada: o próximo pacote recomendado é B0+B1, com encerramento completo do TRT.
