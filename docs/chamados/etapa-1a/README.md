# Chamados, etapa 1A: cargos, configuração e alcance em observação

**Estado em 29/12/2026.** [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154) integrado e publicado com a 0081. Chave ligada em observação às 23h06, semana ainda não contada. Implementada na [rodada 231](../../../Contexto/rodadas/2026-12-28-231-chamados-1a-cargos-observacao.md) (CHAMADOS-IMP-1A01), corrigida na [rodada 232](../../../Contexto/rodadas/2026-12-28-232-chamados-1a-correcoes.md) (CHAMADOS-COR-1A01), ajustada na [rodada 233](../../../Contexto/rodadas/2026-12-28-233-chamados-1a-decisoes-do-responsavel.md) por decisão do responsável e corrigida de novo na [rodada 234](../../../Contexto/rodadas/2026-12-28-234-chamados-1a-cobertura-e-painel.md) (CHAMADOS-COR-1A02), na [rodada 235](../../../Contexto/rodadas/2026-12-28-235-chamados-1a-nomeacoes-e-troca-em-curso.md) (CHAMADOS-COR-1A03) e na [rodada 236](../../../Contexto/rodadas/2026-12-29-236-chamados-1a-confirmacao-da-substituicao.md) (CHAMADOS-COR-1A04).

| Documento | Para quê |
|---|---|
| [MATRIZ_DE_ACEITE.md](MATRIZ_DE_ACEITE.md) | Cada critério, o teste, o comando, o resultado e o limite |
| [OBSERVACAO.md](OBSERVACAO.md) | Como ligar, medir por uma semana, interromper e voltar |
| [INVENTARIO_ALCANCE.md](INVENTARIO_ALCANCE.md) | As 202 operações classificadas, gerado por script |
| [Módulo `ate`](../../banco/dominios/atendimento/README.md) | Tabelas, autoridade, trava e reações |

## O que muda com a chave ligada

Só no portal da equipe. O portal do aluno não enxerga a chave.

| Tela | Quem vê | O que faz |
|---|---|---|
| **Cargos** (Configurações) | Mestre | Chefias, setor de cada serviço, pareceristas, autorizações, observação e histórico |
| **Serviços e destinos** (Configurações) | Titular e substituta em exercício, no próprio setor; mestre, em qualquer setor | Distribuição, prazos, afastamentos, substituição da chefia e histórico |

O topo das duas telas separa três coisas:

- **Já vale:** quem ocupa cargo, quem pode configurar e a trava entre Graduação e Contabilidade.
- **Em observação:** a regra que diz quem alcançaria cada pedido. Só conta.
- **Só na próxima etapa:** fila, transferência e distribuição. Nenhum botão existe para isso.

Antes de salvar, a janela diz o efeito, incluindo "Vale para os pedidos novos". O acesso aos pedidos, as listas e os destinatários de e-mail continuam os de hoje.

## Estado inicial

A migration não cria chefia, substituição, destino, afastamento, parecerista ou autorização. Só preenche catálogos.

| Item | Valor inicial |
|---|---|
| Destino de todos os serviços | A chefia distribui |
| Prazo | 10 dias úteis, menos colação e diplomas, que seguem o calendário da cerimônia |
| Setor dos serviços | O setor de sigla `GRADIP`, se existir no cadastro. A etapa da Contabilidade na 2ª via do BUSP começa **sem setor**. Depois de definir o setor dela, o mestre marca **Qualquer pessoa do setor** em Serviços e destinos |
| Pessoa que perdeu a permissão | A tela mostra **Pessoa sem acesso** e o pedido novo ficaria em **Sem responsável** |

## Para quem vai o pedido novo

| Destino | O que acontece com o pedido novo | Precisa de chefia |
|---|---|---|
| **A chefia distribui** (inicial) | Espera a chefia escolher quem atende | Sim |
| **Qualquer pessoa do setor** | Fica aberto a todas as pessoas do setor com permissão de alterar no serviço | Não |
| **Uma pessoa** | Vai direto para ela, ou para quem cobre o afastamento dela | Sim |

A 1A só guarda e mostra a escolha. A distribuição de verdade é da 1B.

## A chave

`CHAMADOS_1A` é uma variável de texto do Worker da equipe. Só o valor exato `observacao` liga. Ausente, vazia ou com qualquer outro valor, está desligada.

Desligada, as duas telas não aparecem, os endereços delas voltam para a Central, as 13 operações respondem como desconhecidas, nada é contado e a trava nova em permissões não entra. O que foi gravado continua guardado e reaparece ao ligar de novo.

**Ordem de publicação:** migration 0081 e depois o Worker. O `publicar.ps1` já faz nessa ordem. O Worker novo não funciona inteiro sem a migration, porque a exclusão de setor e a incorporação de cadastro consultam as tabelas novas mesmo com a chave desligada. O Apps Script não muda.

**O que cada comando faz com a chave:**

- `publicar.ps1` conserva a chave como estiver no ar.
- `ImportarPessoas.ps1 -AtualizarPortais` recompõe a configuração e **desliga** a chave. O que foi gravado não se perde.

## Voltar atrás

1. **Desligar a chave** é a primeira resposta para qualquer problema. Vale na hora, sem mexer no banco.
2. **Voltar o código** pela Cloudflare também é seguro: a versão anterior ignora as tabelas novas. Um setor com cargo gravado deixa de poder ser excluído por ela, porque o banco protege o vínculo.
3. **O banco não precisa voltar.** A migration só cria. Restaurar o banco apagaria pedidos recebidos depois.

## Decisões de implementação

| Decisão | Motivo |
|---|---|
| Cargo é conferido como autoridade da operação, sem virar perfil | Perfil novo abriria acesso amplo hoje, que é justamente o que a 1A não pode fazer |
| O mestre pode chefiar um setor, com a trava do Financeiro | Escolha do responsável em 27/12/2026 |
| Intercambistas são dois serviços, inclusão e exclusão | O cronograma pede setor próprio para cada um |
| 2ª via do BUSP são dois serviços, um de cada lado | Preserva a separação entre quem emite e quem confirma pagamento (N-03) |
| O parecer vai só para a equipe, sem resposta direta do parecerista | Escolha do responsável em 28/12/2026. As colunas saíram da migration 0081, que ainda não foi publicada |
| "Qualquer pessoa do setor" é um terceiro modo de destino, marcado na tela | Escolha do responsável em 28/12/2026 para o BUSP. A DIS-R10 já previa outro modo. Nada é marcado sozinho, porque a etapa ainda está sem setor |
| Vínculo no setor **e** permissão de alterar, para atender nesse modo | Trabalhar no setor não basta para abrir pedido, e ter o menu sem trabalhar nele também não |
| A medição soma por dia, operação, serviço, decisão, motivo e condição da conta | Dá para investigar sem guardar pedido, nome, e-mail ou texto |
| A medição roda depois da resposta pronta, com limite de 1,5 segundo | Falha ou demora não libera o que foi negado nem derruba o que é legítimo |
| Bloqueio pessoal em **um** serviço do setor suspende a substituição **inteira** daquele setor | A arquitetura (§2.5) já recusa a indicação por esse motivo. O bloqueio posterior tem o mesmo efeito, sem apagar a indicação |
| Repetir uma gravação devolve o resultado da primeira vez | É o recibo do que aconteceu. A tela mostra o recibo e o estado atual como coisas separadas |
| Trocar quem substitui a chefia é **uma** gravação (CAR-R12) | Encerrar e indicar em dois passos deixaria o afastamento da chefia descoberto no meio |
| Afastamento em datas novas exige substituição que valha, no registro e na mudança | Sem isso, mudar as datas aceitava a cobertura que o registro recusa |
| Cada nomeação que o afastamento atravessa precisa da própria substituição | A renovação da mesma pessoa é outra nomeação. Cobrir uma não cobre a outra |
| A substituição criada junto com o afastamento leva a nomeação e as datas que a tela mostrou | Só com a pessoa, o servidor escolhia a nomeação ao gravar. Se a cobertura mudasse no meio, ela recebia a chefia em dias que ninguém confirmou |
| A lista da observação só é "completa" se bater com os totais, em linhas e em ocorrências | Chegar à última parte não prova que nada entrou durante a leitura |
| Todo pedido sem responsável gravado sai como "Falta informação" | O vínculo só existe na 1B. Adivinhar daria falsa segurança |

## Limites e achados

1. **Nenhuma semana real foi observada.** As provas são locais e sintéticas. A semana depende de janela autorizada pelo responsável.
2. **Responsável, parecer e consulta liberada** ainda não existem como dado. A medição diz isso em vez de supor recusa.
3. **G-19 está provado na condição transacional**, com uma transferência de teste isolada. A operação de transferir é da 1B e não foi publicada.
4. **Vínculo duplo e criação de processo de diploma** estão no inventário. A recusa operacional deles é da 1B.
5. **Achado anterior a esta etapa, não corrigido aqui.** Na 2ª via do BUSP e no Painel Financeiro, a permissão dada ao **setor** mostra o menu às pessoas do setor, mas as operações respondem `PERFIL_SEM_OPERACAO`. A permissão pessoal funciona. A tela de destinos já considera isso e mostra **Pessoa sem acesso**. No modo "Qualquer pessoa do setor" ela avisa quando ninguém tem a permissão que funciona. Corrigir mudaria acesso atual e precisa de decisão própria. Até lá, cada pessoa do apoio financeiro precisa da permissão pessoal.
6. **Diferença de documento.** `BUSP.PAINEL.RESUMO` exige o menu da Graduação no código, e a arquitetura §13.3 a lista no Financeiro. O inventário segue o código.
7. **O bloqueio que suspende a substituição é só o explícito (0) em serviço do setor.** Passar a permissão para consulta, ou retirar a regra pessoal, não suspende quem já foi indicada. A titular não é atingida por bloqueio pessoal.
8. **Afastamento já registrado não é refeito** quando a substituta é bloqueada depois. A chefia e o mestre veem o aviso e usam **Trocar pessoa**. Até lá, o setor fica sem quem substitua, mas a titular não perde o cargo.
9. **Recibo de gravação antiga:** é refeito com a versão enviada e com o histórico, que só recebe inclusões. Vale para tudo o que a 1A gravou. Se a chave da impressão do Worker (`IMPRESSAO_CHAVE`) for trocada, a repetição de uma gravação anterior à troca é recusada como conteúdo divergente, sem gravar nada.
10. A 1B depende de **chefia em exercício em todo setor que recebe pedido**, menos naquele em que todos os serviços estão em "Qualquer pessoa do setor". A aba Chefias mostra os que faltam.
11. **Trocar pessoa não agenda a passagem para outro dia.** Se a substituição que sai já está valendo, a troca vale no instante da gravação, e uma data futura é recusada. Para trocar num dia certo, a pessoa faz a troca nesse dia.
12. **Duas pessoas no mesmo pedido.** Com o setor inteiro na fila, a 1B precisa mostrar quem pegou o pedido. A versão do registro já impede a segunda gravação.
13. **Tela aberta antes de publicar uma versão nova.** O servidor recusa com segurança a indicação sem nomeação e datas. A frase que manda atualizar a página existe a partir desta versão. Uma tela mais antiga mostraria só a mensagem geral de falha. Como a chave nunca foi ligada, nenhuma tela assim está em uso.
14. **Mestre em substituição.** O mestre mantém os quatro comandos de substituição. A substituta comum não pode delegar.
15. **Chefia programada.** Em **Indicar substituição**, a data de início determina a nomeação. A janela mostra quem estará na chefia e retira essa pessoa da lista de substitutos. Uma substituição precisa caber em uma única nomeação. A titular só indica para as próprias nomeações. O mestre também pode indicar para outra pessoa. Nesse caso, a auditoria e o histórico registram a autoridade de administração do portal, inclusive na indicação feita junto com o afastamento.
