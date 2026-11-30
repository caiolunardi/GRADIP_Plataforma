# Plano — configuração de formulários e períodos

**Estado do plano (rodada 150):** proposta, sem código funcional alterado naquela rodada. **Encaminhamento posterior:** o responsável autorizou a implementação; o primeiro bloco foi desenvolvido na rodada 151. Ver [operação e contrato](FORMULARIOS_E_PERIODOS.md). Colação/Exclusão/Intercâmbio continuam no bloco seguinte. Pedido do responsável: migrar para o portal novo o controle de abertura dos formulários usado no Painel dos Servidores do Apps Script. A correção visual do botão Google da rodada 149 foi confirmada pelo responsável antes deste pedido.

**Bases lidas:** legado `Sistemas_IPUSP_GoogleScript`, revisão `01f944dd429880365e681a8cfb2c3746f5243930`; plataforma nova, revisão `7291bbd773b630516ea51580030fe2f14b665fa2`. A documentação do legado distingue versão publicada e versão no Git; esta análise de código não atesta qual implantação está executando no Google.

## 1. O que o modelo atual já faz

| Modelo do legado | Comportamento encontrado | Tratamento no portal novo |
| --- | --- | --- |
| Contínuo | Fica aberto independentemente das datas; salvar limpa as janelas da planilha. | Aberto enquanto habilitado. Troca de regime não apaga o histórico. |
| Sazonal | Blocos de abertura/encerramento para 1º e 2º semestres. Cada bloco completo ou vazio; ao menos um completo. | Mesma ideia, com ano/semestre explícitos e histórico por ano. |
| Colação de Grau | Sempre sazonal, uma janela e semestre de referência próprio, que pode atravessar a virada do ano. | Editor específico quando o formulário migrar; não inferir o semestre pela data de abertura. |
| Exclusão de Disciplinas | Sempre sazonal, com início/fim de retificação de matrícula em cada semestre utilizado. | Editor específico; retificação continua distinta do prazo de envio. |
| Intercambistas | Um cartão agrega inclusão/exclusão com períodos independentes. | Preservar modalidades na migração própria; não reduzir a um prazo único. |
| Administração | Perfil ADMINISTRADOR salva; leitor só consulta; alterações têm auditoria. | Matriz de acesso por pessoa/setor, com níveis de consulta e configuração. |

A planilha `PERIODOS` é a fonte do legado. O painel do aluno calcula o estado na leitura, mostra a próxima abertura e compara os horários com precisão de minuto. Ausência de correspondência pode resultar em aberto no catálogo antigo. No novo, manter o comportamento já previsto no núcleo: configuração ausente ou falha de leitura não autoriza recebimento.

Outra diferença a corrigir na migração: o botão antigo de desativação limpa datas, mas a avaliação de um serviço contínuo independe delas. No novo, a desativação usa um sinalizador explícito, válido para ambos os regimes.

## 2. Proposta para a equipe

Novo item na sidebar: **Configurações → Formulários e períodos**. Não retomar a navegação principal por abas.

Lista com busca por formulário e filtro de ano/situação. Cada item informa nome, regime, situação atual, abertura/encerramento vigente, próxima abertura e acesso a **Configurar**. Itens ainda no Apps Script ficam identificados como mantidos no portal antigo; prévias do novo portal continuam **Em preparação**.

No editor genérico:

1. Selecionar **Contínuo** ou **Sazonal**, quando o serviço permitir escolha.
2. Definir **Recebimento habilitado**. A desativação fecha o serviço sem apagar pedidos ou calendário histórico.
3. Para sazonal, escolher ano e preencher os blocos do 1º/2º semestre com data e hora de abertura e encerramento. Aceitar somente blocos completos; não salvar configuração sazonal habilitada sem uma janela válida.
4. Mostrar o resumo do efeito antes de salvar: aberto agora, programado, encerrado ou desativado. Datas no horário de Brasília, independente do fuso do computador.
5. Salvar configuração e calendário de uma vez, com autor, instante e valores anteriores/novos na auditoria. Conflito de versão pede atualização da ficha.

**Desativar recebimento** é uma ação explícita com confirmação do formulário afetado. Não exige apagar datas nem mudar o regime. Serviço inativo fica fora do catálogo do aluno; o acesso direto informa que o recebimento está fechado. Pedidos já registrados, Meus pedidos e atendimento da equipe continuam disponíveis.

Colação e Exclusão terão campos próprios. O calendário de retificação é um dado do semestre, compartilhado institucionalmente; não criar cópias divergentes por formulário. O editor deve indicar o alcance dessa alteração quando for integrado à Exclusão.

## 3. Quem pode configurar

Reutilizar a matriz existente, acrescentando o recurso **Formulários e períodos**:

| Nível | Efeito |
| --- | --- |
| Sem acesso | Não vê a configuração nem consulta sua API administrativa. |
| Consultar | Vê configuração e histórico, sem salvar. |
| Configurar | Altera regime, habilitação e janelas. |

A administração mestre mantém acesso completo e escolhe quais servidores do Serviço de Graduação recebem o novo recurso, individualmente ou pelo setor. Cargo, setor ou cadastro não concedem edição automaticamente. Aluno sem vínculo de equipe não acessa a área; docentes/outros setores não recebem essa permissão por inferência. Contas de setor permanecem somente leitura, conforme a regra atual.

No servidor, verificar sessão EQUIPE, vínculo confirmado, perfil e nível do menu. Revalidar no batch, inclusive se o acesso for revogado depois de a pessoa abrir a tela. A delegação de formulários não libera cadastro de unidades, outros serviços institucionais ou gestão de acessos.

## 4. O que já existe no banco novo

| Componente existente | Uso previsto |
| --- | --- |
| `ins_servicos` | Nome/código estável, regime SAZONAL/CONTINUO, ativo, módulo ou endereço externo e versão. |
| `ins_janelas` | Abertura/encerramento por serviço e semestre, com versão. Uma janela por serviço/semestre. |
| `ins_periodos_letivos` | Ano/semestre e datas institucionais de retificação. |
| `servicoAberto()` / `janelaVigente()` | Regra de recebimento e identificação da janela, no instante do banco. |
| `sol.recebimento()` | Já recusa pedido fora do prazo no batch. TRT já utiliza esse caminho. |
| Matriz + auditoria | Reutilizar autorização, execução idempotente, versão e registro de alterações. |

As operações de serviços/períodos constam do registro SQL e da documentação, mas o gerenciamento correspondente ainda não está implementado no módulo `ins.mjs`. Registro de operação não significa funcionalidade pronta. A listagem do aluno existe como helper, sem integração atual à rota HTTP/catálogo.

**Não recriar o banco ou as tabelas de períodos.** Implementar o uso administrativo dessa estrutura e uma migration aditiva de dados de referência para o perfil gerenciado de `ins` e os mapeamentos necessários. A base atualmente tem 17 migrations; a sucessora deve ser gerada conforme o procedimento do projeto, sem editar as existentes.

## 5. Contrato técnico proposto

Preferir as operações já registradas: `INS.CADASTROS.CONSULTAR`, com retorno restrito à configuração dos formulários, e `INS.SERVICO.SALVAR`, como gravação agregada de serviço e calendário. A entrega deve explicitar esse recorte no contrato, sem expor todo o cadastro institucional. Helpers de janelas/períodos podem ser reutilizados internamente; não distribuir o salvamento da tela em várias requisições independentes.

O payload traz código estável, regime/habilitação, versões lidas e janelas com semestre de referência. Em um batch: conferir acesso e versões, validar o calendário inteiro, incluir semestre de referência ausente quando necessário, salvar serviço/janelas e registrar a auditoria. Falha em qualquer item não deixa regime ou um dos semestres parcialmente gravados. O núcleo já fornece idempotência da execução.

Adicionar o menu ao catálogo compartilhado e à página de acessos. Em `guardaPortal`, mapear somente as operações administrativas deste recurso para o menu novo; a proteção mestre das demais operações `ins` permanece. A migration deve criar o perfil `ins.PORTAL_GERENCIADO` e lhe dar apenas o conjunto necessário. Não conceder esse perfil ou o menu a toda a equipe durante a instalação; a administração faz as concessões pela ficha/setor existente.

Também atualizar a allowlist HTTP do Worker publicado: atualmente ela permite apenas TRT e o conjunto de Pessoas. Uma tela nova sozinha não torna essas operações acessíveis.

### Datas e fechamento

- Exibir e interpretar datas/horas em `America/Sao_Paulo`; armazenar instantes UTC. Não usar implicitamente o fuso do navegador.
- Manter a comparação inclusiva do núcleo. Como o legado compara minutos inteiros e o D1 compara instantes precisos, normalizar novos horários digitados: abertura em `HH:mm:00.000`, encerramento em `HH:mm:59.999`, preservando o minuto final. Não reescrever janelas existentes silenciosamente.
- Validar calendário real, hora, abertura anterior ao fim, semestre válido e ausência de sobreposição que torne ambígua a janela de um mesmo serviço. Permitir atravessar mês/ano; semestre de referência não deriva da data.
- Corrigir datas de uma janela existente com sua versão e auditoria; conservar o semestre de referência e a ligação dos pedidos. Não apagar janela referenciada. Cancelamento de janela futura sem pedidos pode ser explicitamente auditado; não apagar períodos passados como consequência de trocar de regime.
- A validade efetiva é a do recebimento no banco, não a de quando a pessoa abriu a página. O formulário aberto antes do encerramento pode ter o envio recusado depois dele.

## 6. Catálogo do aluno e relógio

Situações visíveis: **Aberto**, **Abre em…**, **Encerrado**, **Sem período programado** ou **Em preparação**. Erro de consulta mostra indisponibilidade para consultar a abertura, sem inventar estado aberto/encerrado. Mostrar texto além da cor.

Preservar a navegação pública do catálogo e pedir login ao entrar no formulário, como solicitado anteriormente. A API atual só atende operações com sessão; portanto, acrescentar uma projeção pública específica de leitura para o catálogo, por exemplo `GET /api/catalogo/formularios`. Ela retorna somente identificador público da rota, rótulo, regime/situação, datas aprovadas e instante do servidor. Sem pessoas, contagens, contatos, configurações internas ou endereços operacionais. Essa exceção não abre operações administrativas a visitantes.

A projeção usa o mesmo motor de serviço/janelas, com cache desabilitado inicialmente, e combina prazo com a disponibilidade real do formulário. Configurar calendário não implementa uma prévia nem libera o ensaio de TRT para alunos. Na fase atual, identificar o envio como ensaio restrito; depois do login, continuar aplicando a autorização efetiva da conta.

Atualizar a informação ao abrir/retomar a página e no próximo limite de calendário, consultando o servidor. Antes de enviar, o backend reconfere o prazo. **A abertura/fechamento automático não depende de rotina diária, Apps Script, Grok ou computador ligado.** Não criar cron para ligar/desligar o formulário.

## 7. Migração gradual sem dois controles concorrentes

Recomenda-se uma fonte por formulário:

| Formulário/estágio | Fonte efetiva do prazo |
| --- | --- |
| TRT do novo portal | D1; manter a configuração existente e o ensaio do mestre até mudança explícita. |
| Apps Script/Google Form ainda em produção | `PERIODOS` e o fluxo antigo, até a migração daquele serviço. |
| Página em preparação | Não aceita envio; não apresentar como aberta por ter datas cadastradas. |

Salvar no D1 **não muda** o prazo de um Apps Script que continua lendo `PERIODOS`. Nesta primeira entrega, itens ainda sob controle do legado ficam para consulta/identificação na tela nova, sem simular que suas datas foram aplicadas. Não sincronizar planilha e D1 nos dois sentidos.

Ao migrar cada formulário: obter snapshot privado da linha `PERIODOS`, mapear o indicador para o código estável, conferir regime/datas/fuso/semestre, importar somente sua configuração e declarar o D1 como fonte antes de liberar a nova rota. Nenhum ID ou URL operacional é copiado para o documento/Git. A configuração do TRT já existente não deve ser substituída por uma importação geral.

Colação recebe editor próprio com semestre de referência. Exclusão recebe prazo de envio mais retificação, ligada ao semestre institucional. Intercâmbio exige rodada própria para modalidades independentes: a unicidade atual de serviço por módulo não deve ser contornada fazendo inclusão/exclusão compartilhar um prazo indevido. Essas particularidades não bloqueiam o primeiro gerenciador com TRT.

## 8. Sequência recomendada de entrega

| Bloco | Conteúdo | Resultado verificável |
| --- | --- | --- |
| 1 — Controle funcional | API agregada, metadados/permissões, menu/editor genérico, projeção do catálogo e integração TRT. | Servidor autorizado salva; aluno vê estado coerente; o banco aceita/recusa na hora correta. |
| 2 — Formulários seguintes | Integrar os editores específicos e a configuração de cada formulário quando ele for migrado. | Colação/Exclusão preservam particularidades; legado permanece operacional até a troca daquele serviço. |
| Conferência/publicação | Validação local, publicação controlada e uma conferência agrupada pelo responsável. | Funcionamento confirmado; depois revisão do Claude, conforme o encaminhamento vigente. |

O primeiro bloco é uma entrega completa, com backend e interface; não publicar somente a tela de datas. Não há necessidade de construir outro framework de testes ou repetir a campanha OAuth/Drive/P3.

**Esforço proporcional:** interface e catálogo público N2-C2; delegação, gravação de calendário e preservação dos dados N3-C2. Reutilizar o núcleo transacional e os testes de janela existentes.

### Verificações necessárias

- Contínuo habilitado/desativado; sazonal antes, no início, no minuto final e depois do prazo; virada de ano e semestre de referência.
- Formato inválido, janela parcial/invertida/sobreposta, troca de regime e desativação sem apagar histórico/pedidos.
- Aluno/visitante sem acesso administrativo, leitor sem escrita, conta de setor sem escrita, permissão revogada entre preparo e batch.
- Duas edições com a mesma versão, falha na segunda janela e repetição da execução sem duplicar calendário/auditoria.
- Página de aluno aberta antes do fechamento; relógio/fuso do computador diferentes; catálogo sem configuração e falha de leitura.
- Fluxo curto no Chromium: configurar, ver o estado no aluno, fechar recebimento, recusar envio e continuar consultando pedidos existentes; claro/escuro e tela pequena.

Usar relógio controlado nos testes de prazo, sem esperar horas/minutos reais e sem mudar o relógio de produção. A homologação funcional não exige refazer todos os logins antigos.

## 9. Publicação futura e preservação

O operador atual de Pessoas exige exatamente 17 migrations e, no modo `-AtualizarPortais`, não aplica migrations. Portanto, não bastará repassar o mesmo comando após incluir metadados novos. Preparar um modo explícito de atualização desta funcionalidade que reutilize conta/UUID/preparo privado, confira backup e versões, aplique apenas a migration aprovada, confira o catálogo de migrations e publique os dois portais.

Preservar o contrato de atualização de interface sem escrita no D1. Não executar novamente a importação de 624 pessoas nem restaurar uma semente fictícia. Comparar cadastro, vínculos, matriz e identidade mestre antes/depois; nenhuma concessão automática. Reversão deve recuperar versões dos portais e, se necessário, somente a configuração de serviços de forma auditada, sem restaurar o banco inteiro sobre alterações posteriores.

Este pedido autoriza **o plano**. Nesta rodada não houve implementação de APIs/telas/migrations, publicação dos portais, mudança de calendário ou operação no Google/D1/Cloudflare. O repositório de Apps Script foi somente lido.

## 10. Fontes conferidas

Legado, no commit analisado:

- [Manual de operação](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/sistemas/painel-servidores/MANUAL_OPERACAO.md).
- [ConfigFormulariosCore.gs](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/painel-servidores/src/ConfigFormulariosCore.gs): leitura, sazonal/contínuo e desativação.
- [ConfigFormulariosUI.html](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/painel-servidores/src/ConfigFormulariosUI.html): lista e editores.
- [Colação](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/painel-servidores/src/ConfigFormularioColacaoGrau.gs) e [Exclusão](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/painel-servidores/src/ConfigFormularioExclusaoDisciplinas.gs): particularidades.
- [AuditoriaPainel.gs](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/painel-servidores/src/AuditoriaPainel.gs): autorização administrativa e gravação auditada.
- [Painel do aluno — Codigo.gs](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/painel-solicitacoes/src/Codigo.gs): cálculo do estado, minuto final, previsão e modalidades.

Plataforma nova, no commit analisado:

- [Estrutura institucional](https://github.com/caiolunardi/GRADIP_Plataforma/blob/7291bbd773b630516ea51580030fe2f14b665fa2/migrations/0002_ins_estrutura_institucional.sql), [operações/perfis](https://github.com/caiolunardi/GRADIP_Plataforma/blob/7291bbd773b630516ea51580030fe2f14b665fa2/migrations/0004_ace_identidade_e_permissoes.sql) e [acesso gerenciado](https://github.com/caiolunardi/GRADIP_Plataforma/blob/7291bbd773b630516ea51580030fe2f14b665fa2/migrations/0049_ace_portal_real.sql).
- [ins.mjs](https://github.com/caiolunardi/GRADIP_Plataforma/blob/7291bbd773b630516ea51580030fe2f14b665fa2/worker/banco/modulos/ins.mjs), [recebimento](https://github.com/caiolunardi/GRADIP_Plataforma/blob/7291bbd773b630516ea51580030fe2f14b665fa2/worker/banco/modulos/sol.mjs) e [testes de prazo](https://github.com/caiolunardi/GRADIP_Plataforma/blob/7291bbd773b630516ea51580030fe2f14b665fa2/tests/banco/regras.test.mjs).
- [Menu/matriz](https://github.com/caiolunardi/GRADIP_Plataforma/blob/7291bbd773b630516ea51580030fe2f14b665fa2/shared/portal-acessos.mjs), [guarda](https://github.com/caiolunardi/GRADIP_Plataforma/blob/7291bbd773b630516ea51580030fe2f14b665fa2/worker/banco/portal-politica.mjs), [gateway publicado](https://github.com/caiolunardi/GRADIP_Plataforma/blob/7291bbd773b630516ea51580030fe2f14b665fa2/laboratorio/trt-demo/worker.mjs) e [operador](https://github.com/caiolunardi/GRADIP_Plataforma/blob/7291bbd773b630516ea51580030fe2f14b665fa2/laboratorio/pessoas-reais/operacao.mjs).
