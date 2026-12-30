# Pendências — GRADIP Plataforma

## Chamados — etapa 1A, rodadas 231 a 241 (29/12/2026)

- [x] Implementar cargos, configuração, inventário e alcance em observação no PR da branch `feat/chamados-1a-cargos-observacao`, com a [matriz de aceite](../docs/chamados/etapa-1a/MATRIZ_DE_ACEITE.md).
- [x] Corrigir os quatro achados da revisão independente, AUD-1A01-01 a 04, no mesmo PR, na [rodada 232](rodadas/2026-12-28-232-chamados-1a-correcoes.md).
- [x] Tirar a resposta direta do parecerista e abrir a etapa financeira do BUSP a todo o setor, por decisão do responsável, na [rodada 233](rodadas/2026-12-28-233-chamados-1a-decisoes-do-responsavel.md).
- [x] Corrigir os dois achados da segunda revisão, AUD-1A02-01 e 02, na [rodada 234](rodadas/2026-12-28-234-chamados-1a-cobertura-e-painel.md).
- [x] Corrigir a cobertura entre nomeações seguidas (variante de AUD-1A02-01) e o instante da troca em curso, na [rodada 235](rodadas/2026-12-28-235-chamados-1a-nomeacoes-e-troca-em-curso.md).
- [x] Corrigir AUD-1A04-01, a substituta que recebia a chefia fora do período confirmado, com as variações encontradas, na [rodada 236](rodadas/2026-12-29-236-chamados-1a-confirmacao-da-substituicao.md).
- [x] Nas janelas **Mudar** o afastamento e **Mudar** a substituição, mostrar o início gravado no campo travado depois da recusa (visto na rodada 235). Corrigido na rodada 236, também nas janelas da chefia e do parecerista em Cargos.
- [x] Preservar os comandos do mestre em substituição na tela Serviços e destinos na [rodada 237](rodadas/2026-12-29-237-chamados-1a-mestre-em-substituicao.md).
- [x] Revisão da rodada 237. CHAMADOS-AUD-1A05 APTO em `2917d11`, CAR-R04 encerrada tecnicamente.
- [x] Implementar as correções de AUD-1A05-01 e 02 na [rodada 239](rodadas/2026-12-29-239-chamados-1a-nomeacao.md).
- [x] Revisão da rodada 239 de nomeação concluída. CHAMADOS-AUD-1A06 APTO, AUD-1A05-01 e 02 encerrados, CI e VL aprovadas no candidato. Aceite e integração pelo responsável.
- [x] PR #154 publicado às 22h49 em 29/12, com a migration 0081. Ver [rodada 241](rodadas/2026-12-29-241-fechamento-1a.md). `CHAMADOS_1A` ligada em observação às 23h06 pelo responsável. Ver [rodada 242](rodadas/2026-12-29-242-frente-b-aviso-busp.md).
- [x] Frente D (#156) publicada. D-59 a D-69 e PES-R10 registradas em [Decisões](DECISOES.md).
- [x] [Mandato da 1B](../docs/chamados/PROPOSTA_MANDATO_1B.md) avaliado e autorizado em 29/12, só para programar em rascunho.
- [ ] Uma semana real em observação, em janela autorizada, pelo [roteiro](../docs/chamados/etapa-1a/OBSERVACAO.md). A chave está ligada, mas nenhum dia foi contado. Começa quando houver atendimento de verdade, depois do recesso.
- [x] Setor da etapa financeira da 2ª via do BUSP definido, com "Qualquer pessoa do setor", e chefias em exercício no Serviço de Graduação e no Apoio Financeiro (29/12).
- [ ] Decidir a permissão da 2ª via do BUSP e do Painel Financeiro dada ao setor: as pessoas veem o menu e recebem `PERFIL_SEM_OPERACAO`. É anterior à 1A e não foi mudada. Enquanto não for corrigida, cada pessoa do apoio financeiro precisa da permissão pessoal. Correção em PR próprio, porque muda acesso em produção.
- [ ] Rodada de ajustes de tela, depois de fechadas as revisões: cartão do pedido menos esticado, na lista e ao arrastar, e o brilho com relevo da rodada 198 em todo cartão clicável. Pedido do responsável em 28/12. A Central com cartões é da 1B.
- [ ] **Ajustes de tela · AUD-1A06-01 (baixa)**. Em `src/modules/servicos-destinos.js`, se a conta perde o papel de mestre com Indicar aberto, explicar a perda de permissão sem afirmar que mudou a chefia. Provar as duas mensagens separadamente. A recusa já impede a gravação.
- [ ] Quando os externos entrarem, desenhar o prazo por quem pede: pessoa externa poderá ter prazo maior.

## Chamados — etapa 1B, rodada 243 (30/12/2026)

- [x] Implementar as cinco partes em rascunho, com a [matriz de aceite](../docs/chamados/etapa-1b/MATRIZ_DE_ACEITE.md). Inclui G-19 com a transferência real, o vínculo duplo, a criação de processo de diploma e as duas pessoas na fila aberta ao setor.
- [ ] Auditoria independente da etapa inteira.
- [ ] Avaliar a diferença do K-08: serviço que troca de setor mantém o pedido só com quem também atende no setor novo.
- [ ] Testar o lote de 100 num D1 real (AT-09). Precisa de autorização para um banco remoto.
- [ ] Pedir a dois servidores que usem a fila sem explicação (AT-21, U-08), depois do recesso, e medir num computador do Serviço (U-07).
- [ ] Conferir a fila com um leitor de tela de verdade (U-05).
- [ ] Publicar com as filas desligadas, copiar o banco, conferir a contagem e ligar, pelo [roteiro](../docs/chamados/etapa-1b/ATIVACAO.md). Uma autorização para cada passo.
- [ ] Na etapa 2, junto com a primeira tabela de chamados: a trava que impede desligar as filas com chamado aberto (AT-24) e a operação de reenviar aviso.

## Chamados — Frente A, integrada em 27/12/2026

- [x] Receber revisão documental e maquete corrigida; verificar integridade, matriz e logs de testes.
- [x] PR #152 integrado e arquitetura ratificada pelo responsável com as [ressalvas do Dot](../docs/chamados/rev-02/PARECER_DOT.md).
- [x] Implementar o [mandato da Frente A](../docs/chamados/rev-02/MANDATO_GPT_FRENTE_A.md) na [rodada 229](rodadas/2026-12-27-229-frente-a-adaptador.md) e corrigir AUD-A01-01 e 04 na [rodada 230](rodadas/2026-12-27-230-frente-a-correcoes.md).
- [x] Aceite do responsável e integração do PR #153 (`6f1fe83`). Em 29/12, publicação parcial, apenas o Worker.
- [ ] Apps Script da Frente A ainda não atualizado. Autorização específica para homologar e ensaiar a volta no Workspace. Ordem protegida de publicação Worker → Apps Script.
- [ ] AUD-A01-02 acompanha o alerta da etapa 1B. Até lá, consultar o registro de execuções. AUD-A01-03 requer medir espera por pasta e consumo de tentativas na homologação. Sem ajuste preventivo.
- [ ] Frente B: implementada na [rodada 242](rodadas/2026-12-29-242-frente-b-aviso-busp.md), integrada em 30/12 (#158). Faltam a publicação pelo responsável e a Contabilidade confirmar que abre a ficha no Painel BUSP. Frente C depois da A em produção; noreply não é dependência da etapa 2.
- [ ] 1B somente com a semana de observação da 1A concluída, chefias em exercício, testes de alcance/lotes e uma semana sem pedido perdido. Etapa 2 após 1B + A em produção. Não ativar chaves sem gate.
- [ ] 2B pareceristas cadastrados; 3 documentos; 4 D-56; 5 D-22 e conferência de identidade; 6 cota Workspace e duas semanas sem incidente; 7 D-09; Hermes fora do mandato. [Cronograma](../docs/chamados/rev-02/CHAMADOS-AUD-01_CRONOGRAMA_DEFINITIVO.md).
- [ ] Não divulgar o link de chamados públicos no site institucional até existir rota homologada/publicada.

## Portal do aluno em janeiro de 2027 — rodada 226 (24/12/2026)

- [ ] Programar o período de cada formulário em Formulários e períodos (com o responsável, depois de fechar o calendário com a CG). Sem período, o formulário aparece como indisponível. O site promete trancamento total o ano todo: regime Contínuo.
- [ ] Publicar a grade 2027/1 para os alunos.
- [ ] No cartão do formulário fora do período, ligar à página de regras do site novo, quando o site tiver endereços.

## Próximos pacotes — ordem vigente de 04/12/2026

- [ ] **B10 primeiro:** Estrutura Curricular e dados de preparação da grade, com contratos do legado e funcionamento completo no app. Não incluir as áreas/permissões/etapas de B11.
- [ ] **B8 depois de B10:** BUSP, com fontes/regras levantadas e formulário/configurações/gerenciador juntos.
- [ ] **B9 depois de B8:** Intercâmbio, inclusão e exclusão com seus contratos e atendimento completos.
- [ ] **B11 adiado para depois de B8/B9:** aguardar especificação do responsável para áreas próprias de secretarias e docentes, permissões e fluxo especial da grade. Drive setorial permanece nesse pacote.

[Decisão e limites](rodadas/2026-12-04-172-ordem-b10-b8-b9.md).

## Paridade funcional e acervo — rodada 171 (04/12/2026)

- [x] Registrar a premissa obrigatória de preservar regras, contratos e funcionalidades do legado, com correspondência de fontes e evidências por entrega. [Orientação](../docs/portal/PREMISSA_DE_PARIDADE_COM_LEGADO.md).
- [ ] Aplicar e registrar essa correspondência nos próximos pacotes e correções; não foi declarada auditoria completa de paridade dos módulos existentes.
- [ ] Conferência do responsável da rota da Colação no ambiente publicado após `2a45207`: ele informou estar fazendo deploy e iria testar; resultado ainda não informado.
- [ ] Futuramente, definir a transferência das fontes e documentação antigas como acervo histórico sem execução na plataforma. Intenção registrada, trabalho não iniciado; migração de dados operacionais é assunto distinto.

## B7 — homologação e formulário completo — rodadas 165–170

- [x] Formulário de Colação, versões e anexos conectados ao atendimento da equipe.
- [x] Fila humana de identificação, quatro etapas, parser/motor reaproveitados, confirmação humana e emissão/avisos em fila.
- [x] Recuperação de transferência/resposta perdida e falha de encaminhamento testadas localmente.
- [x] Revisão independente de `fa74994`: apto para integração local com ressalvas não bloqueantes; abertura real ainda pendente. [Parecer do Grok](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5d819f0cfc626393cec78794639e12497873aec9/docs/auditorias/b7-pr73-20261203/PARECER.md).
- [x] Correções locais de B7-AUD-001 a 005 e revalidação dos testes independentes, sem aceitar formalmente os defeitos. [Relatório](../docs/correcoes/b7-pr73-20261203/RELATORIO.md).
- [x] Rechecagem independente de `7c19378`: APTO em `47f470a`; nenhum achado novo reproduzido pelo revisor.
- [x] Publicação de `7c19378` para avaliação prévia informada pelo responsável: dois portais e 31 migrations, três novas, sem reimportação, FK zero. Atualização do Apps Script informada; execução concluída sem tarefas na captura.
- [x] Reproduzir e corrigir bloqueio do calendário COL descoberto na avaliação: lista da consulta e lista da escrita divergiam. Testes anteriores preparavam diretamente o recebimento e não cobriam esse primeiro passo.
- [x] Unificar prazo e semestre da Colação na configuração do app e ajustar escolhas do aluno aos moldes do legado; ano calculado no servidor, sem duplicar o editor em Diplomas. [Relatório da rodada 168](../docs/correcoes/b7-formulario-legado-20261203/RELATORIO.md).
- [x] Jornada local sem configuração inicial, da tela de recebimento até as quatro etapas e acompanhamento; confirmação após resposta perdida, escolhas exclusivas e desativação/reabertura.
- [x] Corrigir os campos do aluno: somente RG/CIN e certidão; históricos enviados/analisados pela equipe. Descrição da divergência e e-mail de acesso em leitura conferidos com o legado. [Rodada 169](rodadas/2026-12-03-169-b7-campos-aluno.md).
- [x] Corrigir notificação e selo COL em Diplomas, entrada filtrável dos pedidos sem processo, detalhe/conferência no gerenciador, correspondência das linhas/páginas e bloqueio de interação durante consultas. [Rodada 170](rodadas/2026-12-04-170-b7-gerenciador.md).
- [ ] Publicar o novo head e repetir a configuração única de prazo/semestre e o envio de ensaio pela interface. Nenhuma alteração adicional de Apps Script, migrations ou dependências desta correção.
- [ ] Aceite do PR #73 antes da integração (D-015); parecer independente de `7c19378` não é aprovação automática do código posterior.
- [ ] Confirmar versão do Web App existente e escopo Docs na homologação real, preservando o acionador atual.
- [ ] Conferir modelos, signatário, concordância, cerimônia por colação, conjuntos curriculares ativos e ensaio com recursos Google reais autorizados.
- [ ] Programar a janela e liberar novos pedidos reais de Colação somente após a conferência operacional. Os registros de ensaio continuam ensaio.
- [ ] Migração dos processos e documentos antigos das planilhas: rodada própria, com plano, validação e preservação; não foi executada nesta implementação.

[Contrato](../docs/formularios/COLACAO_DIPLOMAS.md) · [Evidências originais](../docs/formularios/validacao-b7/RELATORIO.md) · [Correções e revalidação](../docs/correcoes/b7-pr73-20261203/RELATORIO.md).

## Google Drive por setor — futuro B11

- [x] Registrar a necessidade informada pelo responsável: opção de conectar/configurar o Drive de cada setor na área das secretarias.
- [ ] Definir o mecanismo de conexão e os responsáveis autorizados por unidade; proposta inicial de pasta/Drive compartilhado ao adaptador institucional.
- [ ] Implementar configuração e validação do destino, isolamento entre setores e preservação das referências dos arquivos anteriores, junto com a área das secretarias. [Roadmap](../docs/portal/ROADMAP.md#google-drive-por-setor--área-das-secretarias).

## Correções prioritárias — rodada 164

- [x] Implementação local de S-01 (destinatários do TRT) e SEG-007 (paginação de pastas), com regressões.
- [x] Auditoria independente do Grok aprovada em `903b2bb`; PR #72 integrado no merge `3c69a14`.
- [x] Publicação dos dois Workers confirmada pelo JSON do operador e atualização da versão do Web App confirmada pelo responsável. [Registro](../docs/correcoes/seguranca-envios-pastas-20261202/PUBLICACAO_INFORMADA.md).
- [ ] Demais achados: manter para a consolidação final conforme prioridade acordada; esta rodada não implementa os crons nem encerra toda a auditoria.

## Anexos (antes do B7)

- [x] Regras de armazenamento decididas (01/12/2026): DOC-R05 a DOC-R08 em `docs/banco/REGRAS_DE_NEGOCIO.md`.
- [x] DOC-R09 confirmada pelo responsável (01/12/2026, 22h08).
- [x] Conexão com o Drive (rodada 162): PR #68 no main; adaptador, Web App e `-AtualizarPortais` (0059) feitos pelo responsável em 01/12/2026; primeiro PDF real gravado na pasta do aluno.
- [x] Anexos dos formulários (rodada 163, DOC-R11) incorporados ao main e publicação informada em `3c69a14`, com 28 migrations conferidas (até 0060). Uso nos campos do B7 implementado na candidata da rodada 165; integração/publicação ainda pendentes.
- [x] B7 candidato: preparação e transferência pelos componentes de anexos existentes, com tipos/campos por habilitação e leitura privada da equipe, sem apagar o histórico.

## Regras curriculares e contagem de créditos — rodada 161

- [ ] Revisar e fazer o merge do PR do B6.
- [ ] PC de casa: `-AtualizarPortais` (0058), `-Regras <REGRAS_CURRICULARES.xlsx> -Plano`, conferência do plano, carga sem `-Plano` e publicação.
- [ ] Conferir com a equipe os conjuntos carregados e ativar os que entraram como rascunho.
- [x] B7 candidato: análise do histórico com os conjuntos ATIVOS e confirmação humana; calibração/conferência dos conjuntos reais permanece operacional.

## Trancamento parcial — rodada 160

- [x] Revisar e fazer o merge do PR do B5.
- [x] PC de casa: `-AtualizarPortais` (0056 e 0057), carga das disciplinas (`-Disciplinas <xlsx> -Plano`, depois sem `-Plano`) e publicação única (feito em 01/12/2026: 217 disciplinas, 399 ofertas, 236 requisitos).
- [ ] Programar a janela do Trancamento parcial em Formulários e períodos.
- [x] `TRP_LIBERADO=1` entra pela publicação (rodada 225).
- [x] Importador do histórico da planilha TRANCAMENTO_PARCIAL_MATRICULA (`-HistoricoTrp`, com plano): rodada 180.
- [ ] PC de casa: `-HistoricoTrp <csv> -Plano`, conferir as divergências e rodar sem `-Plano`.

## Exclusão de disciplinas — rodada 159

- [ ] Revisar e fazer o merge do PR do B4.
- [x] Textos do formulário e do e-mail de resultado aprovados (01/12/2026); recibo sem promessa de e-mail de confirmação.
- [ ] PC de casa: `-AtualizarPortais` (0056) e publicação única.
- [ ] Programar a janela de Exclusão (retificação de matrícula) em Formulários e períodos.
- [x] `EXC_LIBERADO=1` entra pela publicação (rodada 225).
- [x] Importador do histórico da planilha de respostas (`-HistoricoExc`, com plano): rodada 180.
- [ ] PC de casa: `-HistoricoExc <csv> -Plano`, conferir as divergências e rodar sem `-Plano`.
- [ ] Depois de todos os formulários (incluindo grade horária): sistema de chamados, aberto também a usuários externos (dito em 01/12/2026). Entra como o tipo "Outros" da página Pedidos, com fila, ticket e prazo (24/12/2026). Documentação consolidada em [docs/chamados](../docs/chamados/README.md); ver o ponto de retomada de 27/12 no início deste arquivo.

## Consolidação no main — rodada 154

- [x] Branch de consolidação da linha principal (#13 … #53) e varredura de segredos e dados reais.
- [x] Prova 9 do `p3_gmail_0046` sem depender do histórico do git.
- [x] Índice com o destino proposto para os 25 PRs fora da linha.
- [ ] Merge do PR de consolidação no `main` (merge commit), pelo responsável.
- [ ] Fechar os degraus #13, #19–#22, #27 e #37–#53 com comentário apontando a consolidação.
- [ ] Decidir os grupos 1 e 2 do índice; grupo 3 (P3) quando a homologação P3 for encerrada.
- [ ] B1: Trancamento Total completo, em PR direto para o `main`.

## Auditoria do pacote 144–151 e correções — rodada 153

- [x] Auditoria independente do Claude do pacote publicado `057eb8a` ([parecer](../docs/auditorias/claude-pacote-144-151-20261130/PARECER.md)): aprovado.
- [x] A1: preservar o login alternativo quando só o e-mail USP muda.
- [x] Meus pedidos, histórico e aviso de pendente do TT por pessoa (todas as contas de login dela).
- [x] A2 decidido pelo responsável: e-mails da base confiáveis; login alternativo segue automático.
- [ ] Revisão do PR, publicação com `-AtualizarPortais` (sem reimportar) e conferência no PC autenticado.
- [ ] A3 (baixa): ao migrar serviços sazonais, impedir que a janela com pedidos deixe de conter a data deles (por exemplo, permitir só prorrogar o encerramento).
- [ ] Alinhar `SOL.RECIBO.REENVIAR` e `propriosDaConta` à regra por pessoa quando o módulo SOL entrar no portal.

## Migração funcional por pares — rodada 152

- [x] Mapear regras/dependências do legado 01f944dd e estado do portal 9a614428; documentar cronograma e lacunas.
- [x] Registrar a diretriz do responsável: formulário e gerenciador são uma entrega operacional conjunta.
- [ ] Executar o primeiro pacote combinado de revisão/fecho TRT (B0+B1) após encaminhamento de implementação; não remover o ensaio ou ativar e-mails por inferência do plano.
- [ ] Levantar em lista única os gerenciadores EXC/TRP e os processos/formulários BUSP/Intercâmbio, em paralelo ao calendário dos pares conhecidos.
- [ ] Seguir B2–B12 conforme [cronograma](../docs/portal/CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md), revisando o esforço depois de TRT/HAB.
- [ ] Conferir/migrar pendentes e histórico por serviço, com uma fonte de escrita e sem nova carga geral de Pessoas.

O registro de publicação de 151 e a auditoria do pacote continuam abaixo; este plano não representa nova homologação nem implantação.


## Formulários e períodos — rodada 151

- [x] Primeiro bloco do plano 150: API agregada, menu/editor, matriz, situação no aluno e integração TRT.
- [x] Migration aditiva 0050 sem concessões; atualização explícita com backup adicional e comparação de preservação.
- [x] Preservar People real, calendário existente, histórico e ensaio exclusivo da identidade mestre original.
- [x] Publicação da revisão 057eb8a3 nos dois portais informada pelo responsável: 0050 aplicada, total 18 migrations e FK zero; importação não repetida.
- [x] JSON final recebido e funcionamento das configurações confirmado pelo responsável, com captura de TRT contínuo habilitado. Ver [resultado informado](../docs/portal/FORMULARIOS_E_PERIODOS_PUBLICACAO_INFORMADA_20261129.json). Registro não equivale a nova leitura remota independente.
- [x] Auditoria independente pelo Claude após a conferência funcional (rodada 153).
- [ ] Migrar os formulários seguintes com calendários próprios; não declarar que o D1 já controla os Apps Scripts que leem PERIODOS.

Este bloco substitui os comandos antigos pendentes para uma atualização acumulada; os registros das rodadas anteriores abaixo são históricos.


## Fila de trancamento — rodada 148 e pacote acumulado

- [x] Busca automática no D1, combinada com situação e período inclusivo de recebimento em Brasília.
- [x] Histórico de recebimento/conclusão/reabertura com data e responsável, sem notas internas no histórico.
- [x] Preservar filtros/página ao abrir e voltar; atualizar fila e histórico depois do atendimento, com ajuste da última página.
- [x] Preservar o cadastro real, matriz e ensaio exclusivo do mestre; sem migration, importação ou concessão nova.
- [x] Publicar a revisão acumulada (rodadas 144–148): incluída na publicação acumulada de `057eb8a` (rodada 151).
- [ ] Conferir login, seções, Pessoas, acompanhamento e fila/histórico do ensaio nos dois portais publicados.
- [ ] Depois da conferência funcional, encaminhar o pacote ao Claude para auditoria independente.


## Acompanhamento e atendimento — rodada 147

- [x] Meus pedidos com lista paginada, filtro, detalhe, histórico público e impressão do comprovante da própria conta.
- [x] Resumo da equipe com contagens reais e atalhos para a fila filtrada, condicionado ao acesso ao gerenciador.
- [x] Preservar o ensaio de envio exclusivo da identidade mestre, o cadastro real e a matriz de acessos.
- [x] Reutilizar operações do catálogo; sem nova migration, perfil ou concessão.
- [ ] Publicar a nova revisão acumulada no PC autenticado com um único `-AtualizarPortais`, sem repetir a importação.
- [ ] Conferir login, categorias, conferência de Pessoas e acompanhamento/atendimento nos portais publicados.
- [ ] Depois da conferência funcional, encaminhar o pacote ao Claude para auditoria.


## Conferência de Pessoas — rodada 146 e estado consolidado

- [x] Importação real concluída, conforme JSON do responsável: 624 pessoas, 625 vínculos e 17 migrations; preservar cadastros e permissões posteriores.
- [x] Publicação/funcionamento da busca e das etiquetas confirmados pelo responsável. Não há nova prova remota independente nesta rodada.
- [x] Conferência sob demanda, contagens autorizadas, filtros combinados e retorno da ficha com atualização.
- [x] Separar informações opcionais e manter confirmação de contas restrita à administração.
- [x] Alinhar README e guias de Pessoas/Conta/TRT ao estado real, identificando registros antigos como históricos.
- [ ] Publicar a nova revisão acumulada (login, seções do aluno e conferência) com `-AtualizarPortais`, no PC autenticado, sem repetir a importação.
- [ ] Conferir funcionamento nos portais publicados; depois encaminhar ao Claude para auditoria, conforme pedido do responsável.
- [x] Próximos blocos da rodada 146: acompanhamento e resumo implementados na rodada 147; ainda aguardam publicação conjunta.

As listas abaixo preservam o histórico de cada rodada. O estado consolidado acima e ATUAL.md prevalecem sobre pendências operacionais antigas já superadas por execução relatada.


## Pacote combinado de login e seções — rodada 145

- [x] Autorização para antecipar o segundo pedido e juntar os dois em um deploy/conferência, enquanto o responsável está no ROG Ally.
- [x] Cinco seções do aluno, busca global, retorno à seção, links antigos e menu móvel.
- [x] BUSP, intercâmbio e contagem como prévias informativas; Atendimento em preparação, Grade direta e Ajuda preservada.
- [ ] Publicar a revisão combinada nos dois portais com `-AtualizarPortais` e conferir login, e-mail alternativo e categorias em uma rodada.

O bloqueio visual da rodada 144 foi substituído por esta autorização expressa. A rodada 144 ainda não foi publicada isoladamente.

## Login e próximo pedido visual — rodada 144

- [x] Botão Google no próprio menu da conta e visual compartilhado em claro/escuro, com espaçamento.
- [x] Implementar acesso pelo e-mail alternativo Google atual, autorizado explicitamente pelo responsável; preservar confirmação e matriz de acesso.
- [ ] Publicar a revisão fixada nos dois portais com `-AtualizarPortais` e conferir o login/visual pelo responsável.
- [x] Na rodada 145, o responsável autorizou antecipar a reformulação por seções e juntar a publicação/conferência dos dois pedidos. Grade e Ajuda preservadas; serviços adicionais como prévias.

## Etiquetas de vínculo — rodada 143

- [x] Centralizar Aluno azul, Servidor amarelo e Docente verde nos temas claro/escuro.
- [x] Reutilizar a etiqueta nas identificações de pessoas e nos dois portais; preservar vínculos simultâneos.
- [x] Conferir busca/cadastro, conta, cores, contraste e acesso no Chromium/D1 local.
- [ ] Publicar a revisão fixada com `-AtualizarPortais` no PC autenticado e confirmar o JSON final. A carga real está concluída; não repetir a importação.

## Extensão Chrome de apoio aos servidores — roadmap futuro (28/11/2026)

Visão solicitada pelo responsável: uma ponte entre o Júpiter aberto pelo servidor e o portal GRADIP. [Roadmap e escopo](../docs/portal/ROADMAP.md#extensão-chrome--ponte-júpiter--gradip).

- [x] Registrar a extensão no roadmap: importar informações para o portal e preencher campos no Júpiter, com decisão e cliques de confirmação sempre humanos.
- [ ] Definir o primeiro recorte de importação assistida da ficha de aluno para Pessoas, incluindo atualização/conflitos e dados ausentes.
- [ ] Evoluir para leitura e preenchimento assistido de estrutura curricular.
- [ ] Acrescentar outras ferramentas para servidores conforme os fluxos forem definidos.

Etapa de planejamento; nenhuma extensão implementada ou acesso ao Júpiter iniciado por este registro.

## Sidebar e conta — rodada 139 (registro histórico)

Publicação posteriormente informada e aprovada pelo responsável; a linha histórica de publicação não é uma pendência operacional nova.

- [x] Manter sidebar nos dois portais e eliminar a preferência global por abas.
- [x] Preservar as abas internas; verificar clique e teclado de Diplomas.
- [x] Centralizar identificação/acessos somente para leitura, aparência e saída no cabeçalho.
- [x] Proteger a leitura da conta pelo cookie, sem alvo fornecido pelo navegador; limpar dados na saída/troca.
- [x] Verificar D1 local, Chromium, acessibilidade e regressão de Pessoas/Trancamento; ver resumo da rodada.
- [ ] Publicar a revisão fixada pelo bootstrap no PC autenticado e conferir os dois links beta.
- [ ] Projetar notificações com eventos e contagens reais em etapa futura.

## Pessoas — rodada 138 (registro histórico)

As tarefas operacionais abaixo eram pendentes naquela rodada. A importação/publicação reais foram concluídas na rodada 141, conforme relato registrado; o estado vigente está no início deste documento.

- [x] Conectar pesquisa e fichas ao banco, com gravação atômica e versão.
- [x] Completar cargo, setor, contatos atuais, ingresso e referência Drive.
- [x] Implementar configuração individual por módulo/setor, confirmação de identidade e proteção do administrador mestre.
- [x] Automatizar cenários de cadastro/edição, negações, concorrência e recuperação de resposta; manter TRT em regressão.
- [ ] Publicar pelo bootstrap fixado no PC já autenticado e conferir a ficha da administração com Google real.
- [ ] Ensaiar no computador da apresentação, nos mesmos URLs beta.
- [ ] Preparar migração da planilha real: mapeamento, deduplicação, ensaio e reversão. Naquela rodada, a instância ainda era de teste; a conversão real posterior está registrada na rodada 141.
- [ ] Implementar os fluxos futuros de grade/departamento/docente, aproveitamento e financeiro; configuração de acesso não os encerra.

## Trancamento total — pedido em destaque (28/11/2026)

Rodada 137: o responsável confirmou o funcionamento do formulário autenticado e pediu uma apresentação mais clara do requerimento. A tela passa a destacar trancamento total, abrangência e semestre vigente. A identificação pré-carregada fica em resumo; campos de correção ficam recolhidos, abrindo automaticamente quando faltam dados ou há erros. Justificativa, confirmação e botão citam explicitamente o trancamento.

**Verificação:** 29/29 testes locais, incluindo as duas jornadas Chromium, perda de resposta/idempotência, troca de conta e acessibilidade sem violações nos oito recortes de aluno/equipe, 320/1280 px e claro/escuro. Quatro builds Vite aprovados e revisão visual desktop/mobile. Nenhuma mudança no backend, cadastro, declaração aceita ou regras do requerimento. A revisão de interface ainda precisa ser publicada no PC já autenticado; os registros do piloto devem ser reaproveitados. Ver [rodada 137](rodadas/2026-11-28-137-clareza-formulario-trancamento.md).

## Piloto — publicação pelo responsável com login padrão (28/11/2026)

**Rodada 136, encaminhamento vigente.** O responsável já está autenticado no Wrangler como a conta institucional, no PC de casa. A indicação anterior de `--profile` em `login` e `whoami` estava errada. O pacote foi corrigido para usar `default` por ambiente, conferir conta/UUID e preparar a configuração privada neste PC sem depender das pastas do trabalho. Não é necessário Grok para operar o piloto.

Gate atual **28/28 PASS**, incluindo Chromium/D1 local e recusas de conta/perfil/preparo. O bootstrap faz o gate, quatro builds e dois dry-runs antes da publicação e pode guiar o primeiro login Google/confirmar o vínculo nominal de teste. Cliente Web é reaproveitado por metadados públicos; se oculto, pede o ID público existente, sem ler segredos.

O deploy genérico informado pelo responsável republicou os assets antigos do aluno; o próximo deploy deve usar o bootstrap fixado, que preserva essa versão e atualiza os dois portais. Publicação deste pacote e ensaio real ainda pendentes. Ver [rodada 136](rodadas/2026-11-28-136-publicacao-login-padrao.md) e [roteiro operacional](../laboratorio/trt-demo/README.md).

## Congregação — Google real e cadastro acadêmico de teste (28/11/2026)

**Encaminhamento vigente, substitui o acesso por código/personas descrito abaixo.** O responsável confirmou sua conta institucional de teste e a mesma conta para os dois portais. A home permanece pública; o formulário de trancamento total pede Google e carrega nome, número USP fictício, e-mail e ingresso do cadastro no D1 exclusivo do piloto. Outros formulários permanecem prévias.

A identidade não é semeada: o primeiro login Google validado pelo núcleo cria o sujeito verdadeiro e vínculo AUTOMATICA. O operador confirma explicitamente essa única identidade de teste antes do uso do gerenciador. Não há elevação automática de perfil na rota de login. A preparação fica registrada na tabela técnica do piloto, sem fabricar evento de auditoria do produto.

PR #38 permanece empilhado sobre #37, sem merge. Alvos: os dois Workers beta existentes e `gradip-demo-congregacao-20261130`; nenhuma alteração no banco/Worker do B5. Janela termina em 02/12 às 00h BRT, com prévias públicas preservadas. Classificação N3-C2 localizada em acesso/vínculo/escrita e N2-C2 na interface.

**Gate local concluído na rodada 135:** 24/24 testes passaram, incluindo Chromium e D1 local real com JWKS fictício; quatro builds, dois dry-runs e 14 conferências Node de sintaxe também passaram. Foi corrigida apenas uma espera do teste de navegador. A conferência Windows e o ensaio Google real ainda cabem ao operador. O link ao vivo foi inspecionado sem login e ainda exibia a prévia antiga com “Simular envio”; não é evidência de bypass de autenticação. O bootstrap mantém seu gate antes da publicação. Ver [rodada 135](rodadas/2026-11-28-135-gate-google-e-versao-publicada.md).

Próximo passo: executar o [encaminhamento único do Grok](../laboratorio/trt-demo/README.md), verificar a jornada e sair dos dois portais. Depois ensaiar no outro computador que será usado na Congregação. Conta/config/IDs privados fora do Git. Ver [rodada 134](rodadas/2026-11-28-134-google-real-piloto.md).

## Congregação — usar os dois URLs beta existentes (28/11/2026)

O responsável determinou operar o formulário e o gerenciador ao vivo nos links já publicados: `gradip-plataforma-beta.gradip-usp.workers.dev` e `gradip-servidores-beta.gradip-usp.workers.dev`, com dados fictícios e indicação BETA. O portal será o encerramento da apresentação, depois dos Apps Scripts. O encaminhamento de criação de novos URLs da rodada 132 está substituído.

Publicador do PR #38 retargetado somente aos dois Workers beta, com preservação das versões anteriores, D1 fictício separado, código do piloto e smoke completo. Demais módulos continuam prévias públicas. Após 02/12 às 00h BRT, os URLs continuam acessíveis no build visual de reserva. Nenhuma mudança no B5 ou em dados institucionais. Ver [rodada 133](rodadas/2026-11-28-133-piloto-nos-links-beta.md) e [operação do Grok](../laboratorio/trt-demo/README.md). Publicação e smoke remotos ainda aguardam o PC autorizado; não declarar os links atualizados antes da conferência.

## Congregação de 30/11 — demonstração isolada (28/11/2026)

O responsável precisa apresentar, em 15 minutos e em outro computador, o formulário de trancamento total e o gerenciador funcionando juntos. Preparado laboratório exclusivo sobre o PR #37: duas personas fictícias, frontend e núcleo de pedidos reais, D1 separado, dois hosts para cookies independentes, acesso demonstrativo identificado e protegido por senha, sem efeito no Google ou no B5. Recursos novos com nomes fixos; expiração em 02/12 às 00h BRT. Perfil N2-C2 deste demonstrador, reutilizando os controles do produto.

[Operação para o Grok](../laboratorio/trt-demo/README.md) e [roteiro dos 15 minutos](../apresentação/ROTEIRO_30NOV_PILOTO.md). Publicador e smoke preparados; publicação remota e ensaio no computador de apresentação ainda dependem da execução no PC autorizado. Não declarar URLs online antes de confirmar o resultado. Não incorporar o verificador fictício ao produto. O saldo P3 permanece inalterado.

## P4 do banco — piloto de trancamento total conectado (28/11/2026)

A pedido do responsável, a jornada de trancamento total foi implementada em branch própria sobre o produto do PR #27 (`68e120ea`), sem integrar os PRs anteriores ou publicar. Perfil localizado: N2-C2 na interface; N3-C2 na sessão, justificativa restrita e escrita. A D-039 já escolhia este piloto; o responsável agora autorizou sua implementação. Não reabrir a P4 visual anterior.

Entrega: login Google pelo núcleo existente, dados do aluno, confirmação de pedido pendente, envio atômico/idempotente, comprovante e consulta própria; consulta/conclusão/reabertura pela equipe com autorização/versão/auditoria. Migration nova 0047, gerada; as 14 anteriores permanecem byte a byte. TRT continua desligado por padrão no Worker e o build requer configuração explícita.

Verificação local: banco 192/192; frontend 92/92; pacote agrupado TRT 15/15; Chromium com Worker/D1 locais, oito combinações tela/largura/tema sem violação axe detectada ou overflow; três builds Vite. Google e dados fictícios, nenhum e-mail enviado. São autochecagens locais, não prova Google remota ou parecer independente.

Próximo: revisão independente do PR e, depois do fecho B5, smoke agrupado/ativação em homologação no alvo autorizado. Preservar runtime B5, teto de e-mails e o saldo oficial de 25 critérios abertos do parecer de 28/11 (20 H + 5 E); nenhum foi encerrado por este incremento. Sem merge, migration remota ou deploy nesta rodada.

[Guia funcional e ativação](../docs/formularios/TRANCAMENTO_TOTAL.md) · [Rodada 131](rodadas/2026-11-28-131-p4-trancamento-total-piloto.md) · [Validação](../docs/formularios/trancamento-total-validacao/RESUMO.json).

## Histórico anterior ao piloto de formulário

## Banco — entrega local do P3 (17/11/2026, atualizada em 22/11/2026, mandato 13)

- [x] Claude entregar o P3 local conforme o mandato 09 (rodada 055): PR rascunho da branch `claude/p3-acesso-adaptador` para `claude/p2-migrations-nucleo`, [rodada 056](rodadas/2026-11-17-056-banco-p3-local-mandato-09.md).
- [x] Revisão independente do PR do P3: [rodada 057](https://github.com/caiolunardi/GRADIP_Plataforma/blob/bd45ee1d41639d74de7f487d8e1697e40dbc225e/Contexto/rodadas/2026-11-17-057-banco-p3-auditoria-mandato-09.md), com quatro achados e três ressalvas.
- [x] Claude corrigir os achados P3-B-01 a P3-B-04 e responder P3-NB-01 a P3-NB-03 (mandato 10) no mesmo PR: [rodada 058](rodadas/2026-11-17-058-banco-p3-correcoes-mandato-10.md).
- [x] Reauditoria das correções do mandato 10: [rodada 059](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0ef2484ebb3c4db0498ddbb314630c4bbf90466e/Contexto/rodadas/2026-11-17-059-banco-p3-reauditoria-mandato-10.md), com P3-B-02 a B-04, NB-01 e NB-03 encerrados e dois resíduos (P3-B-01 e P3-NB-02) e a fixture I-3 no Windows (P3-NB-04).
- [x] Claude corrigir os resíduos e a fixture (mandato 11) no mesmo PR: [rodada 060](rodadas/2026-11-17-060-banco-p3-residuos-mandato-11.md).
- [x] Reauditoria do mandato 11: aceite técnico local em `2a904de` (rodada 061, na branch de auditoria). O preflight, as 13 migrations e o catálogo da homologação foram feitos pelo responsável (rodadas 063 a 068, branch de auditoria).
- [x] Claude implementar a rota das contas Gmail admitidas (D-048, mandato 12) no mesmo PR: [rodada 073](rodadas/2026-11-22-073-banco-p3-gmail-mandato-12.md), código testado em `803dc8b`, migration 0046.
- [x] Reauditoria independente do mandato 12: parecer favorável ao núcleo Gmail e à 0046, com P3-M12-B-01 (envio direto em `DOMAIN`) e as ressalvas N-01 a N-03 ([rodada 074](https://github.com/caiolunardi/GRADIP_Plataforma/blob/ceaa6f387696d2bc5bc5ba75c3ca5d6ee7105f49/Contexto/rodadas/2026-11-22-074-banco-p3-reauditoria-mandato-12.md), branch de auditoria).
- [x] Claude preparar o envio direto compatível com Gmail, corrigir o C13g, unificar o roteiro Google e responder à N-02 (mandato 13) no mesmo PR: [rodada 075](rodadas/2026-11-22-075-banco-p3-envio-gmail-mandato-13.md).
- [ ] Reauditoria independente do mandato 13, antes de qualquer novo comando remoto. O próximo comando remoto usa o SHA reauditado.
- [ ] Responsável terminar o Google de teste conforme `docs/banco/ensaios/P3_HOMOLOGACAO.md`, seção 1.1: do lado pessoal, Branding e cliente Web do login (G-1 a G-3, D-047); do lado institucional, o projeto Apps Script do adaptador (G-4, com o projeto automático a avaliar), a implantação do Web App para "Qualquer pessoa" (G-4a), pastas, planilha das âncoras e destino de e-mail (G-5 a G-10); uma terceira conta Gmail de teste para o envio (G-9). Provisionar os cinco segredos do Worker; nenhum segredo novo.
- [ ] Depois da reauditoria e da autorização (D-040): aplicar só a 0046 (passo 2), conferir o catálogo com 14 migrations, publicar o Worker, fazer a admissão inicial do responsável (passo 5), o `diagnosticoIdentidade` e o Web App (passos 7 e 8) e executar H-01 a H-56 (H-04a a H-04h no lugar do H-04) e E-1 a E-7. Se a política do Workspace não oferecer "Qualquer pessoa" no H-51, registrar e levar à DP-08 (a). Não publicar `2a904de` nem `5a21edc` para testar o envio por Gmail.
- [ ] Decisões abertas: os prazos de último uso (5 min), bilhete (10 min) e transferência (120 s) foram mantidos em 07/12/2026 (item abaixo); as escolhas do autor nos mandatos 12 e 13 (DECISOES.md, registros dos mandatos 12 e 13) dependem da reauditoria; o acesso do Web App ("Qualquer pessoa" com `ENVIO_DIRETO`) depende do H-51 e da política do Workspace.
- [x] Decidir os prazos de sessão (equipe 480 min, aluno 720 min, último uso 5 min), do bilhete (10 min) e da transferência do bilhete (120 s): **mantidos**, decisão do responsável em 07/12/2026 ([rodada 177](rodadas/2026-12-07-177-auditoria-seguranca-banco-final.md)).
- [x] HMAC no adaptador: **não adotar**, decisão do responsável em 07/12/2026; o E-6 fica encerrado como não acionado ([rodada 177](rodadas/2026-12-07-177-auditoria-seguranca-banco-final.md)).
- [x] Saldo dos 25 critérios da P3 reavaliado contra a produção: 9 encerrados por decisão do responsável em 07/12/2026 (H-04h, H-05, H-12, H-30, H-04a, H-04f, H-04g, H-48, H-49) ([critérios](../docs/auditorias/seguranca-banco-20261207/CRITERIOS_P3.md)).
- [ ] Responsável conferir em produção, só leitura: H-01 e H-38 (Console do D1) e E-7 (CPU das rotinas do portal da equipe e fila sem selo diminuindo, [reforços](../docs/auditorias/seguranca-banco-20261207/REFORCOS_20261207.md)) depois de publicar o #91, o #92 e os reforços (migration 0072); H-39 31 dias depois.
- [ ] Antes do e-mail real aos alunos (março de 2027): H-32, H-41, E-1, E-2, E-5; H-03 no primeiro login de aluno real.
- [ ] Antes de `ROTINAS_INTEGRACAO=1`: H-35, H-36, H-37, H-40, H-45, E-3.
- [ ] Abrir o código ao público: **adiado** por decisão do responsável em 07/12/2026, que quer reorganizar o repositório antes. Quando for a hora, partir de [REPO_PUBLICO.md](../docs/auditorias/seguranca-banco-20261207/REPO_PUBLICO.md).

## Banco — P2 local aceito e homologação (17/11/2026)

- [x] Correções do P2 reavaliadas e aceite local registrado. [Rodada 050](https://github.com/caiolunardi/GRADIP_Plataforma/blob/f5b17407a20b85f312b28dfeb92ce71bfb60de33/Contexto/rodadas/2026-11-17-050-banco-p2-reauditoria-local.md) · [D-042](DECISOES.md#d-042--aceite-local-do-p2-validação-local-e-criação-do-d1-de-homologação-17112026)
- [x] Fluxo do banco ajustado para executar a validação localmente e registrar SHA e resultados no PR.
- [ ] Responsável criar e conferir o D1 vazio `gradip-homologacao` na conta institucional.
- [ ] Após confirmar o alvo, tratar a autorização de aplicação das oito migrations e carga fictícia. Depois, verificar o catálogo remoto e medir consumo para a DP-16.
- [ ] Aferir CPU das rotinas pesadas à medida que forem implementadas, antes do uso real.
- [ ] Decidir o procedimento de exportação e restauração da DP-25.

## P4 — encerramento corrente (13/11/2026 23h08, São Paulo)

- [x] 86/86 Node, 286/286 Playwright/axe e 3/3 builds na base P4 testada.
- [x] Rodadas 1 e 2 aceitas expressamente pelo responsável; resultado de zoom destacado. Ressalva: sem evidência individual detalhada de leitores de tela.
- [x] M10/CFUX-015: autorização do snapshot acadêmico 2027/1 declarada pelo responsável; formalização externa não verificada.
- [x] M11: PR #9 **MERGED NA MAIN** em `32edc2eac8bf694c66e8229514f9e2ee7d3dadc7` (merge commit, histórico preservado).
- [x] Contexto de conclusão P4 registrado em `Contexto/rodadas/2026-11-13-025-integracao-p4-main.md`.
- [ ] **Deploy Cloudflare institucional NÃO autorizado e NÃO executado**; decidir separadamente se/quando publicar.
- [ ] Planejar P5 de maneira independente, não inferir homologação de backend ou processos acadêmicos.
- [ ] Se exigida comprovação formal institucional do snapshot ou testes assistivos individuais, obter antes de alegar conformidade específica.

**Este é o estado vigente. Os blocos posteriores são histórico, não pendências atuais.**


## P4 — aceites e promoção Git autorizada; publicação pendente (13/11/2026)

- [x] 86/86 Node, 286/286 Playwright/axe, 3/3 builds em `d5465e3`.
- [x] Rodada manual 1: **aceite agrupado** do responsável, com evidência qualitativa expressa de zoom sem estouro visual.
- [x] Rodada manual 2: **aceite agrupado** do responsável; testes individuais NVDA/VoiceOver/teclado/toque não descritos, logo não reivindicar prova granular.
- [x] M10/CFUX-015: **snapshot 2027/1 autorizado conforme declaração do responsável**; documento institucional externo não fornecido.
- [x] M11: **merge do PR #9 na main autorizado explicitamente** pelo responsável; processar preservando commits e verificando SHA.
- [ ] Registrar resultado real e SHA do merge em `main`.
- [ ] **Deploy institucional não autorizado**; requer decisão separada e rollback planejado, usando conta Cloudflare IPUSP correta.
- [ ] Se exigidos por políticas externas, obter comprovante institucional de divulgação/leituras assistivas por ambiente antes de alegar certificação.

**Histórico abaixo** contém estados intermediários antigos e não representa o gate corrente.



## Estado vigente de P4 — gate automatizado verde; apenas gates manuais/governança (14/11/2026)

**IMPORTANTE:** os checklists mais abaixo são históricos de rodadas anteriores e contêm `[ ]` que já foram resolvidos. Para o corte corrente vale **somente este bloco**. Histórico detalhado: `Contexto/rodadas/2026-11-14-023-gate-automatizado-p4-aprovado.md`.

- [x] Repositório sincronizado na versão `d5465e3`, sem merge na `main`.
- [x] `npm test` **86/86 PASS**.
- [x] Build Vite Aluno/Servidores/Laboratório **3/3 PASS**, 45 módulos em cada.
- [x] `P4-F06` **1/1 PASS** nas oito verificações internas das quatro telas do fluxo.
- [x] `test:p4:fix` **6/6 PASS**.
- [x] `test:p4:all` **286/286 PASS** (266 matriz/axe +13 jornadas +6 regressões +1 benchmark sintético).
- [x] `test:p4:report` gerou `reports/p4/RESUMO.md` com 286 PASS, 0 pendências automatizadas.
- [ ] Testes manuais documentados: zoom real 200/400%, reflow, espaçamento de texto, teclado físico, modal/foco, dispositivo de toque.
- [ ] Teste assistivo representativo (NVDA com Firefox, VoiceOver/Safari quando disponível), documentar limites se ausente.
- [ ] Revisão institucional **CFUX-015**: avaliar se o snapshot de docentes de 2027/1 pode permanecer em beta exposta publicamente.
- [ ] Aprovar ou recusar integração PR #9 e rollout V3 P4 com plano de reversão; **não executar merge/deploy sem autorização expressa**.
- [ ] Avaliar gaps não cobertos: desempenho real da Grade, semântica acadêmica e backend não são homologados por esta suíte.



## P4 — terceiro relatório Playwright, ciclo de contraste P4-011

- [x] Relato comprovado em PowerShell: **85/85 Node**, **5/5 @fix**, **3/3 builds** de 45 módulos, **258 PASS / 27 FAIL em 285 Chromium**.
- [x] Os **27 FAIL** são somente `color-contrast` tema claro nas quatro etapas do fluxo (6 + 7 + 7 + 7).
- [x] Isolar seletores `.wf-type` e `.wf-chip-info` (diferentes de `.wf-mini-lesson` já aprovada).
- [x] Correção CSS escopada V3/light sem alterar fundos, algoritmos, dados ou tema escuro.
- [x] Adicionar P4-RN06 Node, P4-F06 Chromium (quatro rotas × dois viewports) e exigir **86 Node / 286 Browser** no reporter. RN01–RN06 **6/6 V8 isolado**, ainda não Node real.
- [ ] Testar a correção em Chromium `P4-F06`, total `test:p4:fix` 6/6, `npm test` 86/86, 3 builds.
- [ ] Matriz final `test:p4:all` **286/286** sem violações axe e `test:p4:report` atualizado.
- [ ] Homologação manual (zoom 200/400, tecnologia assistiva, teclado), CFUX-015 e aceite humano para merge/deploy.
- [ ] PR #9 continua draft, produção Cloudflare institucional V3 intacta.



## P4 — F04 aprovado, bateria geral ainda pendente (13/11/2026)

- [x] Reteste `6ed253e`: atualização fast-forward confirmada.
- [x] `npm test`: **85 PASS / 0 FAIL**.
- [x] `P4-F04`: **1 PASS / 0 FAIL** em Chromium; o caso inclui 320px/light e 480px/dark e valida scroll global/local + axe.
- [x] Correção localizada `contain:layout paint` em `.aud-table-wrap` comprovada no F04 após prova diferencial de scroll.
- [ ] Repetir **cinco** testes `npm run test:p4:fix` na revisão corrigida: 5/5 esperado (os quatro outros já passaram em revisão anterior).
- [ ] Repetir builds `aluno`, `servidores`, `laboratorio` na revisão final: 3/3 esperado.
- [ ] Executar `npm run test:p4:all`: 285 casos esperados, sem supressão de axe, seguido de `npm run test:p4:report`.
- [ ] Validar zoom real, teclado, leitores de tela, governança CFUX-015; registrar decisão de gate antes de merge.
- [ ] Manter PR #9 draft e Workers institucionais V3 intactos até autorização explícita.



## P4/F04 — evidência de isolamento diferencia tabela de navegação (13/11/2026 local, 14/11 UTC)

**Novo log Playwright do responsável na revisão `8da8656`:** 320px/light, `html.scrollWidth=637`, `documentElement.clientWidth=320`, `body.scrollWidth=320`. O isolamento seletivo mostrou **redução de 317 px (637→320)** ao ocultar `.content-body`, `.aud-screen`, `.aud-table-wrap` ou `.aud-table`; **redução zero** ao ocultar `.sidebar-nav`, `.nav-section`, `.sidebar`, `.topbar`, `.aud-side`, `#toast`, `.skip-link` ou `.footer`. Portanto, **a tabela/contêiner é a origem causal medida do scrollWidth global**, enquanto os itens do menu encontrados pelo simples `right>viewport` eram falsos candidatos (rolagem própria de menu).

**Correção candidata em branch P4, sem prova Chromium pós-alteração:** `src/design/a11y-p4.css` adiciona `contain:layout paint` **somente** a `.aud-table-wrap` com `overflow-x:auto` preservado; destina-se a impedir que conteúdo interno de largura 670px contribua ao scroll do documento, sem ocultar overflow global nem cortar a tabela. `P4-F04` também mede `window.scrollX` após tentar rolar horizontalmente, restaura a posição, mantém asserções de `scrollWidth`, rolagem interna e axe, e registra diagnóstico em erro. `RN03` reforçado para exigir containment local. **Candidato técnico sujeito a 85 Node / F04 / 5 fixes / 285 browser reais; não afirmar PASS antes de execução.**

**Reteste mínimo:** atualizar branch, `npm test`, `npx playwright test -c playwright.p4.config.mjs --grep P4-F04 --reporter=list`; se verde, `npm run test:p4:fix`, três builds, `npm run test:p4:all` + `npm run test:p4:report`. PR #9 continua draft e Cloudflare V3 institucional intocada.


## F04 — etapa atual: isolamento diferencial (13/11/2026, America/Sao_Paulo)

- [x] Recebida inspeção 320px/light: HTML 637/320, body 320, tabela 670 dentro de wrapper rolável de 250.
- [x] Abandonada a premissa de que a tabela ou o grid da Auditoria causam necessariamente o overflow global.
- [x] F04 agora calcula diferenças de `html.scrollWidth` ao ocultar temporariamente regiões em DOM e restaura o layout.
- [ ] Executar **somente F04** após atualizar branch; comparar `isolation.probes[].reduction` (nenhuma supressão de falha).
- [ ] Identificar região causal e aplicar correção local com prova de Chromium; manter 5/5 fix + 285 browser como gate posterior.
- [ ] Não fazer merge/deploy P4; V3 institucional preservada.


## F04 — Diagnóstico direto no terminal (13/11/2026)

- [x] Confirmar que a busca por nome de anexo em `reports/p4/artifacts/` retornou zero linhas (caminho/nome não encontrado).
- [x] Instrumentar teste F04 para imprimir diagnóstico do DOM em `console.error` quando `excess>2`, sem novo CSS especulativo.
- [ ] Reexecutar somente F04 com `--grep P4-F04 --reporter=list` após atualizar a branch, copiar bloco `P4-F04 DIAGNOSTICO DOM`.
- [ ] Analisar larguras e `gridTemplateColumns` reais antes de corrigir o elemento responsável pelo overflow.
- [ ] Revalidar 5/5 fix e 285 casos do browser; P4 draft e Workers institucionais V3 preservados.


## Gate corrente — identificar overflow real antes da terceira correção (13/11/2026)

- [x] Reteste atualizado para `4452c63`: 85/85 Node; 4/5 Playwright direcionados.
- [ ] F04 Auditoria 320px/light: **317px** overflow permanece, mesmo após tentativa de ajuste de grid. Não alegar resolução.
- [ ] Receber `auditoria-overflow-320-light*.json` do Playwright gerado por F04 e identificar elemento causador, sem novo CSS especulativo.
- [ ] Corrigir seletor/layout real com teste de reflow e retestar 5/5.
- [ ] Somente então repetir builds e `test:p4:all` 285 + relatório; P4 permanece draft, sem merge/deploy.


## P4 — Reteste corretivo da Auditoria 320px (13/11/2026)

- [x] `npm test`: **85/85 PASS** no PowerShell do responsável em `1d12d2a`.
- [x] `test:p4:fix`: 4/5 PASS no Chromium; F01/F02/F03/F05 aprovados.
- [ ] **F04 Auditoria mobile ainda falhou**: overflow global 317px em 320px/light, limite 2px.
- [x] Corrigir hipótese de causa raiz: grid legado `.aud-columns` usava `1fr` com mínimo intrínseco; CSS P4 novo aplica `minmax(0,1fr)` no breakpoint até 1150px, com `.aud-side` até 650px.
- [x] Ampliar F04 para 320px/light e 480px/dark e anexar diagnóstico de elementos excedentes se ainda falhar.
- [x] Rodar checagens isoladas RN01–RN05: **5/5 PASS no V8 com mocks**, sem reivindicar homologação.
- [ ] Rodar novo `npm test` (85), builds 3/3, `npm run test:p4:fix` (5/5) e depois 285 Playwright/axe na branch atualizada; revisão manual P4 ainda exigida.
- [ ] Não fazer merge/deploy P4 ou alterar conta Cloudflare antes de aprovação expressa.


## P4 — Homologação UX/a11y do frontend demonstrativo (13/11/2026)

- [x] Mandato e escopo P4 definidos com base na P0 F4 e norma LUX ratificada, sem alterar produção.
- [x] Criar branch P4 sobre a `main` contendo V3 institucional; sem merge/deploy.
- [x] Corrigir na branch sincronização de `data-page-kind` em SPA e foco após remover linha/navegar para seção.
- [x] Versionar 12 novos testes Node; 12/12 em V8 isolado com mocks.
- [x] Implementar Playwright 1.65.0 e axe 4.14.0 locais com 266 combinações e 13 jornadas + 1 microbenchmark sintético.
- [x] Criar saída local HTML/JSON + resumo por SHA (`reports/p4/`, ignorado no Git).
- [x] Documentar rastreabilidade, critérios, casos e limites da prévia sem backend.
- [x] Abrir PR #9 **draft** P4 contra `main`, sem integração até os gates. URL: https://github.com/caiolunardi/GRADIP_Plataforma/pull/9.
- [x] **1ª rodada real** PowerShell: `npm test` **80/80 PASS** (sem os 5 contratos corretivos).
- [x] **1ª rodada real** builds `aluno`, `servidores`, `laboratorio`: **3/3 PASS**, 44 módulos Vite por público.
- [x] Chromium Playwright instalado; `test:p4:smoke` **13/13 PASS**.
- [x] `test:p4:all` **280 executados: 213 PASS / 67 FAIL**; relatório `reports/p4/RESUMO.md` gerado (local, não versionado).
- [x] Triar as 67 falhas em 4 grupos: 28 Grade, 11 Auditoria, 28 fluxo colaborativo; 2 regras axe + overflow global. Ver `docs/frontend-p4/REGISTRO_DE_ACHADOS.md`.
- [x] Criar correções pontuais em `src/modules/grade-preview.js` e `src/design/a11y-p4.css` sem alterar visual global/algoritmos.
- [x] Adicionar **5 novos contratos Node** (5/5 V8 isolado) e **5 novas provas navegador @fix** (não executadas).
- [ ] Executar `npm test` da branch corrigida: **85 esperados**, 0 FAIL.
- [ ] Recompilar três modos com a nova folha CSS: **3/3 esperados**.
- [ ] `npm run test:p4:fix`: **5 provas direcionadas** de Grade Agenda/Semana/Calor, Auditoria 320px, Fluxo 320px.
- [ ] `npm run test:p4:all`: **285 esperados** (266 matriz + 13 smoke + 1 perf + 5 fix), `npm run test:p4:report`; sem supressão das regras axe.
- [ ] Se houver regressão, triagem adicional em novo commit na branch; só considerar aceite após logs verdes e revisão manual.
- [ ] Validar teclado manual, zoom real 200/400, textos longos, alvos, NVDA/Firefox e VoiceOver/Safari (se disponível).
- [ ] Medir desempenho da **Grade real** em 52/500/5000 fixtures sintéticas; o benchmark DOM atual NÃO substitui essa prova.
- [ ] Resolver a questão institucional de divulgação de dados 2027/1 (CFUX-015), antes de tratar o beta como sistema operacional.
- [ ] Decidir eventuais correções em PR e repetir provas; obter aceite humano para merge/deploy quando P4 estiver apta.
- [ ] Manter lançamento V3 atual nos dois Workers institucionais inalterado; não usar conta Lunaris.


## Gate vigente — deploy V3 institucional confirmado (13/11/2026)

- [x] Conta Cloudflare correta autenticada: `gradip@usp.br` / Account ID `<id da conta omitido>` via `wrangler whoami`.
- [x] Seleção da conta por `CLOUDFLARE_ACCOUNT_ID` em sessão PowerShell e limpeza da variável após deploy.
- [x] Aluno publicado em `gradip-plataforma-beta.gradip-usp.workers.dev`: **`4d07ceee-f550-4865-8e2c-a1a1dc64e7cf`** (segundo e último deploy).
- [x] Servidores publicado em `gradip-servidores-beta.gradip-usp.workers.dev`: **`3223561d-b114-43ac-bf82-78ccd931852c`**.
- [x] Dois builds Vite 7.3.8, 42 módulos cada, sem falhas; Wrangler 4.162.0 confirmou ambos os deploys.
- [x] Smoke **visual desktop das páginas iniciais** dos dois portais institucionais, por screenshots enviados pelo responsável: URLs corretas, tema Sistema escuro, V3 (sidebar, headers, cards) reconhecível. Evidência limitada ao render inicial.
- [ ] Smoke **funcional completo**: links, navegação entre rotas, temas Claro/Escuro explícitos, mobile, zoom, modal, formulários e responsividade; P4 ainda aberta.
- [ ] Implementar/validar proteção de conta de destino antes de futuras publicações (sem credenciais versionadas).
- [ ] Investigar os Workers duplicados na conta Lunaris e limpar **somente com autorização específica**; não são a URL institucional.
- [ ] Homologação aprofundada P4 e build do laboratório continuam independentes.


## Gate vigente de publicação V3 após consolidação (13/11/2026)

- [x] PR #7 (P3) merged na main: `ffa92d26`.
- [x] PR #8 (P3.5) merged na main: `c2637c70`.
- [x] Responsável aprovou visualmente o pacote V3 e autorizou consolidação no GitHub.
- [x] Responsável **informou** aprovação de todos os testes no PowerShell, após consolidação P3/P3.5. Não foi enviado log; 68 casos são a expectativa da suíte, não contagem comprovada.
- [ ] Anexar/registrar contagem e SHA exatos do `npm test` se necessário para gate formal.
- [x] **Build Vite Aluno e Servidores** na main `f1637511`: 42 módulos transformados cada, compilação sem erros segundo logs.
- [ ] **Build Vite Laboratório** em `main`: ainda sem log (`npm run build:laboratorio`).
- [ ] Smoke de usuário em `main` após integração: Aluno/Servidores, laboratório, temas, responsividade, campos, abas, modal, Grade e Auditoria.
- [ ] Homologação P4 ainda aberta: teclado, zoom 200/400, axe e tecnologia assistiva quando disponível.
- [x] **Publicação V3 de dois Workers confirmada nos logs Wrangler 4.162.0:** Aluno `b9b10bec-b933-4c56-ae14-b29840c7956a`; Servidores `16bc5cd8-98c6-4cd8-84b8-8903e9056476`. **Destino informado: `conta-pessoal-omitida.workers.dev`, diferente de `gradip-usp.workers.dev` (P2).**
- [x] Bloqueador de conta resolvido: `wrangler whoami` identificou `gradip@usp.br` e o log mostrou deploy nos dois hosts `gradip-usp.workers.dev`.
- [ ] Registrar resultado de smoke dos dois novos URLs; validar também se os antigos continuam online e com qual versão.
- [x] Registrar versões dos dois deploys V3 e hosts retornados por Wrangler.
- [ ] Confirmar substituição do destino institucional pretendido; versões P2 de `gradip-usp.workers.dev` permanecem últimas comprovadas para aquele host.
- [ ] Não alterar arquitetura de banco, Apps Script, schema ou norma LUX ao encerrar esta rodada.


## P3.5 — Gate de decisão da reformulação visual V3 (13/11/2026)

- [x] Conferir norma LUX ratificada e design system legado antes de desenhar.
- [x] Criar branch P3.5 **empilhada na P3**, sem alteração na main/Workers.
- [x] Definir tese estética "Clareza Institucional", tokens, contrato de componentes e arquétipos para as 20 rotas.
- [x] Implementar 4 folhas V3 e opt-in no shell; preservar JS de negócio, temas e marcas.
- [x] Criar laboratório V3 isolado e interativo no Vite, com dados 100% fictícios.
- [x] Criar 16 testes V3; 16/16 verificações isoladas PASS (não Node real); 20/20 rotas renderizadas em V8.
- [x] Documentar tokens, contrastes calculados, componentes, 20 rotas, ADR e rollback.
- [x] PR #8 P3.5 criado em draft, base `feat/p3-paginas-ux-20261113`; diff exclusivo de frontend visual, teste e docs.
- [ ] `npm test` no checkout V3: **68 testes declarados**, 0 falhas.
- [ ] Builds Vite Aluno, Servidores e Laboratório, com comparação de bundles.
- [ ] Abrir `/design-lab.html`, avaliar claro/escuro/Sistema, desktop e mobile, verificar resposta de controles.
- [ ] Conferir os dois portais reais em 320/360/390/480/768/1024/1440, zoom 200/400 e conteúdo longo.
- [ ] Regressão funcional das etapas anteriores: navegação, Dialog, Tabs, formulário/DirtyGuard, filtros, Grade e Auditoria.
- [ ] Medir CSS computado, foco, contraste e testar com axe/leitor de tela quando disponíveis; sem alegar WCAG homologada.
- [x] **P3 e P3.5 consolidadas na main com aceite humano:** PR #7 `ffa92d26`; PR #8 `c2637c70`. **Não publicada V3 na Cloudflare.**
- [ ] CFUX-036 (higiene da cascata), CFUX-017/033 (performance), CSP e backend permanecem em rodadas separadas.


## P3 — Gates para avaliação (13/11/2026)

- [x] Criar branch P3 sobre a `main` após P2, sem mexer em produção.
- [x] Reabrir as 20 rotas em inventário e documentar o escopo por público.
- [x] Implantar filtros locais de Pessoas, Gerenciadores, Estrutura e Painel dos Servidores; zero resultados explícitos.
- [x] Adequar títulos, Grade/Agenda, responsividade padrão, fonte dinâmica, URL inválida, ícones e favicon.
- [x] Versionar 16 testes P3 e documentação CFUX/LUX; prova V8 de 15/15 testes de função e 20/20 rotas; asset conferido separadamente.
- [ ] Executar `npm test` real no PC em branch P3: **52 testes declarados**, zero falhas.
- [ ] Executar os três builds Vite: Aluno, Servidores e Laboratório.
- [ ] Validar pesquisa facetada/zero, Grade em resize, chip de fonte, header, ícones e fallback de rota no browser.
- [ ] Regressão de P1/P2: modal/teclado/abas/form/dirty guard/toast e 320/390/zoom 200/400.
- [x] Abrir PR #7 da P3 em rascunho, sem merge ou deploy.
- [x] **PR #7 mergeado após autorização do responsável:** `ffa92d26` (13/11/2026). Publicação não executada.
- [ ] Manter decisões CFUX-027, CFUX-017/033, headers CSP e testes P4 fora de escopo sem provas específicas.


## P2 — Pendências prioritárias de UX (13/11/2026)

- [x] Confirmar versões dos dois Workers da P1 a partir da saída Wrangler enviada pelo responsável; P2 **não publicada**.
- [x] Implementar Dialog/Tabs/ToggleGroup/Field/TableScroll/Toast/EmptyState/DirtyGuard, com contratos compartilhados e sem framework novo.
- [x] Corrigir fallback incorreto de pessoa, seleção docente sem ID, label de Menu/Abas, badges e contraste do heatmap nível 3.
- [x] Adicionar 24 testes P2 (36 declarados com P1) e documentação de rastreabilidade CFUX/LUX, validação, roteiro manual.
- [x] Executar provas P2 em V8 isolado: 24/24 funções, 20/20 rotas; **não equivalem a Node/browser**.
- [ ] Rodar **npm test** em checkout P2: expectativa 36 testes, 0 falhas.
- [x] Rodar builds **aluno e servidores** da P2: 34 módulos, PASS conforme logs.
- [ ] Rodar build **laboratório** da P2, caso ainda relevante.
- [ ] Confirmar Dialog/Tabs/Form/Docente/DirtyGuard/Toast/Grade/Auditoria em navegador; teclado/axe/zoom 200/400 e temas.
- [ ] Reexecutar teste de origem 2027/1 em mobile; conferir cabeçalho e fluxo de portais.
- [x] **PR #6 integrado à main após aprovação expressa:** commit `80018b64e2d86b6b44f14e40468ddbe25b426da7` (13/11/2026).
- [x] **P2 publicada nos dois Workers:** Aluno `ea77deca-cba5-4e72-b7aa-c1ed70f2d5df`; Servidores `0ff61684-8eeb-4c52-892b-791c5050db59` (Wrangler 4.161.0, log do responsável, 13/11/2026).
- [x] Registrar URLs e IDs de versão Cloudflare a partir de Wrangler.
- [ ] Executar smoke nos **dois sites públicos** após deploy e registrar resultado. O log só comprova publicação.
- [ ] Governança de lockfile, headers CSP, manifesto SHA e cobertura WCAG maior continuam abertas.
- [ ] A frente banco/Claude/Grok continua independente e nenhuma migration foi executada nesta P2.


## Pendências atuais da P1 de Frontend/UX — branch sem merge (13/11/2026)

- [x] Registrar implementação P1 em branch própria, sem alterar Cloudflare/Apps Script/D1.
- [x] Formalizar contratos de estado/rota/foco/render seguro/feedback e limites de CSS (docs/frontend-p1).
- [x] Criar suíte Node de contratos e smoke (12 casos) e scripts em package.json, sem alterar dependências.
- [x] Executar smoke de funções em JS isolado: 20/20 rotas, escape sintético em Pessoas/Workflow, título/estado/guard.
- [x] Executar **`npm test` em checkout real**: 12/12 PASS segundo PowerShell fornecido; versão Node e arquivo de log independente não anexados.
- [x] Executar **`npm run build:aluno`**, **`npm run build:servidores`**, **`npm run build:laboratorio`**: 3/3 PASS em Vite 7.3.8 conforme log compartilhado.
- [ ] Reexecutar Playwright/axe e teclado das rotas prioritárias contra a branch P1, comparar baseline e observar regressão visual nos dois temas.
- [ ] Definir instalação determinística e lockfile real, sem inventar hashes, se aprovado no gate de merge.
- [x] Revisão preliminar do diff PR #5: 25 arquivos no escopo; GitHub indica `mergeable_state=clean`, 8 commits à frente e 0 atrás da main (13/11/2026).
- [x] Conferência exploratória local relatada pelo responsável para ambos os portais: “rodou perfeito” / “perfeito, sem bugs”; sem prova formal de foco, axe ou screenshots.
- [x] **Merge autorizado e confirmado:** PR #5 → `main@eb9b2e375a3bcb2a1f26c2e20aa9224b49995cad` (13/11/2026).
- [ ] **Deploy autorizado e pendente de execução na conta Cloudflare:** publicar os dois Workers separadamente com `npm run deploy:aluno` / `npm run deploy:servidores`; guardar as duas saídas de Wrangler e conferir os URLs públicos.
- [ ] Executar smoke pós-deploy dos dois Workers e registrar versão publicada antes de encerrar operação.
- [ ] P2 após autorização separada: Dialog, Tabs/ToggleGroup, Field, TableScroll, Toast, EmptyState e contraste.
- [ ] Backend, APIs, OAuth e arquitetura D1 pertencem à frente independente de dados.

> Os itens históricos abaixo não se tornam automaticamente tarefas P1, mesmo quando descrevem priorizações antigas de UX ou banco.


## Próximas ações vigentes — corte 13/11/2026

- [ ] Elaborar **receitas de construção de software frontend**, contratos e critérios de aceite derivados da norma LUX ratificada no método; sem auditar/corrigir componentes ainda.
- [ ] Em seguida inventariar e auditar **componentes compartilhados**, depois **páginas**, depois **jornadas**. Registrar provas/achados conforme risco.
- [ ] Aguardar relatório completo **Claude** na branch `claude/arquitetura-banco-rodada-1`; revisar comparação D1 Free × Supabase, DP-16 e risco de CPU Workers Free, reconciliando prévias visuais mais recentes da main.
- [ ] Aguardar fases finais **Grok** na branch `grok/arquitetura-banco-independente`: confronto independente com Claude, parecer e PR sem merge. Conferir os CHECKPOINTS e alegações de 51 testes antes de aceitar.
- [ ] Quando ambos terminarem: **auditoria comparativa adversarial**, decisões pendentes numeradas e aprovação P0. **Não** executar migrações/infraestrutura sem mandato específico.
- [ ] Confirmar em navegador desktop/móvel acessibilidade, tema, foco, menus e fluxos fictícios; a captura humana de 13/11 comprova apenas o menu recolhível novo publicado em servidores.
- [ ] Preparar apresentação Congregação de 30/11/2026 (15 minutos), distinguindo Apps Scripts produtivos de GRADIP beta.

> Registros de deploy e pendências das versões V1.3–V2.0 abaixo são **históricos**; conferir se foram superados por evidência do novo corte antes de tratá-los como tarefas atuais. Ponto de entrada [HANDOFF_2026-11-13.md](HANDOFF_2026-11-13.md).

## V1.3 — Feedback e refinamento imediato

- [ ] Executar `npm install && npm run dev` e verificar o funcionamento visual em navegador.
- [ ] Navegar por todas as 14 telas e testar pesquisa, abertura de fichas, abas, modal de ajuda e tema Sistema/Claro/Escuro.
- [ ] Comparar com os sistemas atuais: tipografia, logos, cabeçalho, menu lateral, botões, abas, filtros, cards, modais e formulários.
- [ ] Ajustar a fidelidade dos módulos que o responsável considerar prioritários.
- [ ] Verificar a apresentação em celular e tela menor.
- [x] Executar `npm run build` localmente (Vite 7.3.8; concluído em 12/11/2026).
- [x] Primeiro deploy experimental Cloudflare concluído em 12/11/2026, no Worker `gradip-plataforma-beta`.
- [ ] Avaliar Google Sites como portal mais adiante, sem pressupor iframe autenticado.

## Componentes legados não adaptados funcionalmente

- [ ] Histórico Escolar (análise e parser).
- [ ] Importação e preparação avançadas da Estrutura Curricular.
- [ ] Regras e configurações dos formulários no Painel de Servidores.
- [ ] Contagem e atendimento no Painel de Solicitações.
- [ ] Conteúdo completo das centrais de ajuda por sistema, se for útil.

## V2 / V3 — Não começar automaticamente

- [ ] Levantar entidades e contratos de dados, sem copiar dados reais.
- [ ] Modelar banco SQL beta de pessoas, e-mails, vínculos e atribuições.
- [ ] Estudar login Google validado e integração híbrida com Apps Script.
- [ ] Planejar backups e migração gradual somente após validação.

**Fluxo:** commits diretos na main, sem CI nem PR obrigatório. Contexto curto e fiel ao que realmente foi implementado.

## Conferir divisão de públicos
- [ ] Acessar entrada `#/inicio` e escolher visualização aluno; deve mostrar somente formulários/solicitações.
- [ ] Escolher visualização servidor; menu não pode conter formulários de alunos.
- [ ] Validar URLs `#/aluno/diplomas` e `#/servidor/colacao-form`: devem redirecionar às respectivas páginas iniciais.
- [ ] Antes de dados reais, implementar autorização verdadeira no backend.

## Conferência V1.4 — identidade institucional
- [ ] Conferir marca IPUSP azul no modo claro e branca no modo escuro, sem corte ou distorção.
- [ ] Conferir logotipo USP no canto direito nos dois temas, sem overflow em celular.
- [ ] Comparar cores, sidebar, abas, ícones e cards com os aplicativos Apps Script existentes.
- [ ] Avaliar se a aparência da sidebar deve continuar lateral em todas as telas ou imitar o seletor de abas dos gerenciadores.

## Pós-deploy da homologação Cloudflare
- [ ] Abrir e testar https://gradip-plataforma-beta.gradip-usp.workers.dev em desktop e celular.
- [ ] Conferir painéis separados, menus, logos, imagens, ícones, temas e navegação com hash.
- [ ] Confirmar caching/atualização da versão na Cloudflare depois de novos deploys.
- [ ] Avaliar incorporação no Google Sites e problemas de iframe apenas após teste direto.
- [ ] Antes da ativação funcional, implementar autenticação/autorização; a demonstração `workers.dev` é pública.

## Publicação de portais separados — V1.5
- [x] Adicionar builds separados e rotas fixas por público; V1.6 definiu `wrangler.jsonc` para aluno e `wrangler.servidores.jsonc` para servidores.
- [x] Não modificar automaticamente o Worker existente; a próxima publicação manual o converterá em Portal do Aluno.
- [x] `npm run deploy:aluno` concluído em 12/11/2026: Worker `gradip-plataforma-beta`, Version ID `fe07b3e5`.
- [x] `npm run deploy:servidores` concluído em 12/11/2026: Worker novo `gradip-servidores-beta`, Version ID `69751aab`.
- [ ] Testar os dois domínios em computador e celular, sem seletor de público.
- [ ] Testar URL cruzada: `#/servidor/diplomas` no Portal do Aluno e `#/aluno/colacao-form` no Portal dos Servidores devem retornar ao painel permitido.
- [ ] Antes de habilitar dados e operações reais, aplicar a decisão D-013: login Google com verificação no backend, e-mails permitidos no D1 e autorização por perfil/recurso/operação.

## V1.6 — verificações da destinação final
- [x] Builds aluno e servidores executados com sucesso como parte dos dois scripts de deploy.
- [ ] Em `https://gradip-plataforma-beta.gradip-usp.workers.dev`, abrir direto o Painel do Aluno (sem escolha de público).
- [ ] Em `https://gradip-servidores-beta.gradip-usp.workers.dev`, abrir direto o Painel dos Servidores.
- [ ] Confirmar que o servidor foi publicado na mesma conta Cloudflare institucional e que não surgiu `gradip-alunos-beta`.

## Grade Horária web — V1.7
- [x] Implementar prévia interativa de consulta com dados fictícios.
- [x] Incluir a grade no Portal do Aluno e preservar consulta no Portal dos Servidores.
- [x] Manter estilos e componente compartilhados, sem modificar Apps Script.
- [ ] Compilar ambos os modos em máquina com dependências instaladas.
- [ ] Executar `npm run deploy:aluno` e `npm run deploy:servidores` no computador do trabalho.
- [ ] Conferir temas, filtros, navegação, modal e responsividade em navegador real.
- [ ] Após a arquitetura do banco, projetar editor web das secretarias, controle de versões, validação de conflitos e publicação.

## Grade Horária web — V1.8
- [x] Substituir seletor do semestre ideal por abas horizontais com Todos e semestres válidos.
- [x] Implementar mapa demonstrativo de concentração dia × hora inspirado na auditoria, com detalhe clicável.
- [x] Preservar Semana/Agenda e navegação própria do semestre de referência.
- [ ] Testar em navegador real desktop/celular (principalmente tabela do mapa em tela estreita).
- [ ] Publicar dois Workers via Wrangler após sincronizar main.
- [ ] Futuro: incorporar auditoria de preenchimento/edições por departamento somente com dados de backend válidos, perfis adequados e contratos próprios.

## Grade Horária — V1.9 / snapshot e visual
- [x] Extrair para consulta estática os campos acadêmicos selecionados do XLSX 2027/1, excluindo Outros Cursos e dados administrativos.
- [x] Evitar atribuição indevida de docentes e salas por colunas auxiliares.
- [x] Tematizar cards, hover/active, modal e feedback visual por tipo (verde/azul/rosa), respeitando redução de movimento.
- [ ] Executar os builds reais em máquina com dependências instaladas: `npm run build` e `npm run build:servidores`.
- [ ] Fazer teste visual real em navegador, em desktop e celular, incluindo grade semanal densa (5º/7º semestre), filtros, modais e mapa de calor.
- [ ] Executar deploy manual dos Workers após `git pull` caso a prévia estática possa ser exposta no beta institucional.
- [ ] Submeter snapshot, regras de seleção e UI à auditoria do Claude; antes da produção, definir divulgação autorizada, grade oficial e backend.

## V2.0 — Fluxo colaborativo / Secretarias (protótipo)
- [x] Criar quatro telas de prévia, incluindo perfis simulados de docente/secretaria/Graduação.
- [x] Integrar ao menu e painel do Portal dos Servidores, mantendo o Portal do Aluno inalterado.
- [x] Simular preenchimento, rascunho, envio, revisão, devolução e consolidação apenas em memória.
- [ ] Executar build Vite do modo servidores e fazer revisão visual em desktop/celular.
- [ ] Publicar o Worker servidores manualmente (não alterar Worker dos alunos).
- [ ] Confirmar autoridade de ratificação e regras de negócio antes de avançar à implementação funcional.
- [ ] Reconciliar o fluxo proposto com a auditoria da arquitetura de dados do Claude.


## Central de Auditoria — Etapa 1
- [x] Estudar Grade Horária e núcleo compartilhado de auditoria no repositório legado.
- [x] Criar rota e prévia central de auditoria no Portal dos Servidores, com dados demonstrativos e filtros funcionais.
- [ ] Build Vite de servidores e conferência em navegador de desktop e celular.
- [ ] Publicação manual apenas do Worker servidores, após revisão.
- [ ] Etapa 2: histórico por registro, período, correlação entre operação de negócio, autor e efeito, além de papéis diferentes para leitura.
- [ ] Etapa 3: definir transações de auditoria, controle de acesso por operação/recurso, retenção e testes negativos com o banco D1 homologado.


## Sidebar categorizada dos Servidores
- [x] Reorganizar os 12 links em cinco categorias recolhíveis sem mudar rotas.
- [x] Abrir o grupo da página atual automaticamente; preservar modo Abas e Portal do Aluno.
- [ ] Testar Vite build e navegador Chrome/Brave (desktop/celular, temas, teclado e troca de seções).
- [ ] Publicar manualmente somente Worker servidores após revisão.


## B1 — Trancamento Total: virada (janeiro de 2027, com o site novo)

Decisão do responsável (30/11/2026): o portal vai ao ar com a turma de ingressantes de março de 2027. Até lá, o TT fica no ensaio do mestre e o adaptador de e-mail roda só à mão.

- [x] Liberação (chave `TRT_LIBERADO`), relatórios, aviso, indeferimento com motivo (0051), histórico da v1.0 carregado (20 pedidos) e primeiro e-mail real pelo adaptador de produção.
- [ ] Merge do PR #55 (responsável).
- [x] Publicação com `TRT_LIBERADO=1` e conferência final no modo liberado (rodada 225).
- [ ] Na virada, nesta ordem: no Apps Script, `AMBIENTE=producao`, apagar `DESTINOS_PERMITIDOS` e criar o gatilho de 1 minuto em `cicloDoAdaptador`; conferir os prazos em Formulários e períodos; publicar com `publicar.ps1`.
- [ ] Preencher o e-mail da Contabilidade no Gerenciador do BUSP e configurar a Colação (semestre, cerimônia, modelos e signatário).
- [ ] Escolher a pasta dos alunos com mais de uma pasta importada (Pessoas, conferência).
- [ ] Recarregar o histórico da v1.0 com os pedidos recebidos até a virada (`-HistoricoTrt`; os já importados não se repetem).

## B2 — Abertura de Habilitações (rodada 156)

- [x] Formulário, gerenciador, migration 0052, Meus pedidos, centrais e importador do histórico.
- [ ] Revisão e merge do PR (responsável).
- [ ] Aprovar os textos do aviso de atendimento e do indeferimento.
- [ ] Publicar com `-AtualizarPortais` (aplica a 0052 com backup) e conferir no ensaio do mestre.
- [ ] `-HistoricoHab -Plano` nas duas abas; decidir as linhas sem situação (ficam de fora; `-SemSituacao Pendente` ou `-SemSituacao Concluido` as inclui).
- [x] `HAB_LIBERADO=1` e conferência final entram pela publicação (rodada 225).

## B3 — Catálogo de disciplinas e complemento de Pessoas (rodada 157)

- [x] Catálogo mínimo (migration 0053), tela, histórico, consulta dos formulários e importador da planilha DISCIPLINAS.
- [x] Filtro por ingresso e exportação CSV/PDF de Pessoas (migration 0054).
- [ ] Revisão e merge do PR (responsável).
- [ ] Publicar com `-AtualizarPortais` (aplica 0053 e 0054 com backup).
- [ ] `-Disciplinas <planilha.xlsx> -Plano` com a planilha inteira (rodada 158); conferido o plano, o mesmo sem `-Plano`.
- [ ] Conceder o menu Catálogo de disciplinas a quem vai usar.
- [x] Abas OFERTA_HABILITACAO e HISTORICO da planilha, cargas e demais colunas (migration 0055, rodada 158).
- [ ] Revisão e merge do PR da rodada 158 (responsável); publicar com `-AtualizarPortais` (aplica a 0055).
- [ ] B10: unidade atendida (cadastro de unidades), ajustes de oferta por semestre e edição da oferta pela tela.

## Aquarela em computador lento (rodada 215)

- [ ] Futuro, ideia do responsável: opção na conta da pessoa para carregar a animação completa mesmo sem placa de vídeo (EXT-30).
- [ ] Medir num computador de escritório com vídeo Intel.

## Contagem e grade públicas (rodada 216)

- [ ] Contagem com login puxando o histórico do aluno: espera o acesso ao Replicado.
- [ ] Grade pública com os dados reais do B11: `#/aluno/grade-aluno` já abre sem login, mas mostra o retrato da planilha 2027/1 e um 2026/2 fictício. DP-29 decidida em 23/12/2026: só depois de publicar (rodada 217). Falta publicar o portal e, nele, a primeira grade.
- [ ] Grade 2027/1 (rodada 224): publicar o portal; em Serviço de Graduação, carregar a grade dos departamentos, conferir as listas e publicar para os alunos.
