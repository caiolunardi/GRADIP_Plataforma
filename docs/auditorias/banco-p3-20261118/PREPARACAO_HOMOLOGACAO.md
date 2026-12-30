# P3: primeira etapa da homologação

Preparação local do código auditado `2a904de5e6c2fe79e2bd1e6343dda56e241f8c39`, do PR #22. Esta etapa não precisa de login no Cloudflare. Usa o Wrangler **4.162.0** já utilizado no P2.

## Executar no computador do P2

Use o PowerShell 5.1. O diretório atual pode ser qualquer um. O roteiro procura:

- o repositório em `D:\Projetos\GRADIP_Plataforma`;
- a prova privada em `%LOCALAPPDATA%\GRADIP\P2-homologacao\prova.json`;
- o Wrangler 4.162.0 nas pastas de ferramentas do P2, do P1 ou do P3.

O roteiro exporta o commit fixado para uma pasta nova dentro de `%LOCALAPPDATA%\GRADIP\P3-homologacao`. Não faz checkout, pull ou alteração nos arquivos de trabalho do repositório existente. Mantém a exportação e os resultados para continuidade.

Roteiro do auditor: [preparar_p3.ps1](preparar_p3.ps1). Para carregar pelo Git e executar:

```powershell
& {
  $ErrorActionPreference = 'Stop'
  $repo = 'D:\Projetos\GRADIP_Plataforma'
  git -C $repo fetch origin refs/heads/audit/chatgpt-p0-banco-claude-20261115
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao buscar o roteiro de preparo.' }
  $texto = git -C $repo show 'FETCH_HEAD:docs/auditorias/banco-p3-20261118/preparar_p3.ps1'
  if ($LASTEXITCODE -ne 0 -or -not $texto) { throw 'Falha ao ler o roteiro.' }
  & ([scriptblock]::Create(($texto -join "`n")))
}
```

Se o P2 foi feito em outro computador, use esse computador ou transfira a pasta privada de trabalho por um meio reservado e indique `-ProvaP2 'PASTA_COM_PROVA_JSON'`. O arquivo não deve ser colado no chat nem enviado ao Git. O roteiro não tenta adivinhar ou criar outro banco.

Se faltar a versão fixada do Wrangler, pode instalá-la localmente:

```powershell
$ferramentas = Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\ferramentas'
npm.cmd install --prefix $ferramentas --no-save --no-audit --no-fund wrangler@4.162.0
if ($LASTEXITCODE -ne 0) { throw 'Falha ao instalar o Wrangler 4.162.0.' }
```

## Resultado esperado

1. A configuração identifica `gradip-homologacao` pela prova do P2 e propõe o Worker `gradip-banco-homologacao` no subdomínio institucional `gradip-usp`.
2. O empacotamento `deploy --dry-run` termina com sucesso, sem publicação.
3. A consulta SQL do preflight é gravada, ainda sem execução no D1.
4. A linha JSON final contém `preparo_p3: "OK"`, `empacotamento: "OK"`, `consulta_preflight: "PRONTA_NAO_EXECUTADA"` e `operacoes_remotas: 0`.

Compartilhe apenas essa linha JSON final. A pasta indicada contém a configuração com conta/UUID e os logs privados; não publique a pasta inteira. Uma nova execução cria outra subpasta e conserva os resultados anteriores.

Esse preparo não confirma o estado atual da conta ou do banco. A reconfirmação remota da conta, do nome e do UUID continua necessária antes das migrations. Nenhum comando remoto está neste roteiro: não cria recursos, não aplica migrations, não carrega dados, não configura segredos e não publica o Worker.

## Continuidade após o preparo

- Conferir remotamente o alvo e executar o preflight estrito, com o responsável usando o perfil institucional do Wrangler. Tratar cada resultado conforme o roteiro auditado, antes da 0042.
- Preparar projeto Google de teste, cliente OAuth do login e Apps Script, pastas, modelo Docs, planilha das âncoras e caixas de teste. O público do login e o do adaptador devem ser diferentes.
- Configurar os cinco segredos pelo canal do Worker, aplicar 0041–0045 e conferir as 13 migrations, seguindo o roteiro auditado. Não divulgar os valores reais.
- Executar os cenários com Google real e registrar as evidências para o aceite completo do P3. Depois, conectar as telas existentes por módulo: Grade pública e Trancamento Total como primeiro piloto de escrita.

Referência de execução e ordem detalhada: [P3_HOMOLOGACAO.md no commit auditado](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2a904de5e6c2fe79e2bd1e6343dda56e241f8c39/docs/banco/ensaios/P3_HOMOLOGACAO.md).

As sessões de equipe de 8 h e de alunos de 12 h, absolutas, estão aprovadas na D-046. Último uso de 5 min, bilhete de 10 min e transferência de 120 s permanecem propostas separadas; este preparo não transforma esses valores em decisão nem publica os parâmetros.
