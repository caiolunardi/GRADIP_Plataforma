# Rodada 136 — login padrão e publicação pelo PowerShell

Data: 28/11/2026. Continuação do PR #38 em 48551e6ba89ae4a7559a54c32d065c1cb3702c0f. Sem merge ou publicação remota pelo GPT.

## Problema confirmado

O responsável autenticou o Wrangler com sucesso na conta institucional, em outro PC. Os comandos de login/whoami com --profile indicados pelo GPT eram incompatíveis com a versão 4.162.0. A documentação oficial e o código instalado confirmam que esses comandos trabalham com o perfil ativo e recusam essa flag.

O deploy executado na pasta pessoal tentou detectar um site Downloads e foi cancelado. Já o deploy executado no repositório publicou o conteúdo antigo de dist/aluno no Worker beta. A presença de um deploy concluído não comprova a publicação do piloto Google, porque não havia build/config nova naquele comando.

## Correção

- Publicador e conferência usam default por padrão e selecionam o perfil apenas no ambiente do subprocesso. Não passam --profile ao CLI. Perfis nomeados já existentes continuam opcionais; não criam/reautenticam perfis.
- Conta e UUID permanecem conferidos, sem token de ambiente sobrepondo o login escolhido.
- Novo preparar-conta.mjs lê whoami, catálogo D1 e metadados de versões dos três Workers conhecidos. Só salva prova/config privadas locais; nenhum SQL remoto ou deploy.
- A prova atual exige o D1 de referência da conta conferida e recusa divergência com uma prova existente.
- Reaproveita um cliente Web existente quando há um único valor público identificado. Cliente oculto/ausente exige seu ID público informado pelo responsável; não extrai segredos nem inventa credenciais.
- Bootstrap permite operar neste PC sem pastas privadas do trabalho, prepara checkout separado, testa/constrói e publica os dois portais com backups.
- Modo GuiarLogin abre o formulário e espera o primeiro login real. Confirma a única identidade nominal de teste após conferir a trilha e abre o gerenciador.
- Nenhuma alteração no produto, migrations, escopo Google ou ambiente B5 nesta correção operacional.

## Validação

Gate direcionado completo: **28/28 PASS**, 0 falha, 0 skip, 0 cancelamento, cerca de 31 s. Inclui os 24 casos anteriores e quatro casos novos: perfil por ambiente sem flag incompatível; preparo local por leitura; conta errada recusada antes da busca de recursos; cliente ausente permanece pendente.

As 11 verificações do operador também passaram isoladamente. Wrangler é simulado nesses testes; a jornada usa Chromium e D1 local real, com JWKS fictício. O produto e seus quatro builds/dois dry-runs anteriores permanecem inalterados. PowerShell nativo, autenticação remota e publicação deste pacote não foram executados pelo GPT.

Os testes simulados anteriores não representavam a restrição real de flags e deixaram passar esse defeito do harness. O falso comando agora é recusado pelo simulador. O relatório registra a limitação em vez de tratar o gate como prova remota.

Referência primária: https://developers.cloudflare.com/workers/wrangler/profiles/

## Próximo passo

O responsável executa o bloco fixado de PowerShell na conta já autenticada, depois entra no Google quando o formulário abrir. Nenhuma nova aprovação rotineira é necessária: publicação temporária nos dois links beta e cadastro de teste já foram autorizados. Não enviar senhas, tokens, cookies ou logs privados ao chat/Git.
