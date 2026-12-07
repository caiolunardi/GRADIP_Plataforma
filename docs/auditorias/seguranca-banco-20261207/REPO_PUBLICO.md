# Preparo do repositório para ficar público

07/12/2026. Nada aqui é dado real: os valores encontrados não são reproduzidos.

## Varredura

Todo o histórico do GitHub foi baixado (593 commits, 99 branches e as cabeças dos 91 PRs, inclusive fechados) e os 5.686 arquivos distintos foram lidos em busca de: chave privada, tokens (Google, GitHub, Slack, AWS, Cloudflare), JWT, cabeçalho `Bearer`, senha com valor, ID de projeto Apps Script, IDs e links do Drive, URLs de Web App, clientes OAuth, IDs de conta e de banco da Cloudflare, endereços IP, CPF e e-mails.

## Resultado

**Nenhuma credencial em nenhum commit de nenhuma branch ou PR.** O ID do projeto Apps Script de produção nunca entrou no Git. As senhas encontradas são de laboratório e fictícias; os CPFs são fictícios (dígitos repetidos ou o número de teste conhecido); os e-mails com domínio real são marcadores (`nome@`, `pessoa@`, `x@`) ou caixas institucionais públicas.

**Corrigido nesta rodada, na main:** o subdomínio `workers.dev` da conta pessoal do responsável e o ID da conta Cloudflare institucional saíram do Contexto (cinco arquivos). Continuam no histórico.

**Fica na main, sem risco relevante:** os endereços `*.gradip-usp.workers.dev` (são os oficiais que os alunos vão usar), IDs de versão dos Workers e UUIDs de banco (não dão acesso sem token), a pasta pública da identidade visual do IPUSP, os links dos Web Apps antigos que os alunos já usam, caixas institucionais públicas e os logs de `docs/correcoes` (1,1 MB, sem caminho pessoal nem e-mail real na varredura; a retirada antes de abrir continua sendo decisão do responsável).

**Fora da main:**

- PR #74, aberto: endereço, usuário e nome da máquina do servidor do IPUSP e as regras de firewall (sem senha).
- Branches de auditoria com evidências de execução real e duas contas Gmail de laboratório.
- 25 PRs e rascunhos antigos ainda abertos (#1 a #36 e o #74).

## O ponto que decide o caminho

O GitHub guarda a cabeça de todo PR (`refs/pull/N/head`) mesmo depois de fechar o PR e apagar a branch, e só o suporte do GitHub consegue remover essas referências ([documentação do GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)). Tornar **este** repositório público, então, publica o #74 e todo o histórico, mesmo com as branches apagadas.

## Caminhos

**Decisão do responsável em 07/12/2026: adiar.** Ele quer reorganizar o repositório antes de publicar. O repositório continua privado; quando for a hora de abrir, este registro é o ponto de partida.


| Caminho | Como | Custo |
|---|---|---|
| **A. Repositório público novo (recomendado)** | Criar um repositório público a partir da main atual, sem o histórico (ou com o histórico filtrado). Este continua privado como acervo completo. | O público começa sem os PRs e o histórico de discussão; o acervo privado guarda tudo. |
| B. Abrir este repositório | Fechar os PRs antigos e o #74, apagar as branches de auditoria, reescrever o histórico para tirar o Contexto antigo (`git filter-repo`) e pedir ao suporte a remoção das referências de PR. | Reescrita de histórico em todos os clones (PC de casa e do trabalho) e dependência do suporte. |
| C. Adiar | Nada muda até a migração institucional. | Nenhum. |

Em qualquer caminho, antes de abrir: decidir os logs de `docs/correcoes`, conferir a licença e escrever um README público.
