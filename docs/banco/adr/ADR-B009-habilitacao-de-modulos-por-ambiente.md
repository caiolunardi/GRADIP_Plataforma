# ADR-B009 — Catálogo global nas migrations; habilitação de cada módulo pela configuração do Worker do ambiente

| Campo | Conteúdo |
|---|---|
| Data e estado | 12/11/2026; APROVADO (16/11/2026, pelo responsável, decisão D-039 do repositório) |

## 1. Contexto

As mesmas migrations são aplicadas em todos os ambientes ([MIGRACOES.md](../MIGRACOES.md), seção 9). Os módulos entram um por vez: um pode estar em produção enquanto outro ainda está na homologação ([PLANO_IMPLEMENTACAO.md](../PLANO_IMPLEMENTACAO.md), seções 7 a 9). Uma versão anterior desta proposta ligava cada módulo por uma migration de dados de referência (operações e tipo ativos, estado EM_HOMOLOGACAO). Na revisão desta rodada, isso se mostrou errado: quando o banco de produção fosse criado e recebesse todas as migrations, os módulos ligados na homologação apareceriam ligados também na produção, sem ter passado pela virada.

## 2. Problema

Como um módulo funciona num ambiente e não em outro, se o banco de todos os ambientes é montado pelas mesmas migrations.

## 3. Alternativas avaliadas

| Alternativa | Avaliação |
|---|---|
| Ligar por migration de dados de referência | a migration chega a todos os ambientes; o defeito descrito no contexto |
| Pastas de migrations diferentes por ambiente | os bancos deixariam de ter o mesmo esquema e a mesma história; a conferência "banco real contra as migrations" perderia o sentido |
| Operação auditada que liga o módulo no banco de cada ambiente | funciona, mas acrescenta ao catálogo uma operação de alto impacto sem ganho sobre a configuração, e mistura estado do projeto com dado do ambiente |
| Catálogo global nas migrations e lista de módulos habilitados na configuração do Worker de cada ambiente | escolhida |

## 4. Decisão

O catálogo é global e vem das migrations: `ace_operacoes.ativa` e `sol_tipos.ativo` dizem se a operação ou o tipo de pedido existe e vale; `sis_modulos.estado` registra a etapa do módulo no projeto. Serviços e janelas continuam sendo dados de cada ambiente, mantidos pela tela (`INS.SERVICO.SALVAR`, `INS.JANELA.SALVAR`). A configuração do Worker de cada ambiente traz a lista dos módulos habilitados nele, sem segredo, versionada com o resto da configuração. O Worker recusa, antes de conferir o perfil, a operação de um módulo que não está habilitado no ambiente, e a recusa é auditada ([ARQUITETURA.md](../ARQUITETURA.md), seção 7; [AUTENTICACAO_E_PERMISSOES.md](../AUTENTICACAO_E_PERMISSOES.md), seção 3).

## 5. Justificativa

- Os bancos de todos os ambientes continuam com o mesmo esquema e a mesma história de migrations.
- Ligar um módulo na produção passa a ser uma mudança de configuração com PR e autorização de publicação, o mesmo controle que já existe para publicar código.
- Nada no banco precisa saber em que ambiente está.

## 6. Consequências

- O serviço e a janela (`ins_servicos`, `ins_janelas`) continuam sendo dados de cada ambiente, ligados e abertos pela tela.
- O estado em `sis_modulos` é informativo: diz em que etapa o módulo está, não onde ele funciona.
- Um teste do pacote P2 confere que operação de módulo não habilitado é recusada.

## 7. Riscos

- **Configuração e catálogo divergirem** (módulo habilitado com operações inativas, ou o contrário). O Worker exige as duas condições; a divergência só desliga, nunca liga.
- **Esquecer de habilitar ou de desabilitar** na publicação. A lista de cada ambiente faz parte do roteiro da virada (pacote P6).

## 8. Data e estado de aprovação

Proposto em 12/11/2026, na rodada 1 da arquitetura de dados, como correção encontrada na revisão da própria rodada. Aprovado em 16/11/2026 pelo responsável, que aceitou a recomendação do confronto das três propostas depois da revisão independente (decisão D-039 do repositório).

## 9. Critérios para revisão

- A plataforma passar a ter ambientes que precisem de esquemas diferentes (o que contraria esta decisão e o ADR-B007).
- O número de módulos tornar a lista de configuração difícil de manter.
