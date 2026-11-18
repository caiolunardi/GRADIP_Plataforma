# Rodada 063 — Preparo local da homologação do P3

**Data:** 18/11/2026 (São Paulo). **Responsável técnico:** auditor independente GPT.
**Base:** PR #22 em `2a904de5e6c2fe79e2bd1e6343dda56e241f8c39`; aceite local da rodada 061 e prazos de sessão aprovados na D-046/rodada 062.

## Entrega

Roteiro PowerShell [preparar_p3.ps1](../../docs/auditorias/banco-p3-20261118/preparar_p3.ps1) e [instruções](../../docs/auditorias/banco-p3-20261118/PREPARACAO_HOMOLOGACAO.md) para preparar a configuração externa, empacotar o Worker com `deploy --dry-run` e gravar a consulta do preflight, sem executá-la. O código vem do SHA auditado, exportado pelo Git em pasta durável de trabalho, sem trocar a branch do responsável.

O roteiro reutiliza o `prova.json` original do P2, exige o Wrangler 4.162.0 e mantém a conta, o UUID, a configuração e os logs privados fora do Git. A saída compartilhável é uma linha JSON sem conta/UUID/segredos. Sem a prova, interrompe antes de criar a pasta de trabalho. Uma pasta privada dentro de um repositório Git é recusada antes de gerar a configuração.

O comprovante privado original do P2 não está disponível no ambiente atual. Nenhum identificador foi inventado ou solicitado no chat; a execução operacional deve ocorrer no computador do responsável que guarda a pasta do P2, ou após transferência reservada dessa pasta.

## Verificação efetiva

- PowerShell `5.1.26100.9818`, Node `v24.18.0` e Wrangler `4.162.0`.
- Execução integral do preparo com checkout auditado e prova fictícia: saída 0; configuração gerada, bundle local pronto e consulta SQL gravada.
- Exportação Git do SHA e expansão pelo `Expand-Archive`: saída 0; ZIP com 1702273 bytes. O gerador executado a partir do conteúdo extraído também retornou 0.
- Controle sem prova: saída 1 e nenhuma pasta de trabalho criada.
- Controle com pasta privada em repositório Git válido: saída 1 e zero configurações criadas.
- Parser PowerShell: zero erros de sintaxe. Checkout do código auditado continua limpo.

[Registro estruturado](../../docs/auditorias/banco-p3-20261118/VERIFICACAO_PREPARO.json). O fetch autenticado no GitHub não foi exercitado neste ambiente; depende do acesso Git do computador do responsável. Os ensaios desta rodada não substituem nem repetem a suíte 159/159 da rodada 061.

## Limites e continuidade

Nenhum D1 ou Worker remoto foi consultado, criado, alterado ou publicado; nenhum serviço Google foi usado. Nenhuma migration, segredo, regra de negócio ou arquivo da branch do Claude mudou. Sem merge e sem CI.

D-046 continua valendo: equipe/servidores 480 min e alunos 720 min, prazo absoluto. Último uso 5 min, bilhete 10 min e transferência 120 s seguem como propostas separadas. Não há nova decisão institucional nesta rodada.

Próxima ação: o responsável executa o preparo local no computador com a prova original e compartilha apenas o resumo JSON. Em seguida, reconfirmação remota do alvo e preflight estrito antes da 0042; preparação Google/OAuth/Apps Script de teste e cinco segredos; migrations 0041–0045, publicação isolada e cenários reais conforme o [roteiro auditado](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2a904de5e6c2fe79e2bd1e6343dda56e241f8c39/docs/banco/ensaios/P3_HOMOLOGACAO.md). Essas operações continuam com o responsável conforme D-040.

P3 permanece **aprovado tecnicamente no escopo local**, com **homologação real pendente**. Após o aceite completo, o P4 conecta as telas existentes por módulo, começando por Grade pública e Trancamento Total como piloto de escrita.
