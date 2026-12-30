# Portal do aluno por seções

> **Histórico.** Desde 24/12/2026 (rodada 226) o aluno entra por uma página única, Pedidos. Ver [ALUNO_PEDIDOS.md](ALUNO_PEDIDOS.md).

Organização solicitada no segundo PDF, autorizada em 29/11/2026 para entrega conjunta com o novo login. Nenhuma operação Google, importação ou migration nesta rodada.

| Seção | Serviços no quadro central |
| --- | --- |
| Matrícula e disciplinas | Trancamento total, trancamento parcial, exclusão de disciplinas e consulta à Grade |
| Formação e conclusão | Abertura de habilitação, colação de grau e contagem de créditos |
| Benefícios e serviços | Segunda via do BUSP |
| Intercambistas / Exchange Students | Inclusão e exclusão de disciplinas / Course Add & Drop |
| Atendimento online | Apresentação do canal de orientações, em preparação |

A sidebar mostra as seções, com Grade horária como atalho direto. A Ajuda do cabeçalho não foi alterada. Os formulários são acessados no quadro central; o breadcrumb volta à seção correspondente. Links já existentes de formulários e Grade continuam válidos. Abrir um link antigo marca sua seção no menu; a Grade marca o próprio atalho.

A busca percorre todas as seções, ignora acentos e mantém o foco/cursor. Os resultados são agrupados. Apagar o texto restaura a seção escolhida; não há requisição ao banco para pesquisar serviços. O menu móvel usa as mesmas seções, sem reintroduzir abas globais ou links avulsos dos formulários.

## O que está disponível

O trancamento total utiliza o serviço já conectado, nos limites do ensaio vigente. Os demais formulários já existentes mantêm suas prévias. BUSP e intercâmbio têm páginas informativas de apresentação: suas implementações completas são formulários externos no legado e não estão versionadas nesse repositório. Não foram inventados campos obrigatórios, regras de prazo ou documentos oficiais para eles.

A contagem de créditos também tem uma página de apresentação. O motor, as regras curriculares e os resultados não foram portados. Atendimento online não abre WhatsApp, envia mensagens ou gera QR operacional. Os selos não reproduzem prazos abertos/fechados do sistema antigo, pois essa integração ainda não foi ativada.

## Fontes e rastreabilidade

Repositório legado: `caiolunardi/Sistemas_IPUSP_GoogleScript`, árvore consultada `01f944dd429880365e681a8cfb2c3746f5243930`.

| Fonte | Blob consultado | Uso |
| --- | --- | --- |
| `sistemas/painel-solicitacoes/src/Codigo.gs` | `30ecee12901f0b83b820cb1b170a95f818def36a` | Cinco categorias, sete formulários e ferramentas |
| `sistemas/painel-solicitacoes/src/Painel.html` | `f4492d4368b8638de319ea2a5fdc2032814f6523` | Busca global agrupada e retorno à categoria |
| `sistemas/painel-solicitacoes/src/PainelContagemUI.html` | `f5e343344f630bf68e35a9e25eff2350073a8bb4` | Etapas visuais de habilitação, currículo, créditos/horas |
| `sistemas/painel-solicitacoes/src/PainelAtendimento.html` | `6ff00fdc30550f67a8f97471206cb5e09731c819` | Apresentação do atendimento, sem ativar o canal |

Reaproveitados os ícones vetoriais e os tokens existentes do portal. Nenhum link de formulário externo, telefone institucional, ID Google ou código Apps Script de integração foi copiado para executar serviços.

## Publicação conjunta

A revisão desta rodada inclui o login e e-mail alternativo da rodada 144, ainda não publicados pelo responsável. Usar somente a revisão combinada com `ImportarPessoas.ps1 -AtualizarPortais`. O operador atualiza os dois Workers e preserva os cadastros reais e as permissões, sem nova carga ou migrations. A conferência visual e do login será feita depois pelo responsável, no PC autenticado.


## Acompanhamento dos pedidos — rodada 147

A sidebar passa a ter também **Meus pedidos**, num grupo de acompanhamento separado das cinco seções. A rota abre a consulta protegida da própria conta, inicialmente para TRT, com situação, detalhes, histórico público e comprovante. As categorias, Grade direta e Ajuda permanecem preservadas. O catálogo passa a 28 rotas (15 aluno, 12 equipe e uma entrada de laboratório). Ver [contrato do acompanhamento](ACOMPANHAMENTO.md). Este incremento é publicado junto dos anteriores pelo mesmo operador de atualização.
