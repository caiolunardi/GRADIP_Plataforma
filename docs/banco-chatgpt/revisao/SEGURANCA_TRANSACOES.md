# Segurança, contratos de serviço e evidência

## I — Identidade, perfis e autorização

A fronteira de autenticação é o backend. O Google Identity/Authorization Code futuro exige verificar a assinatura com chaves do emissor, iss, aud, exp, nonce/state quando aplicáveis, domínio hospedado (hd) para a política institucional, além de fluxo CSRF compatível com a sessão. A identidade canônica do Google é sub sob emissor normalizado. E-mail de navegador não é prova de login, e o encaminhamento para a pessoa precisa de política de vinculação e tratamento de colisões. Aliases e edição de e-mail não alteram conta OIDC. Sessões de aplicação devem ser rotacionáveis, revogáveis, seguras, com expiração e cookies adequados conforme desenho aprovado. [Validação de credenciais Google no servidor](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

O laboratório recebe uma identidade sintética por adaptador de teste. Não usa Google real nem session store. Cada operação lê o vínculo e grant atuais; usa unidade exata, sem herança implícita de unidade-pai. Sem grant vigente, só cabem respostas sem dados. Ler e gravar são autorizações distintas. Os contratos representativos têm parâmetros vinculados e listas explícitas de campos. As views ajudam a escrever a consulta, mas não isolam SELECT amplo de um cliente com acesso direto ao banco. Somente o serviço Worker poderá ter a credencial do banco. SQL de manutenção exige trilha e autorização próprias.

Cada organização pode ter colaboradores de departamento, unidade, setor ou equipe com direitos diferentes. O modelo usa vínculo ativo da classe proposta e concessão por operação/unidade. Não dá competência a docente para publicação só pelo vínculo, nem concede acesso de rotina a dados de saúde. Afinamento por tipo de solicitação, designação delegada e acesso de contas de setor/egressos dependem de decisão e casos específicos. Middleware de autenticação, abertura da página e precedência de rotas não substituem a guarda por objeto.

| Perfil / contexto | Ação / recurso | Resultado no laboratório | Evidência |
| --- | --- | --- | --- |
| Aluno titular vigente | GET pedido próprio | Projeção pública do titular | S01 / W01 |
| Aluno vigente diferente | GET pedido alheio | 404 uniforme, sem campo adicional | S01 / W01 |
| Servidor com grant de leitura ou gestão na unidade | GET dado de pedido | Projeção mínima, sem justificativa | S01 / W01 |
| Revisor com request.read_restricted naquela unidade | GET restrito | Conteúdo permitido, sem exportação em lote | S01 / W01 |
| Servidor de outro escopo, sem vínculo, vínculo encerrado ou grant revogado | GET dado protegido | 404 uniforme; nenhuma leitura de dados | S01 / W01 |
| Sem identidade ou conta desabilitada | Rota Worker | 401 de autenticação | W01 |
| Gestor legítimo vigente | Escrever com versão atual | Lote inteiro, auditoria e histórico conforme ato | T01/T04/T05 |
| Sem grant, expirado, revogado após leitura, unidade diversa, identidade inexistente | Escrever ou recuperar resultado idempotente | Negação antes de exibir versão/resultado, sem mutação | S02/W01 |
| Gestor autorizado com versão antiga | Transição com CAS | 409, sem job, evento ou incremento novo | T01/T03/W01 |
| Pessoa autenticada sem vínculo acadêmico ou egresso | Recurso institucional ou petição de ingresso | Negação padrão para pedido comum. Petição/fluxo provisório pendente | L03/L05 |

S01/S02 passaram em SQLite e D1. W01 confirmou os códigos HTTP em Request/Response dentro do workerd, a projeção de campos da leitura comum e o acesso restrito com concessão ativa. O mesmo cenário confirmou uma transição autorizada, a recusa após revogação e o conflito por versão antiga. A identidade foi fornecida pelo adaptador de teste. [Evidência do Worker](../evidencias/r5-d1-worker-linux.log).

### Classificação e campos

| Grupo de dados | Acesso previsto | Forma e retenção |
| --- | --- | --- |
| Identificador interno, status e protocolo de pedido | Titular autenticado ou equipe no escopo | Projeção explícita, sem cache público; indicador agregado separado |
| Contato, Nº USP, histórico de currículo e data acadêmica | Finalidade acadêmica específica | Separar índices de busca e trilhas. Identificadores não são senhas |
| Justificativa, nota administrativa e texto de saúde incidental | Grant restrito, por finalidade e necessidade na unidade | Versão em tabela restrita e migração conservadora das notas anteriores. Retenção e autorização de expurgo devem ser deliberadas |
| Arquivos, histórico PDF, RG e conteúdo extraído | Custódia e finalidade próprias, link limitado | Sem expor identificador operacional em respostas gerais ou logs; verificar autorização renovada no download. Criptografia com custódia a avaliar |
| Auditoria e idempotência | Auditoria e execução internas, acesso mínimo | JSON de estado/versão/dados técnicos sem textos. Usar HMAC para assinatura de payload sensível sob chave controlada. Mesmo protegido, vínculo é dado pseudonimizado. Versionar chave e TTL no produto |

## J — Unidade de trabalho

Cada mutação deverá validar o corpo, obter identidade e entrar em lote DB com grant e invariantes incluídos. Um update que muda zero linhas é detectado imediatamente no mesmo lote para impedir inserções posteriores sem alteração real. Atos com estado precisam de versão esperada e transição do tipo. Uma repetição autorizada com chave e payload iguais devolve o resultado; chave igual e payload diferente recusa antes de mudar o domínio. Reserva, mudança, histórico/auditoria e job compõem a mesma fronteira local. No laboratório, a origem do protocolo e as chaves de transporte são sintéticas. A produção ainda deve alocar protocolo e identificadores no backend, publicar os oráculos de D3 e escolher desempate após revogação concorrente.

| Ato | Pré-condição/autorização | Mutação, efeitos e falhas |
| --- | --- | --- |
| Enviar pedido | Titular ou gestor competente, tipo, janela/pessoa e declaração compatíveis; chave por conta/operação | Cria pedido, itens ou detalhe, nota restrita, evento e recibo no outbox. Cardinalidade e confirmação de duplicata fazem parte do contrato. Erro invalida o lote. |
| Transição/nota do pedido | Grant de gestão e versão do objeto, unidade exata | Atualiza versão, preserva data de conclusão quando edição não reabre. Trilha registra mutação; histórico só se muda estado; aviso opcional é job. |
| Decisão de um item | Papel de gestão, item de exclusão de sua unidade e versão do item | Muda decisão e sua versão, registra evento. Agregados devem decidir a granularidade, sem deduzir automaticamente regra geral do gerenciador ausente. |
| Progredir colação | Conta administrativa, grant de etapa no escopo e caso válido | Atualiza etapa e auditoria, cria job de preparação de diploma ao chegar à emissão. Pré-condições acadêmicas completas e anexos de D3 seguem pendentes. |
| Publicar grade | Grant de publicação, versão do ciclo, submissões ratificadas | Copia projeção e sela revisão no mesmo lote; falha por ciclo velho, falta de slots ou guarda de escopo. Correção gera outra edição; primeiro snapshot fica íntegro. |
| Reservar/encerrar job | Grant de executor válido e escopo do alvo, token, lease | Compare-and-swap de job e tentativa. Resultado incerto impede novo claim. Escopo dos jobs de objeto documental sem pedido e reaper/reconciliação futura precisam de contrato adicional. |

A guarda de publicação mínima confere fonte e imutabilidade. Um escritor de baixo nível ainda pode pular decisões de completude e versionamento, por exemplo criando pedido geral sem os filhos. A unidade de trabalho do serviço é parte da proteção. Este laboratório cobre atos representativos e não expõe essas funções diretamente como SQL para clientes.

## K — Auditoria

A alteração confirmada acompanha o evento no mesmo lote. Auditoria sem valor sensível, identificada por ator, concessão, entidade, operação, instante e correlação, com estado ou versão quando aplicável. A trilha e histórico resultam de triggers SQL ou de inserção explícita dentro do lote de uma função de domínio. Logs de leitura/negativa são canal separado: abortar o negócio deixa trilha de segurança best-effort conforme política, sem simular ato sucedido. Append-only da DDL protege o escritor ordinário. Acesso privilegiado pode mudar schema, backup e arquivos; ancoragem externa, serviço custodiante, retenção e verificação de adulteração não foram demonstrados. Evitar logar payload e chave HMAC.
