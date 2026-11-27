# Helpers t49u: verificação local (27/11/2026)

São helpers auxiliares curtos, usados no bloco t49u. Não são executor nem framework.

| Arquivo | Função | Igual ao usado no t49u? |
|---|---|---|
| `filtro_tail_e7.mjs` | Lê `wrangler tail --format json` pelo stdin e grava só ts, versão, outcome, CPU, parede, exceções, tipo, cron, método, rota, status e rotinas (sem headers, cookie, IP, corpo ou logs) | sim (sha256 3259507…) |
| `coleta_e7_tail.ps1` | Coleta passiva com hora de término; mata só os próprios processos de tail/filtro; recusa alvo diferente de perfil `gradip-institucional`/D1 `gradip-homologacao` | sim (fd813a5…) |
| `console_t49u.js` | Painel de console temporário (PESSOAL/ADMIN). Guarda a 1ª credencial só em memória para H-06 e libera a reapresentação só depois de exp+90 s | sim (77671c6…) |
| `preparar_console_t49u.ps1` | Injeta o ID público do cliente Web e o modo no modelo | **ajustado**: `-Preparo` passou a ser obrigatório para tirar do Git o nome da pasta privada. Lógica inalterada |

Verificações (box Linux, node; e no PC de trabalho, Windows PowerShell 5.1):
- `node teste_filtro.mjs` → `teste_filtro: 3/3 OK, sem segredo na saida`
- `node teste_console_t49u.mjs` → `teste_console_t49u: 5/5 OK` (simulado; não prova navegador, Google nem homologação)
- `preparar_console_t49u.ps1` ajustado: o parser do PowerShell acusou 0 erros. Execução com preparo fictício (`GOOGLE_CLIENTES` falso) → gerou os 2 consoles com o cliente fictício, exit 0. A pasta fictícia foi apagada.
- Os scripts `.ps1` dependem de arquivos privados fora do Git (config-b5.json e preparo).
