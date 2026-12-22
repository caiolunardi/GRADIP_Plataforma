# Rodada 203 — Leitor do histórico por colunas (22/12/2026)

Pedido do responsável em 22/12/2026: corrigir o leitor de PDF antes do piloto do GRADIP Bridge. O leitor é o mesmo do Gerenciador de Diplomas. A rodada 202 é a da arquitetura da extensão, em branch própria.

## Defeitos

- Com o crédito trabalho em branco, a carga horária entrava no lugar dele.
- Atividade extensionista (AEX) virava crédito aula e gerava aviso de situação não identificada.
- Nome de disciplina quebrado em duas linhas às vezes saía pela metade.

## O que mudou

- `shared/historico/parser.mjs`, versão `HistoricoParser-v1.1.0`: cada número da tabela é atribuído à coluna pela borda direita, conforme o cabeçalho impresso em cada página. O nome junta as linhas acima e abaixo da sigla. Página sem esse cabeçalho, ou linha com número fora das colunas, segue pela leitura antiga.
- Cada disciplina passa a trazer também `ch`, `ce` (estágio), `cp` e `ext`, quando lida por colunas.
- `shared/historico/regras.mjs`: o servidor valida esses números.

Totais, regras e motor de conferência não mudaram. A Licenciatura continua manual. Análises já gravadas continuam com a versão do leitor que as gerou.

## Verificação

- Histórico real do Bacharelado, fora do repositório: as somas por disciplina de crédito aula, crédito trabalho, CH, estágio, CP e EXT são iguais aos totais impressos, e os créditos batem em cada um dos dez semestres.
- `tests/colacao/motor-parser.test.mjs`: tabela fictícia com colunas vazias, AEX, nome em duas e três linhas, situação ausente e número fora de coluna. O texto sem tabela continua igual ao leitor do legado.

Falta conferir com históricos de Psicólogo, Licenciatura e de aluno com disciplinas em curso.

## Publicação

Sem migration e sem mudança no adaptador. Vale depois de publicar os portais.
