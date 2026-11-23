# Publicar o Worker do P3 com os cinco segredos

**23/11/2026. Revisão do produto: 5c8376cb7e91fdb9c7008b9771c09eafba9c30a4.**

O responsável informou concluídos os recursos Google fictícios e mostrou as seis propriedades do Apps Script. Os nomes/valores públicos correspondem ao roteiro; os IDs e o e-mail não são copiados ao Git. A URL no campo está visualmente truncada e a tela está em edição: lembrar de clicar **Salvar propriedades do script**. Não foi feita leitura do Drive ou da configuração real pelo auditor.

## Resultado esperado deste passo

Publicar exclusivamente **gradip-banco-homologacao** em **https://gradip-banco-homologacao.gradip-usp.workers.dev**, com binding do D1 **gradip-homologacao**, cinco segredos e os dois gatilhos agendados do P3. O Worker do aluno e o dos servidores não são publicados por este roteiro.

Este passo consulta o D1 e publica o Worker; não executa migrations, não faz admissão inicial de usuário e não implanta o Web App do Apps Script. Os gatilhos do Worker, após publicados, passam a executar as rotinas agendadas previstas no código auditado.

## Entradas privadas no PowerShell

O invólucro pede:

1. **ID do cliente Web do login**, criado no projeto pessoal Google Cloud.
2. **aud do diagnóstico do Apps Script**, da conta institucional.
3. **Domínios Workspace permitidos**, separados por vírgula; Enter aceita `usp.br` para a homologação. Gmail usa a rota de admissão e não é incluído nesta lista.

Os dois primeiros terminam em `.apps.googleusercontent.com` e precisam ser diferentes. Não são token JWT nem segredo do cliente OAuth. A chave **IMPRESSAO_CHAVE** é gerada no PC, com 32 bytes aleatórios, e preservada no arquivo privado `segredos-worker.json`. As origens dos dois portais vêm fixadas no roteiro.

O arquivo contém as cinco chaves: GOOGLE_CLIENTES, DOMINIOS_PERMITIDOS, ORIGENS, ADAPTADOR_AUDIENCIAS e IMPRESSAO_CHAVE. Fica fora do Git, na pasta privada do preparo. O programa não imprime os valores.

**Guardar o pacote privado completo.** Em novas tentativas, a chave não é gerada de novo. Worker com chave já cadastrada e sem o vínculo do pacote original é recusado. A tentativa registra apenas hashes locais para permitir retomar uma resposta de upload incerta com a mesma chave.

## Conferências antes e depois do upload

- Fontes do Worker, configuração e fontes de catálogo/migrations fixados por **53 hashes Git** da revisão auditada; diferenças CRLF do Windows normalizadas só na conferência e nas cópias SQL.
- Prova P2 e preparo atual conferidos; perfil `gradip-institucional`.
- Conta, nome e UUID do D1 reconfirmados; **14 migrations**, catálogo **5/5**, checksums e FK válidos.
- Empacotamento `deploy --dry-run --secrets-file <JSON privado>`; reconfirmação de conta/D1/fontes e estado da chave remota antes do upload.
- Publicação com `deploy --secrets-file`, disponível no Wrangler **4.162.0** e confirmado no CLI instalado e na documentação oficial.
- Lista posterior com os cinco nomes de segredo.
- Três provas HTTP: preflight CORS dos dois portais e recusa de uma credencial fictícia malformada (sem login real ou dado de usuário).

**Validação independente local: 22/22 controles**, SQLite real em memória, transportes de Cloudflare simulados e API real do produto chamada localmente para as três provas HTTP. Um caso executou o dry-run do Wrangler 4.162.0 real com cinco valores fictícios, conferindo que nenhum valor apareceu em stdout/stderr. Nenhum upload ou Cloudflare/Google remoto foi executado pelo auditor. O invólucro PowerShell 5.1 foi inspecionado; não foi executado nesta máquina Linux.

Os controles incluem fontes CRLF, fonte alterada, endereço divergente, conta divergente, banco ainda com 13 migrations, FK sem sucesso, IDs iguais/inválidos, Gmail na lista de Workspace, erro de rede diferente de Worker ausente, falha no dry-run, chave remota que surge durante o preparo, alteração do arquivo privado, falha de upload, lista final incompleta, CORS incorreto, repetição e perda do arquivo de chave. [Resultados](VALIDACAO_PUBLICACAO.json) · [Controles](controles_publicacao.jsonl).

## Comando do responsável

Usar o PC com a prova P2 e o preparo `preparo-14333259e87147cb933988c1d72c9f2c`. O perfil institucional precisa ter acesso à conta; o roteiro confirma antes da publicação.

```powershell
& {
  $ErrorActionPreference = 'Stop'
  $repo = 'D:\Projetos\GRADIP_Plataforma'
  $preparo = Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'

  git -C $repo fetch origin refs/heads/audit/chatgpt-p0-banco-claude-20261115
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao buscar a publicacao.' }

  foreach ($nome in @('conferir_preflight.mjs', 'publicar_p3.mjs', 'publicar_p3.ps1')) {
    $texto = git -C $repo show "FETCH_HEAD:docs/auditorias/banco-p3-20261123/$nome"
    if ($LASTEXITCODE -ne 0 -or -not $texto) { throw "Falha ao ler $nome." }
    [IO.File]::WriteAllLines((Join-Path $preparo $nome), [string[]]$texto)
  }

  $texto = Get-Content -LiteralPath (Join-Path $preparo 'publicar_p3.ps1') -Raw -Encoding UTF8
  & ([scriptblock]::Create($texto))
}
```

A saída final esperada é `publicacao_p3: OK`, `segredos: 5/5`, `provas_http: 3/3`, `migrations: 14`, `catalogo: 5/5`, `violacoes_fk: 0` e `worker_publicado: true`. Enviar somente esse JSON resumido, sem o arquivo de segredos nem os logs completos.

Se a publicação terminar mas uma conferência posterior falhar, o resumo privado já marca **worker_publicado true**. O erro não implica ausência do Worker. Preservar o pacote e repetir com a mesma chave; não apagar o arquivo privado nem gerar outro segredo de integridade.

## Estado do P3 após este passo

A admissão inicial, a conexão do adaptador, as páginas de ensaio e o login real continuam pendentes até seus testes. Os tempos 8/12 h de sessão são os aprovados na D-046; os valores 5 min de último uso, bilhete 10 min e transferência 120 s são os parâmetros propostos usados no ensaio, sem aprovação definitiva inferida nesta rodada. P3 integral só recebe aceite após H/E.

Referências verificadas em 23/11/2026: [secrets-file com código no deploy](https://developers.cloudflare.com/workers/configuration/secrets/#upload-secrets-alongside-code), ajuda do Wrangler instalado e [roteiro do produto](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5c8376cb7e91fdb9c7008b9771c09eafba9c30a4/docs/banco/ensaios/P3_HOMOLOGACAO.md).

## Reproduzir os controles locais

```bash
node --no-warnings docs/auditorias/banco-p3-20261123/testes_publicar_p3.mjs /caminho/checkout-5c8376c /caminho/ferramentas-wrangler-4.162.0
```

O teste importa a fixture dos controles da 0046, cria suas próprias cópias e prova fictícia fora do checkout e usa o Wrangler real somente com `--dry-run`.

