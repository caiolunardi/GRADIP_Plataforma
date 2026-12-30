# Helpers t49u: verificação local (27/11/2026)

São helpers auxiliares curtos, usados no bloco t49u. Não são executor nem framework.

| Arquivo | Função | Igual ao usado no t49u? |
|---|---|---|
| `filtro_tail_e7.mjs` | Lê `wrangler tail --format json` pelo stdin e grava só ts, versão, outcome, CPU, parede, exceções, tipo, cron, método, rota, status e rotinas (sem headers, cookie, IP, corpo ou logs) | sim (sha256 3259507…) |
| `coleta_e7_tail.ps1` | Coleta passiva com hora de término; recusa alvo diferente de perfil `gradip-institucional`/D1 `gradip-homologacao` | t49u usou fd813a5…; **corrigido em t83u** (5061488…), ver errata |
| `console_t49u.js` | Painel de console temporário (PESSOAL/ADMIN). Guarda a 1ª credencial só em memória para H-06 e libera a reapresentação só depois de exp+90 s | sim (77671c6…) |
| `preparar_console_t49u.ps1` | Injeta o ID público do cliente Web e o modo no modelo | **ajustado**: `-Preparo` passou a ser obrigatório para tirar do Git o nome da pasta privada. Lógica inalterada |

Verificações (box Linux, node; e no PC de trabalho, Windows PowerShell 5.1):
- `node teste_filtro.mjs` → `teste_filtro: 3/3 OK, sem segredo na saida`
- `node teste_console_t49u.mjs` → `teste_console_t49u: 5/5 OK` (simulado; não prova navegador, Google nem homologação)
- `preparar_console_t49u.ps1` ajustado: o parser do PowerShell acusou 0 erros. Execução com preparo fictício (`GOOGLE_CLIENTES` falso) → gerou os 2 consoles com o cliente fictício, exit 0. A pasta fictícia foi apagada.
- Os scripts `.ps1` dependem de arquivos privados fora do Git (config-b5.json e preparo).

## Errata t83u (27/11/2026)
**A frase "mata só os próprios processos de tail/filtro" estava errada.** A versão fd813a5…, que foi a usada no t49u, encerrava processos **por nome/linha de comando**: qualquer `wrangler.js" tail` ou `filtro_tail_e7` da máquina, e não só os da própria coleta. Na coleta de 27/11 não havia outro tail rodando, então nenhum processo de terceiros foi afetado, mas o risco existia. Os testes Node (3/3 e 5/5) não cobriam o `.ps1`.

**Correção:** foi aplicado o `COLETA_E7_PID_CANDIDATO.patch` (revisor, branch do PR #35 @8146f71). Agora o coletor encerra só a árvore do PID que ele mesmo iniciou (`taskkill /PID <id> /T /F`) e lança `COLETA_NAO_ENCERRADA` se não conseguir. Arquivo resultante: sha256 5061488d….

**Verificação no PC de trabalho, Windows PowerShell 5.1.26100:**
- O parser acusou 0 erros.
- Simulação local (`simulacao-t83u/`) com duas árvores fictícias, usando `node` ocioso no lugar do wrangler (sem rede, sem tail remoto):
  - a árvore B era alheia, com 4 processos, 3 deles casando com o filtro antigo por nome;
  - a árvore A foi iniciada pelo coletor corrigido.
- Resultado:
  - a árvore A foi encerrada, com 0 processos restantes;
  - a árvore B ficou intacta (4/4 vivos);
  - a simulação encerrou B depois, pelo PID dela, e não sobrou nenhum processo.
- Resultado: **OK** (`simulacao-t83u/resultado-simulacao-20261127.json`).

**Limites:** a simulação não cobre reconexão real nem a saída espontânea do tail. O filtro antigo não foi executado, só listado. É um controle local: não equivale a uma coleta remota aprovada.
