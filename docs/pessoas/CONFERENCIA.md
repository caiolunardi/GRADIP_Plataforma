# Conferência do cadastro de Pessoas

Incremento autorizado em 29/11/2026, após a importação real. Disponível nesta branch, ainda sem publicação. Foi o primeiro bloco da sequência proposta. A rodada 147 acrescentou [Meus pedidos e resumo de atendimento](../portal/ACOMPANHAMENTO.md) ao pacote acumulado.

## Uso

Em Pessoas, abrir **Conferir cadastros**. A consulta monta contagens de acordo com a busca, o filtro de vínculo e o escopo de acesso da conta. Clicar num grupo filtra a lista; clicar de novo ou usar **Limpar filtro de conferência** volta à busca sem esse filtro. Digitar mantém a busca automática, o foco e a proteção contra respostas antigas.

**Ver todas as pendências** reúne as pessoas que precisam de conferência, sem duplicá-las. Uma mesma pessoa pode integrar vários grupos. O total de cada grupo considera a busca/vínculo, antes do filtro de conferência selecionado; o total da lista considera também esse filtro. Não é uma contagem fixa das 624 pessoas importadas.

Abrir a ficha, conferir os dados e salvar pelo procedimento existente. **Voltar à lista** mantém busca, vínculo, grupo e página, atualizando as contagens. Se a última página deixar de existir após a correção, retorna à última página disponível. A escolha de contato/pasta não é feita automaticamente pelo painel. Fechar a conferência retira esse filtro e retorna à lista comum.

## Critérios

| Grupo | Quando aparece | Resolução |
| --- | --- | --- |
| E-mail USP não informado | O resolvedor de contato não encontra e-mail USP e não há vários candidatos USP pendentes de escolha. | Completar o contato na ficha. |
| E-mail USP a escolher | Há mais de um endereço `@usp.br` preservado e ainda não existe escolha explícita em `pes_contatos`. | Conferir os endereços preservados e escolher o institucional. Endereços históricos de uma ficha já definida não geram esse alerta. |
| Ingresso não informado | Há vínculo ALUNO ativo sem ano de ingresso, inclusive se ainda não houver complemento em `pes_vinculos_aluno`. | Completar o ano na ficha. Semestre não informado não é tratado como erro. |
| Cargo ou setor a completar | Há vínculo SERVIDOR/DOCENTE ativo com cargo vazio ou sem setor ativo. | Completar o vínculo. Vínculos encerrados não geram essa pendência. |
| Pasta principal a escolher | Mais de uma pasta importada e nenhuma referência principal no cadastro. | Conferir e escolher a principal. As candidatas são preservadas. |
| Conta Google a confirmar | Colaborador com vínculo funcional ativo possui identidade não bloqueada ainda não confirmada. | Conferir a conta na área de acessos da ficha. Visível e filtrável somente pela administração mestre. |

E-mail alternativo ausente e pasta principal ausente aparecem em **Informações complementares**. São campos opcionais, separados do total “pessoas com pendências”. Pastas com múltiplas candidatas aguardando escolha entram no grupo de escolha, sem duplicar a ausência opcional. O painel não testa a existência ou o compartilhamento das pastas no Google.

Pessoas arquivadas/incorporadas ficam fora da lista e dos totais. O mesmo cadastro com vínculos simultâneos continua contado uma vez por grupo; ingresso só se aplica ao aluno ativo e cargo/setor aos vínculos funcionais ativos. Não se presumem vínculos, dados ou permissões a partir do domínio do e-mail.

## Consulta e acesso

Reutiliza `PES.PESSOAS.LISTAR`, com `resumo: true` e `pendencia` opcional. Não há nova operação, migration, perfil ou concessão. A consulta normal continua com o contrato anterior e não calcula o painel; as contagens são carregadas sob demanda.

O termo é parâmetro SQL, normalizado como na busca atual; não integra o conteúdo de auditoria. O filtro aceita apenas os códigos compartilhados e `A_CONFERIR`. Valores desconhecidos são recusados. A consulta de conferência conserva a paginação de 50 e produz os totais no mesmo SELECT, sobre o mesmo recorte autorizado, antes de paginar. O CTE é interno ao SELECT preso à marca; a unidade de trabalho e suas guardas não foram relaxadas.

O resumo contém contagens e os códigos dos grupos. A lista recebe os mesmos identificadores/nomes já autorizados e os motivos de conferência, sem IDs de contas Google ou credenciais. A categoria de confirmação é retirada do resumo de quem não é mestre, inclusive quando a requisição é feita diretamente à API. A tentativa de filtrar essa categoria é recusada no servidor. Autorizações e escopo são reconferidos no batch.

Consultar não modifica fichas, permissões, contatos, candidatos ou pastas. O núcleo conserva a auditoria de leitura. Quem possui somente consulta pode localizar e abrir fichas, mas continua sem salvar ou confirmar contas. As correções usam as operações existentes, com versão, repetição da mesma intenção e auditoria.

## Publicação e revisão

Este pacote herda o login/e-mail alternativo e as seções do aluno, ainda não publicados. Usar a nova revisão combinada com `ImportarPessoas.ps1 -AtualizarPortais`, no PC já autenticado. A carga e as 17 migrations existentes são preservadas; não executar novamente a importação. Nenhuma alteração remota em D1, Cloudflare ou Google foi feita pelo executor nesta rodada.

Classificação localizada: interface N2-C2; alcance das leituras/contagens N3-C2. Validação automatizada em D1/workerd local, incluindo escopo, privacidade, candidatos, opcionais, paginação e revogação durante a operação; jornada Chromium com dados fictícios e rede externa bloqueada. Resumo e logs em [validação](validacao-conferencia/RESUMO.json). A conferência Google/publicação real cabe ao responsável no PC autenticado. O responsável pediu a auditoria do Claude após conferir o funcionamento; estes testes são autochecagens, não parecer independente.
