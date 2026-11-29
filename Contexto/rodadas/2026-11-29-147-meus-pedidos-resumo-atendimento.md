# Rodada 147 — Meus pedidos e resumo de atendimento

## Autorização e recorte

O responsável autorizou com “manda bala” juntar acompanhamento do aluno e resumo de atendimento da equipe, inicialmente para TRT. O pacote acumula as entregas anteriores para uma publicação/conferência no PC autenticado. A auditoria do Claude foi solicitada depois da conferência funcional.

Interface N2-C2; titularidade, escopo e sessão N3-C2. Reutilizar estados, eventos e operações do núcleo. Sem nova tabela, migration, operação, perfil ou concessão. Pessoas reais, matriz de acessos, identidade mestre e P3/B5 preservados.

## Entrega

**Meus pedidos** na sidebar do aluno, em grupo de acompanhamento separado das cinco seções. Lista da própria conta com filtro, páginas de 20, detalhes, andamento público e impressão do comprovante. Referência e horário vêm do banco; sem protocolo, mostra identificador do pedido. A consulta mantém o escopo da identidade Google que enviou, sem unir históricos de contas alternativas por inferência. Aluno ativo cadastrado pode consultar uma lista vazia; formulário/envio do ensaio continuam exclusivos da identidade mestre original.

O comprovante após enviar abre o acompanhamento central. O histórico recente dentro do formulário foi preservado, com atalho para a lista completa. Justificativa, notas livres e detalhes internos não aparecem na nova consulta/impressão. O andamento inclui só eventos públicos conhecidos, até 50, sem expor autor ou execução. Saída/troca de conta descarta os dados e invalida respostas antigas.

**Atendimento** na página inicial dos servidores, somente quando há acesso confirmado ao gerenciador de TRT. Contagens reais de pendentes/concluídos, horário da consulta, atualização manual e cartões que abrem a fila filtrada. O filtro é preservado ao recarregar. Sem acesso ao menu, não consulta nem exibe o resumo. Falha não é convertida em zero. Conclusão/reabertura permanecem no gerenciador com versão e permissão existentes.

Extensão de TRT.FORMULARIO.CONSULTAR em modo explícito de acompanhamento e TRT.PEDIDOS.LISTAR em modo de resumo. Leitura de detalhes exige propriedade na autorização prévia e no batch; agregado do resumo fica dentro do SELECT externo preso à marca. Catálogo com 28 rotas (15 aluno, 12 equipe e uma entrada de laboratório). Sidebar, seções, Grade, Ajuda e abas internas dos fluxos preservadas.

## Validação

- Banco completo **214/214**, incluindo quatro cenários novos: paginação e comprovante; histórico público após concluir/reabrir; outra conta/portal e parâmetros inválidos; manutenção do ensaio mestre; matriz e revogação entre preparo e batch.
- Frontend/operador **119/119** (113 frontend e seis operador).
- Jornada Chromium/workerd/D1 local **PASS**: envio, acompanhamento, chamada de impressão e CSS, conta de aluno com lista vazia, consulta atrasada após saída, resumo oculto sem permissão, fila filtrada e recarga, conclusão/reabertura refletidas no aluno.
- Oito recortes novos (acompanhamento/detalhe e resumo da equipe, 320/1280 px, claro/escuro) sem violações axe ou overflow de página. Quarenta recortes herdados continuam aprovados: **48** no percurso.
- Quatro builds, incluindo reservas públicas. Capturas desktop/mobile revisadas. Nenhuma chamada sai para o Google na jornada e nenhum e-mail é enviado.

[Resumo e logs](../../docs/portal/validacao-acompanhamento/RESUMO.json). Provas locais do executor, não parecer independente ou login Google remoto. Os números das capturas pertencem à fixture, não a uma leitura remota do cadastro real.

## Publicação

Branch própria sobre o PR #47, sem merge. A revisão reúne login/e-mail alternativo, seções do aluno, conferência de Pessoas e este acompanhamento/atendimento. O responsável executa a nova revisão fixada com um único `ImportarPessoas.ps1 -AtualizarPortais`, preservando a base e as 17 migrations. Não repetir importação nem usar o antigo demonstrador. Nenhuma operação remota em Cloudflare/D1/Google pelo executor.

[Contrato funcional e de acesso](../../docs/portal/ACOMPANHAMENTO.md). Depois de publicar e conferir, preparar o encaminhamento para auditoria do Claude conforme pedido do responsável.
