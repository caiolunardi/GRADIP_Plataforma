# Rodada 157 — B3: catálogo mínimo de disciplinas e complemento de Pessoas

**Executor:** Claude. **Pedido:** B3 do [cronograma](../../docs/portal/CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md), com a planilha DISCIPLINAS enviada pelo responsável em 01/12/2026 (217 disciplinas: 165 do IP, 33 do IP para outras unidades e 19 de outras unidades para o IP, todas ativas e sem código anterior). B4 (Exclusão) e B5 (Trancamento Parcial) ficam para as próximas rodadas.

## O que mudou

1. **Migration 0053 (`docs/banco/ddl/proposta/09_ec_catalogo_disciplinas.sql`).** Tabelas `ec_cargas`, `ec_disciplinas`, `ec_codigos_anteriores` e `ec_historico`; operações `EC.DISCIPLINAS.CONSULTAR`, `EC.DISCIPLINA.SALVAR` e `EC.CATALOGO.CONSULTAR`; perfis LEITOR e ADMINISTRADOR do módulo `ec` e o perfil do portal gerenciado (menu `disciplinas`). Só acrescenta. A proposta completa do B10 (`10_ec.sql`) passou a estender essas tabelas com `ALTER TABLE`, sem duplicá-las.
2. **Migration 0054 (`54_pes_exportacao.sql`).** Operação `PES.PESSOAS.EXPORTAR` para os perfis de Pessoas.
3. **Regras.** EC-R20 (carga com plano e divergências antes de gravar), EC-R21 (consulta dos formulários só com código, nome, créditos e situação, até 10 códigos), EC-R22 (a carga não reescreve pedidos) e PES-R09 (exportação da lista inteira, até 5.000 pessoas, auditada).
4. **Operações (`worker/banco/modulos/ec.mjs`).** Lista com busca por código, nome sem acento ou código anterior, filtros por universo e situação e páginas de 50; ficha com os últimos 100 registros do histórico; cadastro manual e edição com versão. Trocar o código guarda o antigo entre os anteriores (EC-R03). Código único entre as não substituídas (EC-R02). Os formulários consultam pela `EC.CATALOGO.CONSULTAR`, que acha a disciplina também pelo código anterior.
5. **Pessoas.** Filtro por ano e semestre de ingresso na lista, coluna Ingresso e exportação em CSV (ponto e vírgula, abre no Excel, fórmulas neutralizadas) ou PDF (página de impressão), sempre com os filtros da lista.
6. **Telas.** Planejamento acadêmico → Catálogo de disciplinas no portal dos servidores; tile "Serviço conectado" no Painel.
7. **Operador.** `ImportarPessoas.ps1 -Disciplinas <csv> [-Plano]`: lê a aba DISCIPLINAS pelo título das colunas, compara com a base, grava o plano privado e, sem `-Plano`, faz backup do D1, carrega em grupos de 40 disciplinas e confere. Repetir o mesmo CSV não muda nada (linhas iguais). `-AtualizarPortais` aplica a 0053 e a 0054 com backup.
8. **Correções encontradas no caminho.** A API recusava códigos de operação com prefixo de duas letras (`EC.`), o que deixaria o catálogo fora do ar; agora aceita 2 ou 3 letras. Dois testes de navegador do laboratório falhavam desde o B2 por seletores ambíguos (TT e HAB na mesma tela); foram ajustados. O teste INS-R05 passou a esperar o serviço HAB.

## Ensaio com a planilha real

A aba DISCIPLINAS convertida em CSV, só no container e sem entrar no repositório, deu **217 novas, 0 divergências e 0 avisos** no plano. As abas OFERTA_HABILITACAO e HISTORICO ficam para o B10 (estrutura completa).

## Testes locais

Frontend 146/146, banco 252/252, laboratório 48/48 (inclui os testes de navegador com a base real fictícia e o novo `disciplinas.browser.test.mjs`).

## Falta

- Revisão e merge do PR (responsável).
- No PC de casa: `-AtualizarPortais` (aplica 0053 e 0054 com backup), depois `-Disciplinas <csv> -Plano` e, conferido o plano, o mesmo sem `-Plano`.
- Conceder o menu Catálogo de disciplinas a quem vai consultar ou editar (Configurar acessos).
- Os formulários B4 e B5 passam a usar a `EC.CATALOGO.CONSULTAR`.
