# Matriz de aceite da etapa 1B

Tudo aqui roda em D1 local descartável e em navegador de teste, com pessoas e pedidos inventados e relógio controlado. **Nenhuma linha é uso real.** O que depende de banco real, de pessoas ou de autorização está na última seção.

Critérios da coluna "Etapa" 1B da [arquitetura REV-02](../rev-02/CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md) (seções 17 e 18.2), mais SA-01 e as ressalvas 03 e 06 do [cronograma](../CRONOGRAMA.md).

**Banco:** `node --no-warnings --test tests/banco/<arquivo>.test.mjs`. **Tela:** `node --test --trace off laboratorio/pessoas-reais/<arquivo>.browser.test.mjs`, com o laboratório montado. A CI e a validação em contêiner repetem os mesmos casos: não são provas a mais.

"Passou" quer dizer que o caso está num teste que falha se a regra for quebrada. "Parcial" diz o que falta.

## Jornadas

Medidas no navegador, contando cliques. Arquivo `filas-jornadas`.

| Requisito | Resultado | Evidência | Limitação |
|---|---|---|---|
| J-01 | Passou, **parcial** | A fila aparece sem clique, também com 625 px de altura. A chefia cai no painel, com todos os cartões | "Atrasado no alto" depende do prazo, que é da etapa 2. Hoje o mais antigo vem primeiro |
| J-02 | Passou | Dois cliques, e o pedido não abre. Também com teclado e toque | — |
| J-04 | Passou | Cada serviço abre o próprio pedido com um clique. Concluir pela fila leva um clique para abrir e os mesmos do gerenciador. Uma conclusão gravada, e o pedido some | Conclusão contada no trancamento total. Os outros usam a mesma ficha do gerenciador, sem tela nova |
| J-09 | Passou | Dois cliques | — |
| J-10 | Passou | Quatro cliques com 100 pedidos, e desfazer | Acima de 100, a tela oferece "Selecionar 100 dos N" e a pessoa repete |
| J-11 | Passou | Três cliques e as escolhas, com a fila junto | — |
| J-12 | Passou | Nenhum campo obrigatório em transferir, devolver, redistribuir e atribuir (`tests/frontend/filas`) | Pedir parecer e aguardar são da 2 e da 2B |
| J-14 | Passou | Grupo de abertos, 2 cliques. Lote de concluídos, 3 e as escolhas. Colação de diplomas, 4 | — |
| J-15 | Passou, **parcial** | Mudar o destino leva a escolha e um clique, e vale no pedido seguinte | O prazo por formulário já é gravado, mas só passa a contar na etapa 4 |

## Paridade com o que existe

| Requisito | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|
| P-01 | `ate_aceite_1b`, `ate_painel` | Passou | Os mesmos pedidos, um a um e em todas as páginas, em TRT, TRP, EXC, HAB, intercambistas (inclusão e exclusão), colação, diplomas e BUSP | — |
| P-02 | `ate_p02_chefia` | Passou | As suítes dos formulários com conta de chefia, sem mudar os testes | — |
| P-03 | `ate_entradas`, `ate_ponta_a_ponta` | Passou | Transferir e concluir como novo responsável, sem conflito de versão | — |
| P-04 | `filas-jornadas` | Passou | Endereço antigo com e sem `&janela=1` abre o mesmo pedido para quem alcança. Para quem não alcança, "não foi encontrado" | — |
| P-05 | `ate_aceite_1b` | Passou | Da Graduação à Contabilidade e de volta à mesma pessoa, sem ninguém transferir | — |
| P-06 | `ate_aceite_1b`, `tests/frontend/filas` | Passou | O único lote dos gerenciadores é o de etapas de diploma. Ele confere todos os processos antes de gravar | — |
| P-07 | `ate_alcance_atos`, `ate_ponta_a_ponta` | Passou | Sem as duas chaves ligadas, tudo responde como antes | — |
| P-08 | `filas-jornadas` | Passou | O número do cartão da chefia cai sem ninguém recarregar | A tela pergunta a cada 2 minutos e ao voltar para a aba, por causa da cota diária de leituras |

## Movimentos

| Requisito | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|
| C-01 | `ate_filas`, `tests/frontend/filas` | Passou | Uma consegue. A outra lê quem mexeu, a que horas e com quem ficou | — |
| C-02 | `ate_filas`, `ate_movimentos` | Passou | Recusado no servidor, em sequência e em paralelo | — |
| C-03 | `ate_movimentos`, `ate_avisos` | Passou | Volta ao anterior e o aviso ainda na fila é cancelado | A tela oferece por 8 segundos. O servidor aceita até 30, para a rede |
| C-04 | `ate_movimentos` | Passou | Ordem e data de abertura iguais depois de três transferências | O prazo com data é da etapa 2 |
| C-08 | `ate_aceite_1b`, `ate_entradas` | Passou | Os oito contam como "Sem responsável" na hora, e a rotina do dia registra | — |
| C-09 | `ate_movimentos` | Passou | Nada gravado, e a tela marca o que mudou | — |
| C-14 | `ate_entradas` | Passou | A decisão em SQL é igual à função de referência em todas as combinações de destino, ausência e cobertura | — |
| C-15 | `ate_entradas` | Passou | Os abertos não se mexem | — |
| C-16 | `ate_entradas` | Passou | A fila só passa se a chefia pedir, na mesma gravação. Na volta, nada retorna sozinho | — |
| C-17 | `filas-jornadas` | Passou | Envio recusado, texto intacto, nada gravado | — |
| C-18 | `ate_movimentos`, `filas-jornadas` | Passou | 100 pedidos, tudo ou nada nos dois sentidos | Banco local. Em D1 real, ver AT-09 |

## Quem alcança o quê

| Requisito | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|
| G-05 | `ate_alcance` | Passou | Toda operação de pedido, uma a uma, com pedido de colega, sem responsável e inexistente: a mesma resposta | Chamado ainda não existe |
| G-06 | `ate_alcance`, `ate_painel` | Passou | Nenhum nome, protocolo, número USP ou quantidade alheia em nada que o servidor recebe | — |
| G-07 | `ate_alcance` | Passou | A busca volta vazia | — |
| G-08 | `ate_alcance`, `filas` | Passou | Menu, avisos e Central contam só o que é da pessoa | — |
| G-09, AT-10 | `ate_alcance_atos` | Passou | O bilhete deixa de abrir na transferência | A revogação de conferência é da etapa 5 |
| G-10 | `ate_movimentos`, `filas-jornadas` | Passou | Recusado com o texto preservado | — |
| G-11 | `ate_avisos` | Passou, **parcial** | O aviso antigo é cancelado na mesma gravação | Quem cria o aviso à equipe é a etapa 2. Aqui a fila é de teste |
| G-12, S-16 | `ate_aceite_1b` | Passou | Chefia de outro setor não move, não lê e não conta. Quem não atende o BUSP não vê sinal dele | — |
| G-13 | `ate_painel` | Passou | Só números do setor, uma fila por vez | — |
| G-14 | `ate_alcance`, `ate_painel` | Passou | Painel, fila alheia, lote, anteriores, relatório e configuração recusados | — |
| G-15 | `ate_movimentos` | Passou | Nome e ausência. Quantidade só para a chefia | — |
| G-16 | `ate_entradas` | Passou, **parcial** | BUSP e troca de setor do serviço chegam à entrada do outro lado, sem mostrar as pessoas | Mandar para outro assunto é da etapa 2 |
| G-17 | `ate_alcance` | Passou | Conta de setor e permissão só de leitura não recebem pedido | — |
| G-18 | `ate_alcance`, `ate_painel` | Passou | "Não encontrado" | — |
| G-19 | `ate_aceite_1b` | Passou | Redistribuição real de um lote contra o encerramento da chefia, seis disputas. Fica o que gravou primeiro, com todos ou nenhum | Fecha a parte que a 1A deixou aberta |
| G-20 | `ate_configuracao` | Passou | Já valia na 1A | — |
| G-21 | `ate_aceite_1b`, `tests/frontend/filas` | Passou | O mestre recebe o aviso, vê o painel e distribui | — |
| G-22 | `ate_aceite_1b` | Passou | Autorizado e registrado na auditoria | — |
| G-23, ressalva 03 | `ate_filas` | Passou | O histórico guarda pessoa, cargo e a autoridade usada. Ato só do mestre durante uma substituição registra os dois | — |
| G-25 | `ate_aceite_1b` | Passou | O pedido não muda. Uma linha para cada passo | Conversa e ciclo são da etapa 2 |
| G-26 | `ate_movimentos` | Passou | Nada gravado | — |
| G-27 | `ate_filas`, `ate_painel`, `ate_ponta_a_ponta` | Passou | A soma bate serviço a serviço | A contagem real está no [roteiro](ATIVACAO.md) |
| G-28 | `ate_alcance_atos`, `ate_ponta_a_ponta` | Passou | Volta sem perder nada | A trava "com chamado aberto não desliga" (AT-24) precisa vir com a etapa 2 |
| AT-12 | `alcance_inventario`, `ate_alcance` | Passou | 222 operações, nenhuma sem declaração. Vincular exige os dois lados | — |
| AT-19 | `ate_alcance` | Passou | Itens, contagens e divergência de nomes só do que a pessoa alcança | — |

**G-24** (parecerista) é da 2B.

## Pedidos anteriores

| Requisito | Arquivo | Resultado | Evidência |
|---|---|---|---|
| H-01, H-02 | `ate_anteriores`, `ate_ponta_a_ponta` | Passou | Nenhum pedido antigo ganha responsável, nem quem decidiu antes passa a vê-lo |
| H-03 | `ate_anteriores` | Passou | Comparação campo a campo: só o responsável mudou |
| H-04, H-05 | `ate_anteriores`, `ate_alcance_atos` | Passou | Lê até a data e não grava nada. Depois da data, recusado sem ninguém agir |
| H-06 | `ate_anteriores` | Passou | A operação seguinte é recusada. O histórico guarda as duas pontas |
| H-07 | `ate_anteriores` | Passou | A confirmação leva as versões da prévia. Mudou uma, nada é gravado |
| H-08 | `ate_anteriores`, `ate_movimentos` | Passou | 101 recusado no servidor e dividido pela tela. Outro setor ou já atribuído, recusado dizendo qual |
| H-09 | `ate_anteriores` | Passou | Nenhum e-mail. As pendências sobem só pelos abertos |
| H-10 | `ate_anteriores` | Passou | Reaberto cai em "Sem responsável" ou em quem cuida |
| H-11 | `ate_anteriores` | Passou | "Importado da planilha" e "Não consta" |
| H-12 a H-15 | `ate_anteriores` | Passou | O diploma não herda o pedido, o novo segue o destino, e concluir as etapas não muda o responsável |
| H-16 | `tests/frontend/filas` | Passou | Nada gravado, e a lista diz qual |
| H-17 | `ate_alcance` | Passou | Contagem só dos próprios processos |
| H-18 | `ate_ponta_a_ponta` | Passou | Atribuições preservadas |

**Limite do H-16:** a conferência é da tela, que abre todos os processos antes de gravar o primeiro. A gravação continua um por um, como hoje. Se um deles mudar de mãos no meio da gravação, os anteriores ficam e a lista diz onde parou.

## Configuração e textos

| Requisito | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|
| K-02 | `ate_configuracao`, `filas-jornadas` | Passou, **parcial** | Destino, setor, afastamento e cargo valem no caso seguinte, com histórico | Prazos, textos e avisos da seção 12 são das etapas 2 e 4 |
| K-08 | `ate_entradas` | Passou, **com diferença** | A chefia nova vê, a antiga deixa de ver, os novos entram no setor novo. Fica com quem está, se a pessoa também atende no setor novo | Quem não trabalha no setor novo perde o pedido, que vai para "Sem responsável" de lá. A arquitetura diz só "ficam com quem estão", mas isso manteria aberto a uma pessoa um pedido de um setor em que ela não trabalha, contra ATE-R03 e ATE-R09 |
| K-10 | Busca no código novo | Passou | Nenhum nome, e-mail, identificador ou prazo escrito | — |

## Avisos, arquivos e privacidade

| Requisito | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|
| AT-14B | `ate_avisos` | Passou | Na fila, cancelado na mesma gravação, sem falha nem envio incerto. Já reservado, sai e fica como enviado | Fila de teste |
| AVI-R11, segunda defesa | `ate_avisos` | Passou | Antes de reservar, sai da fila o aviso de quem já não pode atender | — |
| AUD-A01-02 | `ate_avisos` | Passou | E-mail parado há mais de 30 minutos aparece na Central. Há mais de um dia, vira divergência | A divergência funciona também com as chaves desligadas |
| S-21 | `ate_aceite_1b` | Passou | Pessoa, pedido e arquivo trocados, recusados um a um | — |
| S-22 | `ate_aceite_1b` | Passou | Nenhuma resposta ao aluno traz nome, e-mail ou identificador de quem atende | As três configurações de aviso são da etapa 2 |

## Registro

| Requisito | Arquivo | Resultado | Evidência |
|---|---|---|---|
| SA-01, D-62 | `ate_entradas` | Passou | Cada movimento guarda setor de origem e de destino daquele momento, mesmo com mudança de lotação depois |
| Ressalva 06 | `ate_entradas` | Passou | Encerrar e transferir no mesmo milésimo: a ordem sai da numeração da auditoria, sem empate |
| D-01 | `ate_painel`, `filas-jornadas` | Passou | "Só atribuído" e "Em atendimento" saem do que já aconteceu. Atribuir e transferir não mudam a marca |

## Tela

| Requisito | Arquivo | Resultado | Evidência | Limitação |
|---|---|---|---|---|
| F-05 | `filas-jornadas` | Passou, com diferença | Se a leitura falha, a lista anterior fica na tela, com a hora | A fila vem de uma leitura só. Não há "um serviço que falha e outros que aparecem" |
| F-06 | `filas-jornadas` | Passou | Mensagem clara e "Tentar de novo". Nada pela metade | — |
| U-01, U-02 | `filas-jornadas` | Passou | Trocar de fila e transferir com teclado e com toque, com foco visível | Responder e encerrar chamado são da etapa 2 |
| U-03 | `filas-jornadas` | Passou | Nove tamanhos, dois temas, sem rolagem lateral | — |
| U-04 | `filas-jornadas` | Passou | Larguras equivalentes a 200% e 400% | — |
| U-05 | `filas-jornadas`, `tests/frontend/filas` | Passou, **parcial** | Nome acessível de cada cartão e botão | Falta ouvir com um leitor de tela de verdade |
| U-06 | `filas-jornadas` | Passou | Nenhuma animação | — |
| U-07 | `filas-jornadas` | Passou, **parcial** | Processador 4 vezes mais lento e 300 pedidos: entre 413 e 494 ms para abrir uma fila | Falta medir num computador do Serviço |
| U-11 | Comparação com as [capturas aprovadas](../rev-02/CAPTURAS/INDICE.md) | Feita à mão | Diferenças na seção seguinte | O caso do rascunho (`AT-03`) é da etapa 2 |

## Diferenças em relação às capturas aprovadas (U-11)

| Na captura | Na 1B | Motivo |
|---|---|---|
| Lista de linhas, com 7 visíveis em 1366×768 | Cartões em duas colunas. 8 pedidos visíveis em 1366×768 e 4 em 1366×625 | Pedido do responsável em 28/12: cartão menos esticado, com brilho e relevo |
| Conversa ao lado da lista | O pedido abre na ficha do gerenciador, dentro da Central | A conversa é do chamado, da etapa 2. Os formulários continuam com o próprio gerenciador |
| "Atrasado", "Resposta nova", "Cobrou" e a guia "Pareceres" | Não existem | Etapas 2 e 2B |
| Botão "Registrar" | Não existe | Etapa 2 |
| "Outro assunto" entre os tipos | Não existe | Etapa 2 |
| Sem faixa de e-mails | Faixa quando há e-mail parado ou que não chegou | Pedido da seção 7.4 da arquitetura |
| Sem "Ver como" | Escolha "Ver como", só do mestre e só de leitura | Pedido do responsável em 29/12 |
| Conferência de identificação fora da fila | Aberta dentro da própria Central | Quem confere nem sempre atende o serviço do pedido |

## O que não dá para provar aqui

| Requisito | O que falta | Depende de |
|---|---|---|
| **AT-09** | Lote de 100 em D1 real, com um pedido alheio no meio | Autorização para usar um banco remoto. Localmente, 100 pedidos cabem num parâmetro só e a maior instrução tem folga até o limite de 100 mil bytes |
| **AT-21, U-08** | Servidores usando sem explicação, com tempo e erros | Volta do recesso e equipe cadastrada |
| **U-05, U-07** | Leitor de tela e computador do Serviço | Equipamento |
| Semana de uso sem pedido perdido | Uso real | Publicação, chaves e virada, cada uma com autorização |
| Cópia do banco real antes da virada | O comando está no [roteiro](ATIVACAO.md) e não foi executado | Autorização |
