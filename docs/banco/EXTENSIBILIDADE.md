# Extensibilidade

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Este documento atende às seções 1.2, 4.3 e 15 do mandato (entregável 9). O serviço usado na demonstração é hipotético: estados, regras e campos são ilustrativos e não descrevem norma do IPUSP nem da USP. A simulação foi carregada só num SQLite temporário em memória, com dados fictícios, pela ferramenta [ddl.mjs](ferramentas/ddl.mjs); nada foi aplicado em banco D1.

## 1. O que extensibilidade quer dizer aqui

O mandato lista dez capacidades (seção 1.2). Cada uma tem um mecanismo concreto no modelo:

| Capacidade pedida | Mecanismo | Onde |
|---|---|---|
| 1. Criar tabelas sem redesenhar o banco | módulo novo com prefixo próprio, dependências só para baixo | [ARQUITETURA.md](ARQUITETURA.md), seções 3 e 4 |
| 2. Colunas e relacionamentos de forma controlada | expandir e contrair; reconstrução com procedimento testado | [MIGRACOES.md](MIGRACOES.md), seções 5 e 6 |
| 3. Novos tipos de processo | linha em `sol_tipos` e tabelas do subtipo | seção 4 adiante |
| 4. Formulários que ainda não existem | o formulário é uma operação `*.PEDIDO.ENVIAR` com chave de envio, janela e identificação herdadas do núcleo | seção 4, item 1 |
| 5. Estados, transições e regras próprias | estados por linha em `sol_estados`; transições e regras no código do módulo, com ID de regra | [ARQUITETURA.md](ARQUITETURA.md), seção 5 |
| 6. Relação com os cadastros compartilhados | chave estrangeira para `pes_`, `ins_`, `ec_disciplinas` e `doc_documentos` | seção 4, item 3 |
| 7. Integrações externas | tipo de tarefa novo em `int_tipos_tarefa`, executado pelo adaptador | [INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 4 |
| 8. Preservar registros e contratos existentes | nenhum objeto existente muda; conferido pelo cenário C8a | seção 5 |
| 9. Compatibilidade com consumidores existentes | contratos versionados; leitura só pelo que o contrato publica | [contratos/README.md](contratos/README.md) |
| 10. Migrations reproduzíveis e auditáveis | arquivos numerados, registro em `sis_migracoes_registro`, ensaio local antes de qualquer banco compartilhado | [MIGRACOES.md](MIGRACOES.md) |

Extensibilidade não é deixar o usuário final criar estrutura. Toda estrutura nova chega por migration revisada ([GOVERNANCA.md](GOVERNANCA.md)); o que a equipe muda pela tela são dados (uma janela, um perfil, um tipo de documento), nunca o esquema.

## 2. Estruturas genéricas avaliadas

O mandato pede avaliação crítica de EAV, JSON, metadados dinâmicos, tabelas genéricas e motores de workflow. A avaliação foi feita contra os processos reais levantados no legado.

| Estratégia | O que prometeria | O que custaria aqui | Decisão |
|---|---|---|---|
| **EAV** (entidade, atributo, valor) | campo novo sem migration | perde tipo, CHECK, chave estrangeira e índice útil por campo; toda consulta vira junção pivotada; a auditoria de "o que mudou" passa a depender de convenção; o legado já sofre com o equivalente (cabeçalho que cria coluna duplicada por diferença de acento na aba Diplomas) | rejeitada |
| **JSON como coluna de dados** | formulário flexível, um tipo de pedido sem tabelas próprias | o D1 guarda JSON como texto: validação, unicidade e relação ficam na aplicação; índice só por coluna gerada, que exige migration de qualquer forma; respostas de pedido são consultadas e relatadas por campo | rejeitada para dado de negócio; aceita em 8 colunas de três usos delimitados ([MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.10) |
| **Tabela chave-valor de configurações** | um lugar para "configurações administrativas" | sem tipo e sem dono; uma janela de prazo vira texto que ninguém valida; a PERIODOS do legado mostra o problema (colunas sobrecarregadas por formulário, datas como texto num caso e data no outro) | rejeitada; cada configuração é tabela do módulo dono (`ins_servicos`, `ins_janelas`, `sol_tipos`) |
| **Metadados dinâmicos** (campos de formulário cadastrados em tabela) | formulário montado pela equipe | o formulário real tem validações cruzadas (procuração exige nome e RG; habilitação pendente não pode ser concluída) que não cabem em metadado sem virar linguagem de regras; o custo aparece no primeiro formulário | rejeitada |
| **Tabela genérica de processos** (um pedido, um conjunto de colunas "campo1…campoN") | qualquer serviço numa tabela | o esquema deixa de documentar o processo, contra a seção 6 do mandato | rejeitada |
| **Motor configurável de workflow** | estados e transições mudados pela tela | nenhum processo real precisa mudar transição sem nova versão de código; regra muda por decisão registrada, que já exige teste e revisão | rejeitado, com critério de revisão ([ARQUITETURA.md](ARQUITETURA.md), seção 5; ADR-B002) |

O que foi adotado no lugar: **tabelas de referência abertas** para todo domínio que uma decisão ou um módulo novo possa estender (seção 3), **supertipo com subtipos** para o que todos os pedidos têm em comum, e **tabelas próprias por módulo** para o resto. A flexibilidade fica onde ela é barata e segura: em linhas de tabelas tipadas.

## 3. Pontos de extensão do núcleo

Um módulo novo estende o núcleo acrescentando linhas, nunca alterando tabelas. Os pontos de extensão são:

| Ponto | Tabela | O que o módulo acrescenta |
|---|---|---|
| Registro do módulo | `sis_modulos` | código, camada, domínio, estado, versão do contrato, documentação |
| Serviço com prazo | `ins_servicos`, `ins_janelas` | o serviço e, pela tela, as janelas de cada semestre |
| Tipo de pedido | `sol_tipos`, `sol_estados` | o tipo, o prefixo de protocolo (DP-05) e os estados, com rótulo público e `requer_acao_equipe` |
| Texto restrito do aluno | `sol_campos_texto` | o código do campo e a classe |
| Eventos da linha do tempo | `sol_tipos_evento` | eventos novos, se os existentes não bastarem |
| Perfis e operações | `ace_perfis`, `ace_operacoes`, `ace_perfil_operacoes` | perfis do módulo e as operações `MODULO.OBJETO.ACAO` |
| Documentos | `doc_tipos`, `doc_tipo_formatos`, `doc_formatos`, `doc_finalidades_pasta` | tipos de documento, formatos, finalidades de pasta |
| Integrações | `int_tipos_tarefa`, `int_cliente_tipos` | tipos de tarefa novos para o adaptador |
| Pessoas e unidades | `pes_tipos_vinculo`, `ins_tipos_unidade` | vínculo novo (monitor, estagiário) ou tipo de unidade novo |
| Migração | `mig_fontes`, `mig_equivalencias` | fontes e equivalências da planilha que o módulo substitui |
| Reações | código e contrato do módulo, sem tabela | reação a um fato de módulo de baixo, como `pes.PESSOA_INCORPORADA` ou `int.TAREFA_CONCLUIDA` ([contratos/README.md](contratos/README.md), seção 6.6) |

O que não é ponto de extensão: as tabelas de dados do núcleo (`pes_pessoas`, `sol_solicitacoes`, `doc_documentos`, `aud_eventos`). Elas só mudam por expansão compatível, com decisão registrada, e só quando todos os tipos ou módulos precisam do campo (regra de promoção R4 da [ARQUITETURA.md](ARQUITETURA.md)).

## 4. Serviço hipotético: aproveitamento de estudos

**Cenário.** O Instituto decide digitalizar um procedimento que hoje correria por e-mail e papel: o aluno pede que disciplinas cursadas em outra instituição sejam aproveitadas como disciplinas do IP; a equipe designa docentes para dar parecer sobre cada disciplina; com os pareceres, a equipe registra a decisão e avisa o aluno. O serviço foi escolhido porque não existe no legado e exercita, de uma vez, o que o mandato lista na seção 4.3: formulário novo, entidades novas, relação com Pessoas e Alunos, histórico, anexos, aprovação administrativa, estados próprios, notificações, permissões (inclusive por registro) e relatórios.

O DDL completo da simulação está em [ddl/simulacao/90_apr_aproveitamento_simulacao.sql](ddl/simulacao/90_apr_aproveitamento_simulacao.sql). Os dez itens do mandato:

**1. Componentes do núcleo reutilizados.** `pes_pessoas` (aluno, docente parecerista, quem designa e quem decide), `pes_vinculos` (o serviço confere vínculo DOCENTE vigente do parecerista), `ins_unidades` (instituição de origem e departamento), `ins_servicos` e `ins_janelas` (prazo, pelo serviço do módulo, INS-R06), `sol_solicitacoes` (protocolo, chave de envio, identificação do solicitante, semestre, estado, versão), `sol_eventos` (linha do tempo), `sol_textos_restritos` (o contexto que o aluno escreve), `sol_notificacoes` e `int_mensagens` (avisos), `doc_documentos` (histórico de origem e programas), `ace_*` (perfis e operações), `aud_*` (auditoria). Do domínio Estrutura Curricular, pelo contrato de cadastro compartilhado, `ec_disciplinas`.

**2. Tabelas novas.** Seis, todas com prefixo `apr_`:

| Tabela | Para quê | Cardinalidade principal |
|---|---|---|
| `apr_pedidos` | subtipo do pedido: de onde vêm os estudos | 1:1 com `sol_solicitacoes` |
| `apr_estudos` | cada disciplina cursada fora | N:1 com o pedido |
| `apr_correspondencias` | qual disciplina cursada corresponde a qual do IP | N:N entre estudos e `ec_disciplinas` |
| `apr_pareceres` | designação e parecer de um docente por disciplina do IP | N:1 com o pedido; uma designação vigente por disciplina |
| `apr_decisoes` | decisão da equipe por disciplina do IP | 1:1 com o parecer em que se baseia |
| `apr_documentos` | documentos do pedido | N:N entre pedido e `doc_documentos` |

**3. Chaves estrangeiras.** O subtipo prende-se ao supertipo pela chave composta `(solicitacao_id, tipo_codigo) → sol_solicitacoes (id, tipo_codigo)` com `tipo_codigo = 'APR'` fixo por CHECK, o mesmo padrão dos tipos reais (cenário C6). As pessoas são `pes_pessoas (id)`, nunca e-mail ou nome; a instituição de origem é `ins_unidades (id)` quando cadastrada, com texto livre só quando não está (CHECK exige um dos dois); a disciplina do IP é `ec_disciplinas (id)`, nunca o código (EC-R01). As dependências do módulo ficam para baixo (`sol`, `doc`, `pes`, `ins`) e uma para o lado, declarada e sem ciclo (`apr → ec`, como `exc → ec`). Toda chave estrangeira tem índice que começa por ela, conferido pela ferramenta.

**4. Onde ficam as regras específicas.** O que é estrutural e não muda fica no banco: um parecer emitido tem resultado, texto e data juntos (CHECK); uma designação vigente por disciplina do pedido (índice único parcial `apr_pareceres_vigente`); um parecer sustenta no máximo uma decisão (índice único). O que é regra administrativa fica no código do módulo, com ID `APR-Rnn` no registro de regras: só o docente designado emite o parecer; a decisão exige parecer emitido e vigente; as transições RECEBIDO → EM_PARECER → PARECERES_EMITIDOS → DECIDIDO. Como o serviço é hipotético, essas regras não foram registradas em [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md): num módulo real, entrariam lá antes do DDL (passo 2 do [GUIA_NOVO_MODULO.md](GUIA_NOVO_MODULO.md)).

**5. Registro do módulo.** Só linhas: `sis_modulos` (`apr`, camada DOMINIO, estado PLANEJADO, contrato 0.1.0), `sol_tipos` (tipo APR, prefixo APR, inativo) e quatro `sol_estados`, três perfis (LEITOR, PARECERISTA, ADMINISTRADOR), oito operações (todas com `ativa = 0`), nove permissões de perfil, dois tipos de documento com os seus formatos e um campo de texto restrito. PARECERISTA é permissão por registro: o perfil dá a operação, e o serviço só aceita parecer cujo parecerista é a pessoa da sessão, o mesmo padrão do escopo das secretarias na grade (`gh_escopos_edicao`). O serviço não é linha da migration: é dado de cada ambiente ([ADR-B009](adr/ADR-B009-habilitacao-de-modulos-por-ambiente.md)), e a equipe o cadastra pela tela apontando o módulo `apr`, que atende no máximo um serviço (INS-R06).

**6. Migrations.** Uma migration de criação do módulo, com o próximo número livre da faixa de mudanças posteriores (a partir de 0040, [MIGRACOES.md](MIGRACOES.md), seção 2), contendo as seis tabelas, os índices e as linhas de referência, e o seu registro em `sis_migracoes_registro` com natureza CRIACAO e `reversivel = 1` (enquanto não houver dado, desfazer é apagar as tabelas e as linhas). Nenhuma migration de outro módulo é necessária.

**7. Contratos e documentação.** Novo contrato `contratos/apr.md` com operações, leituras que o módulo faz de outros (pelo contrato de `pes`, `ec` e `sol`), o que publica e uma reação: `apr_pareceres.parecerista_pessoa_id` é referência de estado atual, então `apr` reage a `pes.PESSOA_INCORPORADA` no mesmo batch (DP-26), sem mudar `pes`; fichas e registro das regras `APR-Rnn`; README do domínio; o DDL anotado gera o dicionário e os diagramas. A ferramenta recusa o merge se a documentação citada pelo `sis_modulos.documentacao` não existir, se uma regra citada não estiver definida ou se o dicionário estiver desatualizado ([GOVERNANCA.md](GOVERNANCA.md), seção 5).

**8. Testes.** Os da ferramenta (convenções, dependências, documentação, e o cenário de que nenhum objeto existente muda); os de operação, um por regra, com o ID no nome; o de permissão por registro (parecerista vê e emite só os seus); o de concorrência (`apr_pareceres.versao`); o de idempotência (mesma chave de envio, mesmo pedido, SOL-R03); e a aplicação da migration no D1 local e na homologação.

**9. Retrocompatibilidade.** Nenhuma tabela, índice, visão ou gatilho existente muda (cenário C8a). As linhas novas em tabelas de referência não aparecem para os outros módulos, que filtram pelo próprio tipo e módulo. As consultas transversais ("Meus pedidos", pendências) passam a incluir o tipo novo sem mudança, porque leem o supertipo; isso é comportamento do contrato de `sol` (a lista de tipos é aberta), não quebra.

**10. Homologação e publicação.** A migration entra com tudo desligado: tipo e operações com `ativo = 0` ou `ativa = 0`, módulo PLANEJADO. Uma migration de dados de referência liga o tipo e as operações no catálogo, e o módulo passa a EM_HOMOLOGACAO; o serviço é cadastrado e ligado pela tela em cada ambiente (`INS.SERVICO.SALVAR`). Como as mesmas migrations chegam a todos os ambientes, quem decide onde o módulo funciona é a configuração do Worker de cada ambiente ([ARQUITETURA.md](ARQUITETURA.md), seção 7): o módulo é habilitado primeiro na homologação, onde os testes rodam com dados fictícios. A publicação em produção é a habilitação na configuração do Worker de produção, com autorização própria, e uma migration de dados de referência que registra o estado EM_PRODUCAO, seguidas da abertura da primeira janela pela tela (`INS.JANELA.SALVAR`). Desligar o serviço é o caminho inverso, sem apagar nada.

## 5. Resultado da simulação

Executado por `node --no-warnings docs/banco/ferramentas/ddl.mjs conferir` em 12/11/2026, SQLite 3.53 em memória, com a proposta e dados fictícios carregados antes da simulação:

| Cenário | Resultado |
|---|---|
| C8a | o serviço entra sem alterar nenhum objeto existente: 6 tabelas e 12 índices novos, todos `apr_` |
| C8b | o que muda fora do módulo são só linhas de referência: `ace_operacoes` +8, `ace_perfil_operacoes` +9, `ace_perfis` +3, `doc_tipo_formatos` +2, `doc_tipos` +2, `sis_modulos` +1, `sol_campos_texto` +1, `sol_estados` +4, `sol_tipos` +1 |
| C8e | as tabelas `apr_` passam pelas mesmas convenções da proposta: anotação de toda tabela e coluna, prefixo do módulo, módulo registrado em `sis_modulos`, índice de toda chave estrangeira, ação NO ACTION |

A comparação é feita sobre o esquema inteiro (`sqlite_master`, tabela por tabela, índice por índice) antes e depois da simulação, e sobre a contagem de linhas de cada tabela. Um `ALTER TABLE`, um `CREATE TRIGGER` ou uma reconstrução em tabela existente fariam o C8a falhar.

O teste obrigatório do mandato (seção 15) pede tabelas próprias, estados próprios, relação com Pessoas e regras específicas, preservando a integridade e os contratos existentes. As quatro condições foram atendidas: tabelas `apr_`, estados do tipo APR, chaves para `pes_pessoas`, regras no CHECK, nos índices e no código do módulo, e nenhum objeto existente alterado.

## 6. Atritos encontrados e corrigidos

A primeira versão da proposta não passava no teste sem mudar o núcleo. Os atritos e as correções:

1. **Domínios fechados por CHECK onde um módulo novo precisaria de valor novo.** Formato de arquivo, finalidade de pasta, campo de texto restrito e gênero gramatical eram listas fixas em CHECK. O serviço hipotético precisava de tipos de documento e de um campo de texto novos, o que exigiria reconstruir `doc_documentos` ou `sol_textos_restritos`. Os quatro viraram tabelas de referência (`doc_formatos`, `doc_finalidades_pasta`, `sol_campos_texto`, `pes_generos_gramaticais`). Pelo mesmo motivo, a versão do formato do selo da auditoria (`aud_selos.formato`) passou de lista fechada para um padrão (`aud-selo/<n>`), para que um formato novo não exija reconstruir a tabela.
2. **Guarda da unidade de trabalho.** Ao repetir uma execução no ensaio, a versão anterior usava o próprio evento de auditoria como prova de que a execução já tinha acontecido; as instruções seguintes à primeira encontravam o evento antigo e reaplicavam a mudança (a versão do registro chegava a 3 e a linha do tempo duplicava, cenário C1c). A correção foi a marca `sis_execucoes_em_curso`, que só a primeira instrução cria e a última apaga ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3).
3. **Chave estrangeira sem índice.** Algumas chaves para tabelas de referência e para `pes_pessoas` não tinham índice. Sem ele, cada busca reversa ("pedidos desta pessoa", "quem usa este tipo") e cada conferência da chave quando o registro referenciado muda varrem a tabela inteira, e o D1 cobra por linha varrida. A ferramenta passou a recusar chave estrangeira sem índice que comece por ela, com exceção declarada e justificada (`@fk_sem_indice`). O gerador do dicionário também passou a listar todas as chaves de uma coluna, não só a primeira.
4. **Serviço gravado por migration.** A primeira versão da simulação gravava o serviço do módulo novo junto com o catálogo, e o tipo de pedido apontava o serviço (`sol_tipos.servico_codigo`). Mas serviço e janela são dados de cada ambiente ([ADR-B009](adr/ADR-B009-habilitacao-de-modulos-por-ambiente.md)): uma linha gravada por migration chegaria igual à produção, e o catálogo dependeria de um dado que a tela muda. O vínculo passou a ser o módulo (`ins_servicos.modulo_codigo`, no máximo um serviço por módulo, INS-R06, cenário C5d), e o serviço é cadastrado pela tela em cada ambiente.
5. **Módulo novo obrigado a mexer no núcleo para a incorporação de pessoa.** A primeira recomendação da DP-26 fazia `PES.PESSOA.INCORPORAR` gerar, ela mesma, as instruções de cada módulo que guarda pessoa. O parecerista do serviço simulado é uma dessas referências, e incluí-lo exigiria mudar uma operação do núcleo, o que a regra R1 proíbe. A revisão mostrou o mesmo padrão em outros pontos (`col` lendo a tabela de etapas de `dip`, `sol` e `col` compondo instruções de `dip`, `int` gravando em `doc`, `sol` e `dip` na conclusão de tarefa) e levou à regra R5 da [ARQUITETURA.md](ARQUITETURA.md), seção 4: o núcleo publica o fato, e cada módulo, inclusive o novo, declara a sua reação ([ADR-B010](adr/ADR-B010-direcao-das-dependencias-em-execucao.md)).

## 7. Mudanças no núcleo e mudanças destrutivas

O mandato pede também que a evolução de estruturas existentes seja controlada. Dois cenários complementam o serviço hipotético:

| Cenário | Simulação | O que mostra | Resultado |
|---|---|---|---|
| C8c | [91_pes_nome_social_simulacao.sql](ddl/simulacao/91_pes_nome_social_simulacao.sql) | expansão no núcleo: uma coluna opcional em `pes_pessoas`, sem reconstruir, sem quebrar consumidor | só `pes_pessoas` muda |
| C8d | [92_gh_reconstrucao_simulacao.sql](ddl/simulacao/92_gh_reconstrucao_simulacao.sql) | contração destrutiva de tabela referenciada por outras (`gh_grupos` sem uma coluna), pelo procedimento de cópia auxiliar e reinserção com o mesmo nome | referências preservadas, `foreign_key_check` vazio |
| C9 | controle negativo, na própria ferramenta | a receita comum (tabela nova, apagar a antiga, renomear) falha no COMMIT mesmo com `defer_foreign_keys` | falha, como esperado |

O C9 é a razão do procedimento da [MIGRACOES.md](MIGRACOES.md), seção 6. No D1, que não deixa desligar a conferência de chaves estrangeiras, o comportamento do procedimento é o portão G-D1-02 do pacote P1.

## 8. Limites do teste

- É um teste de esquema no SQLite local, não no D1. O que só o D1 responde está nos portões G-D1-01 a G-D1-03 ([PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md)).
- Não há código de API. A afirmação de que as regras cabem no código do módulo é de desenho; ela será posta à prova no primeiro módulo real implementado (pacote P4).
- Um serviço hipotético mostra que o núcleo comporta um processo parecido com os conhecidos. Um processo muito diferente (por exemplo, sem solicitante, como os ofícios) entra como processo interno com tabelas próprias, o mesmo caminho do processo de diploma e da grade horária, e não pelo supertipo de solicitações.
- Candidatos reais para o primeiro teste fora da simulação: o registro de ofícios (ideia documentada no legado, chave OFICIOS; numeração por órgão e ano, destinatários, documentos no Drive, rascunho no Gmail), os serviços que hoje só têm card no Painel do aluno (segunda via do cartão e matrícula de intercambistas, L-01) e o fluxo colaborativo departamental da grade, hoje só protótipo visual com dados fictícios ([FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md](../FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md)). Este último seria processo interno de `gh`, com tabelas próprias ligadas a `gh_linhas`, `pes_pessoas` e `ins_unidades` ([dominios/grade-horaria/README.md](dominios/grade-horaria/README.md), seção 12), e depende de saber quem ratifica a grade.
