# Testes da auditoria independente da B7

Estes testes não substituem a suíte do produto. Eles confrontam invariantes da revisão `fa74994d038ccd99829295c61c6f7e47b54b1893` com dados fictícios, D1 local e serviços Google simulados.

Não usam Cloudflare remoto, Wrangler remoto, conta Google real, e-mail real nem portal publicado.

Pré-requisito: Node.js 24 e `npm ci` na raiz, com o modelo local que a suíte do banco já sabe criar. Opcionalmente, `GRADIP_MODELO` aponta para um modelo descartável já migrado até a migration 0063.

```sh
export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"
export GRADIP_MODELO=/caminho/do/modelo-descartavel   # opcional
node --test --test-concurrency=1 tests/auditoria-b7/*.test.mjs
```

Os arquivos `regras-ambiguas`, `csv-formula` e `leitura-sem-resumo` não abrem banco. `jornada-worker` e `correcao-retida` abrem um D1 local novo a cada caso e o descartam ao final.

Nesta revisão, quatro casos falham de propósito: são a regressão dos achados, não um erro de ambiente.

- `autorização sem resumo não entrega bytes` — a fachada real devolve o arquivo quando a autorização não traz o resumo. Deve passar quando a fachada recusar esse caso.
- `correção retida preserva a ficha e a resposta não explica a retenção` — a ficha antiga permanece e o encaminhamento fica retido, mas a resposta de sucesso não diz isso. Deve passar quando a resposta explicar a retenção.
- `vincular o pedido a outra pessoa tira da conta que enviou o poder de alterar a ficha` — hoje a correção tem sucesso e o dado da ficha muda. Deve passar quando essa conta deixar de gravar.
- `correção que aponta divergência não reescreve a ficha` — hoje a ficha recebe o valor novo. Deve passar quando o encaminhamento ficar retido.

Os demais casos desta pasta devem passar.
