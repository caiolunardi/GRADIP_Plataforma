# Matriz de aceite da etapa 1A

Tudo aqui roda em D1 local descartável, com dados sintéticos e relógio controlado. **Nenhuma linha é observação real.** A semana em observação está pendente e tem [roteiro próprio](OBSERVACAO.md).

Os resultados são das execuções locais de 27 a 29/12/2026, antes de cada commit. As seis últimas seções trazem as correções da [rodada 232](../../../Contexto/rodadas/2026-12-28-232-chamados-1a-correcoes.md), as decisões da [rodada 233](../../../Contexto/rodadas/2026-12-28-233-chamados-1a-decisoes-do-responsavel.md), as correções da [rodada 234](../../../Contexto/rodadas/2026-12-28-234-chamados-1a-cobertura-e-painel.md), da [rodada 235](../../../Contexto/rodadas/2026-12-28-235-chamados-1a-nomeacoes-e-troca-em-curso.md) e da [rodada 236](../../../Contexto/rodadas/2026-12-29-236-chamados-1a-confirmacao-da-substituicao.md), o ajuste da [rodada 237](../../../Contexto/rodadas/2026-12-29-237-chamados-1a-mestre-em-substituicao.md) e o que foi repetido por causa dessas mudanças. A CI e a validação em contêiner do SHA final ficam na descrição do PR. Elas repetem estes mesmos casos: não são casos a mais.

**Comando:** `node --no-warnings --test tests/banco/<arquivo>`, salvo indicação. A coluna Caso traz o começo do nome do teste.

## Alcance e catálogo

| Requisito | Caso | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|---|
| G-01 | Nenhuma operação sem declaração e nenhuma declaração sobrando. O tipo declarado combina com quem chama, com a tabela e com o campo do pedido | `alcance_inventario` | Passou | 202 operações: 53 de pedido, 17 de conjunto, 7 de configuração, 1 do mestre, 13 de cargo, 23 do titular, 13 de sistema e 75 dispensadas com motivo | A declaração é conferida, não aplicada. A recusa é da 1B |
| AT-12 | Banco e código divergem só no que está explicado, um a um | `alcance_inventario` | Passou | 226 registros no banco, 24 sem código, todos listados no [inventário](INVENTARIO_ALCANCE.md) | — |
| AT-12, controle negativo | Operação nova sem declaração, declaração órfã e registro sem explicação são apontados | `alcance_inventario` | Passou | As três falhas aparecem num catálogo montado só para o teste | — |
| AT-12, parte da 1B | Vínculo duplo e criação de processo de diploma | — | **Não coberto** | Os dois estão declarados e são medidos | A recusa operacional é da 1B |

## Cargos e substituições

| Requisito | Caso | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|---|
| CAR-R01, R03, R10 | O mestre dá, altera e encerra a chefia | `ate_cargos` | Passou | Autoria, papel, vigência e valores no histórico e na auditoria | — |
| G-02 | A substituição vale só durante o período | `ate_cargos` | Passou | Um milésimo antes do início, no início, no último milésimo, no fim e um segundo depois. Ninguém precisa agir | — |
| G-03 | Quem substitui não indica outra pessoa, não cadastra chefia, não dá menu e não autoriza | `ate_cargos` | Passou | Recusa no servidor, sem linha gravada | — |
| CAR-R04 | A titular indica só quem a substitui, não quem substituirá a chefia seguinte. A substituta precisa ser do setor, ter edição e não ter bloqueio | `ate_cargos` | Passou | Recusa ao indicar, mudar, encerrar e pelo afastamento. O mestre pode nas duas | — |
| G-04 | Chefia sem setor, de setor inexistente, para um setor inteiro, para quem não é do setor ou no período de outra titular | `ate_cargos` | Passou | Recusa em sequência e em paralelo. De duas gravações simultâneas, fica uma | — |
| G-19 | Encerrar a chefia durante uma transferência | `ate_cargos` | Passou, **parcial** | Fica o que gravou primeiro, com os 100 pedidos ou nenhum | Transferência de teste isolada. A operação real é da 1B e precisa repetir a prova |
| G-20 | Afastar a chefia sem substituição | `ate_configuracao` | Passou | Recusa também quando a substituição cobre só parte do período e quando ela é encerrada ao mesmo tempo | — |

## Configuração

| Requisito | Caso | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|---|
| K-01 | Sem configurar nada | `ate_configuracao` | Passou | Todos em "A chefia distribui", 10 dias úteis, menos colação e diplomas | É o destino previsto. Nenhum pedido recebe responsável na 1A |
| K-04 | Prazo zero, vazio ou fora do limite, pessoa sem edição, setor no lugar da pessoa, substituição sem fim | `ate_configuracao`, `ate_cargos` | Passou | Recusa no servidor e nada gravado, nem os itens certos do mesmo lote | — |
| K-05 | Chefia em outro setor, chefia cadastrando cargo, servidor configurando | `ate_cargos` | Passou | Recusa na consulta e na gravação | — |
| K-06 | A pessoa do destino perde a edição, o vínculo ou a conta | `ate_configuracao` | Passou | "Pessoa sem acesso" e pedido novo em "Sem responsável" | Destino previsto, como em K-01 |
| K-07 | Mudar o nome do cargo | `ate_cargos` | Passou | Permissões, menus e papel iguais antes e depois | — |
| CFG-R03, R04 | Versão nova a cada mudança e recusa de tela antiga | `ate_configuracao` | Passou | Valor antigo preservado, `VERSAO_SUPERADA` no lote inteiro | — |

## Separação entre Graduação e Contabilidade (AT-08)

| Requisito | Caso | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|---|
| AT-08 | Painel Financeiro não vira chefia nem substituta da Graduação | `ate_segregacao` | Passou | Regra pessoal, herança do setor e bloqueio pessoal | — |
| AT-08, inverso | Menu do BUSP da Graduação não vira chefia nem substituta da Contabilidade | `ate_segregacao` | Passou | Mesmas três origens | — |
| AT-08 no menu | Dar o menu do outro lado a quem ocupa ou vai ocupar cargo | `ate_segregacao` | Passou | Por pessoa, por setor, por troca de serviço e em paralelo, direto no servidor | Só com a chave ligada |
| Decisão de 27/12 | O mestre chefia a Graduação. Com regra ou cargo da Contabilidade, não | `ate_segregacao` | Passou | — | — |

## Perfis atuais (P-02)

| Requisito | Caso | Comando | Resultado | Evidência | Limitação |
|---|---|---|---|---|---|
| P-02 | As suítes dos sete formulários com conta de chefia | `ate_p02_chefia` | 106 de 106 | 49 operações exercidas pela chefia, com sucesso nos oito serviços dos formulários | Os arquivos das suítes não mudaram. A troca da conta entra por variável de ambiente nos dois arquivos de apoio |
| P-02, controle | As mesmas suítes com a chave desligada | `node --test tests/banco/p4_{trt,trp,exc,hab,col,busp,mix}*.test.mjs` | 106 de 106 | Mesma contagem | — |

## Observação

| Requisito | Caso | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|---|
| Mesma jornada | Chave desligada e em observação | `alcance_observacao` | Passou | Respostas, banco inteiro e destinatários iguais. Só `ate_observacoes` muda | Simulação, não uso real |
| Recusa prevista | Operação legítima que a 1B recusaria | `alcance_observacao` | Passou | Responde sucesso e conta "Passaria a ser recusado" | — |
| Recusa atual | O que hoje é negado | `alcance_observacao` | Passou | Continua negado e conta "Já é recusado hoje" | — |
| Falha da medição | Banco com erro ou demora | `alcance_observacao` | Passou | Resposta igual e uma linha de registro sem dado de pessoa | O limite de 1,5 s vai ser confrontado com a semana real |
| Cobertura por perfil | Leitor, conta de setor, pessoa de outro setor e servidor sem destino em cada operação declarada | `alcance_observacao` | Passou | Falta de dado sai separada de recusa | Responsável, parecer e consulta ainda não existem como dado |

## Dados e interface

| Requisito | Caso | Arquivo ou comando | Resultado | Evidência | Limitação |
|---|---|---|---|---|---|
| Expansão | Migration 0081 sobre base com 8 pessoas da equipe e 300 pedidos | `ate_expansao` | Passou | Linhas, vínculos, índices e gatilhos antigos iguais. `foreign_key_check` vazio. Esquema igual ao da instalação limpa | Base sintética. D-27 é hipótese de volume |
| Repetição | Aplicar a migration de novo | `ate_expansao` | Passou | Nada a aplicar | — |
| Chave | Ausente, vazia ou diferente de `observacao` | `ate_chave` | Passou | 13 operações recusam antes de ler, contexto igual, registros guardados | — |
| Volta | Ligar, gravar, desligar e ligar de novo | `ate_chave` e navegador | Passou | Nenhuma linha criada, mudada ou apagada | — |
| Telas | Jornadas MES-1 a MES-4, CHE-4 a CHE-7 e SUB-1 | `laboratorio/pessoas-reais/cargos.browser.test.mjs` | Passou | Tela e Worker reais locais. Inclui resposta perdida, conflito, teclado, foco, estado vazio e recarga | Chromium só. CHE-4.2, CHE-8 e a fila da substituta são de etapas seguintes |
| Acessibilidade | axe nas telas novas, claro e escuro, 1366 e 390 px | Mesmo arquivo | Sem violação | Sem rolagem lateral | Não substitui leitor de tela com pessoa |
| Módulo das telas | Datas, mensagens, rotas e menu | `node --test tests/frontend/chamados-1a.test.mjs` | 34 de 34 | Eram 10. Seis são das correções da rodada 232, dois das decisões da rodada 233, sete das correções da rodada 234, três das correções da rodada 235, cinco das correções da rodada 236 e um do ajuste da rodada 237 | — |

## Testes que já existiam e mudaram

Nenhuma asserção foi afrouxada. Três testes listam o que existe no sistema e receberam o que a 1A acrescenta:

| Arquivo | Acréscimo |
|---|---|
| `arquitetura.test.mjs` | O módulo `ate` entre os que reagem a fatos e os conflitos `CARGO_DUPLICADO` e `FUNCOES_INCOMPATIVEIS` |
| `p3_transicao_0042.test.mjs` | A migration 0081 na lista |
| `reforcos_auditoria_20261207.test.mjs` | `ate_historico` entre as tabelas só de acréscimo, com conferência dos dois gatilhos |

Os apoios `cenario.mjs` e `p3.mjs` ganharam a troca de conta do P-02, inativa sem a variável de ambiente.

## Quando repetir um teste

- **G-19 e K-01/K-06:** na 1B, quando transferência e distribuição existirem de verdade.
- **P-02 e a mesma jornada nos dois modos:** se mudar a guarda comum, o cálculo do alcance ou alguma operação dos formulários.
- **Expansão:** se a 0081 mudar ou outra migration entrar antes dela.
- **Inventário:** a própria CI repete em cada PR.
- **Navegador:** se mudarem as duas telas, o menu ou a sessão.
- **Troca, afastamento e lista da observação (rodada 234):** se mudar a gravação de substituição ou de afastamento, a regra de exercício do cargo, a consulta da observação ou a tela dela.
- **Indicação confirmada (rodada 236):** se mudar o objeto `substituicao`, a gravação de afastamento, o período calculado pela tela ou o tratamento da recusa.
- **Correções da rodada 232:** se mudar a regra de exercício do cargo, a repetição do caminho comum ou a leitura da observação.

Sem uma dessas mudanças, repetir não acrescenta prova.

## Correções da revisão independente (CHAMADOS-COR-1A01, rodada 232)

Cada caso novo rodou primeiro numa cópia do código revisado (`6917c32`) e depois no corrigido. No código revisado, 29 dos 31 casos de banco falham: 22 mostram o defeito e 7 falham porque o aviso ou a página que conferem ainda não existia. Os 2 que passam nos dois são controles.

| Requisito | Caso | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|---|
| AUD-1A01-01, adiar | Novo início depois de toda a substituição, no meio dela ou um milésimo depois do começo dela | `ate_substituicao` | Passou | Recusa `SUBSTITUICAO_ANTES_DA_CHEFIA`. Datas, versões, histórico e trilha iguais, e as duas pessoas valem no período original | Antes: `SUCESSO`, com a substituição fora da chefia |
| AUD-1A01-01, controles | Adiar até o dia do começo, antecipar, mudar só o nome, ajustar a substituição e depois adiar, encurtar pelo fim | `ate_substituicao` | Passou | O corte pelo fim continua igual | — |
| AUD-1A01-01, uso | Datas erradas já gravadas: antes do início, no início, no último milésimo, no fim e depois | `ate_substituicao` | Passou | Quem substitui só consulta e grava dentro da chefia. A tela recebe a mesma resposta que a gravação | O dado errado é montado à mão no teste. Nenhuma operação o produz mais |
| AUD-1A01-01, vínculo | Substituição ligada a chefia de outro setor ou a ela mesma | `ate_substituicao` | Passou | Recusa `SEM_CARGO_NO_SETOR` | Como acima |
| AUD-1A01-01, afastamento e corrida | Titular afastada com cobertura. Vigência que muda entre preparar e gravar | `ate_substituicao` | Passou | A titularidade continua. A gravação preparada é decidida pelo relógio e pelo estado do banco | — |
| AUD-1A01-02, efeito | Bloqueio antes do início e durante, com login novo, na consulta e em quatro gravações, em lote ou não | `ate_substituicao` | Passou | Nada gravado, cada recusa na auditoria, indicação e histórico intactos | Antes: `SUCESSO` em outro serviço do setor e no próprio serviço bloqueado |
| AUD-1A01-02, corrida | Gravação preparada antes e concluída depois. Bloquear e gravar ao mesmo tempo, quatro vezes | `ate_substituicao` | Passou | Sessão encerrada e falta de exercício são recusas diferentes | — |
| AUD-1A01-02, controles | Bloqueio em serviço de outro setor, serviço que muda de setor, retirada do bloqueio, titular bloqueada, cargo em outro setor, mestre, herança do setor | `ate_substituicao` | Passou | Só a substituição naquele setor é atingida | Só o bloqueio explícito (0) suspende |
| AUD-1A01-02, trava e delegação | Menu do outro lado do BUSP nos dois sentidos e indicação feita por quem substitui | `ate_substituicao` | Passou | Continuam recusados | — |
| AUD-1A01-02, observação | Pedidos listados por quem está com a substituição bloqueada | `ate_substituicao` | Passou | A resposta de hoje não muda. A contagem passa de chefia para servidor | — |
| AUD-1A01-03, um registro | 15 gravações dos cinco gravadores de um registro, repetidas na hora e depois de tudo mudar | `ate_repeticao` | Passou | Cada uma devolve a própria versão. Tabelas, trilha e eventos de sucesso iguais. A repetição é feita por outra instância do serviço | — |
| AUD-1A01-03, listas | Destino, prazo e parâmetro com dois itens e um terceiro já configurado | `ate_repeticao` | Passou | Setor, itens e versões iguais aos da primeira vez. A primeira gravação não ganha itens da segunda | O catálogo tem um parâmetro. O teste acrescenta dois fictícios |
| AUD-1A01-03, recusas | Outra conta, sessão encerrada, bloqueio, chefia encerrada, conteúdo diferente e versão antiga | `ate_repeticao` | Passou | Nenhuma recebe o resultado anterior | — |
| AUD-1A01-03, leituras | A mesma consulta repetida com a mesma chave | `ate_repeticao` | Passou | Sem erro e sem dado guardado | Antes, a consulta da observação falhava com erro do banco |
| AUD-1A01-04, totais | 500 linhas permitidas com duas ocorrências e uma recusa | `ate_observacao_painel` | Passou | 1.000, 1 e 1.001 na tela, com a recusa visível de saída | Antes: 1.000 e nenhuma recusa |
| AUD-1A01-04, partes | De 1 a 201 linhas empatadas, contagem que sobe e recusa que nasce durante a leitura | `ate_observacao_painel` | Passou | Nenhuma linha some ou se repete, e a ordem é sempre a mesma | A linha que nasce antes do ponto da leitura entra nos totais e aparece ao atualizar |
| AUD-1A01-04, período | Hoje, 7 e 30 dias às 23h59 e à meia-noite de Brasília, com linhas fora do período | `ate_observacao_painel` | Passou | Mesma janela nos totais e na lista. A leitura que atravessa a meia-noite termina no período em que começou | — |
| AUD-1A01-04, acesso | Titular, substituta, servidora, Contabilidade e conta de setor. Continuação adulterada | `ate_observacao_painel` | Passou | Recusa, também na continuação. Nada de pessoa, conta ou pedido na resposta | — |
| Telas das correções | Avisos, efeito antes de salvar, recibo e estado atual, período trocado no meio e falha no meio | `node --test tests/frontend/chamados-1a.test.mjs` | Passou | A resposta atrasada de outro período não entra na tela | — |
| Jornada das correções | Adiamento recusado, resposta perdida com outra mudança no meio, bloqueio com a tela aberta e com login novo, 501 linhas só com o teclado | `laboratorio/pessoas-reais/cargos.browser.test.mjs` | Passou | Foco no botão até o fim da lista, axe sem violação e sem rolagem lateral em 1366 e 390 px, claro e escuro | Chromium só |

**Repetido por causa das correções**, porque a regra comum de exercício do cargo e o cálculo do alcance mudaram: `ate_cargos`, `ate_configuracao`, `ate_segregacao`, `ate_chave`, `alcance_inventario`, `alcance_observacao` e P-02 com conta de chefia (106 de 106). Todos passaram, sem mudança nesses arquivos.

**Herdado naquela rodada:** expansão e volta da migration 0081, que não tinha mudado. A rodada 233 mudou a migration e repetiu as duas.

## Decisões do responsável (rodada 233)

| Requisito | Caso | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|---|
| DIS-R11, destino | Etapa financeira do BUSP com "Qualquer pessoa do setor" e sem chefia | `ate_configuracao` | Passou | Todo o setor atende. Sem ninguém com vínculo e permissão que funcione, Sem responsável. Pessoa junto com esse modo é recusada, e o banco também recusa | Destino previsto. Nenhum pedido recebe responsável na 1A |
| DIS-R11, chefia | Setor com serviços nos dois jeitos | `ate_configuracao` | Passou | Continua precisando de chefia. A chefia pode abrir um serviço à equipe | — |
| DIS-R11, alcance | Duas pessoas do apoio financeiro listam, abrem e confirmam. A segunda a confirmar o mesmo pedido é avisada | `alcance_observacao` | Passou | A observação conta "Continuaria igual". Quem tem o menu sem vínculo conta como fora do setor | A fila e o "quem pegou" são da 1B |
| DIS-R11, regra | Chefia, mestre, conta de setor, consulta e relatório nesse modo | `alcance_observacao` | Passou | As regras de antes não mudam | — |
| Parecer só para a equipe | Cadastro sem autorização para responder direto | `ate_cargos`, `ate_repeticao` | Passou | A operação, a tabela e o histórico não têm mais o campo | Pedir e dar parecer é da 2B |
| Telas | Escolher o destino, efeito antes de salvar, aviso de quem falta, setor sem chefia e cadastro de parecerista | `node --test tests/frontend/chamados-1a.test.mjs` | Passou | 2 casos novos | — |
| Jornada | Setor da Contabilidade sem chefia: marca o destino, vê que a permissão dada ao setor não basta, dá a permissão pessoal e vê "Todo o setor" | `laboratorio/pessoas-reais/cargos.browser.test.mjs` | Passou | axe sem violação e sem rolagem lateral em 1366 e 390 px, claro e escuro | Chromium só |
| Expansão e volta | A 0081 nova sobre a base de 8 pessoas e 300 pedidos. O código da `main` sobre o banco com a 0081 nova | `ate_expansao` e suítes dos sete formulários | Passou | Nada existente muda. 106 de 106 na volta | Base sintética |

**Repetido porque o catálogo de modos, o cadastro de pareceristas e a regra de alcance mudaram:** todas as suítes `ate_*`, `alcance_*`, as três que listam o catálogo do banco, P-02 e a suíte de tela completa. Casos que afirmavam a resposta direta do parecerista passaram a afirmar que ela não existe, por decisão do responsável. Nenhum outro caso foi afrouxado. O inventário continua com 202 operações.

## Correções da segunda revisão independente (CHAMADOS-COR-1A02, rodada 234)

Cada caso novo rodou primeiro numa cópia do código revisado (`8fe1f6b`) e depois no corrigido, com o mesmo cenário.

- **Troca e afastamento (`ate_troca`), 19 casos.** No `8fe1f6b`, nenhum passa. Os três das reproduções mostram os defeitos do mandato, com as mesmas respostas. Os que usam a troca falham porque ela não existia, e os que levam o afastamento para datas novas falham porque a mudança era aceita.
- **Leitura da observação (`ate_observacao_painel`), 4 casos novos.** No `8fe1f6b`, os dois do defeito falham: a tela dizia "Lista completa". Os outros dois, leitura estável e virada do dia, são controles e passam nos dois.

| Requisito | Caso | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|---|
| AUD-1A02-01, saída | Substituta bloqueada com a chefia afastada: as três tentativas de antes e a troca | `ate_troca` | Passou | As três continuam recusadas, sem gravação parcial. **Trocar pessoa** resolve, pelo mestre e pela titular, e o afastamento fica com as mesmas datas | Antes: nenhuma saída |
| AUD-1A02-01, datas novas | Incluir, deslocar e ampliar, para antes e para depois, sem substituição que valha | `ate_troca` | Passou | `AFASTAMENTO_EXIGE_SUBSTITUICAO`, com datas, versão, histórico e trilha iguais. Com substituição regular, as mesmas mudanças entram | Antes: `SUCESSO`, versão 2, com a substituta impedida |
| AUD-1A02-01, já gravado | Reduzir, mudar quem cobre os pedidos e encerrar com a substituta impedida | `ate_troca` | Passou | Continuam possíveis. `substituicao_id` e `cobertura_pessoa_id` não se misturam | — |
| AUD-1A02-01, impedimentos | Bloqueio, falta de vínculo e acesso dos dois lados do BUSP | `ate_troca` | Passou | Nenhum cobre período novo | — |
| CAR-R12, programada e em curso | Quem vale antes, no início, no meio, no último milésimo e no fim | `ate_troca` | Passou | A anterior nem começa, ou termina no instante da gravação. O que ela fez, a autoria e as datas do passado ficam iguais. Quem estava bloqueada continua sem autoridade | — |
| CAR-R12, desbloqueio depois | Retirar o bloqueio de quem saiu | `ate_troca` | Passou | Só a nova pessoa tem autoridade no período | — |
| CAR-R12, rastro | Histórico, trilha e auditoria da troca | `ate_troca` | Passou | Encerramento, inclusão e mudança do afastamento na mesma execução, com quem fez e em que papel | — |
| CAR-R12, quem entra | Pessoa bloqueada, sem vínculo, de outro setor, só com consulta, afastada, incompatível, a mesma ou a própria titular | `ate_troca` | Passou | Recusa no servidor. Versões e vínculos anteriores iguais | — |
| CAR-R12, quem troca | Mestre, titular, substituta, servidora e chefia de outro setor | `ate_troca` | Passou | Só os dois primeiros. Quem substitui não delega | — |
| CAR-R12, outras dependências | Substituição maior que o afastamento, com dois afastamentos, com um já terminado e com afastamento registrado em outro setor | `ate_troca` | Passou | Os em aberto passam juntos. O terminado continua ligado a quem substituiu na época. Período que deixaria algum descoberto é recusado | — |
| CAR-R12, sobreposição | Trocar e mudar o período por cima de outra substituição ou fora da chefia | `ate_troca` | Passou | Recusa. O gatilho do banco não foi tocado | — |
| CAR-R12, corrida | Duas trocas ao mesmo tempo. Elegibilidade, afastamento, substituição ou cargo de quem troca que muda entre preparar e gravar | `ate_troca` | Passou | Vence uma. A outra e todas as que perderam a condição são recusadas | — |
| CAR-R12, falha no meio | Erro forçado em pontos diferentes do lote | `ate_troca` | Passou | Banco igual ao de antes. A mesma troca entra quando a falha passa | O erro é provocado por gatilho criado só no teste |
| CAR-R12, repetição | Mesma chave e conteúdo, conteúdo diferente, tela velha e perda do cargo | `ate_troca`, `ate_repeticao` | Passou | Mesmo recibo, sem linha nova. As outras são recusadas | — |
| AUD-1A02-02, defeito | 101 grupos e uma recusa que nasce antes do ponto da leitura | `ate_observacao_painel` | Passou | Banco, consulta e controlador reais. "Lista desatualizada: 101 de 102". Depois de atualizar, a recusa vem primeiro e os 102 grupos conferem | Antes: "Lista completa", "Nada a conferir" e "Todas as 102 linhas" |
| AUD-1A02-02, só a contagem | Mais ocorrências num grupo já lido | `ate_observacao_painel` | Passou | Percebido pela soma, com o mesmo número de grupos | Entre partes, só dá para conferir a decisão já lida inteira. O resto é conferido no fim |
| AUD-1A02-02, controles | 500 grupos de duas ocorrências e uma recusa. Virada do dia | `ate_observacao_painel` | Passou | 1.000, 1 e 1.001, 501 grupos e a recusa na primeira parte. A leitura termina no dia em que começou | — |
| AUD-1A02-02, telas | Última parte exata, período vazio, falha na continuação, período trocado e resposta atrasada | `node --test tests/frontend/chamados-1a.test.mjs` | Passou | Falha não vira zero e pode ser tentada de novo. Resposta antiga não entra na nova leitura. Sem recarga automática | — |
| Telas da troca | Janela com quem sai, quem entra, período e efeito. Aviso na janela do afastamento conforme as datas | Mesmo arquivo | Passou | Nenhuma mensagem manda fazer o que será recusado | — |
| Jornadas | Da substituição sem efeito até a troca, com recarga e conferência no banco. Da lista desatualizada até a completa, só com o teclado | `laboratorio/pessoas-reais/cargos.browser.test.mjs` | Passou | axe sem violação e sem rolagem lateral em 1366 e 390 px, claro e escuro. O aviso recebe o foco e é lido como alerta | Chromium só |

**Repetido porque a gravação de substituição, a de afastamento e a tela da observação mudaram:** todas as suítes `ate_*`, as três que listam o catálogo do banco, `alcance_inventario`, `alcance_observacao` e a suíte de tela completa. Um caso de tela da rodada 232 mudou: ele afirmava "Lista completa" na situação do defeito e agora afirma "Lista desatualizada". Nenhum outro foi alterado.

**Herdado do `8fe1f6b`, porque não mudou:** migration 0081, regra de exercício do cargo (`ate-regras.mjs`), cálculo do alcance, guarda comum, expansão e volta do banco, e P-02 com conta de chefia. A CI e a validação em contêiner repetem todos eles no SHA final.

## Correções da terceira revisão independente (CHAMADOS-COR-1A03, rodada 235)

Os mesmos casos rodaram numa cópia do código revisado (`cf4d59a`) e no corrigido. Dos 12 casos novos de banco (`ate_troca`), 9 falham no `cf4d59a` e os 12 passam agora. Os dias são os da tela, no horário de Brasília.

**As duas reproduções do mandato:**

| Reprodução | No `cf4d59a` | Corrigido |
|---|---|---|
| Afastamento de 07/03 ampliado para 03 a 08/03, com Carla na primeira nomeação e Bruno sem efeito na segunda | `SUCESSO`. Carla de 03 a 05/03, Bruno bloqueado de 06 a 09/03, afastamento na versão 2 e duas linhas a mais no histórico | `AFASTAMENTO_EXIGE_SUBSTITUICAO`. Afastamento de 07/03 na versão 1, ligado a Bruno, com histórico e trilha iguais |
| Troca com início em `em(6)`, a anterior em curso em `em(5)` e o afastamento terminado em `em(4)` | `SUCESSO`. Bruno termina em `em(5)`, Carla começa em `em(6)` | `INICIO_JA_PASSOU`. Bruno continua até `em(9)`. Sem data, Bruno termina e Carla começa em `em(5)` |

**Casos que falhavam:**

| Requisito | Caso | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|---|
| AUD-1A02-01, servidor | A reprodução, com o pedido enviado direto ao serviço | `ate_troca` | Passou | Recusa inteira. Datas, versão, ligação, bloqueio, histórico e trilha iguais. A recusa fica na auditoria | — |
| AUD-1A02-01, tela | A reprodução pela função de envio da tela, e o caminho que ela indica até gravar | `ate_troca` | Passou | A janela diz os dois períodos e o que fazer em cada um. Depois de trocar Bruno, ela pede só quem falta, e a mudança entra | A janela roda sem navegador. O navegador está nas jornadas |
| CAR-R07, registro novo | Duas nomeações descobertas, uma descoberta e uma coberta pela metade | `ate_troca` | Passou | A substituição criada junto cobre uma só. Faltando outra, nada é gravado. Com a primeira resolvida, a criada junto vai para a segunda | A tela não cria duas de uma vez |
| CAR-R07, virada de 05 para 06/03 | Afastamentos que tocam uma nomeação só, um milésimo além da virada e depois que a primeira terminou | `ate_troca` | Passou | Cada um exige só a parte em que cai. O que já passou não conta. No `cf4d59a`, falhava só a criação junto para a segunda | — |
| CAR-R07, corrida | Entre preparar e gravar, quem cobre a segunda é bloqueado, ou a substituição dela é encerrada ou encurtada | `ate_troca` | Passou | `AFASTAMENTO_EXIGE_SUBSTITUICAO`, sem alteração parcial | — |
| CAR-R04, a aba na renovação | A titular indica e troca nas duas nomeações dela | `ate_troca` | Passou | Pela data de início, a tela envia a nomeação certa. Uma substituição só não atravessa as duas (`FORA_DO_PERIODO_DA_CHEFIA`) | A nomeação de outra pessoa continua com a administração |
| CAR-R12, em curso | Início futuro, com e sem afastamento em aberto, e início nulo | `ate_troca` | Passou | A anterior continua. Com afastamento descoberto, o motivo ainda é `AFASTAMENTO_DEPENDE`. Sem data, a troca não deixa intervalo e o histórico só cresce. O afastamento terminado fica com quem substituiu na época | — |
| CAR-R12, programada | Período menor um milésimo antes de começar, no instante em que começa e com o relógio andando entre preparar e gravar | `ate_troca` | Passou | Aceito antes, recusado a partir do começo | — |
| CAR-R12, janela aberta | Aberta com a substituição programada e confirmada depois que ela começou | `ate_troca` | Passou | Recusa com orientação. A janela passa a mostrar a troca de agora e entra na segunda confirmação | — |
| Telas | As combinações de períodos faltando, sem efeito e curtos, a lista de afastamentos e a janela da troca relida | `node --test tests/frontend/chamados-1a.test.mjs` | Passou | Três casos novos. Uma escolha antiga não segue no envio quando já não resolve | — |
| Jornadas | Afastamento sobre a renovação, da recusa até gravar. Troca confirmada meia hora depois de a substituição começar | `laboratorio/pessoas-reais/cargos.browser.test.mjs` | Passou | Conferidas no banco. axe sem violação e sem rolagem lateral em 1366 e 390 px, claro e escuro | Chromium só |

**Controles, que já passavam no `cf4d59a` e continuam passando:**

| Requisito | Caso | Arquivo | Evidência |
|---|---|---|---|
| CAR-R07, fluxo regular | A segunda coberta e a primeira criada junto. As duas já cobertas. O mesmo na mudança de datas | `ate_troca` | Cada pessoa vale só no seu período, sem sobreposição |
| CAR-R07, já gravado | Bloqueio depois do registro sobre as duas nomeações | `ate_troca` | Reduz e encerra. Ampliar é recusado, com ou sem outra pessoa junto |
| CAR-R07, outro setor | Chefia em outro setor sem substituta, ou com ela sem efeito | `ate_troca` | Recusa também quando a substituição nasce junto |

**Repetido porque a gravação de afastamento, a troca e a tela de destinos mudaram:** todas as suítes `ate_*`, `alcance_*`, `arquitetura`, as três que listam o catálogo do banco e a suíte de tela completa. Um caso de tela da rodada 234 mudou de texto: "já cobre este afastamento" virou "já cobre este afastamento neste setor", porque a tela não vê os outros setores. Nenhum outro foi alterado.

**Herdado do `cf4d59a`, porque não mudou:** painel de observação (AUD-1A02-02, encerrado), migration 0081, regra de exercício do cargo, cálculo do alcance, guarda comum, expansão e volta do banco, e P-02 com conta de chefia. A CI e a validação em contêiner repetem todos eles no SHA final.

## Correções da quarta revisão independente (CHAMADOS-COR-1A04, rodada 236)

Os mesmos casos de banco (`ate_confirmacao`) rodaram numa cópia do código revisado (`d0381ef`) e no corrigido, com a janela real da tela, o serviço real e relógio controlado. São 27: no `d0381ef`, 24 falham e 3 são controles que passam. No corrigido, os 27 passam. Os dias são de março de 2027, no horário de Brasília.

**A reprodução do mandato, com o acesso de Carla em cada dia.** O acesso foi medido por `ATE.CONFIG.CONSULTAR` e por uma gravação de configuração do setor com a conta dela, sem outro cargo:

| Sequência | A janela dizia | No `d0381ef` | Corrigido |
|---|---|---|---|
| Principal: a primeira nomeação é coberta e a segunda fica vazia com a janela aberta | Carla de 03 a 05/03 | `SUCESSO`. Carla de 06 a 08/03: negada em 04, **aceita em 07**, negada em 09 | `AFASTAMENTO_EXIGE_SUBSTITUICAO`. Nada gravado. Negada em 04, 07 e 09 |
| Depois de escolher Carla de novo e confirmar 06 a 08/03 | Carla de 06 a 08/03 | Não havia nova confirmação | `SUCESSO`. Negada em 05, aceita de 06 a 08 e negada a partir de 09/03, 00h00 |
| Sentido inverso | Carla de 06 a 08/03 | `SUCESSO`. Carla de 03 a 05/03 | `AFASTAMENTO_EXIGE_SUBSTITUICAO`. Nada gravado |
| Mesma nomeação, fim de 05 para 07/03 | Carla de 03 a 05/03 | `SUCESSO`. Carla de 03 a 07/03 | `COBERTURA_MUDOU`. Nada gravado |
| Mesma nomeação, começo de 06 para 05/03 | Carla de 06 a 08/03 | `SUCESSO`. Carla de 05 a 08/03 | `COBERTURA_MUDOU`. Nada gravado |
| Só o tempo passa: confirmada em 06/03 | Carla de 03 a 05/03 | `SUCESSO`. Carla de 06 a 08/03 | `COBERTURA_MUDOU`. Nada gravado |

"Nada gravado" compara o banco depois da recusa com o banco logo depois da ação da outra sessão: chefias, afastamentos, histórico e trilha iguais. Só a auditoria ganha a recusa.

**Casos que falhavam no `d0381ef`:**

| Requisito | Caso | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|---|
| AUD-1A04-01, janela aberta | Principal, inversa, fim para mais e para menos, começo para antes e para depois, nomeação encerrada e definida de novo com as mesmas datas, e só o tempo passando | `ate_confirmacao` | Passou | Oito casos. Recusa inteira, e Carla não exerce em nenhum dia | — |
| AUD-1A04-01, ao mudar o afastamento | A segunda começa antes. Três nomeações, em que a escolha da terceira iria para a segunda | `ate_confirmacao` | Passou | Afastamento na versão e nas datas de antes | — |
| AUD-1A04-01, preparar e executar | A cobertura troca de lado, ou as datas mudam, depois do pedido preparado e antes do lote. No registro e na mudança | `ate_confirmacao` | Passou | Quem recusa é o banco, sem efeito parcial | — |
| AUD-1A04-01, pedido antigo ou incompleto | Sem os três campos novos ou sem um deles. Tipo errado, campo a mais ou fim antes do início | `ate_confirmacao` | Passou | `TELA_DESATUALIZADA` quando falta, `CAMPO_INVALIDO` quando está errado. O servidor não escolhe | No `d0381ef`, o pedido antigo era aceito |
| AUD-1A04-01, pedido inconsistente | Outra nomeação da titular, nomeação de outro setor, substituição no lugar da nomeação ou identificador inexistente. Limites a um milésimo do certo | `ate_confirmacao` | Passou | `COBERTURA_MUDOU`, no registro e na mudança | É contrato novo. No `d0381ef`, os campos não existiam, e o caso falha por isso, não pelo defeito |
| AUD-1A04-01, nova confirmação | Recusa, explicação, outra escolha, gravação e virada para 09/03 | `ate_confirmacao` | Passou | Uma substituição e um afastamento, sem duplicar. Acesso por consulta e por gravação antes, durante e depois | — |
| AUD-1A04-01, releitura que falha | A atualização falha depois da recusa | `ate_confirmacao` | Passou | A janela não diz que atualizou. Confirmar de novo é recusado outra vez | — |
| AUD-1A04-01, o que fica | A pessoa que ainda serve continua escolhida. A bloqueada sai | `ate_confirmacao` | Passou | Os outros campos ficam | — |
| AUD-1A04-01, resposta perdida | A gravação entrou, a resposta se perdeu e a pessoa mudou o período antes de tentar de novo | `ate_confirmacao`, `ate_repeticao` | Passou | Recibo da primeira, sem segunda indicação. Conteúdo diferente com a mesma chave é recusado | No `d0381ef` também não gravava em dobro. Mudou o texto, que não dizia qual das duas valia |
| AUD-1A04-01, variação | Titular de dois setores perde um com a janela aberta | `ate_confirmacao` | Passou | A janela diz que era de outro setor e não envia | No `d0381ef`, o segundo clique dava a Carla a chefia do outro setor |
| AUD-1A04-01, variação | O mestre está em Indicar substituição e a chefia passa a outra pessoa | `ate_confirmacao` | Passou | A escolha sai e a janela diz de quem é a chefia | No `d0381ef`, o segundo clique dava a Carla a chefia da pessoa nova |
| Pendência da rodada 235 | **Mudar o afastamento** e **Mudar a substituição**, com o período começando na janela aberta | `ate_confirmacao` | Passou | Campo travado com o início gravado, prévia e envio iguais, os outros campos corrigidos e gravados sem fechar | — |
| Pendência, parente | A data escolhida passou e o período gravado ainda não começou | `ate_confirmacao` | Passou | O campo continua livre, e o texto não diz que o período começou | — |
| Telas | Datas sempre na prévia, instante gravado preservado, escolha que fica ou sai, releitura que falha e campo travado também em Cargos | `node --test tests/frontend/chamados-1a.test.mjs` | Passou | Cinco casos novos | — |
| Jornada com duas sessões | Titular com a janela aberta, mestre em outra sessão muda a cobertura, recusa, nova escolha, gravação, acesso de Carla antes, durante e depois, e o campo travado | `laboratorio/pessoas-reais/cargos.browser.test.mjs` | Passou | Conferidos o texto, o pedido enviado e o banco. axe sem violação e sem rolagem lateral em 1366 e 390 px, claro e escuro | Chromium só |

**Controles, que já passavam no `d0381ef` e continuam passando:**

| Requisito | Caso | Arquivo | Evidência |
|---|---|---|---|
| "A partir de agora" | Confirmado num instante e gravado minutos depois | `ate_confirmacao` | Vale da gravação em diante, até o fim confirmado |
| Sem concorrência | Indicar na primeira ou na segunda. As duas já cobertas | `ate_confirmacao` | A pessoa recebe o que a janela disse, e nada é pedido sem necessidade |
| Janelas de edição | Período ainda programado e período em curso, mudando só o fim | `ate_confirmacao` | A data nova entra. Em curso, só o fim muda |

**Repetido porque o contrato, a gravação de afastamento e a tela mudaram:** todas as suítes `ate_*`, `alcance_*`, `arquitetura`, as três que listam o catálogo do banco e a suíte de tela completa. Os casos antigos que criavam a substituição junto passaram a enviar os três campos novos, sem mudar o que conferem. Um texto de tela mudou: a prévia diz sempre as datas, em vez de "no mesmo período".

**Um teste da rodada 234 dependia de sorte.** "De duas trocas simultâneas, só uma vence" (`ate_troca`) às vezes punha na disputa quem já estava na substituição. Se esse pedido chegasse primeiro ao banco, a recusa era `SUBSTITUTA_NAO_MUDOU`, e o teste só esperava `VERSAO_SUPERADA`. Falhou assim uma vez na CI. As duas ordens foram repetidas no `d0381ef` e no corrigido, com o mesmo resultado: uma troca entra e a outra é recusada. Agora a disputa é sempre entre duas pessoas que ainda não estão na substituição, e o resto do teste não mudou.

**Herdado do `d0381ef`, porque não mudou:** painel de observação, migration 0081, regra de exercício do cargo, cálculo do alcance, guarda comum, expansão e volta do banco, e P-02 com conta de chefia. A CI e a validação em contêiner repetem todos eles no SHA final.

## Mestre em substituição (rodada 237)

| Critério | Prova | Resultado local |
| --- | --- | --- |
| CAR-R04 | `chamados-1a` e `ate_confirmacao` | O mestre em exercício como substituto mantém os quatro comandos e indica pela aba e pelo afastamento. A substituta comum continua sem os comandos e o servidor recusa a delegação. |

## Rodada 239 · CHAMADOS-COR-1A05

| Achado | Verificação | Evidência |
|---|---|---|
| AUD-1A05-01 | Mesmo autor, titular na própria chefia e mestre na de outra pessoa. Conferir o evento e todas as linhas de histórico, inclusive troca e indicação junto ao afastamento. | `tests/banco/ate_confirmacao.test.mjs` · dois casos novos. Ensaio local da expressão SQL em SQLite descrito na [rodada 239](../../../Contexto/rodadas/2026-12-29-239-chamados-1a-nomeacao.md). |
| AUD-1A05-02 | Virada entre titulares, lista de pessoas, ausência de nomeação, titular comum e mestre em diferentes papéis. Conferir também a nomeação gravada. | `tests/frontend/chamados-1a.test.mjs`, `tests/banco/ate_confirmacao.test.mjs` e jornada ampliada em `laboratorio/pessoas-reais/cargos.browser.test.mjs`. |

Os resultados de D1 e Chromium devem ser conferidos no [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154) pelo SHA da correção. O aceite anterior de CAR-R04 se refere a `2917d11`.
