# Rodada 204 — Publicar de qualquer computador (22/12/2026)

Pedido do responsável em 22/12/2026: simplificar o deploy para funcionar em mais de um computador, mantendo a segurança. Hoje só o PC de casa publica, porque o operador depende da pasta privada da carga de pessoas.

## O que mudou

- **`publicar.ps1` e `scripts/publicar.mjs`:** publicam os dois portais só com o clone e o login na Cloudflare. A configuração é lida da versão no ar e as senhas continuam na Cloudflare. Ver [PUBLICAR.md](../../docs/portal/PUBLICAR.md).
- **Só o `main` do GitHub vai ao ar**, e duas publicações ao mesmo tempo não se sobrescrevem.
- **Migrations:** o ponto de retorno é o Time Travel do D1, no lugar da cópia completa do banco no computador. Prazo de 7 dias no plano gratuito. As conferências de preservação são as mesmas.
- **`wrangler.jsonc`** deixou de apontar para o portal real, e `wrangler.servidores.jsonc` saiu. Um `wrangler deploy` direto trocaria o portal por uma versão sem servidor, banco e login.
- **`ImportarPessoas.ps1`** continua igual para quem usa e passa a reconhecer as versões publicadas pelo comando novo. A definição dos portais foi para `laboratorio/pessoas-reais/portais.mjs`, usada pelos dois.

## Verificação

- `tests/publicacao/publicar.test.mjs`, com Cloudflare, Git e rede simulados.
- Wrangler 4.162.0 real em `--dry-run`, com os dois portais montados. No código dessa versão, o deploy preserva as senhas (`keepSecrets: true`).

Não foi executado contra a Cloudflare real nem no PowerShell. A primeira execução deve ser com `-Conferir`.

## Publicação

Não muda o portal. Sem migration e sem mudança no adaptador.
