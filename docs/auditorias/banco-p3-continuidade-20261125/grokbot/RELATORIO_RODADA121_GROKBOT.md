# GRADIP P3: relatório do executor para a rodada 121 (25/11/2026, horário de Brasília)

## 1. Cabeçalho (seção 8 do mandato)

| Campo | Registro |
|---|---|
| Autorização | Mandato "GRADIP P3 no Docker" (24/11), mandato de continuidade (25/11), encaminhamento `8ba8438` (PR #26) e encaminhamento da rodada 121 (`PROXIMO_ENCAMINHAMENTO_GROKBOT.md`, branch `audit/chatgpt-p3-revisao-fechos-20261125`, `436c5d6`). |
| Finalidade | Defensiva: homologação do próprio GRADIP com fixtures próprias e dados fictícios. |
| Produto | `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`, não alterado; nenhum deploy, merge, restauração/H37, prune ou Bypass. |
| Ambiente remoto | D1 `gradip-homologacao` / Worker `gradip-banco-homologacao`, perfil `gradip-institucional`. Nesta rodada houve apenas **leitura** (`wrangler tail`). |
| Google | Nenhum login, envio, Drive ou editor pelo executor. |

## 2. O que foi feito nesta rodada

| Item | Resultado | Onde |
|---|---|---|
| 1. Extrato B1 | Errata publicada. O extrato anterior foi preservado. Os bytes exatos de `resultado-t1.json` foram publicados após conferência (0 valores privados): SHA-256 `4ee9c801eed7c2ba664a3d3bf0e94cf042d48bd8c271a6fcdd1f8adb8b6b0729`, 2222 bytes, igual ao arquivo privado. O lote não foi reexecutado. | PR #28 `cf4196d`: `ERRATA_B1_EXTRATO_20261125.md`, `B1_resultado-t1.original.json` |
| 2. Gate Docker 40/40 | JUnit e log copiados byte a byte da execução existente, sem regeração. Manifesto: revisão `42959f8`, imagem `gradip-p3-lab-ad812324:1` (`sha256:15046916…e23af`), saída 0. `base_digest: null` é constatação baixa (A-1). Fase A: resumo e host da execução de 25/11. | PR #29 `31aec81`: `docker-gate-42959f8/`, `docker-faseA-20261125/` |
| 4/6/7. Configuração privada | Inventário feito, sem publicar valores (seção 3). | privado, no PC de trabalho |
| Plano B4/B5 | O plano privado e os 105 arquivos fictícios locais estão preparados, sem nenhum efeito externo (seção 4). | `%LOCALAPPDATA%\GRADIP\P3-externo\plano-b4-b5.privado.json`, `b5-arquivos-ficticios-20261125\` |
| Casos B4/B5 sem Google | Nenhum (seção 5). Nada foi executado. | — |
| 8. GRA-2-A1 | H-40, H-45 e E-3 seguem `PARCIAL_BLOQUEADO_GRA-2-A1`. Drivers não alterados. | PR #25 `fd1a872` |
| 9. Contagem | Corrigida no consolidado: 10 é o recorte B4/B5; o saldo integral tem 36 abertos não condicionais. Os 26 restantes estão mapeados na seção 6. | PR #29, este commit |
| E-7 (extra, somente leitura) | Medição da rotina de 5 min (seção 6). Proposta: PARCIAL. | `E7_TAIL_ROTINA_5MIN_20261125.json` |

## 3. Inventário da configuração privada (sem valores)

Pastas lidas: `%LOCALAPPDATA%\GRADIP\P3-externo`, `P3-homologacao` e `P2-homologacao`.

| Item | Existe localmente? | Onde |
|---|---|---|
| Caixas próprias/de teste | **3 distintas.** E1 é a administração (Gmail), nos planos de admissão e permissões de P3-homologacao. E2 é o Gmail de teste, nas configs do P3-externo e em `allowlist-b1.json`. E3 é a institucional, nas saídas `whoami` e nos roteiros de console do preparo. | arquivos citados |
| `DESTINOS_PERMITIDOS` | **Não.** É propriedade do Apps Script, visível só no editor. Por isso não é possível conferir localmente se coincide com as 3 caixas. | — |
| ID do projeto Apps Script | **Não.** Só existe a URL de implantação do Web App, nos roteiros `*-console-pronto.js`. Ela não identifica o projeto. | preparo P3-homologacao |
| Pasta raiz do Drive | Sim, de forma indireta: `pasta_superior_drive_id` da tarefa `DRIVE.PASTA.CRIAR` concluída, no backup privado do D1 (B1). Não há arquivo de configuração com ela. | `saidas/B1/backup-t1.privado.sql` |
| Planilha G-7 (`PLANILHA_ANCORAS_ID`) | **Não.** É propriedade do Apps Script. | — |

Também constatado: a fila do D1 tem `AUD.ANCORA.EXPORTAR` ×2 e `DRIVE.CONFERENCIA.EXECUTAR` ×2 PENDENTES, criadas pela rotina diária. Isso indica que o ciclo do adaptador não está consumindo a fila.

## 4. Plano B4/B5 (privado; resumo)

- **B4 (H-31, H-33, H-34, H-44, H-47):** PARA = Gmail de teste, CC = institucional, CCO = administração. Só vale depois de confirmar as três caixas em `DESTINOS_PERMITIDOS` e confirmar o projeto pela prova. O destino do H-34 é um sentinela fora da lista, que o adaptador deve recusar e que nunca é enviado.
- **B5 (H-45, H-40, H-35, H-36, E-3):** pasta isolada `GRADIP-HOMOLOG-B5-20261125` sob a raiz conferida, com 101 ou mais arquivos fictícios (105 gerados localmente). A célula G-7 de teste é o hash da linha de âncora da fixture B5, com restauração do valor original e conferência depois.

| Passo | Quem executa |
|---|---|
| Identificar o projeto e ler as 6 propriedades | Responsável, no editor (navegador/Google) |
| Criar a pasta B5 e enviar os arquivos fictícios (upload ou função do editor) | Responsável, no Drive/editor |
| Rodar `Nucleo.ciclo` quando o driver aguarda `CICLO_ADAPTADOR` | Responsável, no editor (ou gatilho ativo) |
| Conferir PARA/CC/CCO recebidos (H-44) e o recibo (E-5) | Responsável, nas caixas |
| Editar a célula G-7 e restaurá-la (H-36); mover um arquivo à mão (E-3) | Responsável, na planilha/Drive |
| Decisão de reprocessamento (H-33, INT-R05) | Equipe, no portal |
| Gates, bookmark/export, jornal, fixture SQL auditada, espera das rotinas reais, conferência SQL, limpeza | Driver, via Worker/D1 |

## 5. Casos B4/B5 independentes de Google

**Nenhum.** Os endpoints `/api/adaptador/*` do Worker exigem token de identidade Google com público `ADAPTADOR_AUDIENCIAS`, e a guarda B4/B5 exige `projeto_confirmado_por_prova`. Inserir só a fila no D1 sem o ciclo não prova nenhum critério. Os IDs reais não foram preenchidos com valores inventados.

## 6. Saldo integral e mapeamento dos 26 fora do recorte

Fonte: `docs/auditorias/banco-p3-continuidade-20261125/SALDO_INTEGRAL_121.json` (`436c5d6`). Saldo: 23 H encerrados, 31 H abertos (30 pendentes e 1 parcial), 1 E encerrado, 5 E pendentes e E-6 condicional. São **36 abertos não condicionais: 10 no recorte B4/B5 e 26 fora dele.**

| Classe | Critérios | Observação |
|---|---|---|
| Provas existentes (parciais) | E-7 | A rotina de 5 min foi medida (2 e 1 ms de CPU; 346 e 208 ms de parede; `ok`). Falta a diária das 06:15 e o RS256 do login. Proposta: PARCIAL. |
| Automatizáveis pelo executor com identidades/sessões sintéticas (equivalência a aceitar pelo revisor) | H-12, H-23, H-24, H-04e (equivalente sintético) | Driver novo com jornal e bookmark, testes e gate Docker antes da execução. Sem Google. |
| Observação temporal | H-39, E-7 (rotina diária), E-1 | H-39: anotar a data da 1ª linha de `aud_navegacao` e conferir no 31º dia. E-1 também exige o editor. |
| Dependência humana: contas Google/Workspace reais | H-01, H-02, H-03, H-04a, H-04f, H-04g, H-04h, H-05, H-06, H-48, H-49, H-50 | Login real (Gmail de teste, Workspace do domínio, aluno, domínio fora da lista, 2º cliente OAuth, token guardado por mais de 1 h). H-48 e H-49 exigem a página do Gmail aberta e uma 3ª conta Gmail. |
| Dependência humana: editor/adaptador | H-30, H-32, H-41, E-2, E-5 | **Não são encerráveis por roteiro.** E-2 é lido no painel, sem ensaio de cota por exaustão. E-5 depende de envio (B4). |
| Navegador/portal | H-38 | Abrir telas e buscar no portal com sessão real. Continua roteiro, sem fecho. |
| Fora do mandato | H-37 | Restauração/Time Travel. Não proposto. |

**Lote consolidado posterior (proposta, sem H37):**
- **L-A (executor, sem Google):** H-12, H-23, H-24 e o equivalente sintético de H-04e, mais a âncora temporal do H-39. Driver novo no PR #25, gate Docker e execução com backup/bookmark.
- **L-B (responsável, uma sessão Google):** B4/B5 conforme a seção 4, mais H-04a, H-04f, H-04g, H-06 e H-48 com o Gmail de teste e E-5 no mesmo envio do B4.
- **L-C (contas de terceiros):** H-01, H-02, H-03, H-04h, H-49 e H-50, conforme as contas que existirem. O que não existir é anotado como pendente.
- **L-D (editor):** H-30, H-32, H-41, E-1 e E-2 por observação no painel.
- **L-E (observação):** E-7 diária e H-39 no 31º dia.
- H-40, H-45 e E-3 só são concluíveis depois de GRA-2-A1 publicado em homologação (decisão do responsável; PR #27).

## 7. Efeito externo real desta rodada

Nenhuma escrita remota. Foi feito um `wrangler tail` de leitura entre 16:48:56 e 16:55:36. Arquivos privados criados só no PC de trabalho: plano B4/B5, os 105 arquivos fictícios e a saída bruta do tail. O Git recebeu apenas documentação sanitizada.

## 8. Entradas humanas mínimas ainda indisponíveis

1. ID do projeto Apps Script de homologação, ou leitura no editor pelo responsável.
2. Valor de `DESTINOS_PERMITIDOS`, com confirmação de que contém as 3 caixas. A caixa E3 é a conta institucional usada no Cloudflare, e o responsável precisa confirmar que pode servir como caixa de teste.
3. `PLANILHA_ANCORAS_ID` (G-7) e permissão para editar e restaurar uma célula de teste.
4. Criação da pasta B5 e upload dos arquivos fictícios, ou uma sessão Google autorizada; execução do ciclo do adaptador.
5. Decisão da equipe no H-33.
6. Para L-C: existência das contas Workspace, de aluno, de domínio fora da lista e de uma 3ª conta Gmail.
7. Decisão sobre publicar GRA-2-A1 em homologação. O Docker do candidato está com outro executor.

## 9. Referências

- PR #25 (drivers): `fd1a872`, código `42959f8`
- PR #27 (GRA-2-A1): `06949b7`
- PR #28 (provas): `cf4196d` (errata)
- PR #29 (consolidado): `31aec81` e este commit
- Revisão rodada 121: `436c5d6`
