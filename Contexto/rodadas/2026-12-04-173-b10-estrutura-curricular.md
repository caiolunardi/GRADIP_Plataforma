# Rodada 173 — B10: Estrutura Curricular

Iniciada em 04/12/2026. Autorização do responsável: implementar B10 conforme contratos e regras de negócio do Apps Script, com configuração, funcionalidades e fluxo integrado no portal. B11 foi explicitamente adiado até depois de B8/B9 e de sua especificação própria.

## Entrega candidata

- Estrutura conectada no menu Planejamento acadêmico, com permissão própria e guardas no batch.
- Configuração do semestre pela interface; CSV/PDF/OCR local, prévia e confirmação por arquivo, revisão paginada inteira e livro persistido.
- Valores oficiais separados dos ajustes. Oferta efetiva compartilhada com catálogo, filtros e preparação; identidade permanente, aliases e substituições preservados.
- Lista CSV por unidade, cadastro/ficha para outros cursos, semestre, unidade/curso atendidos, observações, exclusão/restauração, seleção e exportação.
- Preparação dos seis grupos por semestre. Sem fluxo de secretarias/docentes, conexão de Drive por setor ou envio/publicação/encerramento da grade.
- Migration 0064 aditiva, incluída no atualizador com backup. DDL anotado, dicionário e diagramas sincronizados. Nenhuma migration antiga ou Apps Script alterado.

A comparação com as funções originais foi executada em 14 cenários observáveis, com resultado idêntico. Os adaptadores de hash/data/catálogo e a fixação tipográfica do teste estão declarados, sem reabrir a decisão já registrada no legado sobre o ambiente determinístico de OCR.

O teste de resposta perdida demonstrou a gravação única, a repetição com o mesmo conteúdo/execução e a recusa de fuga de rota até concluir a retomada. Encontrou dois defeitos de interface compartilhada: temporizadores nativos chamados com contexto incorreto no aviso e ausência de bloqueio visual durante a repetição. Corrigidos e exercitados no Chromium.

[Contrato e operação](../../docs/estrutura/CONTRATO.md) · [Matriz de paridade](../../docs/estrutura/MATRIZ_PARIDADE.md) · [Resultados e comandos](../../docs/estrutura/VALIDACAO.md) · [Proveniência](../../docs/estrutura/PROVENIENCIA.json).

## Git e homologação

Branch própria `feat/b10-estrutura-curricular-20261204`, baseada na candidata B7 remota `672f3a49b7f409614647a52a75a7a51b4fbc79ce`. O PR B10 se dirige à branch B7 para manter seu diff isolado; depende da integração do PR #73. Não houve merge, deploy, envio de e-mail, operação Google ou mudança no banco compartilhado.

Antes da publicação/aceite operacional: conferir o relatório real do Júpiter e complemento no navegador da equipe; conferir preservação de cadastros/perfis e expansão/backup pelo operador. A migração de planilhas antigas e ajustes operacionais deve ser planejada separadamente. B8/B9 são os próximos pacotes; B11 aguarda a especificação do responsável.
