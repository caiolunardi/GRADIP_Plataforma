# Pessoas e cadastro institucional

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Nada deste domínio está implementado: o DDL é proposta, nunca aplicada em banco nenhum. Cobre os módulos `ins` (cadastro institucional) e `pes` (pessoas), da camada Núcleo. O módulo `ace` (contas Google, sessões, perfis e atribuições) está em [AUTENTICACAO_E_PERMISSOES.md](../../AUTENTICACAO_E_PERMISSOES.md). Este README segue o modelo da seção 4 do [GUIA_NOVO_MODULO.md](../../GUIA_NOVO_MODULO.md) e aponta para as regras, o DDL e o contrato sem copiá-los.

## 1. Estado

| Recurso do legado | Estado da versão lida | Na proposta |
|---|---|---|
| Cadastro de alunos (PLANILHA_ALUNOS), mantido pelo Gerenciador de Pessoas | 1.3 implantada; 1.4 (autorização no servidor) e 1.5 (fila de cadastro da colação) no main, não implantadas | `pes_pessoas`, `pes_emails`, `pes_vinculos`, `pes_vinculos_aluno` |
| Cadastro de docentes (PLANILHA_DOCENTES) | mantido à mão | `pes_pessoas` com vínculo DOCENTE |
| Cadastro de servidores (SERVIDORES) | mantido à mão; as linhas com TIPO = SETOR são contas de setor, não pessoas | `pes_pessoas` com vínculo SERVIDOR; setores em `ins_unidades` e `ace_identidades` (DP-02) |
| Janelas dos formulários (PERIODOS) | gravada pelo Painel dos servidores | `ins_servicos`, `ins_janelas`, `ins_periodos_letivos` |
| Cursos, habilitações e unidades | sem cadastro próprio: códigos e siglas espalhados pelas planilhas | `ins_cursos`, `ins_habilitacoes`, `ins_unidades`, `ins_tipos_unidade` |

As fichas de cada fonte estão no [INVENTARIO_LEGADO.md](../../INVENTARIO_LEGADO.md), seções 3.1 a 3.5. O que é novo em relação ao legado: um registro por pessoa em vez de três planilhas e cópias dentro dos pedidos; e-mail como linha com dono único; vínculo com período; duplicidade resolvida por incorporação; uma janela por serviço e semestre, que preserva o histórico que a PERIODOS perde a cada semestre; e unidade como cadastro, em vez de sigla digitada.

## 2. Módulos e tabelas

| Módulo | DDL | Migration futura | Pacote | Tabelas |
|---|---|---|---|---|
| `ins` | [02_ins.sql](../../ddl/proposta/02_ins.sql) | `0002_ins_estrutura_institucional` | P2 | `ins_tipos_unidade`, `ins_unidades`, `ins_cursos`, `ins_habilitacoes`, `ins_periodos_letivos`, `ins_servicos`, `ins_janelas` |
| `pes` | [03_pes.sql](../../ddl/proposta/03_pes.sql) | `0003_pes_cadastro_unico` | P2 | `pes_tipos_vinculo`, `pes_generos_gramaticais`, `pes_pessoas`, `pes_emails`, `pes_vinculos`, `pes_vinculos_aluno` |

Colunas no [DICIONARIO_DE_DADOS.md](../../DICIONARIO_DE_DADOS.md); diagrama em [diagramas/nucleo.md](../../diagramas/nucleo.md). Por que cada cadastro está no núcleo: [ARQUITETURA.md](../../ARQUITETURA.md), seção 3.1.

## 3. Fluxo

### 3.1 Cadastro institucional

A equipe com o perfil ADMINISTRADOR de `ins` mantém unidades, tipos de unidade, cursos, habilitações, semestres (com as datas da retificação de matrícula), serviços e janelas, cada um pela sua operação `INS.*.SALVAR`.

Cada serviço tem um regime: SAZONAL só aceita pedido dentro de uma janela; CONTINUO fica aberto enquanto ativo (INS-R04). Há uma janela por serviço e semestre (INS-R03), inclusiva nas duas pontas e com precisão de minuto (INS-R02). Na colação, o semestre da janela é o da colação, que pode diferir do semestre em que a janela abre.

O Painel do aluno mostra os cards pela `INS.SERVICOS.CONSULTAR`. O envio de cada tipo de pedido (`*.PEDIDO.ENVIAR`) confere a janela uma vez, com o instante do servidor, e grava a janela usada no pedido (SOL-R04). Se a leitura das janelas falhar, o serviço aparece fechado (INS-R05); no legado, o Painel do aluno abre nesse caso.

Um serviço ainda atendido fora da plataforma tem `endereco_externo` em vez de `modulo_codigo` (as duas colunas não convivem): é assim que a segunda via do cartão e a matrícula de intercambistas aparecem até serem digitalizadas (L-01). O endereço é dado operacional do ambiente e nunca vai ao Git. Cada módulo da plataforma atende no máximo um serviço, e é pelo módulo que o envio de um pedido acha a sua janela (INS-R06), como cada formulário do legado acha a sua linha da PERIODOS. Serviço e janela são dados de cada ambiente, que nenhuma migration grava ([ADR-B009](../../adr/ADR-B009-habilitacao-de-modulos-por-ambiente.md)); a virada de um serviço para a plataforma é trocar, pela tela, o endereço externo pelo módulo.

Serviços e janelas são dados de cada ambiente, mantidos pela tela. Se um módulo funciona num ambiente é decidido pela configuração do Worker daquele ambiente ([ADR-B009](../../adr/ADR-B009-habilitacao-de-modulos-por-ambiente.md)).

### 3.2 Cadastro de pessoas

Uma pessoa nasce de três modos, gravados em `pes_pessoas.origem`: pela equipe (`PES.PESSOA.SALVAR`), pela fila de identificação dos pedidos quando a equipe decide criar o cadastro (`DECISAO_IDENTIFICACAO`), ou pela migração do legado. Nome civil, até 500 caracteres (PES-R05); nome normalizado, mantido pela API, para a busca; Nº USP opcional, só dígitos e único entre pessoas (PES-R01); gênero gramatical para a concordância dos documentos (PES-R07).

**E-mails.** Um endereço pertence a uma pessoa só, e cada pessoa tem no máximo um principal (PES-R02, DP-23). Um endereço entra pela equipe (`PES.EMAIL.SALVAR`), pelo primeiro login Google com ele (que prova a posse e preenche `verificado_em`), pela troca de e-mail na fila de identificação ou pela migração. A remoção (`PES.EMAIL.REMOVER`) guarda o valor anterior na auditoria.

**Vínculos.** Aluno, docente e servidor são vínculos da mesma pessoa ao longo do tempo, com unidade e período; um tipo novo entra por linha em `pes_tipos_vinculo`. Encerrar um vínculo pede data e motivo (`PES.VINCULO.ENCERRAR`). Há um vínculo ativo por pessoa e tipo (DP-22). O vínculo de aluno tem curso e ingresso como ano e semestre (PES-R06).

**Onde a pessoa trabalhou (PES-R10).** Cada linha de servidor ou docente em `pes_vinculos` é um período num setor e num cargo. Mudar um dos dois na ficha encerra a linha e abre outra. Para ler o histórico:

- **ordem e datas:** o dia em `encerrado_em` já pertence ao período seguinte. As datas da mudança são as do dia em que a ficha foi salva, em São Paulo, e podem ser posteriores à mudança real;
- **`inicio` vazio** quer dizer que a data não é conhecida, e não que a pessoa sempre esteve ali. É o caso dos vínculos importados e dos criados sem data;
- **períodos seguidos no mesmo setor** vêm de mudança de cargo, ou de ida e volta no mesmo dia. Para a pergunta "em que setor", contam como um só;
- **antes da publicação desta regra**, a ficha trocava o valor na própria linha. O setor antigo dessas trocas não foi guardado;
- **cadastro duplicado:** na incorporação, só o vínculo ativo passa ao cadastro que fica. Os períodos encerrados continuam no cadastro incorporado, e se chega a eles por `incorporada_por_id`;
- **duas mudanças no mesmo dia:** no cadastro fica só a última. A trilha (`aud_alteracoes` com `aud_eventos.ocorrido_em`) guarda o setor do meio e a hora de cada mudança. Do cargo do meio, guarda só que mudou. A ficha não pergunta se foi engano ou mudança de verdade, então a trilha mostra o que aconteceu, e não o motivo;
- **quem lê:** a ficha mostra só o vínculo ativo. `PES.PESSOA.ABRIR` devolve também os encerrados, mas só a quem alcança todos os setores;
- **setor com histórico** não pode ser excluído, só encerrado.

**Login.** A conta Google é ligada à pessoa sozinha só quando o e-mail verificado pertence a exatamente uma pessoa; nos outros casos, a ligação é manual (ACE-R07; [AUTENTICACAO_E_PERMISSOES.md](../../AUTENTICACAO_E_PERMISSOES.md), seção 2).

**Duplicidade.** O critério do legado para "mesma pessoa" (Nº USP e nome para alunos, nome e e-mail para docentes) serve para achar candidatos, nunca como chave (PES-R03). A equipe resolve a duplicidade com `PES.PESSOA.INCORPORAR`: o registro duplicado passa a apontar o que fica (`incorporada_por_id`), e os e-mails e vínculos vão para ele; nada é apagado (PES-R04). O que acontece com as referências de outros módulos à pessoa incorporada é a decisão DP-26.

**Fila de identificação.** É uma tela do módulo Pessoas que executa operações do núcleo de solicitações; está descrita em [dominios/solicitacoes/README.md](../solicitacoes/README.md), seção 3. Quando a equipe decide criar a pessoa, as instruções que gravam o cadastro são geradas pelo repositório de `pes`, no mesmo batch da decisão: só `pes` grava o cadastro (PES-R08).

**A própria pessoa** vê os seus dados de cadastro por `PES.PROPRIO.CONSULTAR`.

## 4. Estados e transições

Nenhuma entidade deste domínio tem tabela de estados: o ciclo de vida está em colunas ([MODELO_CONCEITUAL.md](../../MODELO_CONCEITUAL.md), seção 3).

| Entidade | Situações | Como muda | Operação |
|---|---|---|---|
| Pessoa | vigente; incorporada a outra | `incorporada_por_id` e `incorporada_em` preenchidos juntos; a proposta não tem operação para desfazer | `PES.PESSOA.INCORPORAR` |
| E-mail | principal; não principal; removido | troca do principal; remoção | `PES.EMAIL.SALVAR`, `PES.EMAIL.REMOVER` |
| Vínculo | ativo; encerrado | `encerrado_em` e motivo | `PES.VINCULO.SALVAR`, `PES.VINCULO.ENCERRAR` |
| Janela | ainda não aberta; aberta; fechada | calculado a cada consulta, pelo instante do servidor contra `abre_em` e `fecha_em`; nada é gravado quando a janela abre ou fecha | `INS.JANELA.SALVAR` corrige as datas |
| Serviço, curso, habilitação, tipo de unidade | ativo; inativo | coluna `ativo` (ou `ativa`) | `INS.*.SALVAR` |
| Unidade | vigente; encerrada | `encerrada_em` | `INS.UNIDADE.SALVAR` |

## 5. Operações

| Operação | Natureza | Exige | Perfis | Observação |
|---|---|---|---|---|
| `INS.CADASTROS.CONSULTAR` | leitura | perfil | `ins.ADMINISTRADOR`, `ins.LEITOR` | unidades, cursos, habilitações, serviços e janelas |
| `INS.SERVICOS.CONSULTAR` | leitura | conta institucional | qualquer sessão | cards do Painel do aluno |
| `INS.UNIDADE.SALVAR`, `INS.TIPO_UNIDADE.SALVAR`, `INS.CURSO.SALVAR`, `INS.HABILITACAO.SALVAR`, `INS.PERIODO.SALVAR`, `INS.SERVICO.SALVAR`, `INS.JANELA.SALVAR` | alteração | perfil | `ins.ADMINISTRADOR` | criticidade alta |
| `PES.PESSOA.BUSCAR`, `PES.PESSOA.ABRIR` | leitura | perfil | `pes.ADMINISTRADOR`, `pes.LEITOR` | leitura de dado de outra pessoa: gera evento de auditoria |
| `PES.PESSOA.SALVAR`, `PES.PESSOA.INCORPORAR`, `PES.EMAIL.SALVAR`, `PES.EMAIL.REMOVER`, `PES.VINCULO.SALVAR`, `PES.VINCULO.ENCERRAR` | alteração | perfil | `pes.ADMINISTRADOR` | criticidade alta |
| `PES.PROPRIO.CONSULTAR` | leitura | conta institucional | a própria pessoa | só os próprios dados |
| `SOL.IDENTIFICACAO.FILA_CONSULTAR`, `SOL.IDENTIFICACAO.DECIDIR` | leitura; alteração | perfil | `pes.ADMINISTRADOR` | operações de `sol` na tela de Pessoas; o LEITOR não vê a fila, como no legado |

O catálogo completo, com criticidade e descrição, está no DDL e no [DICIONARIO_DE_DADOS.md](../../DICIONARIO_DE_DADOS.md). Como cada operação é autorizada: [AUTENTICACAO_E_PERMISSOES.md](../../AUTENTICACAO_E_PERMISSOES.md), seção 3.

## 6. Transações, idempotência e concorrência

- Toda alteração segue a unidade de trabalho ([INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md), seção 3): marca, evento de auditoria, alteração e antes e depois no mesmo batch, com o `execucao_id` enviado pela página e a `versao` lida na tela. Toda linha de `ins` e `pes` tem `versao`: duas pessoas editando a mesma ficha não se sobrescrevem; a segunda recebe CONFLITO.
- As unicidades estão no esquema, e o D1 executa um batch de cada vez, então conferir e gravar acontecem juntos: Nº USP único, endereço de e-mail como chave, um principal por pessoa, um vínculo ativo por pessoa e tipo, uma janela por serviço e semestre, uma sigla de unidade por âmbito, um código de habilitação por curso. A releitura depois de gravar, que o legado faz porque a planilha aceita duas linhas iguais, deixa de ser necessária.
- Criar a pessoa a partir da fila de identificação é parte do batch da decisão (PES-R08), e não uma segunda gravação.
- A incorporação é um batch só. `pes` publica o fato `pes.PESSOA_INCORPORADA`, e cada módulo com referência de estado atual à pessoa (`ace`, `sol`, `doc`, `dip`, `gh`) reaponta as suas no mesmo batch, sem que `pes` o nomeie (regra R5 da [ARQUITETURA.md](../../ARQUITETURA.md), seção 4); o alcance é a DP-26.
- Corrigir uma janela não reavalia pedidos já recebidos: o prazo de cada pedido foi conferido uma vez, no recebimento, e não é reescrito (SOL-R04). Uma janela só pode ser excluída enquanto nenhum pedido a referencia (a chave estrangeira impede depois).

## 7. Integrações e falhas

Nenhuma tarefa do Google pertence a `ins` ou `pes`. A pasta da pessoa no Drive (o "ID da Pasta" do cadastro de alunos) é uma linha de `doc_pastas` com finalidade PESSOA, uma por pessoa e compartilhada entre colações (DIP-R03), criada pelo processo de diploma quando precisa dela ([INTEGRACOES_GOOGLE.md](../../INTEGRACOES_GOOGLE.md), seção 5). O login Google é do módulo `ace`.

## 8. Auditoria

- Toda alteração gera evento em `aud_eventos` e o antes e depois de cada campo em `aud_alteracoes`. Nome, Nº USP e e-mail do aluno nunca são copiados para `aud_alteracoes`: o campo fica com a marca de que mudou (AUD-R04); o tratamento dos demais valores pessoais é a DP-21.
- Buscar e abrir a ficha de outra pessoa gera evento de leitura de dado restrito ([ADR-B005](../../adr/ADR-B005-auditoria-so-acrescimo-e-selo.md)). Os termos digitados na busca não são registrados enquanto a DP-10 não decidir.

## 9. Dependências

`ins` depende só de `sis`; `pes` depende de `ins` (unidade do vínculo, curso do aluno). Quase todo o resto depende deles ([contratos/README.md](../../contratos/README.md), seção 6.1):

| Chave | Quem referencia |
|---|---|
| `pes_pessoas(id)` | `ace`, `aud`, `dip`, `doc`, `ec`, `exc`, `gh`, `int`, `mig`, `rc`, `sol` |
| `ins_habilitacoes(id)` | `col`, `dip`, `ec`, `exc`, `hab`, `rc` |
| `ins_periodos_letivos(id)` | `col`, `dip`, `gh`, `sol` |
| `ins_unidades(id)` | `ace`, `ec`, `gh`, `pes` |
| `ins_cursos(id)` | `ec`, `pes` |
| `ins_servicos(codigo)`, `ins_janelas(id)` | `sol` |
| `pes_generos_gramaticais(codigo)` | `dip` |

Por isso qualquer mudança nestas tabelas passa pela análise de impacto completa ([MAPA_DE_DEPENDENCIAS.md](../../MAPA_DE_DEPENDENCIAS.md), seção 4.4) e por `ddl.mjs impacto <tabela>`. Permissão entre módulos: o ADMINISTRADOR de Pessoas executa as duas operações da fila de identificação, que são de `sol`.

## 10. Compatibilidade com o legado

- **Três cadastros viram um.** A pessoa que hoje aparece no cadastro de alunos e no de servidores passa a ser um registro com dois vínculos. As colunas "eMail" e "eMail Secundario" viram linhas de `pes_emails` (o "eMail" é o principal); o "ID da Pasta" vira `doc_pastas`.
- **Busca no servidor.** O Gerenciador de Pessoas 1.3 manda o cadastro inteiro ao navegador para buscar ali. Na plataforma a busca roda no servidor e devolve só o resultado; busca por prefixo do nome usa índice, e busca por trecho no meio do nome varre a tabela ([MODELO_LOGICO.md](../../MODELO_LOGICO.md), seção 6).
- **Exportação da lista em PDF.** O LEITOR do Gerenciador de Pessoas 1.4 pode exportar a lista; a proposta não tem essa operação (L-22).
- **Quem salva a ficha.** No legado, salvar exige o perfil ADMINISTRADOR e também ser editor da planilha; na plataforma basta o perfil, porque a permissão da planilha deixa de existir.
- **Contas de setor.** As linhas de setor do cadastro de servidores não viram pessoas: viram unidade e conta (DP-02).
- **PERIODOS.** Uma linha por formulário, lida por posição e regravada a cada semestre, vira um serviço com uma janela por semestre. A migração só traz o que a planilha tem no momento, porque o histórico anterior já foi sobrescrito; a coluna B precisa ser conferida na planilha real (L-09).
- **Ingresso.** "AAAA/1" e "AAAA/2" viram ano e semestre (MIG-R05). O autocadastro da colação legada presumia "/1", e esses semestres entram como não confirmados (L-17).
- **Código de habilitação.** "0", "100" e "200" num sistema e "0100" em outro; a forma canônica é a DP-07 (L-07).
- **Docentes na grade.** A planilha das secretarias lê os docentes por IMPORTRANGE; na plataforma, os docentes de cada linha da grade apontam para `pes_pessoas` ([dominios/grade-horaria/README.md](../grade-horaria/README.md)).
- **Transição.** Um escritor por recurso também no tempo ([ESTRATEGIA_MIGRACAO_LEGADO.md](../../ESTRATEGIA_MIGRACAO_LEGADO.md), seção 6). Cópia de transição para leitores do legado: nenhuma definida ainda; a data de fim de cada cópia, quando houver, fica registrada aqui.

## 11. Decisões pendentes e lacunas

DP-02, DP-03, DP-04, DP-07, DP-10, DP-21, DP-22, DP-23 e DP-26; lacunas L-01, L-07, L-09, L-17 e L-22. As fichas estão em [RISCOS_E_LACUNAS.md](../../RISCOS_E_LACUNAS.md).

## 12. Evoluções previstas

- **Nome social**, quando a regra de uso existir (DP-03): entra por expansão, como mostra a simulação [91_pes_nome_social_simulacao.sql](../../ddl/simulacao/91_pes_nome_social_simulacao.sql).
- **Forma neutra de concordância** (DP-04): uma linha nova em `pes_generos_gramaticais`, junto com o código que gera o texto.
- **Novos tipos de vínculo** (monitor, estagiário) e **novos tipos de unidade** (por exemplo, órgãos de destino dos ofícios): por linha, sem mudar tabela ([EXTENSIBILIDADE.md](../../EXTENSIBILIDADE.md), seção 8).
- **Segundo identificador institucional**: só se aparecer um real; até lá, o Nº USP é coluna ([ARQUITETURA.md](../../ARQUITETURA.md), seção 3.1).
