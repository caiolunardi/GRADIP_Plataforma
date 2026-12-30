# Currículos: estrutura curricular e regras curriculares

> **Estado: `rc` IMPLEMENTADO no B6 (01/12/2026, migration 0058); `ec` com o catálogo do B3 (0053 e 0055) e o resto PROPOSTO para o B10.** O desenho é da rodada 1 (12/11/2026), revisado em 13/11/2026 contra o código do legado. Cobre dois módulos da camada Domínio: `ec` (Estrutura curricular), dono do registro de disciplinas que os outros módulos citam, e `rc` (Regras curriculares), os conjuntos de regras de integralização. A grade horária, que recebe o envio da estrutura, está em [grade horária](../grade-horaria/README.md). Cursos e habilitações são do núcleo Institucional ([pessoas](../pessoas/README.md)). A análise de histórico, que usa as regras, está em [diplomas](../diplomas/README.md).

## 1. Estado

No legado, o domínio está em três sistemas ([INVENTARIO_LEGADO.md](../../INVENTARIO_LEGADO.md), seções 3.12 a 3.14):

- **Estrutura Curricular** ("Grade Horaria - Config" no Google). O main tem a 1.13.0, com a proteção B2 da leitura de PDF por OCR, não homologada. Segundo a leitura relatada em 26/10/2026, o editor de produção tem o código da 1.12.0; a 1.12.1, a B2 e a 1.13.0 nunca foram enviadas, e a implantação ativa não foi verificada (STATUS.md do sistema, corte de 04/11/2026). A base única DISCIPLINAS veio com a migração 1.12.0 (no main desde 20/10/2026); a implantação dela e as etapas 2 a 5 estão pendentes.
- **Regras curriculares**: editor no Painel dos servidores, sobre a planilha REGRAS_CURRICULARES; contagem de créditos no navegador do aluno, no Painel de Solicitações; análise de histórico no Gerenciador de Diplomas, que lê as regras e acrescenta as análises.

O que é novo em relação ao legado:

- **Gravação num batch** no lugar do manifesto com abas duplas. O legado precisa dele porque a planilha não tem transação entre abas; no banco, a importação é um batch só e grava apenas o que mudou (EC-R10).
- **Sucessão de currículos como chave estrangeira** (`ec_curriculos.substituido_por_codigo`). No legado ela é o texto "Não — substituído por <novo> em <data>" na coluna "Na base atual".
- **Oferta efetiva num serviço só**, usado pela ficha, pelos filtros, pela lista para a grade e pelo envio (EC-R06, EC-R07, EC-R14).
- **Invariantes no esquema.** Um conjunto ATIVO por habilitação e currículo (RC-R08) e um requisito ativo por critério (RC-R10) viram índices únicos parciais. No legado, quem os garante é o código do Painel.
- **Concorrência do conjunto inteiro** (`rc_conjuntos.versao`), no lugar de um `snapshotToken` por registro.

## 2. Módulos e tabelas

| Módulo | Tabela | O que guarda | Quem mantém |
|---|---|---|---|
| `ec` | `ec_disciplinas` | registro único de disciplinas (do IP, do IP para outros cursos, de outras unidades para o IP e externas), com o ID "disc_" + UUID que nunca muda (EC-R01) | importação (campos do Júpiter), ficha, ações em lote, lista por unidade |
| `ec` | `ec_codigos_anteriores` | códigos que a mesma disciplina já teve | `EC.DISCIPLINA.TROCAR_CODIGO` |
| `ec` | `ec_curriculos` | currículos de 12 dígitos (curso 5, habilitação 4, cadastro 3, EC-R12), cargas exigidas e sucessão | só a importação |
| `ec` | `ec_ofertas` | a oferta do Júpiter: tipo e período ideal da disciplina em cada currículo | só a importação |
| `ec` | `ec_ajustes_disciplina` | correções da equipe sobre os campos do Júpiter, semestre escolhido na ficha e a marca de oferta ajustada (EC-R09) | `EC.DISCIPLINA.SALVAR` |
| `ec` | `ec_ajustes_oferta` | a lista de vínculos (currículo, tipo, período) que vale no lugar da oferta do Júpiter inteira (EC-R14) | `EC.DISCIPLINA.SALVAR` |
| `ec` | `ec_requisitos` | requisitos por currículo; mesmo grupo é "ou", grupos diferentes são "e" (EC-R11) | só a importação |
| `ec` | `ec_importacoes`, `ec_importacao_curriculos`, `ec_alteracoes_importacao` | cada importação aplicada, os currículos que ela cobriu e o que mudou, campo a campo | só a importação, por inserção |
| `ec` | visão `ec_vw_disciplinas_efetivas` | campos do Júpiter com os ajustes da ficha por cima (EC-R09) | — |
| `rc` | `rc_conjuntos` | conjunto de regras de uma habilitação num currículo, com estado, vigência e seleção automática | operações `RC.CONJUNTO.*` |
| `rc` | `rc_requisitos_numericos`, `rc_grupos`, `rc_disciplinas_regra` | exigências numéricas, grupos (ONE_OF, MIN_COUNT, MIN_CREDITS) e disciplinas citadas, com o código como escrito na regra | `RC.CONJUNTO.SALVAR` e `RC.CONJUNTO.COPIAR` |
| `rc` | `rc_campos_parser` | campos que o leitor de histórico extrai e que as regras podem usar | só por migration, com a versão do leitor |
| `rc` | `rc_revisoes` | cópia do conjunto inteiro antes e depois de cada correção de conjunto ATIVO (RC-R06) | `RC.CONJUNTO.SALVAR` |

DDL: [10_ec.sql](../../ddl/proposta/10_ec.sql) e [11_rc.sql](../../ddl/proposta/11_rc.sql). Migrations futuras `0010_ec_estrutura_curricular` e `0011_rc_regras_curriculares`, no pacote P4: `ec` entra com a grade pública (primeira na ordem sugerida, porque `gh` depende dele), `rc` entra com a colação e o diploma (sexta), e a sétima completa as telas dos dois ([PLANO_IMPLEMENTACAO.md](../../PLANO_IMPLEMENTACAO.md), seção 7.1). Diagrama: [diagramas/curriculos.md](../../diagramas/curriculos.md).

## 3. Fluxo

### 3.1 Importação do Júpiter

1. **Leitura no navegador.** Quem importa escolhe o relatório do Júpiter em CSV ou PDF. O arquivo é lido no navegador (PDF com camada de texto, ou OCR quando o PDF é escaneado) e nunca chega ao servidor: o Worker recebe só os dados extraídos, e a importação registra o nome do arquivo, o formato e como ele foi lido. O CSV define a estrutura (modo COMPLETA); o PDF do mesmo relatório pode só completar o que o CSV não traz, como versão, extensão (EXT), requisitos "ou" e informações dos currículos (modo COMPLEMENTO).
2. **Prévia.** `EC.IMPORTACAO.PREVIA` revalida o pacote, compara com a base e devolve, sem gravar, o que vai mudar: disciplinas novas, alteradas, que saíram e que voltaram, ofertas, requisitos e avisos, com a assinatura SHA-256 da prévia (EC-R10). A assinatura cobre o pacote, o estado da base comparado, as mudanças, as decisões de quem importa e a lista de valores a conferir.
3. **Conferência do OCR.** Quando o PDF foi lido por OCR, a prévia lista todos os valores que só o PDF traz e que vão ser gravados, com a página ao lado de cada um, e a gravação só segue com a confirmação de que a lista inteira foi conferida. Acima de 7.000 valores a prévia é bloqueada, nunca cortada; número sem coerência aritmética conferida não é gravado (EC-R15). A capacidade vem do legado: 3.000 disciplinas e 30 currículos dão 6.660 valores.
4. **Aplicação.** `EC.IMPORTACAO.APLICAR` refaz a comparação sob a mesma leitura, confere a assinatura e grava num batch só o que mudou: campos do Júpiter em `ec_disciplinas` (com a versão de cada disciplina alterada), `ec_ofertas`, `ec_requisitos`, `ec_curriculos` com a sucessão, o registro da importação, o detalhe das mudanças e a auditoria. Se a base mudou desde a prévia, a resposta é PREVIA_DESATUALIZADA e nada é gravado. O índice único `ec_importacoes_assinatura` impede aplicar a mesma prévia duas vezes.

Os ajustes da equipe ficam em tabelas próprias e não são tocados pela importação (EC-R09). A disciplina que saiu da estrutura fica FORA_DA_ESTRUTURA_ATUAL e volta a ATIVA se reaparecer; a excluída pela equipe continua excluída depois da importação, como a aba "Ajustes manuais" do legado. Caber num batch, no tempo e na CPU do Worker é medido no pacote P1 (RI-17, [ADR-B004](../../adr/ADR-B004-unidade-de-trabalho-em-um-batch.md), seção 7).

### 3.2 Ficha da disciplina

A ficha mostra os campos do Júpiter, os ajustes, a oferta efetiva, os requisitos, os currículos e o histórico de importações. `EC.DISCIPLINA.SALVAR` grava numa operação só tudo o que a ficha mudou, conferindo a versão lida de `ec_disciplinas`:

- campos próprios da base (modalidade, observação da grade, observação interna);
- ajuste sobre os campos do Júpiter, em `ec_ajustes_disciplina`; voltar ao Júpiter é gravar o ajuste vazio, e a linha sai quando não resta ajuste (EC-R09);
- semestre de oferecimento escolhido na ficha, que prevalece sobre o calculado (EC-R07);
- oferta ajustada: a marca e a lista inteira de vínculos, que substitui a oferta do Júpiter; lista vazia retira a disciplina de todas as habilitações (EC-R14);
- marca da grade ("Adicionada à grade horária"), que só entra com semestre de oferecimento em vigor.

A mesma operação cria disciplina fora da estrutura (cadastro manual). A observação interna nunca vai a secretarias nem a alunos (EC-R08).

### 3.3 Ações em lote e exclusão

`EC.DISCIPLINAS.MARCAR` aplica a uma lista de disciplinas escolhidas uma ação só: excluir, restaurar, adicionar à grade ou remover da grade, num batch, item por item conferido. Excluir não apaga nada: a disciplina fica EXCLUIDA e sai da lista e da grade em preparação; restaurar desfaz; o leitor não vê as excluídas (EC-R17).

### 3.4 Disciplinas do IP para outros cursos

Entram de duas formas, como no legado. A **Lista de disciplinas por unidade** do Júpiter, só em CSV, passa por prévia assinada (`EC.LISTA_UNIDADE.PREVIA`) que mostra só os códigos ainda não usados na base, inclusive os de disciplinas excluídas e fora da estrutura, e as linhas ignoradas com o motivo. `EC.LISTA_UNIDADE.INCLUIR` confere a assinatura e grava num batch as escolhidas, fora da grade (EC-R16). O **cadastro manual** usa a ficha. Essas disciplinas não têm oferta: o semestre de oferecimento é o informado no cadastro (`ec_disciplinas.semestre_oferecimento`, só para esse universo).

### 3.5 Troca de código

`EC.DISCIPLINA.TROCAR_CODIGO` registra a troca de duas formas (EC-R03, decisão de 15/10/2026): como **mesma disciplina**, que mantém o ID e guarda o código antigo em `ec_codigos_anteriores`, para que os formulários aceitem o código antigo e o troquem pelo atual (EXC-R04); ou como **disciplina nova**, em que a antiga fica SUBSTITUIDA e aponta a nova. O código é único entre as disciplinas não substituídas (EC-R02).

### 3.6 Oferta efetiva

A oferta efetiva é calculada por uma função do repositório de `ec`, sem tabela própria, publicada no contrato ([contratos/README.md](../../contratos/README.md), seção 6.2):

1. Sem oferta ajustada, vale a oferta do Júpiter (`ec_ofertas`).
2. Com oferta ajustada, vale a lista de `ec_ajustes_oferta`. A lista guardada não é reescrita: o vínculo de um currículo substituído segue a cadeia de sucessão, do mesmo curso e da mesma habilitação, até o currículo em uso. Vínculo sem sucessor, de outro curso ou habilitação, em cadeia circular ou em conflito com outro fica a revisar e não conta; disciplina só com vínculos a revisar fica sem oferta efetiva e não volta sozinha ao Júpiter (EC-R14).
3. Da oferta efetiva saem o tipo e o semestre ideal "principais", pela precedência Formação de Psicólogo(a), Bacharelado, Licenciatura (EC-R06), e o semestre de oferecimento pelo período ideal: ímpar é o 1º, par é o 2º, os dois quando aparece nos dois; o escolhido na ficha prevalece (EC-R07).

É uma função, e não uma visão, porque seguir a cadeia e classificar os vínculos a revisar, com o motivo, é a lógica que o legado tem em código; numa visão, ela viraria uma consulta recursiva difícil de testar. A visão `ec_vw_disciplinas_efetivas` cobre só os campos de valor único.

### 3.7 Regras curriculares

Um conjunto nasce em RASCUNHO, pela tela ou por cópia, e só o RASCUNHO é editado à vontade (`RC.CONJUNTO.SALVAR`). A abertura do conjunto (`RC.CONJUNTOS.CONSULTAR`) devolve a lista de erros que impedem a ativação, sem gravar. `RC.CONJUNTO.ATIVAR` exige conjunto válido e com currículo e, no mesmo batch, inativa o ATIVO da mesma habilitação e do mesmo currículo; currículos diferentes da mesma habilitação podem ter ATIVO ao mesmo tempo (RC-R08). O ATIVO só muda por correção com motivo, sem mudar currículo, seleção automática nem critério de seleção, e cada correção guarda a cópia do conjunto inteiro antes e depois (RC-R06, RC-R09). O INATIVO nunca é editado nem volta. Mudar um conjunto que não é rascunho é criar outro com `RC.CONJUNTO.COPIAR`, como nova versão ou para outro currículo, com identificadores novos e seleção automática desligada, sem tocar no de origem (RC-R09). No máximo um requisito numérico ativo por critério (RC-R10).

### 3.8 Contagem de créditos

A contagem é aberta a qualquer pessoa, sem login (RC-R13): `GET /api/catalogo/regras` entrega ao navegador os conjuntos ATIVO (RC-R01), e a conta é feita lá, com os números que o aluno digita: nada do aluno vai ao servidor (RC-R07). Valor em branco conta zero (RC-R02); obrigatórias são exatas; eletivas excedentes compensam livres quando o conjunto diz SIM (RC-R03). A pessoa escolhe o currículo numa lista com todos os conjuntos ATIVO e pode somar outra habilitação.

`RC.CONTAGEM.CONSULTAR` exige conta institucional e lê a mesma projeção; com `{conferencia:true}`, atende a GRADIP Bridge: devolve os conjuntos ATIVO na forma usada pelo motor de análise, o tipo de cada disciplina no currículo (`ec_ofertas.tipo`) e as versões do leitor e do motor. Observações internas não saem, e a pergunta não aceita dado do aluno.

### 3.9 Análise de histórico

O Gerenciador de Diplomas escolhe o conjunto pelo curso do PDF, pela habilitação e pelo estado ATIVO; nenhum ou mais de um ATIVO quer dizer sem decisão automática (DIP-R06). O caso de uma habilitação com ATIVO em mais de um currículo, que RC-R08 permite, é a DP-20. A análise é de `dip`, que lê `rc` pelo contrato e nunca lê `ec` ([diplomas](../diplomas/README.md), seção 3).

## 4. Estados e transições

**Conjunto de regras** (`rc_conjuntos.estado`):

| Estado | Entra por | Sai por | Edição |
|---|---|---|---|
| RASCUNHO | `RC.CONJUNTO.SALVAR` (novo), `RC.CONJUNTO.COPIAR`, carga da planilha (RC-R12) | `RC.CONJUNTO.ATIVAR`, ou descarte por `RC.CONJUNTO.INATIVAR` (RC-R11) | livre |
| ATIVO | `RC.CONJUNTO.ATIVAR` | `RC.CONJUNTO.INATIVAR`, ou ativação de outro do mesmo currículo | só correção com motivo e revisão |
| INATIVO | `RC.CONJUNTO.INATIVAR` ou ativação de outro | — | nenhuma |

```mermaid
stateDiagram-v2
  [*] --> RASCUNHO: criar ou copiar
  RASCUNHO --> ATIVO: ativar (válido e com currículo)
  ATIVO --> ATIVO: corrigir com motivo (revisão + 1)
  ATIVO --> INATIVO: inativar, ou ativar outro do mesmo currículo
```

**Disciplina** (`ec_disciplinas.situacao`):

| Situação | Como chega | Como sai |
|---|---|---|
| ATIVA | importação ou cadastro | sai da estrutura numa importação, é excluída ou substituída |
| FORA_DA_ESTRUTURA_ATUAL | a importação não a trouxe | volta numa importação; é excluída |
| EXCLUIDA | `EC.DISCIPLINAS.MARCAR` ou a ficha (EC-R17) | restaurar |
| SUBSTITUIDA | troca de código como disciplina nova (EC-R03) | nunca: aponta a nova |

## 5. Operações

| Operação | Natureza | Exige | Perfis |
|---|---|---|---|
| `EC.DISCIPLINAS.CONSULTAR` | leitura | perfil | `ec.LEITOR`, `ec.ADMINISTRADOR` |
| `EC.CATALOGO.CONSULTAR` | leitura reduzida (código, nome, créditos-aula) | conta institucional | formulários dos alunos |
| `EC.IMPORTACAO.PREVIA`, `EC.LISTA_UNIDADE.PREVIA` | leitura | perfil | `ec.ADMINISTRADOR` |
| `EC.IMPORTACAO.APLICAR`, `EC.LISTA_UNIDADE.INCLUIR`, `EC.DISCIPLINA.SALVAR`, `EC.DISCIPLINA.TROCAR_CODIGO`, `EC.DISCIPLINAS.MARCAR` | alteração | perfil | `ec.ADMINISTRADOR` |
| `RC.CONJUNTOS.CONSULTAR` | leitura | perfil | `rc.LEITOR`, `rc.ADMINISTRADOR` |
| `RC.CONTAGEM.CONSULTAR` | leitura | conta institucional | o aluno |
| `RC.CONJUNTO.SALVAR`, `RC.CONJUNTO.COPIAR`, `RC.CONJUNTO.ATIVAR`, `RC.CONJUNTO.INATIVAR` | alteração | perfil | `rc.ADMINISTRADOR` |

As prévias são de quem importa, como no legado: o LEITOR não as executa. `ec.ADMINISTRADOR` também executa `GH.ENVIO.PREVIA` e `GH.ENVIO.APLICAR`, porque o botão de envio da grade fica nas telas da Estrutura ([grade horária](../grade-horaria/README.md), seção 5). Na migração, os perfis de `ec` vêm da aba ESTRUTURA_CURRICULAR e os de `rc` da aba PAINEL_SERVIDORES, com o mesmo perfil ([AUTENTICACAO_E_PERMISSOES.md](../../AUTENTICACAO_E_PERMISSOES.md), seção 7).

## 6. Transações, idempotência e concorrência

- **Importação.** Um batch só, que grava apenas o que mudou. A assinatura liga a aplicação à prévia conferida; repetir com o mesmo `execucao_id` devolve o que foi gravado, e o índice único da assinatura recusa a segunda aplicação da mesma prévia. Uma ficha aberta durante a importação recebe CONFLITO ao salvar, porque a versão da disciplina subiu. No legado é o contrário: uma edição durante a gravação cancela a importação (EDICAO_DURANTE_GRAVACAO).
- **Ficha.** Uma operação, um batch, conferindo `ec_disciplinas.versao`. A lista da oferta ajustada é regravada inteira no mesmo batch, com o antes na auditoria.
- **Ações em lote.** Um batch para a lista inteira, e cada item leva a própria condição ([INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 3).
- **Conjunto de regras.** `rc_conjuntos.versao` sobe a cada gravação no conjunto ou nos seus requisitos, grupos e disciplinas, e quem grava confere a que leu. Ativar e inativar o anterior estão no mesmo batch; o índice `rc_conjuntos_ativo` é a última barreira contra dois ATIVO no mesmo currículo.
- **Sem trava nem cache no servidor.** Os códigos OCUPADO e BASE_EM_ATUALIZACAO do legado deixam de existir: o D1 executa um batch de cada vez, e a leitura nunca vê uma importação pela metade.

## 7. Integrações e falhas

Nenhuma tarefa para o Google. O arquivo do Júpiter não vai ao servidor nem ao Drive, e os PDFs do histórico são lidos no navegador do Gerenciador de Diplomas. O envio da estrutura para a grade era uma integração com a planilha das secretarias e passa a ser uma operação interna de `gh` ([grade horária](../grade-horaria/README.md), seção 3.3).

## 8. Auditoria

- Toda operação de alteração gera evento; os ajustes da ficha e a lista da oferta ajustada vão para `aud_alteracoes` com o antes e o depois. Não há dado pessoal neste domínio além de quem fez (N1).
- O que cada importação mudou, campo a campo, fica em `ec_alteracoes_importacao`, que é o histórico da estrutura que a equipe consulta; a auditoria registra o evento da importação.
- A correção de conjunto ATIVO guarda a cópia do conjunto inteiro antes e depois em `rc_revisoes`, em JSON, porque é uma foto imutável de quatro tabelas, nunca consultada por campo ([MODELO_LOGICO.md](../../MODELO_LOGICO.md), seção 2.10).
- As leituras deste domínio não leem dado restrito e não geram evento. No legado, a validação de um conjunto é auditada (RULESET.VALIDAR); no portal, a lista de erros vem com a abertura do conjunto, leitura sem evento.

## 9. Dependências

`ec` depende de `ins` (cursos, habilitações, unidades) e de `pes` (quem fez). `rc` depende de `ec` (currículo e disciplinas das regras), de `ins` e de `pes`. Dependem de `ec`: `rc`, `exc`, `trp` e `gh`; depende de `rc`: `dip` ([MAPA_DE_DEPENDENCIAS.md](../../MAPA_DE_DEPENDENCIAS.md), seção 3; [contratos/README.md](../../contratos/README.md), seção 6.3). Leituras publicadas: a visão `ec_vw_disciplinas_efetivas` e o serviço da oferta efetiva (telas da estrutura e prévia do envio da grade), `EC.CATALOGO.CONSULTAR` (formulários) e `RC.CONTAGEM.CONSULTAR` (contagem no navegador). Permissão entre módulos: `ec.ADMINISTRADOR` executa as operações de envio de `gh`.

Nenhum dos dois módulos reage a `pes.PESSOA_INCORPORADA`: as referências a pessoas aqui são de quem fez, que é histórico e fica no registro incorporado (DP-26).

## 10. Compatibilidade com o legado

- **IDs.** O `disciplina_id` da base DISCIPLINAS migra sem mudança (EC-R01). O código ajustado no legado vira o código da disciplina, como na migração 1.12.0 (EC-R03). O `ruleset_id` e os IDs das abas filhas viram os IDs de `rc`, com o formato a conferir (L-12).
- **Formulários.** No legado, os formulários gravam "CÓDIGO - Nome"; na plataforma, os módulos guardam o `disciplina_id`, e a migração lê os dois formatos (MIG-R05).
- **Sucessão de currículos.** O texto "Não — substituído por <novo> em <data>" é lido uma vez pela migração e vira a chave estrangeira; texto que não se lê vira divergência.
- **Oferta ajustada.** A lista no formato interno do legado vira uma linha por vínculo, sem reescrever o currículo de cada vínculo, como no legado.
- **Conferência do OCR.** O legado só aceita a confirmação se todas as páginas da lista de revisão foram entregues à mesma pessoa, e guarda a lista no cache por até 6 horas. Na proposta, a prévia não é guardada no servidor: a assinatura liga a lista confirmada à que seria gravada, e a exigência de abrir todas as páginas fica na página. O que muda é pouco, porque o legado também só sabe que a página chegou ao navegador, não que a pessoa leu.
- **Proteção B2 (1.13.0).** Roda no leitor do navegador, que a plataforma mantém. Como registram as notas da 1.13.0, ela não protege contra uma requisição manipulada: o servidor confere a coerência do pacote, não o PDF.
- **Operadores das regras.** A contagem do legado aceita o operador como símbolo, código ou rótulo; a migração normaliza para `>=`, `>`, `=`, `<=` e `<`, e o que não normalizar vira divergência ([ESTRATEGIA_MIGRACAO_LEGADO.md](../../ESTRATEGIA_MIGRACAO_LEGADO.md), seção 9).
- **Colunas fixas.** A regra do legado de acrescentar colunas só no fim (RC-R05) vira o procedimento de expandir e contrair das migrations ([MIGRACOES.md](../../MIGRACOES.md), seção 5).
- **"Cadastrar nova grade".** O legado apaga a planilha-base inteira, sem cópia; a proposta não tem equivalente, e o uso real é a lacuna L-24. "Carregar grade antiga", desativado no legado, não é levado.
- **Caches.** Os caches do legado (1 hora nos formulários, 5 minutos na contagem) não são levados ao banco; as linhas lidas dessas consultas são medidas no pacote P1 (RI-04).

## 11. Decisões pendentes e lacunas

DP-20 e DP-26; lacunas L-12, L-13, L-14, L-18 e L-24; risco RI-17. Fichas em [RISCOS_E_LACUNAS.md](../../RISCOS_E_LACUNAS.md).

## 12. Evoluções previstas

- **Formulários pelo ID.** Os formulários novos guardam o `disciplina_id` desde o primeiro envio; os do legado, só depois da migração de cada tipo.
- **Análise pelo currículo do aluno**, se a DP-20 mudar de recomendação depois de conferido que o histórico traz o código do currículo.
- **Unidades das cargas** (estágio, práticas, extensão, ATPA): as colunas são horas presumidas até a L-14 ser resolvida; mudar a unidade é uma migration de transformação de dados.
