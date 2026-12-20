# Próximo passo — refazer somente a preparação local do P3

**Revisão aprovada:** `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. **23/11/2026.**

Executar no PC do trabalho, que contém a prova privada original do P2 em `%LOCALAPPDATA%\GRADIP\P2-homologacao\prova.json`. O comando pode ser executado em qualquer pasta do PowerShell 5.1; o repositório é localizado por caminho absoluto.

Ele baixa o invólucro da branch independente de auditoria e o invólucro fixa o código auditado do PR #22. Não troca a branch nem os arquivos do checkout principal. Não é necessário trocar login do Wrangler para esta preparação exclusivamente local.

```powershell
& {
  $ErrorActionPreference = 'Stop'
  $repo = 'D:\Projetos\GRADIP_Plataforma'
  git -C $repo fetch origin refs/heads/audit/chatgpt-p0-banco-claude-20261115
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao buscar o preparo atualizado.' }

  $texto = git -C $repo show 'FETCH_HEAD:docs/auditorias/banco-p3-20261123/preparar_p3_m13.ps1'
  if ($LASTEXITCODE -ne 0 -or -not $texto) { throw 'Falha ao ler o preparo atualizado.' }

  & ([scriptblock]::Create(($texto -join "`n")))
}
```

Esperado no JSON final:

- `preparo_p3: OK`;
- `revisao: 5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`;
- `empacotamento: OK`;
- `consulta_preflight: PRONTA_NAO_EXECUTADA`;
- `operacoes_remotas: 0`;
- `pasta`: nova pasta privada de preparo, com nome diferente da antiga.

O resumo fica no arquivo `preparo.json` da nova pasta. Não compartilhar a prova do P2 nem a configuração completa: contêm identificadores privados. O JSON resumido do preparo permite conferir a próxima operação.

**Este passo não aplica 0046 e não publica o Worker.** Os invólucros de aplicação e preflight de 18/11 continuam fixados no código anterior e não devem ser usados com o novo pacote. O próximo roteiro remoto precisa considerar somente a 0046 pendente, com as conferências de alvo e preservação das 13 anteriores.

Enquanto isso, concluir o cliente OAuth Web Externo de login e os recursos de teste do Apps Script institucional, conforme o [guia Google](../banco-p3-20261118/GOOGLE_HOMOLOGACAO_INICIO.md). Não é necessário criar conta Google adicional para executar este preparo.

[Resultado da reauditoria](REAUDITORIA_MANDATO_13.md) · [Detalhe e limites da validação do invólucro](REEXECUCAO_MANDATO_13.md)

