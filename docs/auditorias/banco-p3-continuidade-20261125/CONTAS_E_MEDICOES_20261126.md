# Contas e medições — reduzir trocas de contexto

Preparo de 26/11/2026, sem fecho de critérios. Os endereços e identificadores ficam somente no inventário privado. Não assumir que uma conta está sem perfil a partir de um relato antigo: confirmar seu estado atual por leitura antes de planejar uma alteração.

## Contas: uma lista consolidada

| Alias privado | O que já sabemos | O que pode preparar | Limite |
|---|---|---|---|
| ADMIN_GMAIL | Gmail do responsável admitido como administrador na campanha | Controles administrativos já comprovados | Não bloquear, revogar ou converter essa conta para ensaio |
| GMAIL_TESTE | Gmail do responsável já usado em envios e permissões | Futuro login/recusa com provas existentes | Confirmar estado de perfis/admissão antes de reutilizar; LA não toca nele |
| WORKSPACE_RESPONSAVEL | Conta institucional do responsável existente; logins USP relatados | Inventariar `hd`, vínculo e perfis existentes; preparar H-01/H-50 | Existência da conta não comprova cenário AUTOMATICA nem autoriza alterar seu acesso real |
| WORKSPACE_SEM_CADASTRO | Disponibilidade ainda não demonstrada | H-02 | Não apagar cadastro institucional para fabricar o cenário |
| ALUNO_WORKSPACE | Disponibilidade ainda não demonstrada | H-03 e `hd` real | Login do dono da conta; não substituir por `hd` inventado |
| WORKSPACE_OUTRO_DOMINIO | Disponibilidade ainda não demonstrada | H-04h e, quando aplicável, H-30 | Restrições de alvo H-30 mantidas; LA não alarga projeto/contas |
| GMAIL_NAO_ADMITIDO_A/B | Duas contas distintas sem admissão ainda precisam ser identificadas nas provas | H-04a/H-04g | Não supor que GMAIL_TESTE ou ADMIN_GMAIL estejam livres; não revogar acesso real para isso |
| TERCEIRO_GMAIL_SETOR | Terceira conta Gmail ainda não demonstrada | H-49 | Mantém dependência de conta real; a conta de setor sintética de LA não fecha H-49 |
| CLIENTE_OAUTH_TESTE | Segundo cliente de teste G-1 ainda a localizar | H-05 | Não criar OAuth/projeto novo nesta preparação |

O agente preenche este inventário com leituras e provas já disponíveis. Só depois reúne o que realmente falta numa única solicitação. Não pedir senha, cookie, ID token ou arquivo de credenciais no chat.

## Agrupamento da futura sessão Google

| Grupo | Critérios | Como economiza interação | Prova que continua necessária |
|---|---|---|---|
| Gmail sem admissão | H-04a/H-04g | Preparar painel e fotografia D1 antes; um login por conta distinta | Recusa, ausência de conta/sessão/evento e registro de entrada recusada |
| Revogação e conta bloqueada | complemento real H-12, H-04e/H-04f e preparo H-48 | Reaproveitar uma identidade de ensaio autorizada e uma janela, com checkpoint antes da revogação | Login real após bloqueio; H-48 exige condição entre checagem e decisão, não mera operação depois da revogação |
| Workspace e vínculo | H-01/H-02/H-03/H-04h/H-50 | Organizar os painéis por conta e capturar `hd`/vínculo uma vez | Cada estado original; conta já MANUAL não prova primeiro vínculo AUTOMATICA |
| Cliente e prazo do token | H-05/H-06 | Preparar a guarda local em memória e aproveitar o prazo do mesmo navegador | Segundo cliente efetivo e token realmente vencido; nunca publicar token |
| Privacidade de uso | H-38 | Aproveitar a sessão de equipe já prevista para telas/busca/ficha | Navegação sem termo de busca ou dados pessoais, contagem/forma e evento da ficha |

Esse é um roteiro preparado, não um executor novo de OAuth. Não solicitar logins agora, não repetir H07/H08 já fechados e não usar token local fictício como prova remota. Alinhar os estados que possam se excluir antes de abrir painéis; H-48 e H-49 permanecem fora do LA.

## Medições que aproveitam as rodadas existentes

| Critério | Coleta preparada | Campos mínimos | Condição de encerramento |
|---|---|---|---|
| E-1, intervalo do adaptador | Planejar janelas de 1, 5 e 10 min durante um dia, conforme roteiro original; ler o painel de execuções | Intervalo efetivo, início/fim, duração por ciclo/tarefa, limite de reserva, quantidade/falhas, dias/amostra | A campanha ainda não tem gatilho do adaptador. Ciclos manuais não provam esses intervalos; não instalar um novo gatilho por este preparo |
| E-2, cotas | Ler contadores reais e classificar erros naturais já existentes; conservar a prova local de mapeamento `COTA_EXCEDIDA` separada | Serviço, conta de execução como alias, janela, contador/limite demonstrado, erro real quando houver, tarefa e tratamento | Não provocar esgotamento de e-mail/URL/tempo nem gerar envio extra. Se faltar erro real, declarar a parcela sem prova |
| E-7, CPU Worker | Preparar `wrangler tail` na janela da diária/B5 e no login Google futuro | Versão publicada, trigger/rota classificado, instante, CPU quando disponível, wall time separado, resultado, tamanho da amostra | Já há dois pontos históricos de 5 min (1/2 ms). Diária e RS256 ainda faltam; não tratar wall time como CPU nem atribuir todo login apenas ao RS256 |
| H-38, minimização | Preparar consulta D1 anterior/posterior à sessão Google de equipe | Campos efetivamente persistidos em `aud_navegacao`, forma/contagem da busca, sessão como alias, evento de abertura | Conferir conteúdo real; abrir uma URL isolada ou obter 200 não basta |
| H-39, retenção | Localizar primeira recepção válida e registrar uma linha de base somente leitura | Instante de recepção, referência privada/alias, limiar de 30 dias, janela de conferência no 31º dia e prova do expurgo | Não retroagir datas, modificar relógio remoto nem declarar o dia 31 por simulação; manter pendente enquanto não demonstrado |

E-5 (`noReply`) fica separado: depende da comparação de caminhos de envio e não cabe no teto de dois e-mails já consumido. E-6 só entra se sua condição original for acionada; não presumir que já entrou. H-37 exige encaminhamento próprio de restauração e continua fora.

Os templates de coleta são planejamento. Nenhuma duração, custo, quota, `hd`, intervalo, data de primeira recepção ou consumo de CPU foi inventado. Ler a ajuda da ferramenta instalada e usar a configuração de homologação já comprovada; não abrir um tail no Worker errado. Logs brutos permanecem privados, e o extrato público contém somente métricas e aliases.
