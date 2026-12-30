# Rodada 182 — permissões por área e cadastro com permissão (09/12/2026)

Pedido do responsável em 09/12/2026: deixar mais limpos os botões de permissão da ficha, agrupados em áreas que ele cria, edita e exclui; e auditar o cadastro de pessoas e vínculos, porque o cadastro real de uma secretária (vínculo de servidor no PSC, para testar o "ver como" da grade) não foi aceito. Ele aprovou o protótipo visual antes da implementação.

## Auditoria do cadastro

- **Causa (reproduzida no Chromium do laboratório):** o ouvinte de `input/change` da ficha chamava `lerCampo` também na caixinha `perm`, gravando `draft.perm`. O envio tirava `permissoes`, mas não `perm`, e `PES.FICHA.SALVAR` recusa chave desconhecida (`CAMPO_INVALIDO`). Toda pessoa nova com alguma permissão marcada era recusada; sem permissão, o cadastro passava (por isso os testes existentes não pegaram).
- **Mensagem genérica:** `CAMPO_INVALIDO`, `VINCULO_INVALIDO`, `FORA_DO_ESCOPO`, `VINCULO_DE_OUTRA_PESSOA`, `PASTA_EM_TRANSFERENCIA`, `TELEFONE_*`, `DESTINO_INEXISTENTE`, `PERFIL_JA_VIGENTE` e `FALHA_NO_BANCO` não tinham tradução e caíam em "Não foi possível concluir".
- **Concessão invisível:** depois de incluir com permissões, a tela relia a matriz antes de `ACE.PORTAL.CONFIGURAR` e mostrava os menus como "Herdar do setor"; a mensagem de sucesso também era sobrescrita.
- **Falha parcial:** se a concessão falhasse depois da inclusão, a mensagem não dizia que a pessoa já estava cadastrada.

## Correções

- `lerCampo` só aceita os campos da ficha; o envio monta os dados por lista fechada (`dadosDaFicha`).
- Mensagens próprias para os códigos acima; código desconhecido aparece entre parênteses no genérico.
- Releitura da ficha depois da concessão; mensagem "Pessoa incluída e permissões concedidas" preservada; falha na concessão vira aviso com o caminho para "Acessos ao portal dos servidores".
- Combinação 2ª via do BUSP + Painel do BUSP (Contabilidade) recusada antes de gravar, como o servidor já recusava.

## Áreas de permissão

- Migration aditiva `0077_ace_areas_permissao.sql`: `ace_areas_permissao` (nome, ordem, exclusão marcada) e `ace_areas_permissao_menus` (área de cada menu; sem linha ou NULL = "Sem área"), com Atendimento aos alunos, Currículo e grade, Financeiro e Administração cobrindo os 21 menus da ficha.
- Operações `ACE.AREAS.CONSULTAR`, `ACE.AREA.SALVAR`, `ACE.AREA.EXCLUIR` e `ACE.AREAS.ORDENAR`, só do mestre, com trilha em `aud_alteracoes`. Nada é apagado; nenhuma escreve em `ace_atribuicoes` ou `ace_portal_acessos` (teste confere).
- Ficha: pílulas com `aria-pressed`, resumo, contagem e "Marcar todas" por área, redesenho só da seção. "Gerenciar áreas" abre sem perder a ficha em preenchimento; ordem por botões ↑/↓ (no lugar de arrastar, por acessibilidade).

## Verificação

Testes novos: `tests/banco/areas_permissao.test.mjs`, `tests/frontend/pessoas-areas.test.mjs` e `laboratorio/pessoas-reais/permissoes-areas.browser.test.mjs` (regressão do cadastro da secretária com permissão marcada, gerenciador de áreas e conferência dos campos enviados). Relatório da validação local no PR.

## Publicação

`-AtualizarPortais` aplica a 0077 com cópia de segurança e publica os dois portais. Adaptador Apps Script sem mudança.
