# P3: conferência remota e preflight de leitura

## Estado

O responsável executou o preparo local do código `2a904de5e6c2fe79e2bd1e6343dda56e241f8c39` no computador do P2. A saída confirmou o Wrangler 4.162.0, o banco `gradip-homologacao`, o empacotamento OK e a consulta pronta, ainda não executada. Pasta local informada: `%LOCALAPPDATA%\GRADIP\P3-homologacao\preparo-da446a1f35694da7a0eab6b2d98377ab`.

O próximo passo é o responsável executar [conferir_preflight.mjs](conferir_preflight.mjs). O roteiro faz exclusivamente `whoami --json`, `d1 list --json`, `d1 info --json` e o SELECT do preflight auditado. Não cria bancos, não aplica migrations, não publica Workers, não trata reservas e não acessa o Google.

## Correção de compatibilidade Windows (rodada 065)

A primeira execução do responsável devolveu `FONTE_DIVERGE_DO_CODIGO_AUDITADO`, antes de qualquer chamada ao Wrangler. Foi reproduzida uma incompatibilidade do invólucro: `git archive` com `core.autocrlf=true` exporta CRLF, enquanto o hash Git do fonte se refere à versão LF.

O invólucro corrigido normaliza somente CRLF para LF ao calcular esse hash. Não modifica os arquivos extraídos nem descarta BOM, espaços ou conteúdo. Uma alteração real no SELECT continua recusada antes do Wrangler, inclusive em arquivos CRLF. Se houver outra divergência, a recusa agora identifica o caminho público do fonte, sem exibir seu conteúdo.

[Reprodução com git archive e controle anterior](REPRODUCAO_EOL.json) · [17/17 controles corrigidos](VERIFICACOES_EOL.jsonl). Os bytes no PC do responsável ainda não foram inspecionados; a confirmação operacional depende de repetir o comando com o invólucro corrigido. O preflight remoto continua pendente.

## Alvo e autenticação

A configuração, a conta e o UUID precisam coincidir com o `prova.json` original do P2. O roteiro confere também os hashes Git das três fontes do classificador no SHA auditado. Antes do SELECT, reconfirma a conta no whoami, a unicidade do nome e o UUID na listagem e no info. Divergências interrompem a execução.

O processo filho usa o **Wrangler 4.162.0** e o perfil **gradip-institucional**, como o roteiro do P2. Remove dos filhos tokens, chaves e e-mails alternativos do ambiente; não muda as variáveis nem a sessão do PowerShell do responsável. O login padrão com Wrangler 4.164.0 informado no chat não substitui a confirmação da conta no perfil usado pelo roteiro.

Os arquivos brutos ficam em uma nova pasta `preflight-*` dentro do preparo privado, sem sobrescrever as execuções anteriores. A saída compartilhável é o JSON final, sem conta, UUID, token ou e-mail.

## Execução

Obter o arquivo desta branch de auditoria com o Git e gravá-lo fora do repositório. Depois:

```powershell
$p2 = Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao'
$preparo = Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-da446a1f35694da7a0eab6b2d98377ab'
node --no-warnings (Join-Path $preparo 'conferir_preflight.mjs') $preparo $p2
```

O programa procura a versão fixada do Wrangler nas ferramentas do P2, do P1 e do P3. Pode receber uma pasta de ferramentas explicitamente no terceiro argumento. Não instala ferramentas nem autentica automaticamente.

| Saída | `preflight_p3` | Providência |
|---|---|---|
| 0 | OK | O preflight não encontrou tarefas EM_EXECUCAO; seguir o roteiro das migrations depois das demais conferências aplicáveis. |
| 0 | JA_APLICADA | A 0042 já está registrada; conferir o histórico completo antes de repetir qualquer aplicação. |
| 2 | RECUSADO | Alvo, execução ou resposta inválidos. Corrigir a causa e repetir; nenhuma escrita é autorizada por este resultado. |
| 3 | PARADA | Existe reserva vigente. Manter o adaptador parado, esperar o vencimento e repetir. |
| 4 | TRATAR | Existem reservas vencidas. Preparar o tratamento auditado separadamente; este programa não o executa. |

O responsável compartilha somente o JSON final. A nova consulta ainda não foi executada no D1 no momento desta entrega; o retorno do responsável será a evidência remota.

## Verificação deste invólucro

Node v24.22.3 em Linux. [17/17 controles](VERIFICACOES_EOL.jsonl) com respostas fictícias do Wrangler e classificador real do SHA auditado: sucesso, conta/UUID incorretos, whoami inválido, erro do processo com JSON aparentemente válido, success falso, saída vazia, múltiplas linhas, reservas vigentes/vencidas, 0042 registrada, configuração alterada, fonte alterada, prova ausente, fontes CRLF intactas e SELECT alterado preservando CRLF. Os controles conferem a sequência dos comandos, os parâmetros de conta/perfil e o resumo sem identificadores.

Nenhum Wrangler real ou serviço remoto foi executado nesses testes. Esta rodada não é uma reexecução Windows do novo invólucro nem substitui a suíte 159/159 da rodada 061. A preparação anterior foi executada com sucesso pelo responsável no Windows, conforme o JSON recebido.

Reproduzir a verificação com um diretório de fontes do PR #22 no SHA auditado:

```sh
node --no-warnings testes_conferir_preflight.mjs <diretorio-do-codigo-2a904de>
```

O teste usa só as três fontes verificadas pelo hash Git e cria seus dados fictícios em uma pasta temporária.

[Procedimento detalhado auditado do P3](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2a904de5e6c2fe79e2bd1e6343dda56e241f8c39/docs/banco/ensaios/P3_HOMOLOGACAO.md). D-040, D-042 e D-046 preservadas.
