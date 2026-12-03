# Trancamento total — primeiro formulário conectado

## Estado vigente — 29/11/2026

O responsável já publicou o formulário e o gerenciador nos dois URLs existentes e depois converteu o D1 do piloto para a base real de Pessoas (624 cadastros, 17 migrations). TRT continua **ensaio exclusivo da administração**, com identificação real do administrador, sem vínculo ALUNO inventado, ato acadêmico ou e-mail. Não repetir a antiga semente fictícia. A manutenção dos portais agora usa [o operador de Pessoas reais](../../laboratorio/pessoas-reais/README.md) em modo `-AtualizarPortais`.

As seções de implementação/ativação abaixo preservam a descrição do candidato original. Não constituem instrução para reativar serviços na homologação P3/B5 ou republicar o demonstrador antigo. O estado corrente e a autorização do responsável estão em [Contexto/ATUAL.md](../../Contexto/ATUAL.md).

## Estado e escopo do incremento original

Implementação candidata do piloto escolhido na D-039, preparada em 28/11/2026 a pedido do responsável: “certo, bora tornar o formulario de trancamento total utilizavel”. Base de produto: PR #27 em `68e120eab6dd33dd8c0b98de98ccf89d7db7bb3e`, que contém o banco P3 e a correção já publicada exclusivamente na homologação. A main ainda não contém esse banco; este trabalho não integra os PRs anteriores por inferência.

O formulário passa a receber requerimentos, não a efetivar automaticamente trancamentos no Júpiter. O incremento também permite à equipe autorizada listar, abrir, concluir o atendimento e reabrir pedidos. O acompanhamento público foi acrescentado na rodada 147; relatórios, notas e aviso manual continuam fora deste incremento. Nenhum pedido legado foi migrado.

**Calibração aplicada:** N2-C2 na interface e N3-C2 na sessão, autorização, escrita transacional e justificativa restrita. O perfil é do incremento, não uma nova classificação uniforme de todo o GRADIP. Controles: núcleo de acesso existente; validação nos dois lados; guarda no batch; idempotência; texto restrito separado; testes D1 e jornada no navegador; revisão independente e aceite antes da ativação compartilhada. Encerrar ao demonstrar esta jornada; não reabrir os critérios P3 já encerrados nem construir outro verificador.

**Etapa:** implementação e verificação local com contas/dados fictícios. Sem migration remota, deploy, e-mail real, acionador ou alteração do ambiente B5. As pendências da campanha P3 permanecem com seus estados próprios. Publicação e uso real têm decisão própria; este documento não os antecipa.

**Apresentação de 30/11:** o responsável autorizou o formulário e o gerenciador nos dois URLs beta existentes, com D1 dedicado a dados fictícios e acesso demonstrativo. Esse modo temporário possui [operação própria](../../laboratorio/trt-demo/README.md), preserva a homologação/B5 e não representa ativação institucional deste candidato. Os demais módulos continuam em prévia.

## Jornada do aluno

1. Abrir o trancamento total no portal do aluno e entrar com a conta Google habilitada. A identidade vem do token conferido pelo Worker; o navegador não escolhe titular ou e-mail de login.
2. Conferir nome/número USP e informar ingresso e contato. Dados do cadastro são inicialmente somente leitura; a opção de correção registra divergência para a equipe, sem modificar o cadastro.
3. Ler as orientações e confirmar o pedido. A justificativa é opcional e limitada a 4.000 caracteres. Havendo pedido pendente, há confirmação adicional explícita, reconferida dentro do batch.
4. Enviar e receber comprovante com a referência efetivamente gravada e o horário. Se o catálogo não atribui protocolo, mostrar o UUID do pedido como identificador, sem inventar sequência ou chamá-lo de protocolo.
5. Consultar até 20 pedidos recentes no formulário ou abrir **Meus pedidos** para a lista paginada, detalhes, andamento público e impressão do comprovante. O escopo continua sendo a própria conta Google. Sair pelo menu da conta. Dados e credenciais não são guardados em localStorage/sessionStorage ou na URL.

Perda de resposta ou HTTP 5xx mantém a intenção em memória e bloqueia novo preenchimento até a confirmação da mesma tentativa. A repetição usa os mesmos identificadores e o mesmo conteúdo. Não há retry automático. Serviço fechado não aceita envio. Falha/negativa nunca aparece como sucesso.

## Escrita e privacidade

`TRT.PEDIDO.ENVIAR` usa `sol.recebimento`: pedido, subtipo, justificativa restrita, evento, auditoria, mensagem e tarefa nascem no mesmo batch. Os campos extras (inclusive tentativas de fornecer titular ou e-mail de login) são recusados. Sessão/conta são revalidadas no instante da decisão. O ano de ingresso não pode ultrapassar o ano desse instante, em BRT.

O recibo é enfileirado para o e-mail da sessão. A cópia só é incluída quando o contato informado é diferente e é um contato atual da mesma pessoa no cadastro (S-01, rodada 164). O endereço declarado permanece no pedido, mas não altera o cadastro nem autoriza envio por si. A mesma regra vale para aviso e indeferimento; a remessa ao adaptador reconfere os CC do TRT, inclusive os já existentes na fila. A justificativa não entra no recibo nem na trilha de alterações. E-mail é processamento posterior: a interface não promete entrega, `noReply` efetivo ou desfazimento do pedido por falha da mensagem. O comprovante pode ser impresso sem a justificativa.

As leituras da equipe exigem perfil local `trt.LEITOR`/`trt.ADMINISTRADOR`, vínculo confirmado e portal EQUIPE; abrir o texto restrito é auditado. Concluir/reabrir conferem versão e identificação confirmada. A conclusão registra atendimento no GRADIP, sem operação automática no sistema acadêmico.

A rodada 148 amplia o [gerenciador da equipe](GERENCIADOR_TRANCAMENTO.md) com busca por nome/USP/referência, período civil de recebimento em Brasília e histórico com responsáveis. Preserva os filtros ao abrir/voltar e relê a fila depois do atendimento. Está preparada no pacote acumulado, aguardando publicação e conferência do responsável.

## Orientações e versão de aceite

Versão exibida/exigida: `TRT-3761-8752-20261128-v1`. O texto informa que o requerimento abrange todas as disciplinas, pode ser apresentado durante o ano, será analisado pela equipe e tem justificativa opcional neste formulário, com possível complementação quando aplicável. As condições detalhadas são consultadas na fonte oficial, sem cálculo de elegibilidade ou indeferimento automático.

Fontes conferidas em 28/11/2026: [Resolução CoG 3761/1990 consolidada](https://leginf.usp.br/resolucoes/resolucao-cog-no-3761-de-17-de-dezembro-de1990-copy/) e [alteração 8752/2025](https://leginf.usp.br/resolucoes/resolucao-cog-no-8752-de-26-de-fevereiro-de-2025/). A página do legado também foi lida; seu link desatualizado não foi reproduzido.

O build envia a versão do texto que efetivamente exibe. Se o servidor exigir versão diferente, o envio fica bloqueado e a página solicita recarga; não se atribui silenciosamente ao usuário uma versão recebida do servidor. O banco grava a versão e o instante de aceite. Mudança de orientações exige nova versão nos dois lados e nova verificação.

## Esquema e configuração

- Nova migration: `0047_trt_trancamento_total.sql`, gerada do DDL anotado `22_trt.sql`. A numeração segue as 14 migrations já existentes, sem editar/renumerar qualquer uma delas. O gerador ordena as fontes pelo número da migration, porque o arquivo de domínio 22 agora gera a sucessora 0047.
- O catálogo do código separa módulos de domínio dos oito módulos do núcleo. O TRT não é um módulo de teste injetado.
- A migration não abre serviço, cria conta, atribui perfil, altera prazo ou ativa TRT no ambiente do Worker.
- Após aprovação/fecho B5: habilitar `trt` em `MODULOS_HABILITADOS` do ambiente escolhido, configurar serviço em `ins_servicos` e conceder apenas os perfis da equipe designada pelo responsável.
- Build dos portais: `VITE_BANCO_URL` é a origem HTTPS do Worker; `VITE_GOOGLE_CLIENT_ID` é o cliente público já admitido em `GOOGLE_CLIENTES`, com as origens dos portais cadastradas. Só HTTP de loopback é aceito para testes locais. Com SameSite=Strict preservado, portais e API precisam pertencer ao mesmo site, como os Workers institucionais atuais; CORS sozinho não libera cookies entre sites diferentes. Configuração inválida falha fechada e preserva a navegação restante.
- Vazios mantêm os módulos visuais anteriores. Com a configuração preenchida, somente o trancamento e seu gerenciador passam a serviço conectado; os demais formulários continuam em prévia.

Não copiar segredos do Worker para variáveis VITE_. A configuração privada de cada ambiente fica fora do Git. A outbox de homologação não deve ser consumida por teste novo enquanto o teto de e-mails da campanha continuar esgotado.

## Verificação reproduzível

Com as dependências do projeto instaladas:

```sh
npm run test:trt:all
npm run test:banco
npm run test:frontend
npm run test:trt:e2e
npm run build:aluno
npm run build:servidores
npm run build:laboratorio
```

O e2e requer Chromium do Playwright e OpenSSL para certificado HTTPS efêmero de loopback. Inicia dois portais Vite e a API local, com D1/workerd real. Google/JWKS são fictícios e assinados na fixture. Nenhuma chamada sai para o Google e nenhuma mensagem é enviada. As portas 4178–4180 devem estar livres. Os `after` do teste encerram servidor, navegador e banco e apagam o certificado.

São cobertos: envio, preservação de rascunho, pendência, perda de resposta/repetição sem duplicar, troca de conta sem vazamento de rascunho, consulta/conclusão da equipe, saída, oito combinações de tela/largura/tema e axe no formulário e no gerenciador. Não equivale a login Google real, envio de recibo real, toda a matriz histórica P4, teste com leitor de tela ou recibo Docker oficial.

Os testes históricos de upgrade continuam conferindo os bytes originais das 13 migrations e os efeitos exclusivos da 0046. A fixture dessa etapa agora é explicitamente limitada às 14 migrations. Só depois se aplica a 0047 e se confere o catálogo atual. Nenhum cenário/asserção de preservação, idempotência ou autorização foi removido.

## Ativação e reversão

O próximo passo operacional é um smoke agrupado em homologação depois do fecho B5 e da revisão deste PR: entrar, enviar um pedido fictício, conferir pedido/recibo enfileirado, abrir/concluir na conta da equipe e sair. Reutilizar os preparos e a conta institucional existentes; não repetir toda a campanha P3. Respeitar o teto de e-mails e as decisões já registradas.

Reversão: desligar o opt-in do build e retirar `trt` dos módulos habilitados; preservar pedidos, trilha e registro da migration. Não executar DROP, DELETE de negócio ou restore global para desfazer um piloto. Eventual correção do esquema é migration nova.
