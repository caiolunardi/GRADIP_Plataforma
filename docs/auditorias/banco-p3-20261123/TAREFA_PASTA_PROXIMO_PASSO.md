# Fila vazia confirmada; fixture sintetica de pasta para H-31

23/11/2026. O responsavel executou diagnosticarCicloP3: HTTP 200/SUCESSO, zero tarefas, CONEXAO_OK_FILA_VAZIA. Token e transporte do Apps Script ao Worker funcionaram. A guarda da conta executora, efeito Google e conclusao continuam pendentes porque nao havia tarefa.

## Fixture preparada

Uma tarefa **DRIVE.PASTA.CRIAR**, ligada a uma pasta provisoria sintetica sem aluno ou pedido real, como as fixtures do roteiro original p3_fila.test.mjs. O nome sera `GRADIP - Ensaio P3 - <8 caracteres do UUID>`. O destino e somente o ID de **PASTA_RECEBIDOS_ID da homologacao**, informado privadamente no PowerShell. O ciclo cria uma pasta vazia abaixo dela; nenhum e-mail e enviado e nenhum arquivo/documento e criado por esta tarefa.

Nao existe operacao publica de criacao generica de tarefas no pacote P3: os modulos de dominio, que as criariam pela API, sao do P4. Esta e carga **sintetica de homologacao H-31**, por SQL revisado, com trilha AUD.MANUTENCAO.REGISTRAR, nunca rotina de negocio ou nova API. O responsavel executa pelo perfil institucional, D-040. Nao e migration nem mudanca de esquema. As 14 migrations, codigo e configuracao do Worker permanecem intactos.

O SQL registra a raiz de teste em doc_pastas (ou reutiliza a referencia existente apenas se RAIZ/NO_DRIVE/sem pessoa), a pasta filha PROVISORIA_PEDIDO/AGUARDANDO_CRIACAO e a tarefa PENDENTE em int_tarefas, modulo doc. Tudo e uma transacao com evento e alteracoes; nomes, ID operacional e payload ficam omitidos nos valores da trilha de manutencao. A reacao doc original atualiza a pasta na conclusao do adaptador. O estado permanece como evidencia; nao ha limpeza automatica que apague a pasta Google ou a trilha.

## Operacao do responsavel

O bloco do chat exporta para o preparo privado: conferir_preflight.mjs, FONTES_ADMISSAO.json, fixture_pasta_p3.mjs, semear_tarefa_pasta.mjs e semear_tarefa_pasta.ps1. Nao faz checkout/merge/pull no repositorio de trabalho.

O invólucro pede apenas o valor de PASTA_RECEBIDOS_ID, nao a URL. Nao cole esse ID no chat. Plano tarefa-pasta-plano.json preserva a pasta pai e os UUIDs da carga fora do Git. Repeticao usa o mesmo plano; nao o apagar para criar outra tarefa. Semear confere 63 fontes originais, prova P2/preparo/conta/nome/UUID, Worker/HTTP localmente registrados, 14 migrations/catalogo/checksums/FK. Antes da escrita, salva bookmark e exportacao SQL privados e reconfirma o alvo. Executa somente o SQL da fixture; nao executa o Apps Script nem publica o Worker. Confere o resultado e remove o SQL privado apos confirmar; backup e plano ficam no pacote privado.

Uma resposta perdida depois de gravar e retomada pela verificacao dos mesmos IDs, sem inserir novamente; tarefa ja executada tambem nao e recriada. Estado parcial, raiz divergente ou conteudo alterado e recusado. A pasta pode estar PENDENTE/EM_EXECUCAO/CONCLUIDA quando o plano e retomado: isso nao e prova do efeito Google, que e conferido pelo ciclo e pelo registro posterior.

Apos **semeadura_tarefa_p3 OK**, executar de novo **diagnosticarCicloP3** no Apps Script institucional. Enviar os dois JSONs sanitizados. Se ele executar DRIVE.PASTA.CRIAR com SUCESSO e conclusao aceita, verificar visualmente a pasta vazia com o nome do resumo dentro dos recebidos. Nao criar gatilho nesta etapa. Se outra tarefa aparecer, registrar seu tipo e nao atribuir o resultado a esta fixture.

## Verificacao local

19/19 controles da carga (SQLite real/CLI simulado), incluindo alvo/fontes divergentes, FK, backup, resposta perdida/retomada, repeticao sem duplicar e rollback na falha final. Prova adicional pela API original de 5c8376c: conta errada recusada, conta correta reservou, conclusao SUCESSO, tarefa CONCLUIDA e reacao doc atualizou a pasta para NO_DRIVE, segunda reserva vazia e duplicacao recusada. Google/efeito simulados; nenhum acesso remoto do auditor. Evidencias em VALIDACAO_TAREFA_PASTA.json.

O ensaio com Wrangler real usa exclusivamente D1 local. PowerShell 5.1 e inspecionado, nao executado neste Linux. O resultado da carga/Drive reais depende do responsavel. H/E restantes, incluindo H-51 a H-56, parametros separados propostos e aceite integral do P3 continuam pendentes.
