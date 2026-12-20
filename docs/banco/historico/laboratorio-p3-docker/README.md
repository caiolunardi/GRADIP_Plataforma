# Laboratório automatizado P3 — GRADIP

Uma execução do Grokbot no Docker substitui a operação manual das baterias **locais**. Reúne o reprodutor original, Worker/D1, Chromium e relatório. O responsável entrega o [mandato](MANDATO_GROKBOT.md) ao Grokbot e recebe os resultados, sem alternar contas, Console e PowerShell para cada caso.

## Executar

No Windows, o Grokbot deve ler o mandato e executar, a partir de um checkout limpo da revisão do laboratório:

```powershell
& 'D:\caminho-do-checkout-do-laboratorio\laboratorio\p3-docker\Rodar.ps1'
```

O script usa `D:\Projetos\GRADIP_Plataforma` como origem de objetos Git e cria um clone privado com `.git` próprio em `%LOCALAPPDATA%\GRADIP\P3-docker\rodada-*`. O produto é sempre `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. Não usa `git reset`, `git clean`, worktree compartilhado, volume de outro projeto ou dados institucionais.

Requisitos: Git, Docker Desktop em Linux containers, Compose v2; Internet apenas no build. O Grokbot prepara/inicia essas ferramentas e trata falhas, sem transferir a depuração ao responsável. `Rodar.ps1` funciona com PowerShell 5.1. Não é necessário Node instalado no Windows para a fase Docker.

## O que roda automaticamente

| Bateria | Execução e critério |
|---|---|
| Fontes | SHA do commit e árvore; hashes dos **601 arquivos** antes/depois; checkout original limpo |
| Ferramentas | Node ≥22.13 com `node:sqlite`; Wrangler 4.162.0; Miniflare 5.20261113.0-beta; esbuild 0.28.2; Playwright 1.57.0; dependências transitivas no lockfile |
| Contrato do executor | 7 controles contra prova truncada, revisão errada, teste pulado, catálogo divergente, navegador omitido e promoção indevida de local a remoto |
| Reprodutor original | **178 testes**, **140 registros de casos**, **11 etapas**, dois catálogos 5/5, 14 migrations, FK zero; expansão de base povoada e controles de relógio ±5 s |
| Integração adicional | **17 etapas** com Worker original empacotado em workerd, D1 local, criptografia RS256, API, permissões, barreira C12, rotinas e Chromium |
| Relatório | JSON, Markdown, cobertura dos 61 critérios, logs e hashes; falha/omissão obrigatória impede PASS |

A barreira C12 guarda um plano preparado pelo serviço original, revoga a admissão pela API e só então executa a unidade original no D1. Verifica a recusa e ausência de alteração de negócio. O controle de tempo usa timestamps de fixture local; não constitui observação de cron hospedado nem medição de custo da conta Cloudflare.

O Chromium usa dois portais TLS locais e uma terceira origem proibida. Verifica cookie HttpOnly/Secure/Strict, invisibilidade ao JavaScript, preflight/CORS, `PORTAL_DIVERGENTE`, logout e recusa do cookie antigo. É uma página de teste de transporte, **não a implementação dos formulários acadêmicos**.

## Isolamento

- Contêiner não privilegiado, usuário `pwuser`, sem capabilities, raiz somente leitura; temporários descartáveis.
- `network_mode: none`, sem portas publicadas, socket Docker, credenciais, perfil Chrome, preparo P2/P3 ou backup real montados.
- Dois mounts: clone original somente leitura e pasta privada de relatórios. A cópia de trabalho fica em tmpfs.
- Chaves RSA, sujeitos Google e sessões são fictícios, gerados no ensaio. A dependência JWKS é simulada explicitamente; o verificador RS256 original é exercitado.
- Sem deploy, migrations remotas, restauração, envio real de e-mail ou acesso ao Google. O Docker não é usado como cópia de produção.
- Projeto e imagem com nomes únicos `gradip-p3-lab-*`; não usar `docker system prune` ou tocar em Acervo/Licita/outros projetos.

A imagem base e o pacote Playwright estão na mesma versão. O host registra o ID da imagem construída e o digest da base quando disponível. O lockfile fixa as dependências npm; a reprodutibilidade do sistema também depende do digest efetivamente usado no build.

## Resultados

Em `saidas` da rodada privada:

- `summary.json`: gates e contagens; `laboratorio_p3: PASS` vale **somente para o laboratório**.
- `host.json`: SHA do laboratório, ID da imagem, contexto local, build e exit codes.
- `integracao/integracao.json`, `base/*`, `contrato.tap`: provas e resultados parciais.
- `cobertura-resultados.json`: 54 H + 7 E com evidências históricas, suítes relacionadas e alcance residual.
- `report.md` e `SHA256SUMS`: relatório e integridade dos artefatos do executor. `host.json` é posterior ao contêiner e deve ter seu hash adicionado pelo Grokbot ao pacote final.

O mapa preserva **20 H encerrados**, **34 H abertos**, **5 E pendentes** e **E6 condicional**. PASS local não altera esses estados. Suíte relacionada indica suporte de regressão; não significa que ela prova sozinha cada cláusula de um H. Ver [plano externo](PLANO_EXTERNO.md).

O executor sempre exige o navegador para aprovar o laboratório completo. Para desenvolvimento dos componentes, fora do Docker, existe `--desenvolvimento --fonte <checkout> --trabalho <vazia> --saidas <nova>`; o relatório identifica `COMPONENTES_DIRETOS_SEM_DOCKER` e não declara Docker validado. Uma rodada interrompida permanece preservada; a próxima usa diretório novo.

## Conferência remota opcional, sem nova carga

Depois da fase Docker, o Grokbot pode executar **no host**, com a sessão institucional já existente, `Conferir-H43.ps1 -Saidas <nova pasta privada>`. Reutiliza `semear_retomada_p3.mjs --conferir`, os planos privados anteriores e as guardas originais. Faz apenas leitura do D1; não reenvia arquivo, não recria bilhete e não chama rotina para fabricar observação do agendamento. Falta de plano/conta vira dependência no relatório.

## Fontes técnicas

- [Cloudflare: desenvolvimento local do D1](https://developers.cloudflare.com/d1/best-practices/local-development/).
- [Cloudflare: Miniflare e workerd](https://developers.cloudflare.com/workers/testing/miniflare/).
- [Playwright: imagem Docker e correspondência das versões](https://playwright.dev/docs/docker).
- [Google: cotas e limites reais do Apps Script](https://developers.google.com/apps-script/guides/services/quotas).

`VALIDACAO_PREPARO.json` registra exatamente o que foi executado pelo preparador. O primeiro build e run do Docker no PC continuam sob responsabilidade do mandato; não apresentar preparação de pacote como execução concluída.
