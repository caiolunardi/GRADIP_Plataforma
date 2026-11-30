# Rodada 138 — Gerenciador de Pessoas funcional

## Pedido e escopo

O responsável solicitou colocar Pessoas em funcionamento antes da migração de sua base. Alunos precisam de número USP, nome, ingresso, e-mails e pasta Drive. Servidores/docentes precisam de cargo e setor. A administração deve editar fichas e definir acesso individual aos módulos. Aluno sem vínculo funcional não acessa a equipe; a conta nominal indicada pelo responsável é a administração mestre.

Implementado sobre o candidato do PR #38, em branch própria. A interface é N2-C2; autorização, sessões e escrita são N3-C2. Não houve merge, deploy, importação real ou operação Google pelo GPT.

## Entrega

- Pesquisa paginada, filtro de vínculo e abertura/edição/cadastro de fichas.
- Cadastro único e múltiplos vínculos. Ficha histórica pode ficar sem vínculo ativo; unidade anterior do vínculo de aluno é preservada na edição. Cargo no vínculo e setor institucional.
- Contatos atuais separados dos e-mails históricos, sem apagar os anteriores.
- Referência da pasta existente em doc_pastas; campo autorizado na ficha, sem criar/compartilhar recursos Google.
- Perfis individuais por módulo, setor quando aplicável e confirmação explícita de conta Google.
- Âncora da administração mestre ligada à identidade verificada. Permissões explícitas; sem atalho por e-mail no frontend.
- Recusas por escopo, aluno sem vínculo funcional, versões superadas, duplicidade e tentativa de retirar o acesso mestre. Mudança de permissões ou vínculo encerra/revoga os acessos afetados.
- Limpeza dos dados de Pessoas na saída, inclusive quando efetuada pelo TRT, para não reutilizar uma lista/ficha entre contas na mesma aba.
- Confirmação da mesma operação quando a resposta é perdida. A API passa a informar o resultado registrado de uma repetição para não tratar uma recusa anterior como sucesso.

A migration 0048 é expansiva; as 15 anteriores foram comparadas byte a byte. SQL de cadastro é escrito por pes, acesso por ace, pasta por doc e setor por ins. Conservadas as verificações de arquitetura. O namespace hipotético de extensibilidade passou a sap, pois apr agora é um módulo planejado real. O teste histórico da 0046 continua isolando a expansão original; a transição até o catálogo atual inclui a 0048.

## Operação e limites

O bootstrap atualiza somente os dois Workers beta e o D1 exclusivo da apresentação. Antes da expansão exporta o D1, confere conta/UUID e preserva as versões. O preparo administrativo depende da configuração nominal privada e da identidade já criada e confirmada pelo Google, registrando manutenção técnica sem fabricar login/evento de usuário.

Pessoas permanece disponível na equipe após o término do piloto TRT, em 02/12/2026 às 00h BRT. O banco continua identificado como beta de teste. A planilha real ainda não foi fornecida/importada. Grade, aproveitamento e financeiro ficam com configuração de acesso e indicação explícita de fluxo em preparação.

Resultados e comandos estão em [RESUMO.json](../../docs/pessoas/validacao/RESUMO.json). As provas são locais; assinatura/JWKS fictícios no teste não representam novo login real no Google. Não há Docker desta rodada nem prova remota nova. O saldo oficial da auditoria P3 permanece inalterado.

Próximo passo: responsável executar o bloco fixado no PC autenticado, abrir Pessoas com sua conta mestre e conferir. Migração real em uma próxima etapa, com fonte, ensaio e validação dos dados.
