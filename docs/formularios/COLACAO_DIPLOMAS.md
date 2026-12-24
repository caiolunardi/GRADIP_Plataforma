# Colação de grau e Diplomas — B7

Estado: PR #73 em avaliação pelo responsável, antes do aceite/merge. O head `7c19378` foi revalidado como APTO pelo Grok e publicado para teste segundo o log do operador. A primeira configuração revelou um bloqueio do calendário COL, corrigido posteriormente com novos testes. Depois, o responsável pediu paridade do recebimento e das escolhas com o formulário legado: prazo único, semestre acadêmico e ano automático, implementados com a jornada começando sem configuração. Base do desenvolvimento: main `4a566b511ac8517d7b2ee39e1e206ab2ab45a93c` (03/12/2026). [Correções da auditoria](../correcoes/b7-pr73-20261203/RELATORIO.md) e [correção do calendário](../correcoes/b7-calendario-20261203/RELATORIO.md).

## Escopo

Um único lançamento operacional: formulário, versões e anexos; conferência de identificação em Diplomas, reutilizando a fila e as permissões de Pessoas; encaminhamento; quatro etapas do gerenciador; parser e motor de créditos; documentos, comunicações, lista de formandos e operações em lote. A conta do GRADIP continua usando a raiz institucional já configurada. Drive por secretaria pertence à B11.

O parser e o motor determinista foram adaptados do repositório `Sistemas_IPUSP_GoogleScript`, revisão `01f944dd429880365e681a8cfb2c3746f5243930`. Os originais usados nas comparações estão em `tests/colacao/legado`, com proveniência e SHA-256. PDF.js 6.5.438 tem versão fixada no lockfile e é empacotado com o portal, sem CDN. Licença Apache-2.0 em `public/licenses/pdfjs-dist-LICENSE`.

## Recebimento e identidade

- Em Configurações → Formulários e períodos → Pedido de Colação de Grau, a equipe salva **uma abertura, um encerramento e o semestre da colação** na mesma operação. Não há divisão da tela COL em primeiro e segundo semestre; o prazo pode atravessar semestres ou anos, inclusive dezembro a janeiro. As datas usam a hora civil de Brasília e incluem o minuto de encerramento.
- O semestre de referência AAAAS (apresentado como AAAA/S) é acadêmico: não é inferido das datas de inscrição nem do mês da cerimônia. O servidor deriva dele o ano das habilitações concluídas; o aluno não informa esse ano. Um ano divergente recebido de cliente antigo é substituído pelo ano da referência, validada novamente no batch. Versões históricas não são reescritas.
- A página pergunta **Curso concluído**, com checklist de Psicólogo(a), Bacharelado e Licenciatura, e exige Sim/Não para permanecer matriculado, procuração e antecipação. As habilitações que permanecerão abertas aparecem após Sim; concluir uma habilitação a desmarca e oculta das pendentes. Não pode haver a mesma habilitação nos dois grupos, também na validação do servidor. Não foi criada obrigação de escolher pendência quando a resposta é Sim.
- O portal real nasce em ensaio restrito ao mestre, sem e-mail. A marca de ensaio é persistida por pedido/processo e continua valendo após a liberação; não produz documento oficial nem entra na lista de formandos. `COL_LIBERADO=1` é uma configuração de publicação posterior, fora desta implementação.
- Só pede colação quem está no cadastro (decisão de 07/12/2026: impede pedidos de contas de outras unidades). E-mail fora do cadastro recebe a mesma recusa dos outros formulários (`ALUNO_NAO_CADASTRADO`) e não cria conta, pessoa nem pedido. Quando liberada, a exceção admite apenas a conta Workspace USP verificada de pessoa cadastrada sem vínculo de aluno ativo, para a Colação e o acompanhamento próprio. Não admite conta de setor, não cria cadastro, não dá acesso à equipe nem aos outros formulários. Login por contato alternativo já cadastrado conserva a política anterior.
- O e-mail de acesso é exibido somente para leitura a partir da sessão. A descrição opcional de divergência cadastral é preservada por versão em `sol_textos_restritos`, no campo DIVERGENCIA_APONTADA já existente. A marca booleana de divergência aceita clientes anteriores, e um texto preenchido também aciona conferência/retenção. Limpar o texto não apaga as versões anteriores nem confirma a identidade automaticamente.
- A identificação pode ser confirmada pelo vínculo atual de aluno; divergência ou falta de vínculo vai para a fila humana. O número USP digitado nunca escolhe pessoa ou pasta automaticamente.
- Vincular, criar ou rejeitar exige versão atual e motivo. A opção de tornar o login contato principal é explícita. Login alternativo/Gmail cadastrado não ocupa o campo de e-mail USP; os avisos institucionais preservam esse contato. A declaração de contato alternativo não autoriza e-mail; sem confirmação do semestre de ingresso, grava-se NULL.
- Correções conservam protocolo, acrescentam versão imutável e exigem prazo aberto e conferência ainda não iniciada. O início da conferência é permanente, inclusive após retorno de etapa.
- Enquanto a identificação está pendente, somente a conta remetente pode corrigir ou obter novo bilhete de anexo. Após a confirmação, essas escritas exigem uma conta vinculada à pessoa confirmada, inclusive login alternativo admitido. O remetente que não representa essa pessoa conserva apenas o acompanhamento do protocolo; o formulário não devolve a ele dados nem anexos da versão atual. A decisão sobre o pedido não vincula silenciosamente a identidade do remetente ao cadastro.
- Uma correção que declara divergência fica retida quando já houve encaminhamento ao processo. A ficha, as habilitações e os documentos em uso pela equipe são preservados. A primeira identificação humana de um pedido pendente continua encaminhando a primeira versão elegível, mesmo que ela não seja a versão 1.
- Se a conferência começar entre o recebimento e a reação DP-19, a nova versão permanece no histórico e fica retida. A resposta, o formulário e Meus pedidos informam que ela foi recebida sem ser aplicada à ficha, com o motivo da retenção. Uma tentativa iniciada depois de a conferência começar continua sendo recusada.

## Entrada do gerenciador e pendências

Em Atendimento e solicitações → Colação e diplomas, a entrada é **Selecione a colação de grau**: um card por semestre, com pedidos novos, alunos em andamento, diplomas emitidos e data da cerimônia. **Adicionar nova colação** cria o semestre (ano e semestre; a cerimônia pode ficar para depois) sem mudar a referência atual nem o prazo do formulário; um semestre que já existe é recusado (`COLACAO_JA_EXISTE`).

Ao abrir uma colação (`#/servidor/diplomas?colacao=AAAAS`), as quatro etapas aparecem em abas com a contagem de cada uma: Dados Pessoais, Histórico Escolar, Colação de Grau e Emissão de Diploma. Há busca enquanto se digita e o filtro **Só colação antecipada**. A seleção em lote só existe nas etapas 3 e 4, as que têm ação em lote. O relatório de formandos cobre a colação inteira, qualquer que seja a aba.

Os pedidos que chegaram pelo formulário e ainda dependem de identificação ou de um bloqueio aparecem no início da etapa 1 e somam na contagem dela. O card abre o pedido na janela, já com a decisão de identificação, que reutiliza a busca e as regras da fila de Pessoas e exige a permissão de edição de Pessoas; quem tem acesso somente a Diplomas consulta sem decidir. **Todos os pedidos recebidos** continua listando também os encaminhados, concluídos, rejeitados e cancelados.

### Selo do Psicólogo (Ψ)

Aparece no card de quem está apto a colar grau na Formação de Psicólogo ou já a encerrou. O servidor calcula o campo `selo_psi` a partir dos processos de Diplomas (`worker/banco/selo-psi.mjs`): `ENCERRADO` com a colação realizada na habilitação 0000, `APTO` com os requisitos conferidos, nulo nos demais. Processos cancelados não contam, e os de ensaio só valem dentro de Diplomas. O selo é exibido em Diplomas, Pessoas, Trancamento total e parcial, Exclusão, Habilitações e na lista de BUSP da Graduação. Fica fora do Financeiro (que não precisa desse dado) e dos Intercambistas. Quem se formou sem processo no portal não recebe o selo.

Enquanto uma ação ou consulta está em andamento, a tela B7 sinaliza ocupação e impede outro clique antes de terminar. [Correção, provas e limites](../correcoes/b7-gerenciador-20261204/RELATORIO.md).

## Anexos e leitura

**Aluno:** envia somente RG/CIN e certidão, obrigatórios, em PDF/JPEG/PNG conferidos pelo conteúdo; até 10 MiB por arquivo e dois arquivos por campo. Reuso e retomada também se restringem a esses documentos de identificação. **Equipe:** anexa os históricos completos de Psicólogo(a), Bacharelado e Licenciatura no gerenciador de Diplomas, em PDF, e faz sua leitura/análise. A política é conferida no servidor, incluindo correção, reuso e emissão de novo bilhete; esconder os campos na página não é a única proteção.

Históricos já registrados pela versão anterior são preservados para a equipe e não são oferecidos para reuso/retomada pelo aluno. Corrigir os documentos pessoais não retira o histórico do processo. A substituição pela equipe conserva o arquivo e o vínculo históricos. [Mapa dos campos do legado](../correcoes/b7-campos-aluno-20261203/CAMPOS_LEGADO.md).

Os bytes vão diretamente ao Apps Script. Pedido sem pessoa confirmada usa pasta do protocolo, nunca a pasta de um número declarado. Após identificação, documentos transferidos recebem a pessoa confirmada e movimentação em fila; uma transferência aberta conserva seu destino até concluir. Pastas importadas e ambíguas mantêm a decisão humana já existente. Ao escolher a pasta em Pessoas, os anexos provisórios já identificados entram na fila de transferência para o destino escolhido. Não se troca esse destino enquanto uma movimentação está em execução; tarefas antigas ainda não reservadas são substituídas.

Uma transferência interrompida pode ser retomada com o mesmo arquivo: o SHA-256, tamanho e formato registrados continuam obrigatórios. Renovar bilhete não troca documento nem cria nova versão. Arquivos antigos e suas relações históricas não são apagados.

Leitura pela equipe usa bilhete aleatório de uso único, prazo de dois minutos, hash persistido e autorização revalidada no consumo. Confere sessão, perfil/menu, vínculo atual do documento, sua versão, SHA-256 válido e tamanho positivo de até 10 MiB. Metadados ausentes impedem o consumo; o Apps Script também exige esses metadados e compara resumo e tamanho antes de devolver os bytes. Não recebe ID arbitrário do Drive. A leitura da fila de identificação é distinta da leitura dos processos e versões históricas.

## Gerenciador e análise

Etapas: Dados Pessoais → Histórico Escolar → Colação → Diploma. A confirmação de Dados Pessoais grava as edições e a conferência documental no mesmo batch; documento pendente não é tratado como recebido. A lista tem paginação, filtros e permissões atuais no servidor.

A análise lê o Histórico Escolar Completo do Júpiter com PDF.js e reutiliza o motor legado. APTO/NAO_APTO/CONFERIR são apoio à conferência: a equipe precisa confirmar e avançar a etapa explicitamente. NULL não vira zero; semestres válidos são recalculados. Sem texto, PDF não reconhecido, extração insuficiente, nenhuma regra ativa ou mais de uma aplicável ficam para conferência. O limite de leitura é 200 páginas/10 MiB. Não há OCR.

A Licenciatura mantém conferência manual, como no motor anterior. A combinação Psicólogo+Bacharelado admite o mesmo PDF de Psicólogo somente quando as duas habilitações constam do processo e a equipe escolhe os dois alvos. Curso e habilitação vêm do PDF e das regras, sem selecionar silenciosamente o conjunto mais recente.

Cada análise conserva motor, parser/PDF.js, extração, pessoa/versão, documento/SHA-256, conjuntos e revisões. O servidor aplica novamente as regras e confere a estabilidade da captura no batch. Mudanças entre análise, confirmação e conclusão da conferência impedem usar um resultado superado. Substituir histórico exige a etapa correspondente e nova conferência; decisão manual motivada fica identificada separadamente.

O encaminhamento ocorre depois de confirmar o fato, em transação própria (DP-19), com causa de sucesso revalidada e auditada. Uma falha não desfaz protocolo nem identificação; fica visível como pendência em Pedidos recebidos, com reprocessamento explícito. Repetir uma resposta perdida também pode recuperar a reação, sem duplicar o processo vigente por pessoa/colação. A ficha de pedidos mostra versões e bloqueios. Resolver processo incluído previamente pela equipe exige vinculação explícita da mesma pessoa e colação, com motivo; conferência iniciada conserva o trabalho existente. Incorporação de Pessoas impede colisão de processos vigentes.

## Documentos e comunicações

Certificado na etapa Colação; ofício na etapa Diploma. Modelos Google Docs, dados da cerimônia, signatário e concordância M/F são configurados pela equipe. A cerimônia é guardada por período acadêmico; mudar a referência atual não altera a data dos processos antigos. Não há inferência pelo nome nem signatário real embutido no código.

Marcadores obrigatórios nos modelos:

- Certificado: `{{NOME}}`, `{{RG}}`, `{{GRAUS}}`, `{{CONCORDANCIA}}`, `{{DATA_POR_EXTENSO}}`.
- Ofício: os anteriores e `{{SECRETARIO_NOME}}`, `{{SECRETARIO_PREZADO}}`, `{{SECRETARIO_CARGO}}`, `{{SECRETARIO_TRATAMENTO}}`, `{{SECRETARIO_PROF_DR}}`.

O modelo antigo com assinatura fixa precisa ser adaptado antes da configuração. Geração usa cópia própria e exportação PDF; só a confirmação do adaptador marca o arquivo como recebido e o processo como documento gerado. Repetição e retomada conservam a mesma tarefa/arquivo. Regeneração exige motivo e preserva o anterior.

Convocação e aviso usam o contato institucional corrente da pessoa, sem cópia para endereço apenas declarado. A fila conserva o conteúdo montado ao solicitar o documento ou aviso; alteração posterior de cadastro/modelo/cerimônia não recompõe uma tarefa já preparada. Conferir a necessidade de regeneração ou reenvio explícito nesses casos. A fila distingue solicitação, conclusão e falha; não apresenta uma solicitação como entrega. Lote conserva execução e resultado por aluno e interrompe diante de resposta incerta. CSV e impressão usam nova leitura autorizada dos filtros, com teto explícito de 5.000 processos.

Cancelamento motivado preserva arquivos e histórico, encerra o pedido público e cancela tarefas ainda não reservadas. Se uma tarefa correspondente estiver em execução, o cancelamento aguarda sua conclusão. Retorno de etapa invalida as etapas posteriores e as tarefas pendentes correspondentes; expedição já registrada precisa ser revisada explicitamente antes de retornar.

## Publicação posterior

Na primeira configuração, abrir Formulários e períodos → Pedido de Colação de Grau, informar semestre da colação, abertura e encerramento, habilitar o recebimento e salvar. Referência e calendário são atômicos: uma falha não deixa só metade configurada. A edição exige as permissões atuais de Formulários e de Diplomas; elas são revalidadas na execução. Diplomas → Configurações conserva modelos, cerimônia e signatário e aponta para esse único editor de recebimento.

Calendários e pedidos anteriores são preservados. Consulta, catálogo e envio consideram a janela da referência atual, de modo que uma janela antiga ainda aberta não abre a colação de outro semestre. A operação antiga de salvar apenas a referência é mantida por compatibilidade, mas não é oferecida como segunda configuração pela interface. O formulário de ensaio também respeita o calendário. Configurar datas não muda a restrição de envio ao mestre.

As migrations 0061–0063 são aditivas. O operador inclui as três na atualização com backup e conferência de preservação de Pessoas, permissões e calendário. Não refaz a importação de pessoas nem altera acionadores.

O mesmo Web App/adaptador precisa receber o código da B7 e a autorização de Google Docs, além dos escopos já existentes; o Worker da equipe recebe também a URL do envio/leitura. Não criar outro acionador. Modelos, cerimônia, signatário e regra curricular reais são configuração operacional privada. A branch não altera recursos publicados.

## Validação

Resultados originais estão no [relatório de validação](validacao-b7/RELATORIO.md). A [revalidação após a auditoria](../correcoes/b7-pr73-20261203/RELATORIO.md) conserva os testes independentes originais e separa seus resultados das regressões adicionais. Aprovação local e teste com Google simulado não equivalem à homologação institucional dos modelos, regras e contas reais.


## Configuração completa do recebimento — contrato da API

`COL.CONFIGURACAO.SALVAR` aceita `{periodo, versao, recebimento: {versao, ativo, janela: {id, versao, abertura, encerramento}}}`. As três versões correspondem à referência COL, ao serviço e à janela. Datas são valores `datetime-local` de Brasília; período é AAAAS. A operação reutiliza a validação e a escrita de calendário INS dentro do batch COL e cria o período institucional ausente. Omitir `recebimento` mantém o contrato anterior de referência.

Conflito de versão, sobreposição, datas inválidas, falta de permissão ou falha em qualquer escrita recusam o conjunto. A mesma execução perdida pode ser confirmada sem novo evento nem janela duplicada. A leitura devolve referência, recebimento, versões e histórico autorizado; a página restaura tudo após recarregar. [Correção e evidências](../correcoes/b7-formulario-legado-20261203/RELATORIO.md).
