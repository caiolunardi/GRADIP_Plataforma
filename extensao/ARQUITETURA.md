# Arquitetura do GRADIP Bridge

Versão de trabalho de 23/12/2026. Os itens marcados **(proposta)** aguardam o responsável; os marcados **(a verificar)** dependem de teste no Júpiter real. O estado de cada decisão está em [DECISOES.md](DECISOES.md).

## 1. As três entradas

| Entrada | Quem começa | O que acontece |
|---|---|---|
| **E1. Histórico aberto** | A pessoa, com o histórico na tela do Júpiter | A extensão lê o PDF aberto e mostra créditos e requisitos |
| **E2. Busca na extensão** | A pessoa digita o número USP e marca uma ou mais habilitações | A extensão faz a consulta no Júpiter e segue como a E1 |
| **E3. Bridge** | Botão na ficha do aluno, no Portal dos Servidores | O portal pede o histórico à extensão, que faz a E2 e devolve os dados para a ficha |

As três coexistem e usam as mesmas peças. A E3 depende da E2, e a E2 da E1. A ordem de construção é essa, e cada uma é útil sozinha.

Primeiro uso previsto da E3: a conferência do histórico antes da colação, pela habilitação que o aluno pediu.

### Página inicial

O painel abre numa página inicial com as funções da extensão, porque outras virão. A primeira é **Conferir requisitos de formação**, que reúne créditos, estágio, extensão, AAC, semestres e as demais regras do currículo. As futuras aparecem como "Em breve" (**proposta**: levar cadastro ao portal e consultar estrutura curricular, conforme o roadmap).

**(proposta)** Quando há um histórico aberto na aba, a página inicial oferece "Conferir agora", para a E1 não ganhar cliques a mais. A E1 e a E2 ficam dentro da função, nas abas "Histórico aberto" e "Buscar aluno".

**Desde a 0.2.0 (23/12/2026):** a janela abre direto no campo do número USP, conforme o desenho aprovado pelo responsável. As funções futuras aparecem numa linha "Em breve". Com um histórico aberto na aba, aparece "Conferir o histórico aberto nesta aba".

### Identificação do setor

Abaixo do nome aparece o setor de quem usa, como "Serviço de Graduação do IPUSP", "Departamento de Psicologia Clínica do IPUSP" ou "Diretoria do IPUSP". **Nunca é texto fixo**: vem do vínculo ativo da pessoa no cadastro do portal, que já guarda o setor (`setor_nome`, mostrado hoje na conta), e da unidade a que ele pertence.

- A extensão só funciona conectada ao portal ([seção 4](#4-sessões-primeiro-o-portal-depois-o-júpiter)), então sempre sabe quem está usando. Não deduz o setor pelo Júpiter nem pelo e-mail.
- Pessoa sem setor no cadastro: mostra só "IPUSP".
- **(proposta)** Mais de um vínculo ativo com setor (servidor e docente): usa o de servidor.
- **(proposta)** Mudança de setor no cadastro aparece na próxima conexão.

### Uso por outros setores

O responsável prevê uso por muita gente além da Graduação. Por isso, nada na extensão pode supor um setor. **(proposta)** A página inicial mostra só as funções liberadas para a pessoa no portal, pela mesma permissão por subsistema já usada no menu. O que ela enxerga no Júpiter continua definido pelo acesso dela lá: a extensão não amplia nenhum dos dois.

## 2. Peças

```mermaid
flowchart LR
  P[Portal dos Servidores] -- "E3: número USP + habilitações" --> C[Coordenador]
  L[Painel lateral] -- "E1 e E2" --> C
  C --> N[Navegador do Júpiter]
  N --> A[Captura do PDF]
  A --> H[Leitor do histórico]
  H --> L
  H -- "E3: dados lidos" --> P
  P --> S[Servidor: regras, análise e gravação]
```

| Peça | Papel | Origem |
|---|---|---|
| Painel lateral | Entrada da E1 e da E2, andamento e resultado | Novo, no modelo da extensão do Licita |
| Coordenador | Recebe o pedido, controla os passos e trata a sessão. Um pedido por vez | Novo |
| Navegador do Júpiter | Faz os passos da tela de consulta (E2) | Novo |
| Captura do PDF | Encontra o PDF no quadro da página e obtém os bytes | Novo |
| Leitor | Transforma o PDF em dados | `shared/historico/parser.mjs` |
| Motor de regras | Compara com os conjuntos ativos | `shared/historico/regras.mjs` e `motor-legado.mjs` |

### Janela flutuante (0.2.0)

No lugar do painel lateral, que dividia a tela, a extensão põe uma janela translúcida sobre a página.

- `janela.js` roda na página e só cuida da moldura: abrir, mover, minimizar e fechar. Da página, lê só o tema claro ou escuro do portal, para acompanhá-lo.
- O conteúdo é `painel.html` num quadro da própria extensão, que a página não consegue ler. Só o Júpiter e o portal podem recebê-lo (`web_accessible_resources`). A moldura só obedece a mensagens desse quadro.
- `fundo.js` abre e fecha pelo ícone e refaz a janela quando a página muda, porque a navegação apaga tudo na aba. Para isso, o resultado fica em `chrome.storage.session`: memória do navegador, fora do disco, apagada ao fechar a janela, a aba ou o navegador, e devolvida só à mesma conta do portal.
- Os pedidos ao portal saem de `fundo.js`. **Dentro do quadro, o navegador não envia o cookie do portal na janela privada**, por tratá-lo como de terceiros (medido no Chromium em 23/12/2026).
- Na tela de login do Júpiter a janela não entra. O ícone mostra um aviso, e ela abre depois do login.

### Cérebro do progresso (0.3.0)

`progresso()`, em `conferencia.js`, faz a conta; `cerebro.js` só desenha. Os mesmos números continuam em texto nos cartões e no rótulo do desenho para leitor de tela.

- **Número central:** créditos aula e trabalho cumpridos sobre os exigidos, tipo por tipo. Sobra em um tipo não esconde falta em outro, salvo a compensação que a regra curricular já permite.
- **100% só para quem está APTO.** Com qualquer pendência, para em 99%.
- Estágio, extensão e AAC são horas: aparecem na própria região e não entram no número central.
- Cada região é um requisito: frente = obrigatórias, topo = eletivas, trás = livres, baixo = estágio, cerebelo = extensão, tronco = AAC. A escolha é visual, sem sentido anatômico. Requisito que o currículo não pede não ganha rótulo.
- Sem os totais de créditos lidos, o cérebro não aparece.
- Clicar numa região abre o cartão dela. Arrastar gira. Com "reduzir movimento" ligado no computador, fica parado.
- No tema claro, o desenho é uma aquarela (`aquarela.js`, WebGL2, sem biblioteca). O que foi feito aparece pintado, o que está em curso fica numa aguada clara e o que falta, só no traço. O respingo do mouse sai apenas da parte pintada e fica fora do cérebro, para não sugerir avanço que não existe. Com 100%, aparece o carimbo Ψ.
- Sem WebGL2, o tema claro usa os pontinhos, em tons fechados. Sem placa de vídeo, ou com uma que não dá conta, a aquarela grande fica parada e só repinta quando muda um número, a região apontada ou o tema. A pequena baixa a resolução e o número de quadros sozinha.
- O portal usa o mesmo desenho, vazio, antes da busca: mudar `cerebro.js` ou `aquarela.js` pede pacote novo **e** publicação do portal.
- Na ficha do aluno, o cérebro é pequeno e sem rótulos: o número ao lado mostra o total ou a região apontada.
- O desenho para quando sai da tela, é minimizado ou a aba fica escondida.

## 3. O caminho até o histórico

Conforme o levantamento do responsável em 22/12/2026.

Tela: `https://uspdigital.usp.br/jupiterweb/historicoEscolar?codmnu=4756` (Aluno → Consultas → Histórico Escolar).

| Passo | O que a pessoa faz hoje | O que a extensão faz na E2 | Como sabe que deu certo |
|---|---|---|---|
| 1 | Abre a tela | Abre ou reaproveita a aba da consulta | Os campos Aluno, Programa e Curso existem |
| 2 | — | Limpa a lista de alunos | A lista está vazia |
| 3 | Digita o número USP e aperta TAB | Preenche e dispara a busca | O nome aparece e o número continua o mesmo |
| 4 | Escolhe o programa | Escolhe Psicologia | Existe exatamente uma opção de Psicologia |
| 5 | Escolhe o curso e a habilitação | Escolhe a pedida (47012/0, /100 ou /200) | A linha entra na lista com o mesmo número e a mesma habilitação |
| 6 | Não marca nenhuma das opções de formato | Confere que estão desmarcadas | Todas desmarcadas |
| 7 | Clica em Gerar | Pede o PDF pelo endereço que a tela montou | A resposta é um PDF |
| 8 | Lê o PDF | Captura e lê | Número USP, curso e habilitação do PDF iguais aos pedidos |

Cada passo espera a resposta do Júpiter, com prazo. Se o esperado não aparecer, a extensão para e diz em qual passo parou. Ela não tenta adivinhar nem segue adiante.

**Por que limpar a lista:** a opção "Incluir automático" acumula alunos e habilitações, e o PDF sai com todos em sequência.

### Como a E2 foi feita (0.2.0)

O levantamento de 23/12/2026 achou um caminho mais direto que preencher a tela de histórico. A extensão repete, a partir de uma aba do Júpiter, os pedidos que a tela **Informações do programa** (`dadosPrograma?codmnu=4611`) faz para mostrar os dados. Não preenche nem clica em nada.

| Passo | Pedido | O que usa da resposta |
|---|---|---|
| 1 | Abre a tela em segundo plano | Se há login no Júpiter |
| 2 | `DadosProgramaControleDWR.dadosPrograma(número USP, 0, "P")` | Nome, programas do IP e situação |
| 3 | O mesmo, com o número do programa e `"H"` | Habilitações sem data de fim |
| 4 | `historicoescolarListarGrupo?…`, um por habilitação marcada | O PDF |
| 5 | — | Número USP, curso e habilitação do PDF iguais aos pedidos; senão, descarta |

A tela de origem também tem botões que gravam, por outros comandos (`ControleAutorizadoDWR.executar`). Os comandos permitidos estão escritos por extenso em `consulta.js`, e um teste falha se outro aparecer. A resposta é um trecho de JavaScript, lido como dado e nunca executado.

**(a verificar)** com login real: se o Júpiter aceita os pedidos fora da tela de origem e o texto de situação `Ativo` no endereço do PDF quando o programa está trancado ou suspenso. A tabela acima, com os passos da tela de histórico, fica como reserva.

**Mais de uma habilitação:** cada uma tem o próprio histórico. **(proposta)** Gerar um por vez, para que a falha em uma não perca as outras. O leitor deve recusar ou separar um PDF com mais de um aluno ou habilitação, nunca misturar.

### Captura do PDF

O PDF, com texto selecionável, abre num quadro dentro da mesma página, e o endereço da aba não muda. Conferido pelo responsável na aba Rede do navegador em 22/12/2026: ele vem de um **endereço próprio, por GET**, e depende da sessão aberta no Júpiter. Aberto sozinho numa aba nova, com a sessão ativa, o endereço carrega o PDF normalmente.

`https://uspdigital.usp.br/jupiterweb/historicoescolarListarGrupo?…`

| Parâmetro | Conteúdo observado |
|---|---|
| `cmd`, `opcauto`, `previewhefinal` | Fixos na consulta observada: `cmd`, `S`, `S` |
| `codpes`, `nompes`, `codpgmclg` | Vazios: são os campos de busca, já limpos |
| `Gcodpes_1`, `Gnompes_1` | Número USP e nome |
| `Gcodpgm_1`, `Gpgm_1` | Número e nome do programa. O número é o da lista **daquele aluno**, não um código fixo da Psicologia |
| `Gnomcur_1`, `Gcodcur_1` | Curso e habilitação, no formato `47012/100/Ativo` |
| `Gcodclg_1` | `47` na consulta observada, provavelmente a unidade |

O final `_1` parece ser a posição na lista de alunos, o que explica um PDF com vários históricos.

**E1:** a extensão encontra o endereço no quadro e lê o PDF por ele.

**E2 (proposta):** a tela de consulta continua sendo usada para buscar o aluno, porque é ela que informa o programa e a situação de cada habilitação. Com a lista pronta, a extensão pede o PDF por esse endereço, com os valores que a própria tela montou, em vez de clicar em Gerar e ler de novo. Assim o histórico é gerado uma vez só.

**Código de autenticidade:** três gerações do mesmo histórico saíram com três códigos diferentes, inclusive ao abrir o mesmo endereço de novo. Cada leitura do endereço deve ser tratada como uma geração nova. **(a verificar)** Se a leitura na E1 aproveita o PDF que o navegador já tem ou gera outro. O código guardado deve ser sempre o do PDF que foi lido.

**Privacidade:** o endereço contém número USP e nome. Ele não pode aparecer em registro, diagnóstico, mensagem de erro ou no portal.

Reserva para todos os casos: arrastar o PDF baixado para o painel.

## 4. Sessões: primeiro o portal, depois o Júpiter

A extensão é a ponte entre duas sessões da mesma pessoa, no mesmo navegador: a do portal, com o e-mail USP, e a do Júpiter. Ela cumpre esse papel até o GRADIP ter credenciais para o Replicado e a Senha Única.

```mermaid
flowchart TD
  A[Abre a extensão] --> B{Logada no portal?}
  B -- Sim --> D[Entra sozinha na conta da pessoa]
  B -- Não --> C[Pede login no portal com o e-mail USP] --> D
  D --> E[Página inicial] --> F{A função usa o Júpiter?}
  F -- Não --> H[Executa]
  F -- Sim --> G{Logada no Júpiter?}
  G -- Sim --> H
  G -- Não --> I[Leva ao login do Júpiter] --> H
```

### Portal

- **Com a pessoa já logada no portal**, a extensão entra na mesma conta, sem pedir nada.
- **Sem login no portal**, a extensão mostra só "Entre no portal" e abre a página de login. Quando a pessoa entra com o e-mail USP, a extensão segue sozinha. Nenhuma função aparece antes disso.
- Sair do portal, ou a sessão vencer, encerra também a extensão e apaga o que estiver na tela dela.
- Trocar de conta no portal troca na extensão. Resultado da conta anterior é descartado.

**Como (proposta):** a extensão usa a própria sessão do portal, sem ter senha, cópia do token ou login paralelo. O cookie da sessão é `HttpOnly` e continua fora do alcance do código dela; é o navegador que o envia. Consequências no servidor:

- a extensão tem uma origem própria, com o identificador fixo dela, aceita só pelo portal da equipe;
- essa origem **não** ganha tudo o que a pessoa pode fazer no portal. O servidor aceita dela só as rotas de `shared/bridge.mjs`: consultar a própria conta e as regras curriculares ativas;
- por mexer em autenticação, essa parte vai em PR próprio (rodada 205), com revisão independente.

**Conferido no Chromium em 22/12/2026, com portal simulado:** o cookie `SameSite=Strict` é enviado nos pedidos da extensão com permissão para o endereço. Falta confirmar no Chrome e no Brave da equipe.

**Janela privada:** a extensão usa `"incognito": "split"`. No modo padrão, o painel aberto numa janela privada usa os cookies da janela normal e nunca acha o login (visto no Brave em 22/12/2026). Com `split`, cada tipo de janela tem a própria sessão, sem misturar as duas.

### Júpiter

O login do Júpiter é separado: a pessoa pode estar no portal e deslogada nele. A extensão só pede esse login quando a função escolhida precisar.

Comportamento observado em 22/12/2026, abrindo o endereço do PDF sem sessão: o Júpiter responde com uma página que avisa "Sua sessão expirou! Conecte-se novamente." e leva a `webLogin.jsp?url=…`, com o endereço pedido dentro de `url`.

1. A extensão pede o que precisa. Se a resposta não for um PDF e for essa página, ela conclui que falta login. O pedido é feito em segundo plano, então o aviso do Júpiter não aparece para a pessoa.
2. Ela abre a tela de login e mostra "Entre no Júpiter para continuar". **O destino em `url` é a tela de consulta, nunca o endereço do PDF**, para o nome e o número USP do aluno não ficarem no endereço da página de login.
3. A pessoa entra **manualmente**. A extensão não roda na página de login e não lê, preenche nem guarda usuário ou senha.
4. Depois do login, o pedido continua de onde parou. **(a verificar)** Se o Júpiter volta sozinho para o endereço indicado em `url`. Se não voltar, a extensão abre a tela de consulta.

A sessão vale por navegador: estar logado no Brave não serve para o Chrome. A extensão usa sempre a do navegador em que está instalada.

**(proposta)** O Júpiter mostra no topo o número USP de quem está logado. Se for diferente do número da conta do portal, a extensão avisa antes de continuar.

Quando o portal tiver a credencial para a Senha Única, o login manual deve deixar de ser gargalo. **(a verificar)** Se a mesma sessão passa a valer nos dois sistemas; entrar no portal com Senha Única não garante, por si só, sessão aberta no Júpiter.

## 5. Bridge com o portal

O servidor do GRADIP não acessa o Júpiter. Quem busca é a extensão, no navegador da pessoa e com o acesso que ela já tem.

1. Na ficha, a pessoa clica em "Buscar histórico no Júpiter".
2. A página envia à extensão só o identificador do pedido, o número USP e as habilitações.
3. A extensão mostra o andamento e executa a E2.
4. Ela devolve os dados acadêmicos lidos ou o motivo da falha.
5. O portal envia ao servidor, que aplica as regras ativas e grava a análise com o login da pessoa.
6. A pessoa confere e confirma. APTO, NÃO APTO e CONFERIR são apoio; a etapa não avança sozinha.

### Primeira parte: progresso na ficha (0.4.0)

Só mostra; não grava. Na ficha de quem tem vínculo de aluno (Comunidade IPUSP), o botão "Buscar no Júpiter" abre um quadro da própria extensão (`painel.html?ficha`), que busca o aluno e analisa todas as habilitações abertas.

- **A página do portal não recebe o resultado.** O quadro é da extensão, e o navegador impede que a página o leia. Do portal para o quadro vão o tema, o aviso de que o mouse saiu e o número USP; do quadro para o portal, só "pronto" e a altura.
- O quadro só obedece à página do portal, e o portal só ouve o quadro da extensão (origem e janela conferidas dos dois lados).
- O CSP do portal passa a aceitar um único endereço a mais em `frame-src`: o desse quadro.
- Cada busca gera um histórico novo no Júpiter, com outro código de autenticidade. Por isso ela depende do clique; abrir a ficha não busca nada.
- Vale o número USP gravado na ficha, não o que está sendo digitado.
- Sem a extensão, ou com uma versão antiga, a ficha avisa depois de 4 segundos.
- Os passos 4 a 6 acima, com gravação no servidor, continuam por fazer.

Limites:

- A extensão aceita pedidos só do endereço exato do Portal dos Servidores e só para esta consulta.
- O número USP e a habilitação do PDF precisam ser os da ficha. O motor já recusa número diferente.
- Resposta de pedido antigo, de outra ficha ou de outra aba é descartada.
- Instalar a extensão não dá permissão no portal. Valem as permissões e a auditoria de hoje.
- Se a extensão não estiver instalada, o caminho atual, com PDF no Drive, continua funcionando.

### O que muda no servidor

Hoje `DIP.HISTORICO.ANALISAR` só aceita uma leitura com sucesso se houver um documento PDF no Drive ligado ao processo (`worker/banco/modulos/dip/dip-historico.mjs`). Para a E3 sem PDF guardado, será preciso aceitar a origem "Júpiter pela extensão" e registrar:

- os dados acadêmicos lidos, as versões do leitor e do motor e as regras usadas, como já é feito;
- o SHA-256 do PDF lido;
- o código de controle de autenticidade impresso no histórico;
- a origem, a data e a pessoa que buscou.

**(a verificar)** Por quanto tempo a USP mantém válido o código de autenticidade. **(pendente)** Se o Serviço precisa manter o PDF arquivado. Se precisar, a extensão pode entregar o arquivo ao fluxo de anexos que já existe.

Os dados chegam pelo navegador da pessoa, como já acontece na análise de hoje. O servidor valida o formato e refaz a conta, mas não tem como provar sozinho que o PDF veio do Júpiter. O código de autenticidade permite conferir depois.

## 6. Dados pessoais

| Dado | Uso |
|---|---|
| Número USP, nome, curso, habilitação | Conferir se o histórico é da pessoa certa |
| Disciplinas, situação, créditos, cargas horárias, média | Análise |
| RG, nascimento, naturalidade, nacionalidade, histórico de ingresso | **Não são extraídos nem enviados** |

- O PDF e o resultado ficam só na memória, enquanto o painel está aberto.
- Na E1 e na E2, nenhum dado do aluno sai do navegador; do portal, a extensão só recebe a conta da pessoa e as regras. Só a E3 envia dados do aluno, e só para o portal.
- Sem registro de uso, sem serviço de terceiros e sem dado do aluno em mensagem de erro.
- Um aluno por vez. Lote está fora do escopo.

## 7. O que a extensão pode fazer no Júpiter

Decidido pelo responsável em 22/12/2026 (EXT-06): **das operações CRUD, a extensão só aciona leitura (READ).**

| Pode | Não pode |
|---|---|
| Navegar até telas de consulta, preencher campos de pesquisa, escolher opções, limpar, incluir na lista de consulta e gerar relatório | Acionar qualquer comando que crie, altere ou exclua dados: abrir habilitação, salvar matrícula, alterar cadastro, enviar, confirmar, deferir, indeferir |

Como garantir: um botão do Júpiter não informa se só consulta. Por isso, cada tela entra na extensão com uma **lista dos comandos permitidos**, conferidos um a um antes. O que não está na lista não é acionado, mesmo que pareça consulta. A primeira tela é a do histórico: busca do aluno, Programa, Curso, limpar, incluir e gerar.

**Mudança futura (EXT-07):** a regra vale para o momento atual e só muda por decisão institucional. Antes de acionar qualquer escrita, a extensão precisará de, no mínimo: decisão registrada, autorização por pessoa e por operação, confirmação humana com os dados à vista e trilha de auditoria (quem, quando, em qual aluno, o que mudou e o resultado). Nada disso é construído agora; a lista de comandos por tela é o ponto onde a mudança entraria.

No preenchimento assistido de telas que gravam, previsto no roadmap para depois, quem confere e clica continua sendo a pessoa.

## 8. Permissões e distribuição (proposta)

- Manifest V3, JavaScript puro, sem código remoto.
- Acesso só a `https://uspdigital.usp.br/jupiterweb/*`, sem rodar em `webLogin.jsp`, ao endereço do Portal dos Servidores e ao da API do GRADIP.
- Permissões `scripting` (ler a aba do Júpiter) e `storage` (só a parte em memória, `session`).
- Sem permissão de cookies, histórico de navegação ou "todos os sites".
- Piloto instalado manualmente, com identificador fixo. Loja, só depois.
- Referência: extensão do [Lunaris Licita](https://github.com/caiolunardi/Lunaris_Licita/tree/main/extension) (painel lateral, montagem dos pacotes, mensagens com remetente conferido).

## 9. Regras curriculares

Como a extensão está sempre conectada, as regras vêm do portal, nas três entradas. A operação `RC.CONTAGEM.CONSULTAR`, com `{conferencia:true}`, devolve os conjuntos ativos no formato que o Gerenciador de Diplomas usa e o tipo de cada disciplina no currículo. Assim, mudança feita em Regras curriculares vale na hora, sem atualizar a extensão. Sem regra aplicável, o resultado é CONFERIR. O curso e a habilitação do cabeçalho do PDF escolhem a regra: `47012/0` Psicólogo, `47012/100` Bacharelado e `47012/200` Licenciatura.

O motor hoje recusa a Licenciatura (`implementado: false` em `shared/historico/config.mjs`), embora o portal já tenha regra para ela. A extensão pede a análise da Licenciatura explicitamente; no Gerenciador de Diplomas ela continua manual até ser conferida com históricos reais.

### De onde sai cada número

O histórico não diz se cada disciplina é obrigatória, eletiva ou livre: só imprime os três totais. Para listar as disciplinas de cada total, a extensão usa o tipo cadastrado no currículo do portal (`ec_ofertas.tipo`) e trata como livre o que não estiver nele. A soma da lista é comparada com o total impresso. Se não bater, a tela avisa e vale o número impresso.

## 10. Leitor: estado conhecido

O leitor foi testado em 22/12/2026 com um histórico real do Bacharelado (47012/100), fora do repositório. Cabeçalho, totais por tipo, estágio, AAC e EXT foram lidos, e a soma por tipo bateu com o total impresso. Defeitos encontrados, **corrigidos na rodada 203**:

- com o crédito trabalho em branco, a carga horária entra no lugar dele;
- a linha de atividades extensionistas (AEX) vira crédito aula e gera aviso de situação não identificada;
- nome quebrado em duas linhas às vezes sai pela metade.

Depois da correção, as horas de estágio e de extensão somadas por disciplina batem com os totais impressos. Falta conferir a Licenciatura e um histórico com disciplinas em curso. Hoje a situação `MA` é lida como em curso; disciplina sem situação aparece como "situação não lida".

## 11. Falhas previstas

| Situação | Comportamento |
|---|---|
| Sem sessão no portal | Pede o login do portal; nenhuma função disponível |
| Sem sessão no Júpiter, ou vencida | Leva ao login do Júpiter e espera |
| Aluno não encontrado ou sem Psicologia | Para e informa |
| Habilitação não aberta para o aluno | Informa qual falta e segue com as outras |
| Tela do Júpiter diferente da esperada | Para, sem clicar em mais nada |
| PDF de outro aluno ou habilitação | Descarta e avisa |
| PDF ilegível ou incompleto | CONFERIR, nunca APTO |
| Aba fechada ou demora | Encerra o pedido e permite tentar de novo |

## 12. Piloto

Login pelo portal e E1: ler o histórico aberto, com a opção de arrastar o PDF. Pronto quando, nos computadores da equipe:

- ler históricos de Psicólogo, Bacharelado e Licenciatura com totais iguais aos impressos;
- abrir no Chrome e no Brave sem erro;
- nenhum dado do aluno sair do navegador na E1, conferido na aba de rede;
- entrar sozinha com o portal aberto, pedir login com ele fechado e sair junto com ele;
- a origem da extensão ser recusada em qualquer operação fora da lista;
- toda falha aparecer com motivo claro.
