# Plano residual — automatizar sem perder o alcance das provas

Base: matriz remota da rodada 119. São **34 H abertos + 5 E pendentes**. E6 é condicional. Não são 39 novas execuções manuais. Os 20 H encerrados e E4 ficam preservados. O JSON `cobertura.json` contém todos os critérios e suas evidências anteriores, inclusive H31/H43 parciais.

## Três níveis de evidência

| Nível | O que pode demonstrar | Como registrar |
|---|---|---|
| Docker local | Código original, D1 local, transações, recusas, simuladores de Google, navegador e TLS locais | PASS/FAIL local com SHA e logs; não fecha linha remota |
| Host + homologação real | Guardas HTTP publicadas, SQL original no D1 hospedado, custo/relógio real, Drive/Gmail/planilha de teste | Evidência remota por caso, conta/alvo conferidos; método exato explícito |
| Dependência humana/temporal | Login/consentimento, conta de outro domínio, autorização de recuperação, painel de cotas, recepção, 31º dia | Solicitação consolidada ou pendência nominal; nunca inventar sucesso |

## Lotes residuais, em ordem de menor intervenção

| Lote | Critérios abertos | Execução agrupada e limite |
|---|---|---|
| B0 — fechar leitura já pronta | H43 | `Conferir-H43.ps1`; comparar D1 após rotina diária natural com as provas Drive já aceitas. Nenhum novo arquivo/bilhete; não chamar rotina para fingir que houve gatilho |
| B1 — tempo e sessões | H11, H13 | Um driver no host cria somente sessões sintéticas auditadas; reutiliza o Worker e SQL originais; agenda medições antes/depois de 5 min; coleta metadata, relógio do D1 e encerramento pelo cron real. Se usar sessão sintética de 5 min mantendo configuração global 480, declarar a equivalência e sua limitação; não alterar o Worker para encurtar a espera |
| B2 — entrada e bloqueio | H04a/e/f/g, H05, H06, H12, H48 | Preparar as recusas de token e controles de estado numa rodada; iniciar espera de token cedo; revogar/bloquear **por último**, depois de tudo que usa o Gmail admitido. Login real em perfil já isolado. H48 precisa checkpoint/plano original anterior à revogação e recusa no batch, não apenas duas chamadas sequenciais |
| B3 — Workspace e setor | H01, H02, H03, H04h, H23, H24, H49, H50 | Uma sessão por conta de teste necessária, fixtures de pessoa/unidade/perfis; ler antes/depois, recusar escrita de setor, confirmar vínculo automático pelo administrador. Conta de aluno e domínio externo exigem `hd` real; ausência de conta permanece pendente |
| B4 — fila/Google | H30, seis tipos restantes de H31, H32, H33, H34, H41, H44, H47 | Um ensaio no Apps Script de homologação, reutilizando `Nucleo.js`/`Codigo.js` originais. Preparar todos os recursos fictícios e executar os casos numa rodada com um relatório; falhas controladas por dependências injetadas. Dois passes de reserva/retomada por lote. Provar o efeito real, seu retorno no módulo dono e unicidade por propriedade/id de tarefa |
| B5 — auditoria/reconciliação | H35, H36, H38, H40, H45, E3 | Reutilizar os recursos de B4; conferir âncoras duas vezes, adulteração controlada, arquivo movido/lixeira **só fixture**, paginação >100 e reinício de ciclo. Restaurar apenas a célula/posição da fixture prevista no plano, sem apagar auditoria. H38 inclui UI real e auditoria mínima da busca, não só POST artificial |
| B6 — observação operacional | H39, E1, E2, E5, E7 | Registrar data/contadores e observar em paralelo. E1: intervalos 1/5/10 min com dados por um dia conforme roteiro; não afirmar que benchmark local substitui cotas. E2: consultar limites e painel, não esgotar cota deliberadamente. E5: recibo/noReply em caixas próprias. E7: CPU nas rotinas/login hospedados. H39: 31º dia ou pendência expressa prevista no critério |
| B7 — recuperação | H37 | Preparar plano concreto, ponto/backup/âncoras/retorno e alvo específico; obter autorização operacional de recuperação. Nenhum restore do D1 existente está incluído no mandato Docker |

E6 só é acionado se E1 demonstrar a condição do roteiro. Não introduzir HMAC ou novos segredos preventivamente.

## Contrato de qualquer driver remoto novo

Antes da primeira escrita, o Grokbot deve preparar e testar no Docker o seu executor, incluindo o caminho de falha e limpeza. Usar fixtures com prefixo/UUID da rodada, nenhum registro pessoal acadêmico. A preparação ocorre em branch própria, sem modificar produto, migrations, políticas ou evidências anteriores.

O driver remoto deve:

1. Conferir o produto original, fontes, ambiente `gradip-homologacao`, perfil `gradip-institucional`, conta/UUID a partir das provas privadas existentes, catálogo 5/5, 14 migrations e FK zero. A guarda não pode aceitar apenas o nome do banco.
2. Salvar plano privado, bookmark e export **antes** de carregar uma fixture. `d1 export` deve usar a confirmação não interativa correta do Wrangler 4.162.0 e comprovar arquivo/bytes/hash; não repetir a geração de chaves.
3. Fazer manutenção sintética auditada e comparar o conjunto dos perfis/sessões externos antes/depois. Cada tentativa fica identificada. Em interrupção, diagnosticar estado antes de retomar; proibir nova fixture sobre estado desconhecido.
4. Manter tokens/cookies/segredos fora de logs e Git. Usar as credenciais existentes somente no host. Nunca montar `%LOCALAPPDATA%`, perfil de navegador ou credenciais no Docker. Não solicitar cópia de token ao usuário.
5. Distinguir resultado de **consulta** e resultado de **importação**. Importação pode sair como texto mesmo com `--json`; verificar exit code e efeitos com SELECT independente. Preservar erro original e erro de limpeza em campos distintos.
6. Usar relógio real do D1 para prova temporal remota, sem `Date.now` simulado. Poll com mensagens de atividade; espera não é prova de conclusão. A chamada manual da rotina deve ser registrada como manual.
7. Finalizar por `finally`: remover perfis temporários, encerrar sessões sintéticas, bloquear identidades sintéticas quando previsto e confirmar no D1. Não apagar trilha, pessoas da tentativa ou arquivos para esconder duplicação. Nunca restaurar todo o banco para limpar fixtures.
8. Emitir resultados por caso: método, status/resposta esperados e obtidos, auditoria, contagens de negócio, estado de tentativa, custo quando aplicável, tempo, cleanup e dependências. Retestes preservam a tentativa anterior.

## Redução de trabalho manual

O principal ganho é remover a operação humana de cada caso: o Grokbot prepara recursos, executa lotes, coleta D1/Drive e compara resultados. Docker permite reproduzir e depurar o código sem contas. Não elimina os serviços externos exigidos pelos critérios.

O relatório deve medir **intervenções humanas solicitadas**, critérios com suporte local e critérios com prova remota nova separadamente. A meta de reduzir pelo menos 70% da operação manual é uma meta a medir, não um resultado já demonstrado. Não usar `178 testes locais / 54 H` para calcular porcentagem de homologação.
