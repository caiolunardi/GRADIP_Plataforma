# R0 — Recuperação integral da entrega original

O PR #11 tinha seis caminhos. A cópia literal dos 36 arquivos do ZIP está em [historico/pacote-2026-11-14](historico/pacote-2026-11-14/README.md). Os arquivos resumidos que já estavam na branch permanecem como registro separado. No ZIP, README, CHECKPOINTS e R_COMPARATIVO têm nomes coincidentes e conteúdo distinto. A pasta histórica conserva as duas versões e os caminhos relativos internos do ZIP.

| Prova | Identificador ou método |
| --- | --- |
| Baseline da plataforma e base original do PR | c337c65addbc0295c8cc09d0a6617023f114c6c7 |
| Primeiro commit de congelamento documental | 42e13928dabb95753999acbbc06393f73235ab19 |
| HEAD do PR antes da recuperação, descendente do checkpoint por cinco commits | 2a4b4c1cfa8e97fae8358b29c6c99b4337479a09 |
| SHA-256 do arquivo ZIP recebido, 70.807 bytes | c0bc4a56ece53203bc78a9168713daa27a5bc4e5f9a61e75a67cef7e62d1a554 |
| SHA-256 agregado das 28 entradas congeladas | 88939999cf6686b435404f5401ba4caf210fceeb030b896889c6d21459ede302 |
| SHA-256 e tamanho de cada arquivo recuperado | [evidencias/r0-pacote-integral.json](evidencias/r0-pacote-integral.json) |

A fórmula que reproduz a declaração histórica usa o caminho relativo do manifesto, um espaço, SHA-256 hexadecimal minúsculo e LF, um registro por entrada ordenada por caminho, inclusive LF final, tudo em UTF-8. Aplique SHA-256 à concatenação. O digest coincide com o checkpoint. Os 28 arquivos, incluindo o SQL 001 com hash 64cba553ee24f3ffc1cb2b4ac7b94b1e1b3eec42d5fec6b2ab67392884ba211e, conferem byte a byte pelo tamanho e hash declarados. O manifesto histórico, a cópia integral dos itens adicionais e a árvore Git são provas com escopos distintos.

As oito entradas fora das 28 congeladas são o próprio manifesto, API_CONTRATOS.md, CHECKPOINTS_POS_CONFRONTO.md, IMPORTAR_NO_REPOSITORIO.md, R_COMPARATIVO.md, SQL 005, a suíte pós-confronto e seu resultado. Os seis arquivos de síntese no Git antecedem esta importação. Os dados de teste são sintéticos. Os dois scripts Python usam caminhos relativos ao script e dependem de Python 3 com SQLite que suporte STRICT e JSON, disponíveis nas versões testadas. IMPORTAR_NO_REPOSITORIO.md registra um exemplo histórico com caminho Windows absoluto.

## Reprodução

Da pasta docs/banco-chatgpt, execute:

~~~sh
python -X utf8 ferramentas/verify_original.py
python -X utf8 ferramentas/verify_original.py --sqlite
~~~

O segundo comando verifica os bytes antes do teste, executa ambas as suítes em cópia temporária e preserva as evidências publicadas. No Windows, o runner histórico passou as 36 asserções e retornou erro na limpeza por manter a conexão principal aberta. O verificador fecha a conexão na cópia antes da limpeza. As asserções, SQL e fixtures continuam literais. A suíte 005 passou diretamente. A saída da reprodução está em [evidencias/r0-reexecucao.json](evidencias/r0-reexecucao.json).
