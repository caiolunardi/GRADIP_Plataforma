# Matriz de aceite da etapa 1A

Tudo aqui roda em D1 local descartável, com dados sintéticos e relógio controlado. **Nenhuma linha é observação real.** A semana em observação está pendente e tem [roteiro próprio](OBSERVACAO.md).

Os resultados são das execuções locais de 27 e 28/12/2026, antes do commit. A CI e a validação em contêiner do SHA final ficam na descrição do PR. Elas repetem estes mesmos casos: não são casos a mais.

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
| Módulo das telas | Datas, mensagens, rotas e menu | `node --test tests/frontend/chamados-1a.test.mjs` | 10 de 10 | — | — |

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

Sem uma dessas mudanças, repetir não acrescenta prova.
