# Grade horária: envio, preenchimento pelas secretarias e consulta pública

> **Estado: PROPOSTO (rodada 1, 12/11/2026; revisado em 13/11/2026 contra o código do legado).** Nada deste domínio está implementado: o DDL é proposta, nunca aplicada em banco nenhum. Cobre o módulo `gh`, da camada Domínio: a grade de cada semestre, o envio a partir da estrutura curricular, o preenchimento pelas secretarias dos departamentos, a auditoria da grade e a página pública. As disciplinas, a oferta e a marca "Adicionada à grade horária" são de `ec` ([currículos](../curriculos/README.md)); os docentes são pessoas do núcleo ([pessoas](../pessoas/README.md)).

## 1. Estado

No legado, a grade passa por quatro peças ([INVENTARIO_LEGADO.md](../../INVENTARIO_LEGADO.md), seções 3.15 e 3.16):

- **Envio** pela Estrutura Curricular (etapa 4, "Enviar Grade para Preenchimento", `EnvioGrade.gs`), que faz cópia de segurança da planilha das secretarias, apaga e regrava as seis abas e renomeia o arquivo com o semestre.
- **Planilha das secretarias** (GRADE_HORARIA_PREENCHIMENTO), com validações a cada edição (`Validacoes.gs`) e proteção das abas por e-mail, reaplicada de hora em hora (`Protecao.gs`). Validações 1.1 e proteção no main.
- **Auditoria da grade** (Estrutura 1.6.0 a 1.11.3): uma planilha por semestre com as edições (valor anterior e novo) e, desde a 1.8.0, as aberturas da planilha, mostradas numa seção só de leitura para administradores e leitores da Estrutura.
- **Página pública** (Grade Horária visual 2.1 no main, não homologada), sem login, que lê a grade atual a cada carregamento e as grades anteriores pelo índice INDEX_GRADE_HORARIA_VERSOES_ANTERIORES.

O que é novo em relação ao legado:

- **O semestre é chave** (`gh_grades.periodo_letivo_id`), não o nome do arquivo (GH-R09, L-16).
- **Conferência no servidor a cada gravação**, no lugar da validação na edição e da proteção de hora em hora: Prática, horário, conflito com obrigatória e escopo da secretaria (GH-R01 a GH-R05, GH-R07). Colagem de várias linhas deixa de escapar da conferência (GH-R03).
- **Reenvio que não apaga** o que as secretarias preencheram, se a DP-24 for aprovada; nada é apagado, então a cópia de segurança antes do envio deixa de ser necessária.
- **Docentes como pessoas** (`gh_linha_docentes.pessoa_id`), no lugar da lista suspensa alimentada por `IMPORTRANGE`.
- **Concorrência por linha**: duas secretarias na mesma linha não se sobrescrevem (`gh_linhas.versao`).

## 2. Módulo e tabelas

| Tabela | O que guarda | Quem mantém |
|---|---|---|
| `gh_grupos` | as seis abas (PSA, PSC, PSE, PST, Interdepartamentais, Outras Unidades) e o prefixo que põe cada disciplina numa delas (GH-R10) | só migration de dados de referência |
| `gh_grades` | uma grade por semestre: ATUAL (a que as secretarias preenchem e a página pública abre) ou ENCERRADA | `GH.ENVIO.APLICAR`; a migração |
| `gh_envios` | cada envio aplicado, com o modo (ABERTURA ou REENVIO), o formato e a assinatura da prévia | `GH.ENVIO.APLICAR`, só inclusão |
| `gh_linhas` | uma disciplina na grade de um semestre: a foto do envio e o que a secretaria preenche | `GH.ENVIO.APLICAR` e `GH.LINHA.SALVAR` |
| `gh_linha_docentes` | os docentes da linha, em ordem | `GH.LINHA.SALVAR` |
| `gh_escopos_edicao` | as abas que cada secretaria preenche (a aba Acesso do legado) | `GH.ESCOPO.SALVAR` |

DDL: [30_gh.sql](../../ddl/proposta/30_gh.sql); migration futura `0030_gh_grade_horaria`, no pacote P4. A consulta pública é a primeira na ordem sugerida e o preenchimento com o envio é a oitava ([PLANO_IMPLEMENTACAO.md](../../PLANO_IMPLEMENTACAO.md), seção 7.1). Diagrama: [diagramas/grade-horaria.md](../../diagramas/grade-horaria.md).

## 3. Fluxo

### 3.1 Preparação na Estrutura

A grade nasce na Estrutura Curricular: a equipe marca as disciplinas para a grade e escolhe o semestre de oferecimento quando o calculado não serve ([currículos](../curriculos/README.md), seções 3.2, 3.3 e 3.6). Entram no envio de um semestre as disciplinas marcadas, não excluídas e com semestre de oferecimento igual ao da grade ou "os dois", como em `linhasDaGrade_` do legado.

### 3.2 Prévia e envio

1. `GH.ENVIO.PREVIA` monta, sem gravar, as linhas de cada aba a partir da estrutura, no formato canônico `grade-horaria-envio/1`, e devolve a assinatura SHA-256 (GH-R06). Uma linha por disciplina; tipo e semestre ideal da habilitação de menor código (0, 100, 200), tirados da oferta efetiva; disciplinas do IP para outros cursos sem tipo e sem semestre; nome seguido da observação da grade; ordem Obrigatórias, Eletivas, Livres, sem tipo, depois semestre ideal e código (GH-R13). A aba sai do prefixo do código (GH-R10).
2. `GH.ENVIO.APLICAR` refaz a prévia sob a mesma leitura e só grava se a assinatura for igual à que a pessoa conferiu; senão, PREVIA_DESATUALIZADA, como no legado. Tudo num batch só:
   - **Abertura** (primeiro envio do semestre): encerra a grade atual, abre a do semestre novo como ATUAL e grava as linhas. O índice único `gh_grades_atual` garante uma grade atual só.
   - **Reenvio** (grade já aberta): pela recomendação da DP-24, mantém o preenchimento das disciplinas que continuam, retira com data as que saíram e acrescenta as novas. No legado, o reenvio apaga o preenchimento depois da cópia.
   - **Pré-carga** a partir de uma grade anterior, decidida em 15/10/2026 e não implementada no legado: copia modalidade, se será oferecida, docentes, dia, início, vagas, observações e colunas de práticas, mas não a sala (GH-R11).

Caber num batch, no tempo e na CPU do Worker é medido no pacote P1 (RI-17).

### 3.3 Preenchimento pelas secretarias

Cada secretaria abre as abas do seu escopo e preenche modalidade, se será oferecida, docentes, dia, início, vagas, observações e sala. `GH.LINHA.SALVAR` grava uma linha conferindo, no servidor:

- a versão lida da linha e o escopo da secretaria (GH-R07); o administrador preenche qualquer aba;
- Prática leva a Horário Variável, sem início (GH-R01);
- início de 08:00 a 12:00 ou de 13:30 a 17:30, de meia em meia hora (GH-R05); o fim é o início mais os créditos-aula em horas, calculado pelo serviço (GH-R04);
- conflito de Eletiva ou Livre com Obrigatória do mesmo semestre ideal (GH-R02, ficha na [REGRAS_DE_NEGOCIO.md](../../REGRAS_DE_NEGOCIO.md), seção 4);
- docentes com vínculo DOCENTE vigente, sem repetir na mesma linha.

Só a grade ATUAL aceita gravação. No legado, obrigatórias entre si, optativas entre si e colagens de mais de 50 linhas não são conferidas; na plataforma, toda gravação passa pela mesma conferência (GH-R03).

### 3.4 Consulta pública

`GH.GRADE.CONSULTAR` é a única leitura pública da proposta: sem login e sem IDs de arquivo, abre na grade atual durante o preenchimento e lista os semestres disponíveis (GH-R08). O quadro mostra só linhas que serão oferecidas, não Práticas, com semestre ideal de 1 a 10, de segunda a sexta e com fim depois do início, de 08:00 a 12:00 e de 13:30 a 18:00; sala vazia aparece como "A definir" (GH-R12). Os nomes dos docentes são divulgados, como no legado, que pede confirmar isso com o responsável funcional (GH-R08). As observações da secretaria (N1) não vão à página.

Enquanto o preenchimento seguir o do legado, a página mostra na hora o que a secretaria grava; mostrar só uma versão publicada é a DP-29, que o esquema aceita por expansão.

As grades anteriores do legado entram primeiro como grades ENCERRADA com a referência da cópia arquivada, sem as linhas; antes de a página da plataforma substituir a do legado, entram as colunas públicas das linhas (DP-13). A exportação em PDF da 2.1 é feita no navegador (html2canvas e jsPDF), uma página por semestre ideal da grade que está na tela; não depende do banco, só de a consulta devolver a grade escolhida inteira.

### 3.5 Auditoria da grade

`GH.AUDITORIA.CONSULTAR` é a seção só de leitura que o legado abre a administradores e leitores da Estrutura (a Comissão de Graduação): edições com o valor anterior e o novo, histórico de todas as edições de uma disciplina e, se a DP-10 mantiver o registro de navegação, as aberturas da tela das secretarias (GH-R14). Os dados vêm da auditoria comum, pela leitura publicada de `aud`, filtrada às operações de `gh` ([contratos/README.md](../../contratos/README.md), seção 6.2). Os quadros do legado que só contam o preenchimento (cartões por aba, "Não serão oferecidas", panorama da semana) são calculados da própria grade, por `GH.LINHAS.CONSULTAR`. As planilhas de auditoria dos semestres do legado ficam arquivadas no Drive, sem importação, se a DP-12 for aprovada.

## 4. Estados e transições

| Grade | Entra por | Sai por |
|---|---|---|
| ATUAL | abertura (`GH.ENVIO.APLICAR` modo ABERTURA) | abertura do semestre seguinte |
| ENCERRADA | abertura do semestre seguinte; a migração das grades anteriores | — |

```mermaid
stateDiagram-v2
  [*] --> ATUAL: primeiro envio do semestre
  ATUAL --> ATUAL: reenvio (DP-24)
  ATUAL --> ENCERRADA: primeiro envio do semestre seguinte
```

Uma linha da grade não tem estado: ela é retirada num reenvio (`retirada_em`, com o envio que a retirou) e nunca apagada.

## 5. Operações

| Operação | Natureza | Exige | Perfis |
|---|---|---|---|
| `GH.GRADE.CONSULTAR` | leitura | nada (pública) | qualquer pessoa |
| `GH.LINHAS.CONSULTAR` | leitura | perfil | `gh.LEITOR`, `gh.SECRETARIA`, `gh.ADMINISTRADOR` |
| `GH.LINHA.SALVAR` | alteração | perfil e escopo | `gh.SECRETARIA` (nas abas do escopo), `gh.ADMINISTRADOR` |
| `GH.ENVIO.PREVIA` | leitura | perfil | `gh.ADMINISTRADOR`, `ec.ADMINISTRADOR` |
| `GH.ENVIO.APLICAR` | alteração | perfil | `gh.ADMINISTRADOR`, `ec.ADMINISTRADOR` |
| `GH.ESCOPO.SALVAR` | alteração | perfil | `gh.ADMINISTRADOR` |
| `GH.AUDITORIA.CONSULTAR` | leitura auditada (lê ações de outras pessoas) | perfil | `gh.LEITOR`, `gh.ADMINISTRADOR` |

O botão de envio fica nas telas da Estrutura, como no legado, e por isso `ec.ADMINISTRADOR` executa as duas operações de envio. A prévia do envio é de quem envia: `gh.LEITOR` não a executa. Na migração, a aba ESTRUTURA_CURRICULAR dá `gh.LEITOR` aos seus leitores e administradores, porque é ela que abre a auditoria da grade no legado; a aba Acesso da planilha das secretarias dá `gh.SECRETARIA` e os escopos; `gh.ADMINISTRADOR` equivale ao dono da planilha e é atribuído pelo responsável ([AUTENTICACAO_E_PERMISSOES.md](../../AUTENTICACAO_E_PERMISSOES.md), seção 7).

## 6. Transações, idempotência e concorrência

- **Envio.** Um batch: grade, envio, linhas novas, linhas mantidas e retiradas, e auditoria. A assinatura liga a aplicação à prévia conferida; repetir com o mesmo `execucao_id` devolve o envio registrado (`gh_envios.execucao_id` é único). O índice `gh_linhas_disciplina_envio` impede duas linhas da mesma disciplina enviada na mesma grade (GH-R13), a revisar se a L-21 mostrar que as secretarias usam mais de uma linha por disciplina.
- **Preenchimento.** Cada gravação confere `gh_linhas.versao`; versão superada vira CONFLITO, e a secretaria vê o valor que entrou antes do dela. No legado, duas edições na mesma célula valem pela ordem de chegada, sem aviso.
- **Envio durante o preenchimento.** Um reenvio aumenta a versão das linhas que muda; uma secretaria com a linha aberta recebe CONFLITO ao salvar.

## 7. Integrações e falhas

Nenhuma tarefa para o Google na proposta. O legado depende de três integrações que deixam de existir: a cópia de segurança antes do envio (desnecessária quando nada é apagado), o `IMPORTRANGE` da lista de docentes (os docentes vêm de `pes`) e os acionadores instaláveis de edição e de abertura (a auditoria é a do próprio batch). A planilha das secretarias pode continuar existindo como exportação, nunca como fonte ([INTEGRACOES_GOOGLE.md](../../INTEGRACOES_GOOGLE.md), seção 11). O PDF da página pública continua sendo gerado no navegador.

## 8. Auditoria

- Envio, gravação de linha e mudança de escopo geram evento, com o antes e o depois de cada campo em `aud_alteracoes`. Não há dado de aluno neste domínio; as observações da secretaria são N1.
- `GH.AUDITORIA.CONSULTAR` lê ações de outras pessoas e, por isso, também grava evento (`le_dado_restrito = 1`). A página pública e `GH.LINHAS.CONSULTAR` não geram evento.
- Diferença em relação ao legado: o acionador de edição do Google não dá o e-mail de conta de outro domínio nem o valor anterior em colagens; na plataforma, quem gravou e o valor anterior estão sempre no evento.

## 9. Dependências

`gh` depende de `ec` (`gh_linhas.disciplina_id`; a prévia lê a visão das disciplinas efetivas e o serviço da oferta efetiva), de `ins` (semestres e unidades), de `pes` (docentes e quem fez), de `ace` (atribuições do escopo) e de `aud` (o evento do envio e a leitura da auditoria). Nenhum módulo depende de `gh` ([MAPA_DE_DEPENDENCIAS.md](../../MAPA_DE_DEPENDENCIAS.md), seção 3). Permissão entre módulos: `ec.ADMINISTRADOR` executa `GH.ENVIO.PREVIA` e `GH.ENVIO.APLICAR`.

`gh` reage a `pes.PESSOA_INCORPORADA` no mesmo batch da incorporação: reaponta os docentes das linhas da grade ATUAL para a pessoa que fica; se as duas já estão na mesma linha, a linha fica com uma só. As grades encerradas são histórico e continuam apontando o registro incorporado (DP-26; [contratos/README.md](../../contratos/README.md), seção 6.6).

## 10. Compatibilidade com o legado

- **Semestre.** A migração lê o semestre do nome do arquivo uma vez e confere (L-16); o índice das grades anteriores vira `gh_grades` ENCERRADA, com a última linha valendo quando o semestre se repete; as colunas públicas das linhas entram depois, antes da troca da página pública (DP-13).
- **Colunas.** B (caixa Cadastro), C a E (envio), F a S (secretaria) viram colunas de `gh_linhas`; o significado operacional da caixa Cadastro, as colunas T em diante (práticas) e o uso de mais de uma linha por disciplina são a lacuna L-21, que precisa de conversa com as secretarias antes do pacote P4.
- **Docentes.** Nome que não corresponde a nenhuma pessoa com vínculo DOCENTE vira divergência da migração.
- **Proteção por e-mail.** A aba Acesso vira `gh_escopos_edicao`; "aba sem e-mail = só o dono edita" vira aba sem escopo, que só o administrador preenche.
- **Aberturas.** O gráfico "quem mais abre a planilha" depende do registro de navegação (DP-10); sem ele, a seção mostra só as edições.
- **Página pública.** A 2.1 deixou de guardar a grade em cache por 2 minutos para mostrar o preenchimento na hora. A consulta pública é a que mais lê linhas na plataforma: as linhas lidas por carregamento são medidas no pacote P1 (RI-04), e um cache curto da resposta pública, se a cota pedir, devolveria a demora que a 2.1 tirou.
- **Transição.** Vale a regra de um escritor por recurso: até a virada, as secretarias preenchem a planilha; depois dela, só a plataforma grava, e a migração leva a grade do semestre em preenchimento, se houver ([ESTRATEGIA_MIGRACAO_LEGADO.md](../../ESTRATEGIA_MIGRACAO_LEGADO.md), seções 6 e 9).

## 11. Decisões pendentes e lacunas

DP-10, DP-12, DP-13, DP-24, DP-26 e DP-29; lacunas L-16 e L-21; riscos RI-04 e RI-17. Fichas em [RISCOS_E_LACUNAS.md](../../RISCOS_E_LACUNAS.md).

## 12. Evoluções previstas

- **Aba nova da grade** (outro departamento ou agrupamento): linha em `gh_grupos` por migration de dados de referência, decidida pelo Serviço de Graduação.
- **Exportação para planilha**, se as secretarias ou a Comissão pedirem: tarefa do adaptador gerada a partir de `gh_linhas`, sem que a planilha volte a ser fonte.
- **Justificativa das disciplinas não oferecidas**, que hoje chega à Comissão fora da planilha: se for trazida para a plataforma, é um campo ou um pedido novo, a desenhar com quem a recebe.
- **Grade publicada** (DP-29): publicações e linhas publicadas em tabelas novas, copiadas no batch da publicação; a consulta pública passa a ler a última publicação.
- **Fluxo colaborativo departamental**, hoje só protótipo visual com dados fictícios no main ([FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md](../../../FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md)), que o próprio documento diz não ser regra aprovada: proposta de cada departamento, autoria do docente, conferência e ratificação. Entraria como processo interno de `gh`, com tabelas próprias ligadas a `gh_linhas`, `pes_pessoas` e `ins_unidades`, estados em tabela de referência, versões de cada envio e o ato de ratificação, sem mudar as tabelas atuais. Antes de desenhar, faltam respostas administrativas: quem ratifica, se há deliberação ou documento, e o que muda depois da ratificação.
