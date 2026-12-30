# Diagnóstico HTTP após a primeira publicação

**23/11/2026.** O upload do Worker passou e a lista posterior confirmou os cinco nomes de segredo. O roteiro interrompeu em `WORKER_PUBLICADO_CONFERENCIA_HTTP_PENDENTE`, depois dessas etapas.

**Estado:** Worker publicado, conferência HTTP pendente. Causa ainda desconhecida. Preservar o pacote e a chave de integridade; não repetir o deploy para coletar essa informação.

## O que o diagnóstico faz

- Lê `publicacao-worker-ok.json` e as provas anteriores na pasta do preparo.
- Faz somente dois `OPTIONS` e um `POST` com `credencial: ficticio`, malformada, no endpoint fixado do Worker.
- Mostra status, CORS, código de erro, tipo de resposta e host de eventual redirecionamento.
- Salva um resumo local; não lê segredo, token real ou cookie e não chama Wrangler.
- Não segue redirecionamentos, de modo que um desvio para outra página fique visível.

A resposta de sucesso esperada é 204 com CORS correto para cada portal e 401 `TOKEN_MALFORMADO` para a credencial fictícia. Esse teste não faz login real nem comprova a autenticação Google.

## Executar no PC do preparo

```powershell
& {
  $ErrorActionPreference = 'Stop'
  $repo = 'D:\Projetos\GRADIP_Plataforma'
  $preparo = Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'
  git -C $repo fetch origin refs/heads/audit/chatgpt-p0-banco-claude-20261115
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao buscar o diagnostico.' }

  $texto = git -C $repo show 'FETCH_HEAD:docs/auditorias/banco-p3-20261123/diagnosticar_http_p3.mjs'
  if ($LASTEXITCODE -ne 0 -or -not $texto) { throw 'Falha ao ler o diagnostico.' }
  $arquivo = Join-Path $preparo 'diagnosticar_http_p3.mjs'
  [IO.File]::WriteAllLines($arquivo, [string[]]$texto)
  node --no-warnings $arquivo $preparo
}
```

Enviar somente o JSON final, que não contém os valores de segredo. `DIVERGENTE` é um resultado do diagnóstico; os campos de cada prova apontam o que conferir. `OK` significa que as três provas básicas passaram agora, não que o P3 integral esteja aceito.

## Validação do diagnóstico

**6/6 testes locais:** API correta; origem não permitida; configuração com públicos coincidentes; redirecionamento; HTML com código do provedor; falha de rede. API real local nos três primeiros, demais respostas simuladas. O teste confirma ausência de valores privados arbitrários nas saídas e uso somente de credencial fictícia.

```bash
node --no-warnings docs/auditorias/banco-p3-20261123/testes_diagnosticar_http.mjs /caminho/checkout-5c8376c
```

Nenhum teste remoto foi executado pelo auditor nesta preparação.
