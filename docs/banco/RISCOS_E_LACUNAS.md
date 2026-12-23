# Riscos, lacunas e decisões pendentes

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Este documento atende ao entregável 18 do mandato (riscos, dependências e decisões pendentes) e à seção F do relatório final. A numeração é estável: DP-*nn* e L-*nn* são citados no DDL e nos outros documentos, e a ferramenta de conferência recusa um número citado que não esteja definido aqui. Número retirado nunca é reaproveitado.

## 1. Como ler

| Prefixo | O que é | Quem resolve |
|---|---|---|
| DP | Decisão pendente: a proposta tem uma recomendação, mas a escolha muda regra, custódia, custo ou o que o aluno vê, e por isso não é do arquiteto | o responsável; quando indicado, a instituição |
| L | Lacuna: informação que o levantamento não conseguiu obter (código fora do repositório, valor real nunca visto) | levantamento com o responsável ou leitura da fonte |
| RI | Risco técnico ou de projeto, com a mitigação proposta | a equipe do projeto, nos pacotes do [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md) |

"Bloqueia" diz até quando a decisão precisa sair. Uma decisão que bloqueia o pacote P1 precisa sair antes da primeira migration; uma que bloqueia o pacote P6 pode esperar até a preparação da produção. Nenhuma decisão foi tomada por esta proposta: onde o DDL já segue a recomendação, isso está dito, e mudar de ideia custa o que o item "Se não" da ficha descreve.

## 2. Decisões pendentes

### 2.1 Resumo

| ID | Decisão | Recomendação | Quem decide | Bloqueia |
|---|---|---|---|---|
| DP-01 | Como mudanças do banco entram no repositório | PR com revisão independente conforme D-015 e D-039. Validação executada localmente, com SHA e resultados registrados no PR ou parecer, conforme D-042. | responsável | decidida |
| DP-02 | Contas de setor podem ter perfil? | só LEITOR; alteração só com conta pessoal. **Decidida** pela D-045 em 17/11/2026: LEITOR no escopo da unidade; o Worker recusa a escrita da conta de setor mesmo com atribuição de escrita por engano (P3: condição `conta_pessoal`, `CONTA_DE_SETOR`) | responsável | P3 |
| DP-03 | Nome social | incluir por expansão quando a regra de uso existir | responsável e instituição | P4 (Pessoas) |
| DP-04 | Forma neutra de concordância nos documentos | decidir com quem assina os documentos; o banco já aceita | responsável e instituição | P4 (Diplomas) |
| DP-05 | Prefixos de protocolo dos outros tipos | definir antes de cada tipo entrar | responsável | P4 de cada tipo |
| DP-06 | Pedido com identificação pendente nos outros tipos | aceitar, como na colação | responsável | P4 de cada tipo |
| DP-07 | Forma canônica do código de habilitação | 4 dígitos do Júpiter. **Decidida** pela D-041 em 17/11/2026: quatro dígitos, como texto, com os zeros à esquerda; as equivalências das formas do legado (0, 100, 200) ficam para a migração de dados correspondente. CHECK em `ins_habilitacoes` e validação no Worker (P2) | responsável | P2 |
| DP-08 | Onde o arquivo espera antes de chegar ao Drive | envio direto ao adaptador; R2 se o ensaio reprovar | responsável e instituição | P4 (Colação) |
| DP-09 | Selo encadeado e âncora externa da auditoria | adotar os dois. **Decidida** pela D-045 em 17/11/2026: selo SHA-256 encadeado `aud-selo/1` e exportação diária da última sequência e do hash para planilha restrita fora do D1 (P3: rotinas e `AUD.ANCORA.EXPORTAR`) | responsável | P3 |
| DP-10 | Registro de navegação e de termos de busca | navegação curta e sem termos de busca. **Decidida** pela D-045 em 17/11/2026: 30 dias com módulo, código e sessão; a busca registra ocorrência e quantidade; termos, parâmetros e tokens omitidos; a abertura da ficha na trilha administrativa (P3: migration 0043) | responsável e instituição | P3 |
| DP-11 | Base legal e prazos de guarda | levantar com a instituição; nada é apagado até lá | instituição | P6 |
| DP-12 | Planilhas de auditoria do legado | arquivar no Drive, sem importar | responsável | P5 |
| DP-13 | Grades de semestres anteriores | indexar na migração do semestre corrente; importar as colunas públicas antes de a página da plataforma substituir a do legado | responsável | P5 (Grade) |
| DP-14 | Critério único de pendência | **Decidida** pelo responsável em 01/12/2026 para as Habilitações: pendente é o estado PENDENTE, igual no painel e no gerenciador (HAB-R11) | responsável | P4 |
| DP-15 | Data de conclusão depois de reabrir | **Decidida** pelo responsável em 01/12/2026: vale o instante em que a equipe registra a conclusão; reabrir é exceção e a nova conclusão vale; o histórico guarda todas (HAB-R05) | responsável e Serviço de Graduação | P4 (Habilitações) |
| DP-16 | Plano Free ou Paid da Cloudflare | **Ajustada** pela D-041 em 17/11/2026: Workers Free na homologação, com dados fictícios; Workers Paid como referência de capacidade para a produção; contratação decidida na preparação da produção, com as medições da homologação e aval institucional | responsável e instituição | P6 |
| DP-17 | Jurisdição e local dos dados | validar com a instituição antes de criar o banco de produção | instituição | P6 |
| DP-18 | Banco separado para ensaiar a migração | sim, separado da homologação | responsável e instituição | P5 |
| DP-19 | Encaminhar a colação logo depois do envio, da correção e da confirmação da identificação | sim, por reação depois do batch (R5), com o reprocessamento do administrador | responsável | P4 (Colação) |
| DP-20 | Análise de histórico quando a habilitação tem conjunto ATIVO em mais de um currículo | CONFERIR, como no legado; escolher pelo currículo do aluno só se o histórico trouxer o código | responsável | P4 (Diplomas) |
| DP-21 | Valores pessoais na auditoria de alterações | nunca N3 nem identificação do aluno; demais N2 com prazo próprio. **Decidida** pela D-045 em 17/11/2026: antes e depois só de campo estruturado habilitado; identificação, N3 e texto livre com `valor_omitido = 1`; N2 pessoal omitido até a DP-11 (P3: `worker/banco/campos.mjs`, gerado do DDL) | responsável e instituição | P3 |
| DP-22 | Um vínculo ativo por pessoa e tipo | manter a unicidade. **Decidida** pela D-041 em 17/11/2026: um vínculo ativo por pessoa e por tipo, com o histórico preservado (índice `pes_vinculos_ativo` e pré-condição de `PES.VINCULO.SALVAR`, P2) | responsável | P2 |
| DP-23 | E-mail repetido entre pessoas e troca de e-mail | um endereço, uma pessoa; repetição vira divergência da migração. **Decidida** pela D-041 em 17/11/2026: cada endereço pertence a uma pessoa; a troca conserva o anterior como secundário e o registra na decisão; endereço repetido no legado vira divergência para tratamento humano (P2: `PES.EMAIL.SALVAR` e `SOL.IDENTIFICACAO.DECIDIR`) | responsável | P2 |
| DP-24 | Reenviar a grade para um semestre em preenchimento | manter o preenchimento das disciplinas que continuam | responsável e secretarias | P4 (Grade) |
| DP-25 | Cópia de segurança fora da Cloudflare | diária, no Drive institucional, gerada pelo Worker e entregue ao adaptador. Achado do P1 remoto: a exportação só recarrega num D1 vazio depois de reordenada, quando houve reconstrução de tabela ([P1_REMOTO.md](ensaios/P1_REMOTO.md)); **continua aberta** (a D-041 não a tratou) | responsável e instituição | P6 |
| DP-26 | O que acontece com as referências a uma pessoa incorporada | reapontar no mesmo batch, por reação de cada módulo (R5), as referências de estado atual; o histórico continua no registro incorporado. **Decidida** pela D-041 em 17/11/2026, com a recusa da unidade inteira se houver conflito de unicidade (P2: `PES.PESSOA.INCORPORAR` e as reações de ace, doc e sol) | responsável | P2 |
| DP-27 | Como termina um pedido de colação que não pode seguir | permitir que a equipe o encerre com motivo, por estado e operação próprios | responsável e Serviço de Graduação | P4 (Colação) |
| DP-28 | O recibo repete o texto livre do aluno? | não repetir: o recibo segue o da colação 2.0 e diz só se o texto foi informado | responsável e Serviço de Graduação | P4 de cada tipo |
| DP-29 | A grade pública mostra o preenchimento na hora ou só a versão publicada? | na hora, como no legado, até decidir o fluxo departamental | responsável e Serviço de Graduação | P4 (Grade, preenchimento) |

### 2.2 Fichas

#### DP-01 Governança das mudanças do banco

- **Contexto.** A decisão D-002 do repositório da plataforma (11/11/2026) permitia código direto na main, sem PR obrigatório. Isso serviu ao protótipo visual, que não guarda dados. Um erro de migration, ao contrário, pode corromper dado real e só se desfaz com restauração do banco inteiro (risco RI-09).
- **Recomendação.** Emenda à D-002: tudo o que muda `docs/banco/` ou `migrations/` entra por PR, com revisão independente (outra sessão ou outro agente, como no legado) e ok explícito do responsável antes do merge. O resto do repositório segue a D-002. Detalhes em [GOVERNANCA.md](GOVERNANCA.md) e [ADR-B008](adr/ADR-B008-governanca-por-pr-para-o-banco.md).
- **Se aprovada.** Cada mudança do banco tem uma segunda leitura e um registro; o custo é um dia a mais por mudança.
- **Se não.** O fluxo fica mais rápido, mas a auditoria independente do mandato vale só para esta rodada, e uma migration pode chegar à homologação sem que ninguém além do autor a leia.
- **Observação.** Parecer de IA não é aprovação humana. Com um único mantenedor, a trava humana é o ok do responsável no PR (risco RI-12).
- **Decisão (13/11/2026).** A D-015 do repositório, confirmada pelo responsável, separa o fluxo por risco: prévias visuais e frontend estático seguem direto na main; banco, migrations, autenticação, autorização, APIs, integrações e dados reais exigem branch e PR, auditoria e aceite humano antes de integrar, e acesso técnico não autoriza operação remota. É o essencial desta recomendação. O que a [GOVERNANCA.md](GOVERNANCA.md), seção 2, acrescenta (saída da ferramenta e análise de impacto no PR, revisão por outra sessão ou outro agente) ficou proposto até o pacote P0.
- **Decisão (16/11/2026).** A D-039 do repositório, tomada pelo responsável depois da revisão independente do confronto das três propostas, adota o fluxo da seção 2 da [GOVERNANCA.md](GOVERNANCA.md) e a conferência automatizada das migrations no PR a partir do pacote P2 do banco. Até o P2, a ferramenta roda localmente e a saída vai no PR. A DP-01 está fechada; o número fica, como todo número deste documento.
- **Atualização (17/11/2026).** A [D-042](../../Contexto/DECISOES.md#d-042--aceite-local-do-p2-validação-local-e-criação-do-d1-de-homologação-17112026) estabelece a execução local da validação do PR. O parecer e o registro do PR identificam o SHA e os resultados verificados.

#### DP-02 Contas de setor

- **Contexto.** A planilha SERVIDORES do legado tem linhas com TIPO = SETOR: contas institucionais de um setor, não de uma pessoa. A proposta permite que `ace_identidades` aponte uma unidade em vez de uma pessoa, e que `ace_atribuicoes` dê perfil a essa unidade.
- **Recomendação.** Conta de setor pode, no máximo, ter perfil LEITOR. Toda alteração exige conta pessoal, para que a auditoria diga quem agiu.
- **Se aprovada.** O serviço do Worker recusa operação de alteração vinda de identidade de unidade (teste no pacote P3). O esquema não muda.
- **Se não.** A auditoria registra a conta do setor como autora, e descobrir a pessoa passa a depender de informação fora do sistema.
- **Decisão (D-045, 17/11/2026).** Aprovada como recomendada. Implementada e testada no P3 local ([ensaios/P3.md](ensaios/P3.md)).

#### DP-03 Nome social

- **Contexto.** O legado não tem nome social. A simulação [91_pes_nome_social_simulacao.sql](ddl/simulacao/91_pes_nome_social_simulacao.sql) mostra que ele entra como coluna opcional de `pes_pessoas`, por expansão, sem reconstruir tabela (cenário C8c).
- **Recomendação.** Não incluir agora. Incluir quando houver a regra de uso: em quais telas, avisos e documentos o nome social substitui ou acompanha o nome civil, e quem pode ver o nome civil. A regra é administrativa e não pode ser inventada (princípio P11).
- **Se aprovada.** A inclusão custa uma migration de expansão e a revisão dos documentos gerados.
- **Se incluir já, sem regra.** Fica uma coluna que nenhum processo sabe usar, e o primeiro uso real exige a mesma decisão de qualquer forma.

#### DP-04 Forma neutra de concordância

- **Contexto.** O legado guarda M ou F (coluna M / F dos docentes e da aba Diplomas) para concordar ofícios e certificados, inclusive o cargo de quem assina (DIP-R09). A proposta já usa a tabela de referência `pes_generos_gramaticais`, de modo que uma forma neutra entra por linha nova.
- **Recomendação.** Decidir com quem responde pelos documentos oficiais se existe forma neutra aceita nos modelos. O banco não precisa mudar.
- **Se aprovada.** Uma linha nova e a revisão dos modelos de documento no Google Docs.
- **Se não.** Fica como no legado.

#### DP-05 Prefixos de protocolo

- **Contexto.** Só a colação tem número de protocolo (PCG-AAAAS-NNNNN, COL-R01). Os demais tipos são identificados no legado pela linha da planilha ou por um Registro ID. Na proposta, `sol_tipos.prefixo_protocolo` NULL significa tipo sem número legível, identificado só pelo UUID.
- **Recomendação.** Definir, antes de cada tipo entrar na plataforma, se ele terá protocolo e qual prefixo de três letras. Um número legível ajuda o atendimento por e-mail e por telefone.
- **Se aprovada.** Uma linha em `sol_tipos` e nenhuma mudança de tabela; o número segue a [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 5.
- **Se não.** O aluno recebe um código longo e o atendimento depende do e-mail.

#### DP-06 Identificação pendente nos outros tipos

- **Contexto.** Na colação 2.0 a falta de cadastro não impede protocolar no prazo (PCG-DEC-007, SOL-R02). Os formulários de exclusão, trancamentos e habilitação aceitam qualquer conta @usp.br sem conferir o cadastro, e a equipe confere no Júpiter. O seed da proposta marca `aceita_identificacao_pendente = 1` em todos os tipos, que é o comportamento atual do legado.
- **Recomendação.** Aceitar com identificação pendente em todos os tipos, para que um problema de cadastro nunca faça o aluno perder o prazo. A fila de identificação do módulo Pessoas resolve depois, como na colação.
- **Se aprovada.** Os outros tipos herdam a fila e as decisões de `sol_decisoes_identificacao` sem tabela nova. Falta decidir, tipo a tipo, o que a rejeição da identificação faz com o pedido: a colação o encerra (COL-R13), e cada tipo que fizer o mesmo marca um estado encerrado com `identificacao_rejeitada = 1`. Enquanto o tipo não tiver esse estado, a proposta recusa a decisão REJEITADA para ele, em vez de deixar um pedido aberto com a identificação rejeitada.
- **Se não.** O tipo que recusar exige cadastro confirmado antes do prazo, e o Serviço precisa de um caminho de exceção para quem não estiver cadastrado.

#### DP-07 Código de habilitação

- **Contexto.** A análise de histórico do Gerenciador de Diplomas usa `0`, `100` e `200`; a Estrutura Curricular usa o código de 4 dígitos do Júpiter, dentro do código de currículo de 12 dígitos (EC-R12). A proposta guarda `ins_habilitacoes.codigo_jupiter` normalizado com 4 dígitos (L-07).
- **Recomendação.** Adotar os 4 dígitos como forma canônica e registrar as outras formas em `mig_equivalencias` para a migração e para a leitura dos PDFs de histórico.
- **Se aprovada.** Nada muda no DDL.
- **Se não.** A coluna passa a aceitar as duas formas, e toda comparação precisa normalizar, o que é a fonte do erro que se quer evitar.

#### DP-08 Área temporária dos arquivos enviados

- **Contexto.** O aluno envia RG e certidão (N3) pela página. O Worker confere formato pelo conteúdo, tamanho e SHA-256 (DOC-R01), mas quem grava no Drive é o adaptador. Entre um e outro o arquivo precisa esperar em algum lugar. Opções: (a) bucket R2 da Cloudflare com expiração curta; (b) partes do arquivo em linhas do D1 (limite de 2 MB por linha); (c) a página envia o arquivo direto ao adaptador com um bilhete de uso único emitido pelo Worker, e o adaptador devolve o SHA-256 ao Worker.
- **Recomendação.** (c), porque o documento civil nunca fica guardado na Cloudflare, que é a mesma fronteira de custódia do legado. (b) não é recomendada: o Time Travel guarda por 7 ou 30 dias o que foi apagado, e o volume de escrita cresce. (a) fica como alternativa se o ensaio mostrar que o Apps Script não aguenta o envio direto (tamanho, tempo de execução, CORS). O ensaio é do pacote P3, com arquivos fictícios.
- **Se aprovada.** `doc_documentos.armazenamento_temporario_ref` guarda o bilhete; o tipo de tarefa `DRIVE.ARQUIVO.ENVIAR` muda de descrição numa migration de dados de referência ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 6).
- **Se (a).** A custódia temporária na Cloudflare entra na decisão DP-17.

#### DP-09 Selo encadeado e âncora externa

- **Contexto.** O legado sela a auditoria do Painel dos servidores e das Habilitações com SHA-256 encadeado (AUD-R03). No D1, quem tem acesso à conta pode editar o banco ou restaurá-lo a um minuto anterior; a corrente do selo, sozinha, não denuncia uma reescrita completa.
- **Recomendação.** Adotar o selo (rotina agendada no Worker) e a âncora: uma vez por dia o hash mais recente é copiado para uma planilha da conta institucional (tarefa `AUD.ANCORA.EXPORTAR`).
- **Se aprovada.** Uma rotina agendada e uma tarefa por dia. A âncora não impede a reescrita, mas a torna detectável.
- **Se não.** As tabelas `aud_selos` e `aud_ancoras` não são criadas, e a integridade da auditoria depende só do controle de acesso à conta da Cloudflare.
- **Decisão (D-045, 17/11/2026).** Aprovada: selo em ordem de evento, formato versionado, exportação diária para planilha de edição restrita. Implementada no P3 local; a planilha de teste e a restauração real ficam para a homologação ([ensaios/P3_HOMOLOGACAO.md](ensaios/P3_HOMOLOGACAO.md)).

#### DP-10 Navegação e termos de busca

- **Contexto.** A auditoria do legado registra navegação e termos de busca ("tudo é registrado", AUD-R06). Termo de busca pode conter nome ou Nº USP de outra pessoa.
- **Recomendação.** Registrar navegação em `aud_navegacao`, sem selo e com prazo curto, e não guardar o texto da busca: o evento de `PES.PESSOA.BUSCAR` registra que houve busca e quantos resultados vieram. A abertura da ficha já é auditada (`le_dado_restrito = 1`).
- **Se aprovada.** Menos dado pessoal guardado, com a mesma capacidade de saber quem abriu qual ficha.
- **Se mantiver o legado.** `detalhe_json` passa a guardar o termo, e o prazo de guarda desse campo entra em DP-11.
- **Diferença deliberada (16/11/2026, mandato 04 da P0).** O legado grava os termos de busca, que podem ser um nome ou um Nº USP, e um evento por carregamento das listas: escolhas 1 e 3 confirmadas em 22/10/2026 (`docs/sistemas/abertura-habilitacoes/AUDITORIA.md` @ `a08959c`, L28 e L55–64). A recomendação muda esse comportamento. Por isso `AUD-R04` tem confiança Parcial e não cobre navegação nem busca ([REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md), seção 5.4).
- **Decisão (D-045, 17/11/2026).** Aprovada com prazo de 30 dias para a navegação, contado da chegada ao servidor. Implementada e testada no P3 local (migration 0043).
- **Prazo (D-039, DN-5).** Decidir com a instituição antes do pacote P3. O teste do P3 confere a decisão tomada.
- **Decisão (D-045, 17/11/2026).** Mais restrita que a recomendação: antes e depois só de campo estruturado habilitado; nome, Nº USP, e-mail, N3 e texto livre (inclusive as observações de Habilitações) ficam com `valor_omitido = 1`; a cópia de N2 pessoal espera lista e prazo da DP-11. Testada no P3 local.

#### DP-11 Base legal e prazos de guarda

- **Contexto.** Nenhuma fonte institucional sobre base legal ou temporalidade foi encontrada no legado, que marca tudo como "A VALIDAR INSTITUCIONALMENTE" (L-05). A proposta não inventa prazo (princípio P13): toda tabela tem `@retencao`, e as que dependem de prazo dizem isso.
- **Recomendação.** Levantar com a instituição a tabela de temporalidade aplicável aos documentos e registros de graduação e ao dado pessoal de cada classe. Até a resposta, nada é apagado automaticamente (AUD-R07), e as operações de expurgo ficam desativadas (`AUD.EXPURGO.EXECUTAR` com `ativa = 0`).
- **Se aprovada.** Os prazos entram como dados de referência e as rotinas de expurgo são ligadas por migration.
- **Sem resposta.** O banco cresce sem expurgo. O volume não é problema (MODELO_LOGICO, seção 7), mas a guarda indefinida de dado pessoal é, e a produção não deveria começar sem ao menos os prazos do dado N3.

#### DP-12 Planilhas de auditoria do legado

- **Contexto.** AUDITORIA_PAINEL_SERVIDORES, AUDITORIA_ABERTURA_HABILITACOES e as auditorias das grades por semestre têm modelo próprio e selo encadeado próprio.
- **Recomendação.** Arquivar as planilhas no Drive como estão, só leitura, com o SHA-256 da exportação registrado num lote de diagnóstico (`mig_lotes`). Não importar para `aud_eventos`: o modelo é outro, e a importação quebraria a conferência da corrente original.
- **Se aprovada.** A plataforma começa uma corrente nova; `gh_grades.auditoria_legado_drive_id` aponta a planilha do semestre arquivado.
- **Se importar.** É preciso mapear dois modelos de evento e aceitar que o selo importado não confere com o original.

#### DP-13 Grades de semestres anteriores

- **Contexto.** As grades encerradas são cópias da planilha das secretarias, listadas no índice INDEX_GRADE_HORARIA_VERSOES_ANTERIORES. A página pública 2.1 abre qualquer uma delas e exporta em PDF, no navegador, a grade que está na tela. A prévia visual da consulta web, no main desde 12/11/2026 e sem backend, registra que a consulta às grades anteriores e a exportação em PDF devem ser preservadas quando houver backend ([GRADE_HORARIA_PREVIA.md](../GRADE_HORARIA_PREVIA.md)).
- **Recomendação.** Em duas etapas. Na migração do semestre corrente, indexar: `gh_grades` com situação ENCERRADA e a referência da cópia arquivada, sem as linhas. Antes de a página pública da plataforma substituir a do legado, importar das grades anteriores só as colunas que a consulta pública mostra (GH-R12), uma grade por lote, com ensaio e reconciliação. Observações, colunas de práticas e a auditoria ficam na cópia arquivada (DP-12).
- **Se aprovada.** A primeira migração da grade fica pequena, e a página da plataforma mostra as grades anteriores pelo mesmo caminho da atual, com o PDF gerado no navegador como hoje. O esquema já aceita a linha migrada (`gh_linhas.origem = 'MIGRACAO'`): código antigo que não está na base e docente antigo sem pessoa correspondente viram divergência da migração, decidida caso a caso.
- **Se só indexar.** A consulta às grades anteriores continua na página do legado, que precisa seguir publicada, ou deixa de existir.
- **Se importar todas as colunas.** Cada grade antiga passa pelo ensaio e pela reconciliação de colunas que a página não mostra, com o risco de cabeçalhos que mudaram ao longo dos anos.

#### DP-14 Critério único de pendência

- **Contexto.** O Painel dos servidores conta pendências lendo sete planilhas por posição, com critérios próprios que divergem dos formulários (achado de 21/10/2026 do legado; L-06; HAB-R01).
- **Recomendação.** Pendência é estado com `requer_acao_equipe = 1` (SOL-R07), igual para todos os tipos, calculada pela visão `sol_vw_pendencias`.
- **Se aprovada.** Os números do painel novo podem diferir dos do painel antigo durante a transição. A diferença é esperada e precisa ser explicada à equipe.
- **Se não.** Cada tipo precisa do seu critério em código, e a divergência do legado continua.
- **Decisão (01/12/2026, B2).** "Temos que unificar os critérios." Nas Habilitações, o único estado com `requer_acao_equipe = 1` é PENDENTE, então a recomendação e a decisão coincidem: painel, central de notificações e gerenciador contam o mesmo estado. Situação vazia ou ambígua do legado vira divergência no plano de importação, nunca pendente ou concluído por omissão (HAB-R11).

#### DP-15 Data de conclusão depois de reabrir

- **Contexto.** No Trancamento total, reabrir apaga a Data de Conclusão (TRT-R02). Nas Habilitações 2.0, concluir de novo mantém a data e reabrir também (DH-3 e DH-4 do legado, HAB-R05). Na plataforma, a linha do tempo (`sol_eventos`) guarda todas as conclusões, então a pergunta é só qual data a tela mostra.
- **Recomendação.** Mostrar a data da conclusão vigente (a última) e guardar todas na linha do tempo, nos dois tipos.
- **Se aprovada.** O Trancamento total fica como no legado; as Habilitações mudam de comportamento, e isso precisa do ok do Serviço de Graduação.
- **Se não.** Cada tipo mantém a regra do legado, implementada no código do módulo.
- **Decisão (01/12/2026, B2).** Adotada a recomendação. O responsável: "um pedido concluído não tem que ser reaberto e concluído de novo; o que deve valer é a data que o servidor marca como concluído e avisa o aluno". A data é a do clique em "Registrar conclusão"; o aviso ao aluno é ação separada e não muda a data (HAB-R05).

#### DP-16 Plano da Cloudflare

- **Contexto.** O volume estimado cabe no plano gratuito (183 MB em 10 anos na medição de 11/11/2026, contra 500 MB por banco no Free). Os limites que preocupam são outros. No D1 Free, 5 milhões de linhas lidas e 100 mil escritas por dia, e acima disso as consultas falham até 00:00 UTC (21h em Brasília). No Worker Free, 10 ms de CPU por requisição, contra 30 s por padrão no Paid (conferido em 12/11/2026): o tempo esperando o D1 não conta, mas a importação do Júpiter no tamanho máximo, o envio da grade e um lote da migração podem passar disso (RI-17). O Time Travel é de 7 dias no Free e de 30 no Paid. O parecer de 11/11/2026 registrou que o plano pago não é exigido pelo volume. Em 12/11/2026 o responsável comparou o D1 com um PostgreSQL gerenciado na região de São Paulo e manteve o D1 nesta rodada; a comparação está no [PARECER_RODADA_1.md](PARECER_RODADA_1.md), seção B.
- **Recomendação.** Homologação no Free. Para a produção, decidir pelas medições dos pacotes P1 e P2: linhas lidas por dia no cenário esperado e no de pico, e CPU das operações pesadas. Critério proposto: o pico de linhas lidas precisa ficar abaixo da metade do limite diário do plano escolhido, e cada operação pesada precisa caber no limite de CPU dele com folga ou ser dividida em etapas (RI-17).
- **Se Free.** Custo zero, com o risco de bloqueio diário, mitigado por índices e paginação (RI-04), e com as operações pesadas divididas em etapas puxadas pela página se a medição pedir.
- **Se Paid.** Custo mensal (a partir de US$ 5), Time Travel de 30 dias, que melhora a recuperação de erro lógico percebido tarde, e CPU suficiente para a importação e o envio num batch só.

#### DP-17 Jurisdição e local dos dados

- **Contexto.** A jurisdição do D1 (eu, fedramp ou us) só pode ser escolhida na criação do banco e não muda depois. A documentação conferida em 12/11/2026 diz que o D1 não roda na América do Sul. O parecer de 11/11/2026 levantou a referência normativa sobre transferência internacional, que precisa de validação de quem responde pela proteção de dados na instituição.
- **Recomendação.** Decidir com a instituição antes de criar o banco de produção. Os bancos de ensaio e de homologação usam só dados fictícios e não dependem dessa decisão.
- **Consequência.** Errar aqui obriga a criar outro banco e migrar tudo de novo. O Workspace não é certificação de conformidade, e esta proposta não afirma conformidade de nenhuma opção.

#### DP-18 Banco do ensaio da migração

- **Contexto.** O ensaio da migração lê cópias das planilhas reais (MIG-R03). A homologação só recebe dado fictício.
- **Recomendação.** Um D1 separado, criado só para o ensaio, com a mesma jurisdição da produção e apagado depois do aceite, ou um SQLite local numa máquina institucional. Nunca o banco de homologação.
- **Se aprovada.** `mig_lotes.modo = 'ENSAIO'` grava só nesse banco. A autorização para ler as planilhas reais é pedida no pacote P5.
- **Se não.** O ensaio teria de rodar no banco de produção, sem volta fácil.

#### DP-19 Encaminhamento da colação logo depois do fato

- **Contexto.** No Gerenciador de Diplomas 4.1.0 o encaminhamento roda quando um administrador abre a página, sem gatilho (D15 do plano da colação, 10/11/2026). Uma versão fica elegível em três momentos: o envio com a identificação confirmada, a correção e a confirmação da identificação pela equipe de Pessoas ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 8). Os três são operações de módulos de baixo (`col` e `sol`), e o encaminhamento é de `dip`. A primeira versão desta ficha recomendava o mesmo batch; a revisão da rodada mostrou que isso faria `col` e `sol` comporem instruções de `dip`, contra as regras R1 e R5 da [ARQUITETURA.md](ARQUITETURA.md), seção 4, e que um defeito do encaminhamento recusaria o pedido do aluno.
- **Recomendação.** Reação de `dip` depois do batch do fato (`DIP.ENCAMINHAMENTO.AUTOMATICO`, canal REACAO, origem AUTOMATICO), numa unidade de trabalho própria ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3.1), mantendo `DIP.ENCAMINHAMENTO.EXECUTAR` ao abrir a página para reprocessar o que a reação não fez e os bloqueados.
- **Se aprovada.** O estado COL RECEBIDO dura só até a reação para quem já tem cadastro; um pedido que fica nele com a identificação confirmada é uma reação que falhou, e a próxima abertura da página o encaminha. O aluno e a equipe de Pessoas nunca recebem recusa por causa do encaminhamento.
- **Se não.** Mantém-se a D15: a origem fica ADMINISTRADOR, a reação não é registrada, e a equipe precisa abrir a página para que os pedidos e as correções cheguem ao processo.

#### DP-20 Análise de histórico com conjunto ATIVO em mais de um currículo

- **Contexto.** Ativar um conjunto inativa só o ATIVO da mesma habilitação e do mesmo currículo (RC-R08, imposto pelo índice único parcial `rc_conjuntos_ativo`). Numa troca de currículo, a mesma habilitação pode ter um conjunto ATIVO para o currículo antigo e outro para o novo, como no legado. A análise de histórico escolhe o conjunto pelo curso do PDF, pela habilitação e pelo estado ATIVO, e trata mais de um candidato como ambíguo, sem decisão automática (DIP-R06; `historicoResolverRulesetAtivoEmLista_` no Gerenciador de Diplomas). O leitor do PDF tira do cabeçalho o curso, o código e o nome da habilitação ("Curso: nnnnn / nnn"), e não o código de 12 dígitos do currículo; não foi conferido se o histórico traz o currículo em outro lugar. A primeira versão desta ficha propunha o índice único, que entrou no DDL porque o legado já faz o mesmo na ativação.
- **Recomendação.** Manter como no legado: com mais de um ATIVO para a habilitação, o resultado é CONFERIR, e o motivo lista os candidatos. Escolher pelo currículo do aluno só depois de conferir, num histórico real, que o PDF traz o código do currículo; nesse caso a mudança é do leitor (com versão nova) e da análise, com teste.
- **Se aprovada.** Nada muda nas regras; nos períodos de troca de currículo, as análises da habilitação vão para a conferência manual.
- **Se não.** A análise fica automática nesses períodos, mas depende de o PDF trazer o currículo; sem ele, o resultado continua CONFERIR.

#### DP-21 Valores pessoais na auditoria de alterações

- **Contexto.** Nos campos de identificação, o legado não copia para a auditoria o nome, o Nº USP e o e-mail do aluno (AUD-R04), e grava antes e depois do texto de observação nas Habilitações (AUD-R05, decisão de 22/10/2026). O texto livre pode conter um nome ou um Nº USP, e o legado o grava inteiro em `ALTERACOES` (escolha 2 de 22/10/2026, `docs/sistemas/abertura-habilitacoes/AUDITORIA.md` @ `a08959c`, L55–64).
- **Recomendação.** Manter as duas regras; valor N3 nunca é copiado (`valor_omitido = 1`); os demais valores N2 são copiados, com o prazo de guarda que DP-11 definir para a auditoria.
- **Se aprovada.** A auditoria responde "o que mudou" na maior parte dos campos, sem copiar identificação nem dado sensível.
- **Se mais restrita.** Mais campos ficam só com a marca de que mudaram, e a reconstrução do histórico passa a depender da linha do tempo do módulo.
- **Diferença deliberada (16/11/2026, mandato 04 da P0).** `AUD-R04` cobre só os campos estruturados de identificação em `aud_alteracoes` e tem confiança Parcial ([REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md), seção 5.4). O texto livre, inclusive um nome ou um Nº USP escrito dentro dele, é decidido aqui: se a `AUD-R05` se estende aos outros módulos, o que fazer com identificação escrita no texto e o prazo dos valores N2 copiados.
- **Prazo (D-039, DN-5).** Decidir com a instituição antes do pacote P3. O teste do P3 confere a decisão tomada.

#### DP-22 Um vínculo ativo por pessoa e tipo

- **Contexto.** O legado guarda um ingresso por aluno. A proposta tem o índice único parcial `pes_vinculos_ativo`.
- **Recomendação.** Manter. Retirar um índice único depois é uma migration simples; acrescentá-lo depois exige limpar os dados que o violarem.
- **Se aprovada.** Um caso real de dois vínculos de aluno simultâneos, se aparecer, volta como decisão.
- **Se não.** O índice deixa de ser único, e as consultas do vínculo vigente passam a precisar de critério de desempate.

#### DP-23 E-mail repetido e troca de e-mail

- **Contexto.** No legado há e-mail principal e secundário em colunas e repetição entre linhas. A fila de cadastro da colação permite vincular e trocar o e-mail (D7). Na proposta, o endereço é chave de `pes_emails` (PES-R02).
- **Recomendação.** Um endereço pertence a uma pessoa. A repetição encontrada na migração vira divergência para decisão humana (MIG-R04). Na troca de e-mail, o endereço anterior continua registrado como não principal, e a decisão guarda `email_anterior`.
- **Se aprovada.** O login Google chega a uma pessoa sem ambiguidade (ACE-R07).
- **Se não.** O vínculo automático da conta Google à pessoa deixa de ser possível nos endereços repetidos, que passam todos por vinculação manual.

#### DP-24 Reenvio da grade em preenchimento

- **Contexto.** No legado, um novo envio da Estrutura para a planilha das secretarias apaga o que elas preencheram, depois de fazer cópia (GH-R06).
- **Recomendação.** No reenvio, manter o preenchimento das linhas cuja disciplina continua (mesmo `disciplina_id`), retirar com data as que saíram e acrescentar as novas. Nada é apagado, então a cópia deixa de ser necessária.
- **Se aprovada.** As secretarias não refazem trabalho; o comportamento muda e precisa ser combinado com elas.
- **Se não.** O reenvio encerra as linhas e recomeça, como no legado.

#### DP-25 Cópia de segurança fora da Cloudflare

- **Contexto.** O Time Travel e a exportação ficam dentro da mesma conta da Cloudflare. Um problema na conta (bloqueio, exclusão, erro de quem administra) não é coberto por eles ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 11). O parecer de 11/11/2026 sugeriu um projeto Apps Script à parte para a cópia noturna.
- **Recomendação.** Cópia diária no Drive institucional, gerada pelo Worker em páginas e entregue ao adaptador como tarefa, de modo que nenhum token da Cloudflare fique guardado no Google. Alternativa: o projeto à parte chama a API de exportação com um token da Cloudflare guardado nas propriedades do script.
- **Se aprovada.** Perda máxima de 24 horas em desastre de conta; ensaio trimestral de restauração em banco de homologação.
- **Se a alternativa.** Menos código no Worker, mas um token com poder de leitura do banco inteiro fica guardado fora da Cloudflare.

#### DP-26 Referências à pessoa incorporada

- **Contexto.** Cadastro duplicado é incorporado ao que fica, nunca apagado (PES-R04): `PES.PESSOA.INCORPORAR` marca `incorporada_por_id` e transfere e-mails e vínculos. Onze outros módulos guardam `pessoa_id` ([contratos/README.md](contratos/README.md), seção 6.1), e a proposta não dizia o que acontece com essas referências. Elas são de dois tipos: as de estado atual (solicitante do pedido, processo de diploma, conta Google, atribuição de perfil, pasta da pessoa, docente na grade) e as de histórico (quem fez, nos eventos de auditoria, na linha do tempo, nas decisões e na linhagem), que só aceitam inclusão. Lacuna encontrada ao escrever o README do domínio, nesta rodada.
- **Recomendação.** A incorporação é um batch só: `pes` publica o fato `pes.PESSOA_INCORPORADA`, e cada módulo que guarda referência de estado atual à pessoa reage no mesmo batch, com instruções do próprio repositório (regra R5 da [ARQUITETURA.md](ARQUITETURA.md), seção 4; [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3.1). `pes` não nomeia os módulos que reagem, e um módulo novo acrescenta a sua reação sem mudar `pes`. As referências de estado atual passam para o registro que fica; as de histórico continuam apontando o registro incorporado, que nunca é apagado e diz para onde foi. Se o reapontamento violar uma unicidade (dois processos vigentes na mesma colação, COL-R11; duas pastas da pessoa, DIP-R03; dois vínculos ativos do mesmo tipo, DP-22; duas atribuições vigentes no mesmo módulo), o batch inteiro é recusado; a reação confere o conflito antes, por leitura, e a tela diz qual conflito a equipe resolve.
- **Se aprovada.** As unicidades continuam protegendo a pessoa real e as consultas não precisam seguir `incorporada_por_id`. Cada módulo que referencia `pes_pessoas` passa a declarar no contrato como reaponta as suas referências de estado atual, e um módulo novo faz o mesmo no passo 6 do [GUIA_NOVO_MODULO.md](GUIA_NOVO_MODULO.md).
- **Se não.** As referências ficam no registro incorporado e toda leitura segue `incorporada_por_id` até o registro que ficou. As unicidades por pessoa deixam de valer para a pessoa real, e o conflito (dois processos da mesma pessoa na mesma colação, por exemplo) passa a ser conferido pelo código de cada módulo.

#### DP-27 Pedido de colação que não pode seguir

- **Contexto.** No legado, o pedido de colação só se encerra pela rejeição da identificação (COL-R13). Um pedido bloqueado no encaminhamento espera a causa ser resolvida, e a próxima execução tenta de novo (encaminhador 4.1, F11); um pedido encaminhado mostra "Em análise pela equipe" ao aluno mesmo que o processo seja cancelado depois. Há causas que não se resolvem: um segundo pedido da mesma pessoa, enviado por outra conta, fica bloqueado porque o processo daquela colação já existe (COL-R11). Na proposta, BLOQUEADO conta como pendência da equipe (`requer_acao_equipe = 1`), e esse pedido ficaria pendente para sempre. A versão anterior desta proposta tinha um estado DUPLICIDADE para isso, sem fonte no legado; ele foi retirado na revisão desta rodada (o DUPLICIDADE do legado é outra coisa, a marcação da fila de cadastro descrita em [dominios/solicitacoes/README.md](dominios/solicitacoes/README.md), seção 4).
- **Recomendação.** Permitir que a equipe encerre um pedido de colação com motivo, por um estado encerrado e uma operação próprios do módulo `col`, acrescentados por migration de dados de referência no pacote P4 (Colação), com o rótulo para o aluno validado junto com os demais (L-19). Cancelar o processo de diploma continua sem mudar o pedido; a equipe decide encerrá-lo na mesma tela.
- **Se aprovada.** Nenhum pedido fica pendente sem ter o que fazer, e o aluno vê que o pedido terminou.
- **Se não.** Como no legado: o pedido continua bloqueado ou encaminhado, e a contagem de pendências da colação inclui os que não têm solução.

#### DP-28 Texto livre do aluno no recibo

- **Contexto.** Os formulários da exclusão, dos dois trancamentos e da habilitação repetem no recibo "não responder" o texto livre que o aluno escreveu (observações ou justificativa), além do nome e do Nº USP (F06 a F09). O Formulário de Colação 2.0 decidiu o contrário: o recibo leva protocolo, colação, data e situação, "sem RG, sem anexos, sem dados de cadastro" (F10). Na proposta, esses textos são classe N3 (`sol_campos_texto`), guardados só em `sol_textos_restritos`, e o corpo de cada mensagem fica em `int_mensagens.corpo_texto`, classe N2, até o expurgo do prazo de guarda (DP-11). Repetir o texto no recibo poria um dado N3 numa segunda tabela, com proteção de N2, e na fila do adaptador.
- **Recomendação.** Os recibos de todos os tipos seguem o da colação 2.0: tipo do pedido, data e hora do recebimento, protocolo quando houver (DP-05), as disciplinas pedidas quando o tipo as tem, e a informação de que o texto foi recebido e pode ser lido em "Meus pedidos", sem repeti-lo. A decisão vale tipo a tipo, no pacote P4 de cada um, porque muda o que o aluno recebe.
- **Se aprovada.** O texto N3 continua num lugar só, e `int_mensagens` continua N2.
- **Se não.** O recibo do tipo repete o texto, e o corpo dessas mensagens passa a ser N3: a classe da mensagem precisa entrar no esquema (por exemplo, pela finalidade), com expurgo e acesso de N3, decididos antes do pacote P4 do tipo.

#### DP-29 Grade pública durante o preenchimento

- **Contexto.** A página pública do legado lê a planilha das secretarias a cada carregamento: o que uma secretaria grava aparece na hora para os alunos, inclusive um erro antes da correção (GH-R08; a 2.1 tirou o cache de 2 minutos para isso). A proposta segue o legado: `GH.GRADE.CONSULTAR` lê `gh_linhas` da grade ATUAL. Duas prévias visuais do main, sem backend, levantam a alternativa: a da consulta web pede decidir se as alterações das secretarias entram na grade pública na hora ou só depois de publicação aprovada ([GRADE_HORARIA_PREVIA.md](../GRADE_HORARIA_PREVIA.md)), e o protótipo do fluxo departamental parte de que a grade em edição não é a publicada, sem que isso seja regra aprovada ([FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md](../FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md)).
- **Recomendação.** Manter a leitura na hora enquanto o preenchimento seguir o do legado, e decidir a publicação aprovada junto com o fluxo departamental, quando se souber quem confere e quem ratifica a grade. As duas opções cabem no esquema sem mudar tabela existente.
- **Se aprovada.** Nada muda no DDL nem no contrato: a página mostra o que está gravado, e o erro de uma secretaria aparece até ser corrigido, como hoje.
- **Se a página mostrar só a versão publicada.** Entram, por migration de expansão, uma tabela das publicações da grade (semestre, número, quem publicou e quando) e outra com as linhas publicadas, só com os campos públicos (GH-R12), copiadas de `gh_linhas` no batch da publicação; uma operação de publicar, com perfil próprio, entra em `ace_operacoes`. A consulta pública passa a ler a última publicação, o que é item novo do contrato com transição, não mudança de significado ([contratos/README.md](contratos/README.md), seção 3). Como a publicação não muda até a próxima, a resposta pública pode ficar em cache até lá, o que reduz as linhas lidas (RI-04); em troca, o Serviço ganha um passo a cada mudança que quiser mostrar. Se a decisão sair antes do pacote P4 da consulta pública, a página já nasce lendo a publicação.
- **Atualização (23/12/2026, rodada 217).** O responsável pediu a grade pública para todos, só para ver. A versão publicada foi implementada (GH-R15, migration 0079) e ele a escolheu no mesmo dia: os alunos só veem a grade depois de publicada. **DP-29 decidida.**

## 3. Lacunas

| ID | Lacuna | Onde aparece | Efeito no modelo | Como resolver | Bloqueia |
|---|---|---|---|---|---|
| L-01 | Gerenciadores fora do repositório: Exclusão, Trancamento parcial, BUSP e Intercambistas (os formulários de BUSP e Intercambistas também) | `20_exc.sql`, `21_trp.sql` | Estados depois de "pendente" e regras do gerenciador desconhecidos; EXC e TRP têm estados mínimos; BUSP e Intercambistas não têm módulo e ficam como serviços com endereço externo (`ins_servicos.endereco_externo`) | levantar com o responsável o código ou o procedimento real antes do pacote P4 de cada tipo | P4 (EXC, TRP) |
| L-02 | Formulário de colação legado fora do Git (só arquivos entregues) | `24_col.sql` | O formato antigo da aba Diplomas é conhecido pelos documentos, não pelo código | a migração lê a aba Diplomas, que está documentada; conferir no diagnóstico do pacote P5 | P5 |
| L-03 | Títulos reais das colunas da aba "2021 - 2022" das Habilitações | `23_hab.sql` | A migração não tem o mapeamento dessa aba | diagnóstico do pacote P5 (só leitura) | P5 |
| L-04 | Valores reais dos tipos de arquivo da aba INFOS do Gerenciador de Diplomas | `07_doc.sql` | `doc_tipos` só tem os tipos vistos no código (RG, CERTIDAO, HISTORICO_ESCOLAR) | ler a aba no diagnóstico e acrescentar por linha | P5 |
| L-05 | Base legal e prazos de guarda sem fonte institucional | todo `@retencao` | Ver DP-11 | DP-11 | P6 |
| L-06 | Contadores de pendência do Painel por posição e com critérios próprios | `40_mig.sql`, `08_sol.sql` | Os números do legado não são reproduzíveis por um critério único | DP-14 | P4 |
| L-07 | Formatos divergentes do código de habilitação (`0`, `100`, `200` contra `0100`) | `02_ins.sql` | Ver DP-07 | DP-07 | P2 |
| L-08 | O Painel dos servidores 1.4 (no main) abre a planilha da Exclusão pela chave EXCLUSAO_DISCIPLINAS, mas a documentação do legado ainda descreve um ID próprio no código, e não se sabe qual versão está publicada | inventário | Até a conferência, não há garantia de que o Painel e o formulário leem a mesma planilha, nem de que a contagem de pendências da Exclusão vem da planilha que será migrada | conferir a versão publicada e o ID_INDEX no diagnóstico do pacote P5 | P5 |
| L-09 | O PERIODOS.csv fictício do legado chama a coluna B de "Observação"; o código a lê como link | inventário | Nenhum no esquema; risco de mapeamento errado na migração | conferir na planilha real no pacote P5 | P5 |
| L-10 | Auditoria completa do Gerenciador de Diplomas no modelo comum não confirmada | `25_dip.sql` | Não se sabe se há eventos do Diplomas para arquivar além da ANALISE_HISTORICO | conferir no repositório legado e com o responsável | P5 |
| L-11 | Documentação da linha de base 3.x do Diplomas (PR #29 do legado) não incorporada | inventário | O contrato do módulo de histórico foi lido do código, não de documento revisado | ler o PR no levantamento do pacote P4 (Diplomas) | P4 (Diplomas) |
| L-12 | Formatos de `ruleset_id` e `estrutura_curricular` nas Regras Curriculares | `11_rc.sql` | `rc_conjuntos.id` preserva o texto do legado; `curriculo_codigo` é conferido na migração | diagnóstico do pacote P5 | P5 |
| L-13 | Domínios de `origem_registro`, `status_aceitos` e `unidade` nas Regras e na base DISCIPLINAS | `10_ec.sql`, `11_rc.sql` | Colunas com CHECK aberto até os valores reais serem conhecidos | diagnóstico do pacote P5; fechar por tabela de referência se necessário | P5 |
| L-14 | Unidade das cargas de estágio, práticas, extensão e ATPA (horas presumidas) | `10_ec.sql` | As colunas dizem "horas", sem confirmação | conferir com o Júpiter ou com o responsável | P4 (Estrutura) |
| L-15 | O Formulário Google original da habilitação talvez ainda esteja ligado | inventário | Pode haver respostas gravadas por fora do formulário 2.0 | conferir no Google antes do pacote P5 | P5 |
| L-16 | O semestre da grade é lido do nome do arquivo | `30_gh.sql` | Na plataforma o semestre é chave (GH-R09); a migração precisa ler o nome uma vez e conferir | diagnóstico do pacote P5 | P5 |
| L-17 | O autocadastro da colação legada presume o semestre de ingresso "/1" | `03_pes.sql` | Ingressos migrados com "/1" podem estar errados | divergência na migração quando a origem for o autocadastro | P5 |
| L-18 | Formato das datas de ativação e desativação no Júpiter | `10_ec.sql` | Colunas como texto até o formato ser conhecido | conferir num arquivo de importação real, sem gravar | P4 (Estrutura) |
| L-19 | Validade dos rótulos que o aluno vê para cada estado | `24_col.sql` | `sol_estados.rotulo_publico` reproduz o legado ("Em análise pela equipe", "Correção em conferência") | confirmar com o Serviço de Graduação | P4 |
| L-20 | Formato das colunas de marcação da aba Diplomas (Sim ou data) | `25_dip.sql` | A migração precisa de equivalência para cada formato encontrado | diagnóstico do pacote P5 | P5 |
| L-21 | Uso real da planilha pelas secretarias: caixa Cadastro (B), colunas T em diante, mais de uma linha por disciplina | `30_gh.sql` | `gh_linhas` tem uma linha por disciplina e colunas conhecidas; uso diferente pode exigir tabela filha | conversar com as secretarias antes do pacote P4 (Grade) | P4 (Grade) |
| L-22 | O Gerenciador de Pessoas 1.4 deixa o LEITOR exportar a lista em PDF (`gerarPdfListaAlunos`); não se sabe se a exportação é usada, por quem e com que conteúdo | `03_pes.sql` | Nenhuma operação de exportação na proposta; se continuar, entra como operação de leitura com `le_dado_restrito = 1` | perguntar ao responsável no levantamento do pacote P4 (Pessoas), lembrando que a exportação tira o cadastro da plataforma | P4 (Pessoas) |
| L-23 | Reabrir a correção do aluno depois que a conferência começou | `24_col.sql`, `25_dip.sql` | No legado, apagar o texto de "Status — Dados Pessoais" reabre a correção, porque o formulário só confere se a célula está vazia (`ColacaoPedidos.gs`). Na proposta, a linha da etapa não é apagada (desfazer volta a EM_ANDAMENTO) e `col_pedidos.conferencia_iniciada_em` não volta: a correção fica fechada | perguntar ao Serviço de Graduação se o apagamento é usado para reabrir a correção; se for, a reabertura entra como operação de `dip` que limpa a marca pelo repositório de `col`, auditada | P4 (Colação) |
| L-24 | Uso real de "Cadastrar nova grade" na Estrutura Curricular | `10_ec.sql` | No legado (desde a 1.4.0), a ação apaga a planilha-base inteira (estrutura importada, histórico de importações e alterações, ajustes e observações, disciplinas para outros cursos e grade em preparação), sem cópia de segurança, por decisão do Serviço de Graduação, e pede a palavra APAGAR (`cadastrarNovaGrade`, `Preparacao.gs`). A proposta não tem equivalente: as disciplinas são referenciadas por outros módulos e a auditoria só acrescenta. A ajuda do próprio legado diz que não é preciso recomeçar para trocar de semestre nem de estrutura | perguntar ao Serviço de Graduação quando e para que a ação é usada. Se for para descartar uma importação errada, o equivalente é importar de novo o arquivo certo, que grava só o que mudou; se for para começar uma grade, é desmarcar a grade (`EC.DISCIPLINAS.MARCAR`) e enviar o semestre novo | P4 (Estrutura) |

## 4. Riscos

| ID | Risco | Probabilidade | Impacto | Mitigação | Onde |
|---|---|---|---|---|---|
| RI-01 | O `batch()` do D1 não desfaz as instruções anteriores quando uma falha | baixa (a documentação diz que é transação, com redação ambígua) | alto: quebra AUD-R01 e a unidade de trabalho | portão G-D1-01 antes de qualquer migration | P1 |
| RI-02 | O D1 não aceita algum recurso de SQLite que a proposta usa (índice parcial, coluna gerada, visão, gatilho, `ON CONFLICT`) | média (a página de SQL não lista esses recursos) | médio: cada um tem alternativa | portão G-D1-03; alternativas em [MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.12 | P1 |
| RI-03 | Migration que falha no meio deixa o banco pela metade | desconhecida (não documentada) | alto | portão G-D1-02; bookmark do Time Travel antes de cada migration; uma mudança destrutiva por migration | P1 |
| RI-04 | Uma consulta sem índice esgota as linhas lidas do dia no plano Free e a plataforma para até 21h | média sem controle; baixa com o controle | alto: tudo para, não só o módulo | planos de consulta conferidos pela ferramenta; paginação por chave; medição com `meta.rows_read`; alerta de consumo; DP-16 | P1, P2, P6 |
| RI-05 | Legado e plataforma gravando o mesmo processo ao mesmo tempo durante a transição | alta se não houver regra | alto: duas fontes de verdade | um escritor por recurso também na transição: o módulo só recebe pedidos novos depois da virada, e a cópia para a planilha é só leitura ([ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md)) | P5 |
| RI-06 | Qualidade dos dados do legado (e-mail e Nº USP repetidos, cabeçalhos com grafias diferentes, linhas sem Registro ID) gera muitas divergências | alta | médio: atraso, não perda | diagnóstico cedo, equivalências revisadas, decisão humana por divergência (MIG-R04) | P5 |
| RI-07 | Regras dos gerenciadores fora do repositório modeladas errado | média | médio | estados mínimos e levantamento antes de cada tipo (L-01) | P4 |
| RI-08 | Documento N3 guardado em infraestrutura não aprovada | baixa se DP-08 e DP-17 forem seguidas | alto | DP-08 (envio direto ao adaptador) e DP-17 | P3, P6 |
| RI-09 | Restauração do Time Travel volta o banco inteiro, de todos os módulos | certa, por desenho do D1 | alto: corrigir um módulo desfaz o trabalho de todos | erro de um módulo se corrige por operação compensatória auditada; restauração só para desastre, com aviso à equipe; bookmark guardado | P6 |
| RI-10 | O adaptador Apps Script fica parado ou atinge cota (tempo de execução diário, envio de e-mail) | média | médio: tarefas atrasam, nada se perde | fila com estados e reserva; painel técnico; reconciliação; cotas da conta institucional a confirmar no pacote P3 ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 9) | P3 |
| RI-11 | Documentação e esquema divergem com o tempo | alta sem ferramenta | médio: agentes passam a decidir com base errada | `ddl.mjs conferir` e `dicionario --conferir`; checagem do esquema real contra o DDL depois de cada migration ([GOVERNANCA.md](GOVERNANCA.md), seção 5) | P1 em diante |
| RI-12 | Mantenedor único: a aprovação humana depende de uma pessoa | certa | médio | DP-01; registro de contexto no repositório; um segundo responsável quando a instituição permitir | P0 |
| RI-13 | Exportação do D1 bloqueia o banco enquanto roda | certa, por desenho do D1 | baixo se fora do horário de uso | cópia noturna; tempo medido no pacote P1 | P6 |
| RI-14 | Inteiro maior que 2^53 perde precisão no JavaScript | baixa | baixo | chaves INTEGER só em sequências de log, muito abaixo do limite; o resto é TEXT | P1 |
| RI-15 | Identidade do adaptador perante o Worker (token de identidade da conta institucional) não funciona como esperado | média | médio | ensaio no pacote P3; alternativa por HMAC com segredo nas propriedades do script, registrada no parecer de 11/11/2026 | P3 |
| RI-16 | Agentes diferentes interpretam a mesma regra de modos diferentes | média | médio | registro de regras com ID e ficha; testes que citam o ID; guia de novo módulo | P2 em diante |
| RI-17 | Uma operação pesada passa do limite de CPU do Worker: 10 ms por requisição no Free, 30 s por padrão no Paid (conferido em 12/11/2026) | média no Free, baixa no Paid | médio: a requisição cai com o erro 1102; ou nada foi gravado, ou o batch foi confirmado e a página ficou sem resposta | o tempo esperando o D1 não conta; o arquivo do Júpiter e os PDFs são lidos no navegador; medir no pacote P1 a importação no tamanho máximo (3.000 disciplinas e 30 currículos), o envio da grade, um lote da migração e o selo; repetir com o mesmo `execucao_id` devolve o que foi gravado ([ADR-B004](adr/ADR-B004-unidade-de-trabalho-em-um-batch.md)); se não couber, etapas puxadas pela página ou o plano pago (DP-16) | P1 |

## 5. Problemas do legado que a proposta trata

Estes não são riscos da plataforma, mas limitações do legado que o modelo precisa resolver, e por isso entram aqui como diagnóstico (entregável 1 do mandato). As fontes estão no [INVENTARIO_LEGADO.md](INVENTARIO_LEGADO.md).

| Problema no legado | Como a proposta trata |
|---|---|
| Sistemas conversam pelas planilhas, várias vezes por posição de coluna | chave estrangeira e contrato do módulo dono (princípios P3 e P4) |
| Auditoria recusada antes de gravar, mas o registro final pode falhar depois (não atômico) | auditoria no mesmo batch da alteração (AUD-R01) |
| Gravação fracionada sem desfazer (colação legada, inclusão no Diplomas, lições A2, A3a e A3b da revisão 4.0.1) | unidade de trabalho atômica e fila de tarefas para o Google |
| Mesma pessoa em três planilhas e em cópias dentro dos pedidos | cadastro único `pes_pessoas` |
| Pessoas IPUSP envia o cadastro inteiro ao navegador para a busca | busca no servidor (`PES.PESSOA.BUSCAR`), com auditoria de leitura restrita |
| Leitura sem autorização no servidor na Comunidade IPUSP (hoje parte do Gerenciador de Pessoas, que ganhou autorização no servidor na 1.4, ainda não implantada) e no Gerenciador de Trancamento Total (`docs/governanca/DIAGNOSTICO_2026-10-20.md`, achado S1 e item 2; seguem restritos a "somente eu") | autorização no Worker em toda operação (ACE-R05) |
| Upload com o mesmo nome manda o arquivo antigo à lixeira | arquivo nunca sobrescrito (princípio P10, DIP-R08) |
| Contagem de pendências com critério diferente dos formulários | critério único (DP-14) |
| Semestre lido do nome do arquivo | semestre como chave (GH-R09) |
| Observação do aluno e da equipe na mesma célula | texto do aluno em `sol_textos_restritos`, nota da equipe em `sol_notas` (HAB-R07) |

## 6. Pendências herdadas do legado

Decisões que o legado já tinha registrado como pendentes e que tocam o modelo. As demais (texto de e-mail, aparência) não afetam o banco.

| Pendência no legado | Fonte | Na proposta |
|---|---|---|
| Perfis do gerenciador de habilitações (decisão 1) | `docs/sistemas/abertura-habilitacoes/VERSOES_E_DECISOES.md` | perfis LEITOR e ADMINISTRADOR por linha em `ace_perfis`; outros perfis entram sem mudar tabela |
| Reabrir limpa a data? Concluir de novo troca a data? (decisões 3 e 4) | idem | DP-15 |
| Migração e gatilho do Registro ID (decisão 5) | idem | o ID nasce no envio (HAB-R09); a migração gera ID para linhas antigas, com linhagem |
| Unificar o critério de pendência (decisão 6) | idem | DP-14 |
| Critérios de relatório (decisão 9) | idem | consultas sobre `hab_pedido_habilitacoes`, sem contar texto (o relatório antigo soma mais do que o total) |
| Base legal e retenção (decisão 10) | idem | DP-11 |
| Títulos reais da aba "2021 - 2022" (decisão 11) | idem | L-03 |
| Proteger colunas (decisão 12) | idem | deixa de existir: ninguém edita o banco por fora da API |
| Reutilização de documentos de outra colação com escolha do aluno (PCG-DEC-002 e 003, PR 6 não feito) | `docs/sistemas/pedido-colacao-grau/DECISOES.md` | DOC-R03: documento reaproveitado é registro novo que aponta o anterior |
| Divulgação dos nomes dos docentes na grade pública (o legado pede confirmar com o responsável funcional) | `docs/sistemas/grade-horaria-visual/DADOS_E_SEGURANCA.md` | GH-R08 mantém o comportamento atual; a confirmação continua pendente |
| Etapa 2 da busca de Pessoas no servidor | `docs/sistemas/busca-alunos/` | já é o desenho da plataforma |
