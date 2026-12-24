# Pessoas reais e acessos do portal

**Estado em 29/11/2026:** o responsável executou a revisão `8d4623c` e enviou o JSON final OK da conversão do D1 e da publicação dos dois portais. Foram conferidas 624 pessoas, 625 vínculos, 7 setores, 5 caixas e 168 referências de pastas, com mestre preservado e FK zero. Ver [registro sanitizado da operação](../../docs/pessoas/real/OPERACAO_INFORMADA_20261129.json). O roteiro abaixo fica como procedimento de manutenção/retomada; não é necessário repetir uma carga concluída.

Conversão autorizada pelo responsável em 29/11/2026: o D1 atual do piloto passa a ser a base efetiva de Pessoas. Seus dados reais substituem o cadastro acadêmico fictício do administrador. As três planilhas ficam fora do Git.

O alvo continua com o nome técnico `gradip-demo-congregacao-20261130` e com seu UUID original, conferido contra o preparo privado. Os dois URLs existentes continuam os mesmos. A homologação P3/B5 não é consultada nem alterada.

## Instalar Formulários e períodos — rodada 151

Para a base real já importada: `ImportarPessoas.ps1 -AtualizarFormularios`. Confere a custódia e os 17/18 nomes/checksums, faz backup adicional da base real, aplica somente 0050 e publica os dois portais. Preserva pessoas e permissões; não concede o menu à equipe automaticamente. Repetir o comando retoma com o mesmo preparo, sem reaplicar 0050 já conferida. O modo comum `-AtualizarPortais` permanece sem escrita no D1 e agora exige 18 migrations antes do deploy. Não executar novamente o modo de importação para obter esta funcionalidade. Ver [contrato e conferência](../../docs/portal/FORMULARIOS_E_PERIODOS.md).

## Executar no Windows já autenticado

Baixar o pacote privado `GRADIP-importacao-pessoas-reais.zip`. O bootstrap fixado no chat busca a branch, cria um worktree separado e executa `ImportarPessoas.ps1`. O script procura o ZIP em Downloads; se necessário, abre um seletor de arquivo. Não exige console do navegador, troca de conta ou novos logins Google.

Para esta instância, publicar pelo operador; o deploy genérico da raiz não monta seu wrapper e seu binding de dados.

Os preparos existentes são reutilizados em `%LOCALAPPDATA%\GRADIP\Congregacao-20261130\operacao-google-privada`. O perfil Wrangler é `default`; não usar `login --profile` nem `whoami --profile`. Node 22 ou superior e Git são necessários. Wrangler 4.162.0 e Vite 7.1.0 são instalados em pasta própria.

O operador faz:

1. Validação local do lote e do hash, conferência da conta, UUID e vínculos D1 dos dois Workers.
2. Cópia privada das versões publicadas e exportação SQL verificada por hash, antes de migrations ou carga.
3. Oito builds: Aluno/Equipe conectados e suas reservas públicas nos modos real e de regressão são conferidos no desenvolvimento; a operação remota constrói os quatro artefatos do modo real.
4. Aplicação da migration 0049, preparação do plano privado e fechamento da API pelo marcador de manutenção.
5. Limpeza dos pedidos fictícios do piloto e importação com IDs estáveis; preservação de todas as pastas/e-mails candidatos.
6. Conferência dos dados completos, identidade mestre, ausência de direitos aos demais usuários e FK. Só então conclui o lote e ativa o marcador real.
7. Publicação dos dois Workers e smoke anônimo. O formulário de TRT fica como ensaio exclusivo do mestre, sem e-mails e sem ato acadêmico.

Sem `--executar`, `operacao.mjs` apenas valida o pacote local e imprime o plano, sem chamar Wrangler. `ImportarPessoas.ps1 -Plano` seleciona esse modo.

## Retomada e recuperação

Arquivos SQL remotos são divididos em blocos. Não se presume atomicidade da execução inteira pelo CLI. Se uma etapa da carga falhar, a API permanece fechada; o mesmo lote e o plano privado permitem retomá-la. Um lote diferente ou um backup/plano divergente é recusado. Depois do fecho, repetir o comando não recarrega cadastros nem sobrescreve edições ou permissões feitas posteriormente.

A pasta `%LOCALAPPDATA%\GRADIP\Pessoas-reais\operacao-privada` guarda exportação, versões, plano e logs. Somente `RESUMO_SANITIZADO.json` pode ser enviado para acompanhamento. O operador não restaura banco nem versões automaticamente: uma restauração exige usar o backup conferido no UUID original, com os portais em manutenção. Restaurar somente o Worker antigo deixaria o marcador incompatível e a API fechada.

## Conteúdo e decisões de migração

- 624 pessoas, 625 vínculos: 541 alunos, 81 docentes e 3 servidores; uma pessoa tem mais de um vínculo.
- 7 setores e 5 caixas institucionais, sem criar pessoas fictícias para esses endereços.
- 168 IDs de pastas preservados para 164 pessoas. Quatro possuem duas candidatas e ficam sem principal até a escolha pela administração.
- Uma pessoa com dois e-mails USP fica sem endereço institucional canônico escolhido. Ambos são preservados e apresentados na ficha. Não há login por uma escolha arbitrária.
- Cargo e departamento ausentes na fonte permanecem vazios; campos podem ser completados na ficha. O número USP foi normalizado exatamente a partir dos valores numéricos das planilhas.
- A identidade Google do mestre e seu ID pessoal permanecem. Seu número USP passa a ser o real e seu vínculo fica de servidor, conforme a origem; nenhum vínculo de aluno é inventado para a apresentação.

Personas antigas referenciadas pela auditoria imutável são desidentificadas e arquivadas tecnicamente, com seus contatos removidos e identidades bloqueadas. Não aparecem na lista nem no login. A auditoria e seus atores não são apagados ou atribuídos artificialmente ao mestre. Cadastros fora da fonte que não sejam reconhecidamente fictícios interrompem o plano, sem exclusão arbitrária.

## Permissões

Na ficha da pessoa: **Acessos → seções e menus → Salvar permissões**. Na lista: **Gerenciar setores e departamentos → Configurar acessos**.

| Nível | Navegação | Operações conectadas |
| --- | --- | --- |
| Sem acesso | Menu oculto | Leitura e escrita recusadas |
| Consultar | Menu disponível | Leitura permitida; escrita recusada |
| Consultar e editar | Menu disponível | Leitura e escrita permitidas |

Regras individuais explícitas substituem as herdadas do setor. Sem regra individual, prevalece a maior concessão dos setores ativos da pessoa. A seção limita seus menus, sem concedê-los por si só. Regra ausente de menu nega acesso. O painel inicial continua disponível como entrada/identificação da própria conta, mesmo quando seu item é oculto da sidebar.

Cargo e vínculo não concedem direitos. Só servidor/docente pode receber matriz pessoal; aluno sem vínculo funcional é recusado na equipe. A confirmação administrativa da conta Google continua separada das permissões. Caixas compartilhadas dos setores são limitadas a consulta; alterações devem ser feitas pela conta nominal de uma pessoa. O mestre tem acesso integral protegido.

Concessões do setor abrangem os menus selecionados e são herdadas por seus colaboradores ativos. Perfis legados com escopo explícito continuam limitados por esse escopo. Retirar acesso revoga as sessões afetadas; a guarda é repetida no batch, cobrindo alterações ocorridas entre a preparação e a gravação. Apenas Pessoas e TRT têm operações conectadas neste pacote; os outros fluxos continuam prévias/preparação.

## Correção de compatibilidade com Windows PowerShell 5.1

A primeira tentativa remota informada pelo responsável parou na leitura da versão local: o PowerShell 5.1 retirou aspas do JavaScript passado a `node -p`. O Node instalado era 24.18.0 e atendia ao requisito. Esse erro ocorreu antes da extração do pacote, instalação de ferramentas ou chamada ao operador Cloudflare.

A leitura passou a usar `node --version`; a comparação é feita no próprio PowerShell. Reutilizar o mesmo ZIP e o preparo existentes, com o bootstrap atualizado. A verificação da versão não exige trocar ou reinstalar o Node.

## Atualizar apenas o portal dos servidores

Após a conversão concluída, executar o bootstrap da revisão desejada com `ImportarPessoas.ps1 -AtualizarPortal`. O script utiliza os dados já extraídos e os preparos privados existentes, sem pedir o ZIP. O operador exige o marcador real e o lote concluído.

Este modo publica somente EQUIPE; não aplica migrations nem executa a carga ou SQL de escrita. Mantém os dados e as permissões atuais, preserva a versão anterior no histórico privado e salva `RESUMO_ATUALIZACAO_SANITIZADO.json`, sem sobrescrever o resumo da importação. Uma conversão incompleta é recusada antes da publicação. O portal do aluno continua na versão já publicada.

## Atualizar as etiquetas nos dois portais (rodada 143)

`ImportarPessoas.ps1 -AtualizarPortais` (Node: `--atualizar-portais`) publica Aluno e Equipe usando a base real já convertida. Reutiliza o preparo privado, o lote extraído e o backup conferido; não pede o ZIP nem aplica migrations ou a carga. As consultas remotas são de leitura. O operador registra as versões anteriores no histórico privado e preserva o resumo original da importação. A versão publicada deve coincidir com o estado privado registrado; uma alteração externa interrompe a operação.

`-AtualizarPortal` continua disponível para publicar somente Equipe. O resumo da atualização conjunta contém `atualizacao_portal: OK`, `portais_publicados: 2`, `importacao_repetida: false` e `migrations_aplicadas: 0`.

## Login Google e contato alternativo (rodada 144)

A revisão habilita `LOGIN_EMAIL_ALTERNATIVO=1` nos dois Workers da base real. Publicar pelo mesmo `-AtualizarPortais`; não executar uma nova carga para instalar a mudança. O usuário passa a iniciar o Google pelo próprio menu da conta. A nova conta alternativa precisa de contato atual cadastrado e continua sujeita à confirmação e aos menus permitidos. Ver [contrato de login](../../docs/portal/LOGIN_GOOGLE_E_EMAIL_ALTERNATIVO.md).

A espera pela conferência visual foi revista pelo responsável na rodada 145: login e reorganização do aluno serão publicados e conferidos em um pacote único, conforme a seção seguinte.

## Pacote combinado: login e seções do aluno (rodada 145)

O responsável autorizou reunir os dois pedidos em uma publicação e conferência. A revisão da rodada 145 já contém o novo login/e-mail alternativo da 144 e a organização do aluno por seções. Executar o comando fixado da revisão combinada com `-AtualizarPortais`; os preparos existentes são reutilizados e os cadastros reais são preservados. Ver [organização do aluno](../../docs/portal/ALUNO_POR_SECOES.md).

## Conferência de Pessoas e pacote acumulado (rodada 146)

A revisão da rodada 146 inclui as rodadas 144/145 e a conferência de cadastros em Pessoas. Usar a nova revisão fixada com o mesmo `-AtualizarPortais`, em uma publicação/conferência no PC autenticado. A consulta é carregada ao clicar **Conferir cadastros**, com contagens por busca/vínculo e pelo alcance da conta. A confirmação de contas é exclusiva do mestre; e-mail alternativo e pasta Drive ausentes são informações opcionais.

O operador não mudou nesta rodada: atualização sem carga, migrations ou SQL de escrita. Depois da publicação, conferir login e categorias nos dois portais e abrir a conferência de Pessoas na equipe. Escolher uma pendência permite usar a ficha existente para corrigi-la; somente essa ação explícita do administrador salva dados. Ver [contrato da conferência](../../docs/pessoas/CONFERENCIA.md).


## Acompanhamento do aluno e resumo da equipe (rodada 147)

A nova revisão inclui as anteriores e acrescenta Meus pedidos no aluno e Atendimento na página inicial da equipe, usando apenas leituras das operações de TRT existentes. A criação de pedidos permanece no ensaio exclusivo da administração. Publicar a revisão acumulada pelo mesmo `-AtualizarPortais`, sem repetir a carga e sem migrations.

Conferência agrupada após publicar: abrir Meus pedidos na conta original, conferir um registro e seu comprovante; na equipe, abrir os cartões de pendentes/concluídos e verificar o filtro. As alterações de atendimento continuam no gerenciador. Ver [contrato](../../docs/portal/ACOMPANHAMENTO.md). A auditoria do Claude fica para depois da conferência funcional solicitada pelo responsável.


## Fila e histórico do Trancamento Total (rodada 148)

A nova revisão acumula as rodadas anteriores e acrescenta busca automática, período em Brasília e histórico com responsáveis no gerenciador. Usar a revisão fixada mais recente com o mesmo `-AtualizarPortais`, uma vez para os dois portais. O operador e suas verificações de alvo/custódia não mudaram; não repetir importação ou migrations.

Conferir no ensaio do mestre: busca/datas, abrir e voltar conservando filtros, concluir/reabrir e histórico refletido na fila e em Meus pedidos. Ver [contrato](../../docs/formularios/GERENCIADOR_TRANCAMENTO.md). A publicação segue pendente no PC autenticado, com auditoria do Claude após a conferência funcional.

## Envio de e-mails do portal (rodada 155)

Com o arquivo `envios-privado.json` na pasta privada do operador (`%LOCALAPPDATA%\GRADIP\Congregacao-20261130\operacao-google-privada`), o `-AtualizarPortais` também liga o adaptador de e-mail:

```json
{ "adaptador_audiencia": "<aud do diagnosticoIdentidade>", "conta_execucao": "<conta remetente @usp.br>", "responder_para": "<endereço de resposta dos avisos>" }
```

- O Worker da equipe recebe `ADAPTADOR_AUDIENCIAS` e `RESPONDER_PARA_GRADUACAO`. O público precisa ser diferente do cliente de login dos portais.
- Depois da publicação, o operador grava a conta remetente em `int_clientes` (equivale a `INT.CLIENTE.SALVAR` pelo mestre, com evento de auditoria e o e-mail omitido da alteração). É a única escrita do `-AtualizarPortais` e não se repete na retomada.
- A conferência final exige 401 sem token em `/api/adaptador/reservar`, o que prova que a rota existe.

A chave opcional `teste_para` põe na fila uma única mensagem de teste para esse endereço, já que o ensaio do TT não manda e-mail. Ela serve para conferir o adaptador antes da virada.

**Anexos (DOC-R10).** Duas chaves opcionais, sempre juntas, abrem o envio direto dos anexos para a pasta de cada aluno: `envio_direto_url` (o endereço `/exec` do Web App do adaptador) e `pasta_alunos_drive_id` (o ID da pasta dos alunos no Drive do GRADIP). Com elas, o `-AtualizarPortais` liga `ENVIO_DIRETO` no Worker da equipe, põe o endereço do Web App no Worker do aluno e registra a pasta dos alunos (`RAIZ_ALUNOS`) uma vez; uma pasta dos alunos já registrada com outro ID para a publicação (`PASTA_DOS_ALUNOS_DIVERGENTE`). O resumo mostra `"anexos":"ABERTOS"`. O aluno anexa só pelo campo do formulário (DOC-R11, migration 0060, aplicada pelo mesmo `-AtualizarPortais`); não há envio avulso. Passos do Apps Script na seção 5 do [LEIA-ME do adaptador](../../adaptador/producao-email/LEIA-ME.md).

Sem o arquivo, nada muda no envio. Desde a rodada 225, os formulários são publicados liberados (`VARS_FIXAS`): com o adaptador em homologação, os e-mails aos alunos falham. Instalação do Apps Script em [adaptador/producao-email/LEIA-ME.md](../../adaptador/producao-email/LEIA-ME.md).

## Histórico do Trancamento Total (rodada 155)

`ImportarPessoas.ps1 -HistoricoTrt <arquivo.csv> -Plano` lê a aba de respostas do gerenciador v1.0, exportada em CSV pelo Planilhas Google (Arquivo > Fazer download > CSV). Também lê o cadastro atual (só leitura) e grava o plano e as divergências na pasta privada. Sem `-Plano`, o modo faz um backup do D1, importa os pedidos como `MIGRACAO` e confere a carga. Ele não publica Workers e não põe nada na fila de e-mails.

- **ID:** o Registro ID do legado, quando válido e único. Sem ele, o ID sai de um HMAC da linha com o segredo da migração, que nasce uma vez em `segredo-migracao-privado.txt`. Por isso, repetir o mesmo CSV não duplica nada.
- **Identificação:** primeiro pelo Nº USP, depois pelo e-mail (atual ou antigo) do cadastro. Se os dois discordam, o pedido fica com `CONFLITO_NUSP`. Sem nenhum dos dois, fica com `SEM_CADASTRO` e o nome informado. Nada é corrigido em silêncio.
- **Linha do tempo:** cada pedido ganha recebido, concluído (com nota quando a planilha não tem a data), aviso enviado (quando há data em "E-mail Enviado") e o evento `MIGRADA`, que traz a linha e o lote sem copiar conteúdo.
- **Recusa:** linha sem confirmação "SIM", com carimbo inválido ou com e-mail inválido não entra e aparece no plano.

## Histórico da Abertura de Habilitações (rodada 156, B2)

Mesmo molde do TT. Antes, o `-AtualizarPortais` precisa ter aplicado a migration 0052 (o modo recusa com `MIGRATION_0052_AUSENTE_RODE_ATUALIZAR_PORTAIS`).

- `ImportarPessoas.ps1 -HistoricoHab <arquivo.csv> -Plano`: aba de respostas do formulário (pedidos do portal anterior). 
- `ImportarPessoas.ps1 -HistoricoHab <arquivo.csv> -AbaHistorica -Plano`: aba "2021 - 2022", que entra só para consulta. 
- Situação em branco (nas duas abas): a linha fica de fora, como divergência no plano, para o responsável decidir. `-SemSituacao Pendente` ou `-SemSituacao Concluido` inclui essas linhas assim, com aviso no plano.
- Sem `-Plano`: backup do D1, carga por pedidos inteiros e conferência. Sem e-mail e sem publicar.
- Colunas lidas pelo título (Carimbo, Endereço de e-mail, Declaro..., Nº USP, Nome, E-mail USP, Ano de ingresso, ...trancamento..., ...programa..., Situação, Registro ID, E-mail Enviado, Data de Conclusão). Na aba de respostas, J (observações) e K (situação) são lidas pela posição quando o título está vazio.
- Programas: "Bacharelado" e "Licenciatura" na mesma célula viram duas linhas. Sem nenhum dos dois, o pedido entra sem programa e aparece no plano.

## Históricos da Exclusão e do Trancamento parcial (rodada 180)

Mesmo molde do TT e da HAB: CSV da planilha de respostas do legado (Arquivo > Fazer download > CSV), plano na pasta privada, e só com execução o backup do D1, a carga em grupos de 10 pedidos inteiros e a conferência (pedidos migrados, disciplinas gravadas e chaves estrangeiras). Sem e-mail, sem publicar.

- `ImportarPessoas.ps1 -HistoricoExc <arquivo.csv> -Plano`: Exclusão de disciplinas. As colunas são lidas pela **posição** (A–T), como no Painel e no gerenciador do legado: uma linha por disciplina, agrupadas pelo Pedido ID (L). Linha antiga sem Pedido ID vira um pedido sozinha. Cada linha com Situação (T) "Concluído" vira disciplina EXCLUIDA; o pedido fica concluído quando todas estão. A planilha não tem data de conclusão: vale a data do pedido, com nota no evento (contada em `conclusao_com_data_do_pedido`). Curso (G) vira as habilitações 0000/0100/0200.
- `ImportarPessoas.ps1 -HistoricoTrp <arquivo.csv> -Plano`: Trancamento parcial. Colunas pelo **título** ("Disciplina 1" a "Disciplina 6" no formato "CÓDIGO - Nome", créditos, Justificativa, Situação, Observações, Data de Conclusão, Registro ID, E-mail Enviado). "Concluído" tranca todas as disciplinas do pedido, na data de conclusão do legado.
- O legado só registra o pedido inteiro como concluído; nenhum item migrado sai INDEFERIDA, e `decidida_por` fica vazio (item migrado). Disciplina do catálogo pelo código atual ou anterior; fora do catálogo, fica o código e o nome do envio.
- ID, identificação (Nº USP, depois e-mail; `CONFLITO_NUSP`/`SEM_CADASTRO`) e retomada sem duplicar como no TT. Recusadas no plano: carimbo ou e-mail inválido, disciplina sem código, nenhuma disciplina, mais de 6.

## Catálogo de disciplinas (rodadas 157 e 158, B3)

Antes, o `-AtualizarPortais` precisa ter aplicado as migrations 0053 e 0055 (o modo recusa com `MIGRATION_0053_AUSENTE_RODE_ATUALIZAR_PORTAIS` ou `MIGRATION_0055_AUSENTE_RODE_ATUALIZAR_PORTAIS`).

- Baixe a planilha inteira em Excel (Arquivo > Fazer download > Microsoft Excel (.xlsx)). O operador lê as abas DISCIPLINAS, OFERTA_HABILITACAO e HISTORICO. Um CSV só da aba DISCIPLINAS continua aceito, mas aí a oferta e os requisitos não são mexidos.
- `ImportarPessoas.ps1 -Disciplinas <arquivo.xlsx> -Plano`: compara com a base e grava `disciplinas-plano-<hash>-privado.json` na pasta privada, com novas, alteradas (campo a campo, inclusive oferta e requisitos), iguais, currículos novos, divergências e avisos. Não escreve nada.
- Sem `-Plano`: backup do D1, carga em grupos de 40 disciplinas inteiras, requisitos por último e conferência (`BASE_MUDOU_DURANTE_A_CARGA_REFACA_O_PLANO` se alguém editou no meio, `OFERTA_NAO_CONFERE_REFACA_O_PLANO` se a oferta não ficou como no arquivo). Sem e-mail e sem publicar.
- Aba DISCIPLINAS, colunas lidas pelo título: obrigatórias `disciplina_id`, `codigo`, `nome`, `universo`, `situacao`, `creditos_aula`, `creditos_trabalho`; as demais quando existirem: departamento, prefixo, versão do Júpiter, total de créditos, carga horária, códigos anteriores, link, cargas de estágio, práticas, extensão e ATPA, semestre de oferecimento, na estrutura atual, na grade, curso atendido, modalidade, observações (grade e interna) e ativação/desativação no Júpiter. Coluna ausente não apaga o valor da base.
- Aba OFERTA_HABILITACAO: currículo, habilitação, tipo (obrigatória, optativa eletiva ou livre), período ideal e requisitos (`A`, `A e B`, `(A ou B) e C`). Substitui a oferta e os requisitos de cada disciplina nos currículos presentes no arquivo; outros currículos ficam como estão (EC-R23). O currículo novo é criado ligado à habilitação já cadastrada (a 0055 traz Psicologia 47012 com 0000, 0100 e 0200).
- Aba HISTORICO: só conferida. Alterações registradas na planilha aparecem como aviso; o histórico do portal começa na carga.
- Linha com problema (código inválido ou repetido, universo ou situação desconhecidos, créditos que não fecham, sim/não, modalidade ou semestre desconhecidos, requisito ilegível) fica de fora e aparece no plano. Disciplina com alguma linha de oferta recusada mantém a oferta que já tinha.
- Códigos anteriores só são acrescentados, nunca apagados. Trocar o código na planilha guarda o antigo entre os anteriores, e pedidos antigos continuam achando a disciplina.
- Repetir o mesmo arquivo não muda nada: as linhas aparecem como iguais.
- Ensaio local com a planilha real (01/12/2026, fora do Git): 217 disciplinas, 3 currículos, 399 ofertas, 236 requisitos, 0 divergências.

## Bibliotecas dos portais

Desde a Estrutura Curricular (B10), os portais levam o OCR (`tesseract.js`) e o leitor de PDF (`pdfjs-dist`), travados no `package-lock.json` da raiz. Antes de montar, o `ImportarPessoas.ps1` confere essas bibliotecas (`bibliotecas.mjs`) e, se faltarem ou estiverem em outra versão, roda `npm ci --omit=dev` na raiz. Vite e Wrangler continuam fixados na pasta de ferramentas fora do repositório. Sem elas, a montagem para com `BIBLIOTECAS_DOS_PORTAIS_AUSENTES_RODE_NPM_CI`, antes de qualquer escrita no banco ou publicação.

## Migrations aditivas no `-AtualizarPortais`

Migrations posteriores à 0050 que só acrescentam dados de referência (lista `MIGRATIONS_ADITIVAS` em `atualizar-formularios.mjs`; hoje, a `0051_trt_indeferimento.sql`, a `0052_hab_abertura_habilitacoes.sql`, a `0053_ec_catalogo_disciplinas.sql`, a `0054_pes_exportacao.sql` e a `0055_ec_disciplinas_completas.sql`) são aplicadas pelo próprio `-AtualizarPortais`, antes da publicação: backup novo do D1, pasta isolada só com as pendentes, `d1 migrations apply`, conferência dos checksums e de que cadastros, acessos e calendário não mudaram (o serviço novo `HAB` da 0052 é a única linha nova aceita em `ins_servicos`). A 0052 cria tabelas novas (habilitações) e não altera as existentes. Repetir o comando não reaplica. Qualquer outra diferença entre o banco remoto e o repositório interrompe sem publicar.

## Regras curriculares (rodada 161, B6)

Antes, o `-AtualizarPortais` precisa ter aplicado a migration 0058 (o modo recusa com `MIGRATION_0058_AUSENTE_RODE_ATUALIZAR_PORTAIS`) e o `-Disciplinas` precisa ter carregado os currículos.

- Baixe a planilha REGRAS_CURRICULARES inteira em Excel (.xlsx). O operador lê as abas CURRICULOS, REQUISITOS_NUMERICOS, DISCIPLINAS, GRUPOS_REGRAS e DICIONARIO, pelos títulos das colunas.
- `ImportarPessoas.ps1 -Regras <arquivo.xlsx> -Plano`: grava `regras-plano-<hash>-privado.json` na pasta privada com cada conjunto (novo, já na base ou recusado, com os motivos) e mostra na tela só as contagens e os motivos. Não escreve nada.
- Sem `-Plano`: backup do D1, carga dos conjuntos novos em grupos de 10 e conferência (`BASE_MUDOU_DURANTE_A_CARGA_REFACA_O_PLANO`). Sem e-mail e sem publicar.
- Cada `ruleset_id` vira um conjunto com o mesmo id. Curso + `habilitacao_codigo` (0, 100, 200…) apontam a habilitação; `estrutura_curricular` precisa ser o código de 12 dígitos de um currículo já carregado e da mesma habilitação. Também vale o texto do Júpiter usado na planilha antiga (`47012 - 100 (Psicologia - Bacharelado) - 01/01/2022`): curso e habilitação precisam conferir com as colunas da linha, e a habilitação precisa ter um único currículo no catálogo; o plano mostra em `ligacoes` qual currículo foi usado. Com mais de um currículo, o conjunto fica de fora (`ESTRUTURA_EM_TEXTO_COM_MAIS_DE_UM_CURRICULO`) e a coluna precisa do código de 12 dígitos.
- Campo do histórico: o `campo_parser` da linha, o `campo_parser=` da descrição do critério no DICIONARIO ou, para OBRIGATORIAS_AULA, ELETIVAS_AULA, LIVRES_AULA, ESTAGIO, AAC e EXT, o campo do leitor do legado. Campo desconhecido recusa o conjunto.
- Operador por código ou rótulo do DICIONARIO (GTE, `>=`, "Maior ou igual"…); `campo_soma` vazio, `au` ou `creditos_aula` = créditos-aula, `tr` ou `creditos_trabalho` = créditos-trabalho; SIM/NAO viram 1/0; datas dd/mm/aaaa ou do Excel.
- Conjunto com qualquer linha inválida fica inteiro de fora. ATIVO com pendência (por exemplo, sem resposta sobre a compensação de eletivas) entra como RASCUNHO, para a equipe completar e ativar na tela. Dois ATIVOS do mesmo currículo, ou um ATIVO que colidiria com outro já na base, ficam de fora. Linhas com `ativo` = NAO não entram.
- Conjunto que já está na base não é tocado: mudanças depois da carga são feitas na tela (correção com motivo ou nova versão). Repetir o mesmo arquivo dá `NADA_A_IMPORTAR`.

