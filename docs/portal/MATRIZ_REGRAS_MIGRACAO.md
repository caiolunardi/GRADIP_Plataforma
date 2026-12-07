# Matriz de regras — migração para pares funcionais

Complemento do [cronograma](CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md), 30/11/2026. Fonte antiga fixada em `01f944dd429880365e681a8cfb2c3746f5243930`. Classificações: **observado** = comportamento de código/documentação; **decisão registrada** = orientação funcional identificada; **proposta** = desenho da plataforma; **lacuna** = sem fonte suficiente. Uma regra observada não é, por si, norma acadêmica aprovada.

Esta matriz seleciona os comportamentos que mudam a implementação/ordem; não substitui inventário de todos os campos nem auditoria integral do código. Cada pacote detalha entradas/estados/testes antes de implementar e registra divergências sem corrigi-las silenciosamente.

**Uso obrigatório em conjunto com a [premissa de paridade](PREMISSA_DE_PARIDADE_COM_LEGADO.md), reafirmada em 04/12/2026.** Esta matriz é um inventário inicial; cada entrega verifica os contratos, os campos e o fluxo do sistema correspondente e registra suas evidências. Decisões posteriores já autorizadas prevalecem sobre os comportamentos antigos afetados; não presumir paridade completa só porque o item consta desta tabela.

## Regras transversais e solicitações

| ID | Regra identificada | Formulário/aluno | Gerenciador/equipe e destino novo | Natureza / fonte |
| --- | --- | --- | --- | --- |
| COM-01 | Identidade do pedido vem da sessão; cadastro é consultado para pré-preencher, não prova titularidade por nº USP digitado. | Consulta própria e envio da conta autenticada. | Acesso por operação/menu; dados de terceiros só no escopo administrativo. Preservar o contato Google alternativo já autorizado no portal novo. | Observado no legado + decisão posterior do portal; [S02], [S04], [S07], [S08], [N01]. |
| COM-02 | Prazo deve ser revalidado no envio; Colação/Exclusão têm referência e campos específicos. | Não basta a página ter sido aberta antes do fim. | Configurar período/regime pelo serviço; erro de configuração não abre recebimento. | Observado/proposta vigente; [S04], [S07], [S08], [N02]. |
| COM-03 | Repetição e concorrência não são uma solicitação nova. | Mesma intenção devolve comprovante persistido. | Versão lida confere no batch; preservar autor, antes/depois e resultado incerto. | Observado na Colação 2.x, generalização implementada no núcleo; [S09], [N03]. |
| COM-04 | Falha de recibo não invalida pedido gravado. | Comprovante e Meus pedidos continuam verdadeiros. | Exibir estado do envio e confirmar reenvio incerto; concluir e avisar não são sinônimos. | Observado; [S02], [S03], [S05], [S09]. |
| COM-05 | Pedido recebido não é ato acadêmico deferido/efetivado. | Mostrar situação real do requerimento. | Conclusão registra atendimento humano; portal não opera sozinho o Júpiter. | Decisão registrada/proposta do projeto; [S09], [N04]. |
| COM-06 | Pendência no painel e no gerenciador pode divergir no legado. | Um estado público coerente. | No D1, usar o critério de estado autorizado e mapear situações antigas; não presumir que string vazia equivale a concluído. | Divergência observada, DP-14 documentada; [S05], [N03]. |
| COM-07 | Cada serviço deve ter uma fonte ativa durante a virada. | Link antigo deixa de receber no corte daquele serviço. | Migrar pendentes/histórico aplicável sem duplicar pessoas e sem disparar avisos antigos. | Proposta de migração; [N05]. |

## Trancamento Total — B1

| ID | Regra identificada | O que o par novo precisa entregar | Natureza / fonte |
| --- | --- | --- | --- |
| TRT-01 | Nome, nº USP, ingresso 2000–ano corrente, e-mail de contato, justificativa opcional até 4.000 e confirmação positiva. | Validação de servidor, declaração versionada e pré-preenchimento. O ensaio atual do mestre não cria vínculo ALUNO nem inventa ingresso. | Observado; `registrarSolicitacao`; [S02], [N01]. |
| TRT-02 | Já há pedido pendente: confirmação explícita permite outro. | Revalidar dentro da gravação, e não só exibir um aviso local. | Observado; [S02]. |
| TRT-03 | Recibo ao e-mail da sessão com CC para contato diferente; aviso administrativo independente da conclusão. | Estados separados do pedido e da mensagem; concluir sem avisar e avisar sem concluir. | Observado; [S02], `salvarPedido` em [S03]. |
| TRT-04 | Concluir/reabrir, busca e relatórios por ingresso/ano/mês. Reabertura limpa a data de conclusão corrente no legado. | Fila e histórico já existem no piloto; completar comunicação/relatórios e guardar cada transição, não apagar sua evidência. | Observado; `obterRelatorio`, `buscarHistorico`, `salvarPedido` em [S03]. |

## Abertura de Habilitações — B2

| ID | Regra identificada | O que o par novo precisa entregar | Natureza / fonte |
| --- | --- | --- | --- |
| HAB-01 | Pelo menos uma de Bacharelado/Licenciatura; pode pedir ambas. Ingresso 2000–ano corrente e pergunta sobre trancamento anterior. | Campos canônicos e habilitações próprias, não um texto livre sem validação. | Observado; `validarProgramas_`, `validarAnoIngresso_`, `registrarSolicitacao` em [S04]. |
| HAB-02 | Pedido pendente que compartilhe algum programa exige confirmação de novo envio. | Identificar interseção dos programas no servidor; confirmação vale para o novo pedido concreto. | Observado; [S04]. |
| HAB-03 | Concluir, reabrir, anotar e avisar são ações da equipe; leitor não grava. Observações têm limite de 2.000 no gerente documentado. | Mesmo padrão de fila/detalhe do TRT com contrato específico de notas e comunicação. | Observado; [S05], [S06]. |
| HAB-04 | Histórico 2021–2022 é consulta; relatórios somam as duas bases. Pedido com duas habilitações conta em ambas. | Importação com origem e sem habilitar edição do arquivo antigo; total por habilitação pode exceder pedidos. | Observado; [S05], [S06]. |
| HAB-05 | Gerente considera pendente tudo que não contém “conclu”; painel antigo só conta “pendente”. Data após reabrir difere de TRT. | Registrar mapeamento aceito/decisão aplicável, em vez de impor uma equivalência silenciosa. | Divergência e decisão pendente na arquitetura; [S05], [N03]. |

## Catálogo e pedidos de disciplinas — B3/B4/B5

| ID | Regra identificada | O que o par novo precisa entregar | Natureza / fonte |
| --- | --- | --- | --- |
| CAT-01 | Código cadastrado usa nome da base; código antigo resolve para o atual; nome externo é informado quando o código não existe. | Catálogo mínimo com aliases e administração/importação própria; preservar código/nome declarados no pedido para histórico. | Observado; `validarDisciplinas_` em [S07], [S08]. |
| EXC-01 | Sazonal, com janela de envio e datas de retificação do semestre; faltas fecham o formulário. | Editor específico de períodos; retificação não vira sinônimo de fim da janela. Texto do requerimento usa os dois conceitos. | Observado; [S07], [S07D]. |
| EXC-02 | De 1 a 6 disciplinas, sem repetição; turma livre até 20 caracteres; uma ou mais habilitações, ingresso e previsão de conclusão. | Um pedido com itens vinculados, conservando agrupamento e turma textual (inclusive “01”). | Observado; [S07]. |
| EXC-03 | Disciplina que já está pendente gera aviso, não bloqueio; múltiplos pedidos são permitidos. | Histórico próprio e aviso equivalente; não converter em impedimento acadêmico novo. | Observado; [S07D]. |
| EXC-04 | Atendimento por ordem de chegada; o legado agrupa linhas por Pedido ID e o pedido pendura enquanto há item não concluído. Exclusão processada é descrita como irreversível. | Atendimento por item e estado agregado; confirmar ações adicionais do gerente ausente antes da implementação. Não copiar o botão Reabrir do TRT para Exclusão. | Observado + lacuna do gerente; [S07D], [N06]. |
| TRP-01 | Créditos matriculados: 1–99. “Ficará com menos de 12?” e “concluirá o curso?” são respostas do aluno. | Guardar as declarações e permitir análise humana; não inventar leitura da matrícula nem deferimento automático. | Observado; `validarCreditos_`, `registrarSolicitacao` em [S08]. |
| TRP-02 | Até 6 disciplinas na ordem de preferência; aliases e duplicação validados; justificativa opcional até 4.000. | Ordem persistida e mostrada à equipe; catálogo compartilhado com EXC e conteúdo do pedido preservado. | Observado; [S08], [S08D]. |
| TRP-03 | Pedido adicional é permitido até o fim do prazo; declaração muda por semestre. | Guardar a versão da ciência e tratar vários pedidos da mesma pessoa sem sobrescrever. | Observado; [S08D]. |
| TRP-04 | Estados/decisões depois do pendente não estão na fonte versionada. | Levantar resultados, reabertura/recusa, unidade de decisão e comunicação antes de fechar o gerente. | Lacuna explícita, L-01; [N06]. |

## Colação, identificação e documentos — B7

| ID | Regra identificada | O que o par novo precisa entregar | Natureza / fonte |
| --- | --- | --- | --- |
| COL-01 | Cadastro não confirmado não impede protocolar no prazo. | Receber com identidade da sessão, pendência segregada e comprovante; ajustar o wrapper atual sem dar acesso administrativo a quem não tem cadastro. | Decisão funcional registrada; [S09], [S09D], [N01]. |
| COL-02 | Protocolo por colação, mesma chave retorna o mesmo pedido; semestre de referência é explícito e não vem do mês do envio. | Protocolo persistido/relido, idempotência e calendário próprio. | Observado/decisão; [S09], [S09D]. |
| COL-03 | Pelo menos uma habilitação concluída; pendente não pode ser concluída ao mesmo tempo; procuração exige identificação do procurador. | Conferências no servidor e conteúdo versionado, contatos e demais declarações. | Observado; [S09D]. |
| COL-04 | Corrigir só no prazo, sem conferência iniciada e com alteração real; preservar protocolo e decisões. | Nova versão, guardas de concorrência e possibilidade de retenção para a equipe se houver cruzamento com a conferência. | Decisão/observado; [S09], [S12]. |
| COL-05 | Documentos antigos não podem ser apagados silenciosamente por igualdade de nome. | Escolha de reutilizar/atualizar/adicionar com proveniência por pessoa/pedido/versão; separar documento enviado e conferido. | Decisão registrada e requisito de evolução; [S09D], [S11]. |
| COL-06 | Código candidato usa PDF/JPEG/PNG pelo conteúdo, 10 MiB por arquivo, até 5 por envio e SHA-256. | Reutilizar `doc`/bilhetes/transferência existentes, conferir hash/titularidade e recuperar falha sem nova solicitação. Não usar MIME declarado como prova. | Observado no candidato e implementado no núcleo documental; [S09], [N07]. |
| PES-01 | Fila de identificação é restrita; vincular/criar/rejeitar exige versão e conferência humana. | Nova fila em Pessoas; a conferência de fichas existentes não a substitui. Semestre de ingresso não é inventado pelo ano informado. | Decisão/observado; [S10]. |
| PES-02 | Rejeição precisa de motivo público; cadastro aprovado e deferimento são coisas diferentes. | Mostrar o motivo pertinente ao aluno e preservar privacidade de terceiros; falha de aviso não desfaz decisão. | Decisão/observado; [S10], [S09]. |
| PES-03 | Busca combinada com ano/semestre de ingresso; CSV/PDF abrangem todo o resultado, não só a página/limite de tela. | Completar no B3 e preservar matriz/cores/ficha existentes; exportar sob autorização atual, sem criar arquivos no Drive desnecessariamente. | Observado; [S10P]. |
| DIP-01 | Quatro etapas reais, calculadas no servidor: Dados Pessoais, Histórico, Colação e Diploma. | Conferências, avanços e retornos permitidos; não apenas quatro abas visuais. | Observado; `obterEtapaAtual_`, funções de avanço/retorno em [S11]. |
| DIP-02 | Encaminhador só aplica versão elegível; já encaminhada é idempotente, correção após início pode ser retida. | Processo único por pessoa/colação e transferência controlada de documentos; bloqueios visíveis e recuperáveis. | Observado; [S12]. |
| DIP-03 | Gerente usa pasta compartilhada por pessoa; presença de arquivo não prova que pertence a determinada colação. | Preservar referências importadas; ligar cada evidência ao processo e não apagar pasta/documento de outra colação. | Observado, lacunas de integridade documentadas; [S11]. |
| DIP-04 | Certificado, ofício do processo, lista de formandos, convocação e aviso de diploma, inclusive lote. | Modelos/assinantes aprovados, resultado por item e estado de envio; gerar não equivale a enviar. | Observado; `gerarDocumento`, `gerarZipDocumentos`, `gerarListaFormandos`, funções de e-mail em [S11]. |

## Regras Curriculares, Estrutura e Grade — B6/B10/B11

| ID | Regra identificada | O que o par novo precisa entregar | Natureza / fonte |
| --- | --- | --- | --- |
| RC-01 | RASCUNHO/ATIVO/INATIVO; correção de ativo é auditada e motivada; análises precisam de regra estável/reproduzível. | Gerenciador de regras + seleção e revisões; não recalcular silenciosamente análise antiga com regra nova. | Observado; [S13], [S14]. |
| RC-02 | Simulador: branco zero, obrigatórias exatas, sobra eletiva compensa livres só quando permitido, grupos por tipo e habilitação própria. | Configurador e simulador entregues juntos; respostas ficam no navegador e resultado é estimativa. | Decisão registrada no legado; [S15]. |
| RC-03 | Motor reconcilia identidade/documento, seleciona conjunto e avalia tempo/requisitos/grupos. CONFERIR prevalece sobre NAO_APTO, que prevalece sobre APTO. | Reaproveitar funções/casos deterministas, registrar conjunto/revisão/parser; erro ou ambiguidade não produz APTO. | Observado; `historicoAvaliarHabilitacao_` e agregação em [S13]. |
| EC-01 | CSV preferencial; PDF complementa e pode exigir OCR/revisão. Origem oficial, ajustes e observações são distintos. | Importação com prévia/assinatura, seleção de conteúdo e histórico; não sobrescrever correção manual por inferência. | Observado; [S16]. |
| EC-02 | Período ideal é semestre do curso; oferecimento é semestre do ano. Lista para outros cursos tem identidade própria. | Catálogo/estrutura e preparação de grade respeitam essas diferenças e a oferta efetiva. | Observado; [S16]. |
| GH-01 | Envio/abertura de semestre e reenvio preservam o anterior; secretarias preenchem seus departamentos. | Operação controlada, escopo por setor e histórico; não copiar o apagamento de planilha como modelo de atualização do D1. | Observado + adaptação proposta; [S16], [S17]. |
| GH-02 | Conflito verificado de Eletiva/Livre com Obrigatória do mesmo semestre ideal; práticas têm comportamento próprio. | Preservar esses testes, sem anunciar detecção universal de conflitos que o legado não faz. | Observado; [S17]. |
| GH-03 | Grade pública/PDF não inclui observações internas; anos anteriores têm origem própria. | Preenchimento e gerenciador completos antes da consulta substituir a prévia; decidir publicação viva versus versão publicada. | Observado e decisão pendente; [S17], [N03]. |
| GH-04 | Proposta de docente/ratificação do novo protótipo não é um fluxo legado comprovado. | Especificar atores, estados e efeitos; não tomar aparência da prévia como regra aprovada. | Proposta; [N04]. |

## Lacunas e evoluções fora da paridade direta

| ID | Evidência disponível | O que não pode ser inferido |
| --- | --- | --- |
| LAC-01 | EXC/TRP: formulários e leitura de pendências. | Fluxo completo de seus gerenciadores, estados finais extras, recusa/devolução e reabertura. [N06]. |
| LAC-02 | BUSP: card, chave e pendências. | Campos, taxa, comprovante, emissão, retirada e estados administrativos. Código dos dois lados não está no inventário. [S01], [N06]. |
| LAC-03 | Intercâmbio: inclusão/exclusão e card agregado. | Elegibilidade/domínio de login, documentos, etapas/decisões e relação de períodos. Código dos dois lados não está no inventário. [S01], [N06]. |
| LAC-04 | Gerenciador de Ofícios tem somente especificação de ideia. | Um aplicativo existente pronto para portar. Não confundir com gerar ofício dentro do processo de diploma. [S18]. |
| LAC-05 | Aproveitamento/financeiro/extensão constam da visão futura do portal. | Regras operacionais completas ou desenvolvimento já autorizado por existir um menu. [N04]. |

## Fontes, com revisão fixada

### Legado

Os links apontam para a revisão lida. Funções citadas são localizadores, não APIs que o portal novo deva expor diretamente.

[S01]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/ARQUITETURA_GERAL.md
[S02]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/trancamento-total/formulario/src/Codigo.gs
[S03]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/trancamento-total/gerenciador/src/Codigo.gs
[S04]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/abertura-habilitacoes/formulario/src/Codigo.gs
[S05]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/sistemas/abertura-habilitacoes/REGRAS_E_CONTRATOS.md
[S06]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/sistemas/abertura-habilitacoes/FLUXOS.md
[S07]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/exclusao-disciplinas/formulario/src/Codigo.gs
[S07D]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/sistemas/exclusao-disciplinas/README.md
[S08]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/trancamento-parcial/formulario/src/Codigo.gs
[S08D]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/sistemas/trancamento-parcial/README.md
[S09]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/sistemas/pedido-colacao-grau/RECEBIMENTO_2_0.md
[S09D]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/sistemas/pedido-colacao-grau/DECISOES.md
[S10]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/sistemas/busca-alunos/FILA_CADASTRO.md
[S10P]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/sistemas/busca-alunos/MANUAL_OPERACAO.md
[S11]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/emissao-diplomas/src/DiplomasBackend.gs
[S12]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/emissao-diplomas/src/DiplomasEncaminhador.gs
[S13]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/emissao-diplomas/src/HistoricoMotor.gs
[S14]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/painel-servidores/src/ConfigRegrasCurriculares.gs
[S15]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/sistemas/painel-solicitacoes/CONTAGEM_DE_CREDITOS.md
[S16]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/sistemas/estrutura-curricular/CONTRATOS_E_FLUXOS.md
[S17]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/sistemas/planilha-grade-secretarias/MANUAL_OPERACAO.md
[S18]: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/sistemas/gerenciador-oficios/README.md

### Portal novo

[N01]: https://github.com/caiolunardi/GRADIP_Plataforma/blob/9a614428a52633b1e2cddfd76ecf8285fca39d17/laboratorio/trt-demo/worker.mjs
[N02]: https://github.com/caiolunardi/GRADIP_Plataforma/blob/9a614428a52633b1e2cddfd76ecf8285fca39d17/docs/portal/FORMULARIOS_E_PERIODOS.md
[N03]: https://github.com/caiolunardi/GRADIP_Plataforma/blob/9a614428a52633b1e2cddfd76ecf8285fca39d17/docs/banco/REGRAS_DE_NEGOCIO.md
[N04]: https://github.com/caiolunardi/GRADIP_Plataforma/blob/9a614428a52633b1e2cddfd76ecf8285fca39d17/docs/portal/ROADMAP.md
[N05]: https://github.com/caiolunardi/GRADIP_Plataforma/blob/9a614428a52633b1e2cddfd76ecf8285fca39d17/docs/banco/ESTRATEGIA_MIGRACAO_LEGADO.md
[N06]: https://github.com/caiolunardi/GRADIP_Plataforma/blob/9a614428a52633b1e2cddfd76ecf8285fca39d17/docs/banco/RISCOS_E_LACUNAS.md
[N07]: https://github.com/caiolunardi/GRADIP_Plataforma/blob/9a614428a52633b1e2cddfd76ecf8285fca39d17/worker/banco/modulos/doc.mjs
