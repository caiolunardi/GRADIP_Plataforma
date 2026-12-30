# Publicar os portais

De qualquer computador do responsável, no PowerShell comum, dentro da pasta do repositório:

```powershell
powershell -ExecutionPolicy Bypass -File .\publicar.ps1 -Conferir   # só confere
powershell -ExecutionPolicy Bypass -File .\publicar.ps1             # publica
```

## O que o computador precisa ter

- Git e Node 22 ou superior.
- O clone deste repositório. Pode estar numa unidade criada por atalho (`subst D:`).
- Login na Cloudflare. Na primeira vez, o comando abre o navegador.

Não precisa da pasta `%LOCALAPPDATA%\GRADIP` do PC de casa. As ferramentas são instaladas sozinhas em `.publicacao`, dentro do clone e fora do Git.

## O que ele faz

1. Atualiza o `main` e exige que o clone esteja igual ao GitHub, sem arquivo local a mais.
2. Acha na conta da Cloudflare o banco do portal e confirma que é o real.
3. Lê da versão no ar a configuração: login Google, conta do piloto e envio de e-mails. As senhas ficam na Cloudflare e só os nomes são conferidos.
4. Monta os dois portais. O `-Conferir` vai até aqui e para, sem mudar nada.
5. Se há migration nova, anota o ponto de retorno do banco, aplica e confere que cadastros, acessos e calendário não mudaram.
6. Publica aluno e equipe, confere que configuração e senhas continuam iguais e testa os endereços.

Cada versão leva a marca `gradip-<commit>`.

## Segurança

- Nenhuma senha, cadastro ou cópia do banco é gravada no computador. A conferência dos cadastros antes e depois de uma migration é feita na memória. Os arquivos temporários, sem senha nem cadastro, são apagados no fim.
- Quem controla o acesso é o login da Cloudflare. Para tirar o acesso de um computador, use `wrangler logout` nele ou revogue a sessão no painel da Cloudflare.
- Se outro computador publicar durante o preparo, o comando para sem sobrescrever.
- `wrangler deploy` direto na raiz para com erro. A configuração antiga trocaria o portal real por uma versão só com telas.

## Se algo der errado

A última linha diz o motivo. O resumo traz `versoes_anteriores`, para voltar o código pelo painel da Cloudflare (Workers, Deployments, Rollback).

O banco volta pelo Time Travel do D1, com o ponto de retorno mostrado na tela: `wrangler d1 time-travel restore gradip-demo-congregacao-20261130 --bookmark=<ponto>`. Isso desfaz também tudo o que foi gravado depois do ponto. O prazo é de 7 dias no plano gratuito e 30 no pago ([Cloudflare](https://developers.cloudflare.com/d1/reference/time-travel/)).

## O que continua no PC de casa

O operador `laboratorio/pessoas-reais/ImportarPessoas.ps1` segue valendo para cargas de planilhas (`-Disciplinas`, `-Regras`, históricos) e para mudar a configuração de e-mails, que dependem da pasta privada. Ele reconhece as versões publicadas por este comando.
