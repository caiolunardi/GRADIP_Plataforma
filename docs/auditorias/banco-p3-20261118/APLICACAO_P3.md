# P3: aplicação das migrations em homologação

## Resultado em homologação (rodada 068)

O responsável executou o roteiro `70855a0` no Windows. Retorno **OK**, com cinco migrations aplicadas (8 → 13), 72/72, catálogo/checksums 5/5, FK zero, segunda aplicação sem pendências e backup/marcador salvos. [Resumo recebido](APLICACAO_RESPONSAVEL_OK.json). O Worker não foi publicado por esse comando; a homologação integral com Google continua pendente. O procedimento abaixo fica como referência de execução/retomada.

## Escopo autorizado

O responsável confirmou o preflight com OK na rodada 066 e pediu para seguir para a aplicação das migrations. D-040 preservada: este programa é preparado/testado localmente pelo auditor e executado remotamente pelo responsável no PowerShell.

**O roteiro escreve no D1 `gradip-homologacao`: aplica somente as migrations pendentes do conjunto auditado `2a904de5e6c2fe79e2bd1e6343dda56e241f8c39`.** O estado usual de partida tem oito migrations do P2 e o estado final tem 13. As cinco novas são:

- `0041_ace_sessoes_e_entradas.sql`
- `0042_int_reserva_por_tentativa.sql`
- `0043_aud_expurgo_da_navegacao.sql`
- `0044_doc_bilhetes_de_envio.sql`
- `0045_doc_transferencia_do_bilhete.sql`

Não há criação/exclusão de D1, publicação de Worker, configuração de segredo ou acesso ao Google. Nenhum SQL da proposta do Claude foi alterado.

## Comportamento

1. Confere os hashes Git de 29 fontes do SHA auditado (13 migrations, 13 DDL e os três módulos de leitura), normalizando CRLF para LF. Exige a lista exata das 13 migrations.
2. Cria cópias LF das migrations em uma pasta privada e executa a conferência local: 72/72.
3. Reutiliza o [invólucro de leitura corrigido](conferir_preflight.mjs), fixando Wrangler 4.162.0 e perfil `gradip-institucional`. Conta, nome, UUID, configuração e preflight precisam conferir com a prova original do P2.
4. Lê e confere o histórico e o esquema existentes. O banco precisa ser um prefixo íntegro do conjunto aprovado, com pelo menos as oito migrations do P2, checksums corretos e zero violações de FK.
5. Salva um marcador Time Travel válido e uma exportação SQL privada antes da aplicação. O programa recusa backup ausente/incompleto.
6. Reconfirma alvo e preflight depois do backup, verifica que prova/configuração/histórico não mudaram e aplica as pendências com `wrangler d1 migrations apply BANCO --env homologacao --remote --config <configuração privada>`.
7. Confere catálogo, os dois registros de migrations, checksums e FK. Exige 13 migrations e 5/5 verificações.
8. Executa a aplicação novamente e exige a resposta `No migrations to apply`, além de novo catálogo 5/5.

As credenciais alternativas de token/chave/e-mail são removidas apenas dos processos filhos. A configuração de aplicação é gerada com o alvo confirmado e aponta para as cópias LF das migrations. A sessão e os arquivos de trabalho do repositório do responsável são preservados.

## Executar no computador do P2

Obter desta branch de auditoria `aplicar_p3.mjs` e `conferir_preflight.mjs`, gravando ambos na pasta privada do preparo existente. Depois:

```powershell
$p2 = Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao'
$preparo = Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-da446a1f35694da7a0eab6b2d98377ab'
node --no-warnings (Join-Path $preparo 'aplicar_p3.mjs') $preparo $p2
```

A pasta `codigo` e a prova original são as do preparo confirmado na rodada 066. O terceiro argumento opcional identifica uma pasta de ferramentas, se a versão fixada não estiver nos diretórios usuais do P1/P2/P3.

Compartilhar **somente o JSON final**. Em caso de sucesso, ele informa `aplicacao_p3: OK`, migrations antes/depois, 72/72, catálogo 5/5, FK zero, segunda aplicação sem pendências e backup/marcador salvos.

## Arquivos privados e interrupções

Cada execução cria `aplicacao-*` dentro do preparo, com `resumo.json`, logs brutos, configuração, `backup-antes.sql`, seu hash SHA-256 e `bookmark-antes.json`. Essa pasta contém identificadores e dados do banco; fica fora do Git e não deve ser compartilhada integralmente.

Se uma migration falhar, o roteiro para. O Wrangler mantém as migrations anteriores que já terminaram, conforme seu contrato; o programa não restaura nem apaga o banco automaticamente. Uma nova execução só admite retomada se o estado remanescente for um prefixo íntegro do conjunto auditado e o catálogo/FK conferirem. Preserve os logs para avaliação.

A exportação guardada é bruta. A recuperação por importação deve seguir o procedimento já ensaiado no P1, inclusive a ordem das dependências e o destino vazio quando aplicável; esta entrega não homologa uma nova restauração. O marcador Time Travel também fica reservado ao procedimento de recuperação.

## Evidências locais

- [16/16 controles](VERIFICACOES_APLICACAO.jsonl), SQLite real em memória e transporte Wrangler simulado: aplicação, repetição, CRLF, retomada do prefixo 9, conta/checksum/esquema/FK divergentes, backup/marcador inválidos, reserva surgida depois do backup, fonte SQL alterada, falso sucesso de aplicação, falha parcial e ausência de confirmação na segunda aplicação.
- [Wrangler 4.162.0 real, só local](WRANGLER_APLICACAO_LOCAL.json): expansão de P2 com duas pessoas fictícias, `8 -> 13 -> 13`, 72/72, catálogo 5/5, FK zero, duas exportações locais e 29 chamadas CLI exclusivamente locais. Identidade e Time Travel foram simulados; não houve conta real nem Cloudflare/Google.
- Node v24.22.3 em Linux. Não é uma execução Windows do novo invólucro nem uma prova remota. A execução efetiva de homologação foi concluída pelo responsável na rodada 068, conforme o resumo recebido; a validação remota integral de Google e Worker permanece pendente.

Reproduzir os controles com um diretório do código auditado:

```sh
node --no-warnings testes_aplicar_p3.mjs <codigo-2a904de>
node --no-warnings teste_wrangler_local.mjs <ferramentas-wrangler-4.162.0> <codigo-2a904de>
```

D-042 preservada: sem GitHub Actions. A suíte de negócio 159/159 da rodada 061 não foi repetida, pois o código de negócio e as migrations permanecem idênticos. Depois da aplicação e do catálogo remoto, continuam Google/OAuth/Apps Script, segredos, publicação isolada e cenários reais para o aceite integral do P3.
