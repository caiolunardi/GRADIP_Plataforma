# GRADIP P3 — continuidade autorizada e revisão do PR #25

Data: 25/11/2026 (America/Sao_Paulo).
Revisão examinada: `f3eff305093752b7fb2dd6a74c3dcda749246677` (PR #25). Produto de referência preservado: `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`.

## 1. Autorização já concedida

O responsável reafirmou nesta conversa que o trabalho está autorizado e determinou prosseguir. Para continuidade do escopo de homologação já definido, ficam registrados: criar a configuração privada dos executores a partir das provas existentes; preparar e executar os lotes **B1, B4 e B5**, respeitando seus pré-requisitos técnicos; criar recursos inteiramente fictícios de ensaio; e realizar os **dois envios de e-mail previstos no B4**, somente para caixas próprias/de teste verificadas na allowlist privada. Não pedir novamente um OK por lote ou por comando reversível dessa execução.

Esta autorização mantém o destino institucional de **homologação** identificado pelas provas de conta e UUID. Não amplia o trabalho para produção, restauração de D1, merge ou deploy. H37 conserva o procedimento específico de recuperação. Configurações, credenciais, IDs operacionais e conteúdo privado permanecem no PC, fora do Git.

## 2. Resultado da revisão do código corrigido

A leitura do GitHub confirmou no PR #25:

- `consultar()` aplica a validação de consulta única, incluindo a recusa de DML com WITH; `--apenas-conferir` recebe uma visão sem escrita.
- A autorização usa WeakMap, consumo único para criar o adaptador, vínculo ao digest do alvo e configuração congelada em profundidade. Cópias não herdam validade.
- O veredito considera os casos, a limpeza e as pendências. O CLI diferencia PASS, recusa, FAIL e passo externo.
- Os testes novos cobrem os três achados anteriores. O resultado **34/34 em Linux e Windows é o informado pelo executor**; esta revisão não repetiu a bateria. A comparação `07f3d5f..f3eff30` mostrou somente atualização de RESULTADOS.md, portanto o código da revisão final corresponde ao código relatado como testado.
- A bateria Docker sem rede da revisão corrigida ainda é **PENDENTE**. O PASS Docker anterior de 23 testes não substitui os 34 novos.

O produto permanece intacto. A aprovação local da Fase A (PR24) continua distinta dos ensaios externos. Nenhum H/E é encerrado por este documento.

## 3. Última verificação necessária no adaptador remoto

**Ponto pendente: integridade do arquivo efetivamente passado a `--config`.**

O digest de autorização confere o objeto `config`, a prova e a allowlist. Porém `nucleo/d1.mjs` escreve `wrangler.privado.json` e entrega seu caminho ao processo sem reler/conferir os bytes desse arquivo em `wr()`. Se o arquivo mudar entre a criação do adaptador e a chamada, o Wrangler pode receber outro UUID enquanto a autorização continua conferindo o objeto original. É uma verificação de consistência do executor; não há evidência de que isso ocorreu em serviço real.

Antes de liberar o novo adaptador para escritas de homologação:

1. Vincular o conteúdo efetivo da configuração temporária ao alvo validado. Conferir imediatamente antes de **cada invocação** do Wrangler; impedir sobrescrita concorrente por outro adaptador/rodada (caminho exclusivo e criação sem sobrescrever, ou estratégia equivalente).
2. Acrescentar teste negativo que altera a configuração temporária depois da criação do adaptador: a operação deve ser recusada **antes** de chamar o processo. Cobrir consulta e escrita; o teste usa apenas arquivos e UUIDs fictícios, com processo simulado.
3. Manter o teste positivo de execução normal, a limpeza e as recusas anteriores. Usar commit próprio no PR25; publicar o SHA final e o número real de testes, preservando as tentativas anteriores.

Não é necessário repetir as provas Google já encerradas para corrigir esse ponto do harness.

## 4. Ordem de execução pelo Grokbot

### A. Fechar a correção e sua validação

Corrigir o item 3 e executar a suíte dos drivers no Linux/Windows disponível. Rodar a revisão exata no Docker sem rede quando o ambiente com Docker estiver acessível. Se Docker Desktop estiver instalado e parado, iniciá-lo. Se não existir Docker/WSL no PC do trabalho, registrar isso com precisão e usar o PC que já contém a imagem; não pedir ao responsável que abra um aplicativo inexistente e não declarar a rodada Docker concluída a partir do teste nativo.

Enquanto isso, prosseguir com a configuração privada, identificação de recursos e consolidação das leituras. O bloqueio do contêiner afeta a liberação da nova rodada de escrita, não o preparo independente.

### B. Consolidar H43 sem repetir envio ou Drive

O executor informou uma leitura nova com H42/H43 OK, catálogo5/5,14 migrations,FK0 e nenhuma operação Google. Publicar o **JSON sanitizado completo** dessa leitura; não reconstruir seus contadores a partir de um resumo textual.

Associá-lo às provas históricas já no Git:

- `docs/auditorias/banco-p3-20261123/DRIVE_RETOMADA_RESPONSAVEL_OK.json`;
- `RETOMADA_EDITOR_IMAGENS_RESPONSAVEL_OK.json`;
- `FECHO_H42_H43_PARCIAL.json` e `FECHO_RETOMADA_D1_RESPONSAVEL_PARCIAL.json`, preservados como retratos anteriores.

Conferir que o novo fecho identifica a mesma fixture H43, FALHA_TRANSFERENCIA auditada pela rotina diária e divergência TRANSFERENCIA_NAO_CONCLUIDA vinculada à reconciliação, além da ausência de arquivo já provada. Entregar a proposta de fecho para revisão. Não recriar bilhete/pasta/arquivo, nem alterar os dois preparos históricos encontrados no PC.

### C. Criar a configuração privada e os recursos de ensaio

Usar as provas e o perfil institucional já funcionais. Descobrir o que existe no preparo/conta antes de pedir informação ao responsável. O mesmo nome de projeto/pasta não é prova suficiente do alvo.

- **B1:** usar identidade dedicada de teste sem perfis. Preservar os três perfis da conta administradora existente. Se for necessária uma fixture nova, criá-la com identificadores exclusivos e auditoria, backup e plano de encerramento; não representar uma identidade sintética como login Google real. As sessões de cinco minutos continuam sendo apenas da fixture, sem mudar a configuração global do Worker.
- **B4:** identificar o projeto Apps Script pelo editor e pelas propriedades/recursos de homologação conferidos contra as provas; registrar o identificador apenas no preparo privado. A ausência de .clasp.json não demonstra perda do projeto. Reutilizar a conta de equipe autorizada e as caixas já disponíveis. Conferir PARA/CC/CCO na allowlist antes dos dois envios de conteúdo fictício. Não alterar código ou deploy do adaptador para identificá-lo.
- **B5:** o próprio executor pode gerar os 101 ou mais arquivos fictícios numa pasta isolada de teste, com registro do que foi criado, sem pedir ao responsável para preparar arquivos um a um. Identificar a planilha G-7 e conferir a edição autorizada. Reutilizar fixtures existentes quando for possível comprovar sua origem. E3 continua opcional; qualquer movimentação/lixeira fica restrita a arquivos de ensaio identificados.

Campos e dependências Google que não sejam utilizados pelo B1 não devem bloquear o preparo do B1 por mera obrigatoriedade genérica da configuração. Se precisar separar a validação por lote, fazê-lo no harness com testes, preservando a conferência de alvo, revisão e backup. Nunca preencher campos reais com IDs inventados para superar uma guarda.

Se faltar uma credencial ou conta que só o responsável possa fornecer, reunir apenas as dependências ainda não resolvidas numa mensagem. Não pedir senhas/tokens em chat. A autorização para os lotes já está registrada na seção1.

### D. Executar os lotes e relatar por critério

Depois das verificações e do gate Docker, executar B1 e os componentes disponíveis de B4/B5. Usar bookmark/export antes das escritas, plano e jornal privados, continuidade por estado do D1 e limpeza confirmada. Falha de caso ou de limpeza deve aparecer no resultado e no exit code; tentativa anterior não é sobrescrita.

H13: a amostragem de ultimo_uso_em mede mudanças observadas do timestamp; não rotular isso como metadata física de linhas escritas. Declarar o método e anexar a medição complementar exigida pelo critério antes de propor seu fecho.

O bug GRA-2-A1 afeta reconciliação com retorno grande. Enquanto o produto permanecer original, registrar a limitação do B5, sem truncar diferenças nem fechar H40/H45 por contornar o cenário. Casos independentes podem seguir.

## 5. GRA-2-A1 — preparar correção em PR separado

A proposta de usar o retorno completo para registrar as divergências e gravar um resumo limitado em resultado_json é uma direção a avaliar. O patch textual ainda não está aprovado como implementação.

A validação da exceção de tamanho deve se apoiar no **tipo real da tarefa armazenada no D1**, com reserva/cliente conferidos, não apenas na forma do JSON recebido. Caso contrário outro tipo pode passar pela exceção e falhar no CHECK de4000 da coluna. Conferir todos os consumidores do resultado, a retenção/COPIA, o tamanho da requisição HTTP e a persistência atômica das divergências.

Pode preparar uma correção candidata em branch/PR próprios, sem merge/deploy e sem alterar o checkout original5c8376c. Demonstrar:41 e100 diferenças persistidas integralmente sem duplicação; tarefa concluída e página seguinte avançando; limites excedidos recusados; outros tipos conservando seu limite; repetição idempotente; e regressões afetadas. Nenhum truncamento silencioso ou alteração dos testes para aceitar perda de diferenças.

A publicação do candidato na homologação só entra no próximo encaminhamento após revisão do diff e das provas. Não invalidar ou substituir as provas históricas do produto original.

## 6. Entrega

Relatório curto com revisão de código, gates efetivamente executados, evidências H43 consolidadas, casos externos executados, contagens esperadas/obtidas, cleanup, dependências residuais e efeito remoto real. Valores privados permanecem fora do Git. Relatórios/harness em PR; sem merge automático.

Meta operacional: o Grokbot assume comandos e coleta. O responsável fornece decisões e acessos indispensáveis, não opera uma bateria manual por critério.
