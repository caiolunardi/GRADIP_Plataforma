# Trancamento total — primeiro formulário conectado

## Clareza do requerimento — rodada 137

A interface foi reorganizada a pedido do responsável após o primeiro uso: o trancamento e sua abrangência vêm antes da identificação. Nome, número USP, ingresso e contato aparecem como resumo; correções são uma opção recolhida e abrem automaticamente se faltarem dados ou houver erro. A justificativa é apresentada como motivo do trancamento, a confirmação conserva o texto aceito e a ação principal diz “Enviar pedido de trancamento total”.

As validações, titularidade, estado do pedido, tratamento de divergência e gravação transacional são as mesmas. Foram aprovados 29 testes locais, incluindo as jornadas e oito recortes de acessibilidade. Nenhuma migration. Ver [registro](../../Contexto/rodadas/2026-11-28-137-clareza-formulario-trancamento.md).

## Operação corrigida — rodada 136

Publicação pelo PowerShell do responsável, usando o login padrão já realizado. O publicador não passa mais `--profile` ao `whoami`. Prova de conta/UUID e config privada podem ser preparadas por leitura neste PC. Gate atual: **28/28 PASS**; publicação e ensaio Google real continuam pendentes. Ver [encaminhamento](../../laboratorio/trt-demo/README.md).

## Piloto da Congregação — atualização de 28/11/2026

O PR #38 usa os dois URLs beta existentes com Google real, home pública e D1 exclusivo de teste. A conta institucional escolhida pelo responsável atua como aluno e equipe. Nome, número USP, e-mail e ingresso vêm do cadastro no banco; o acréscimo ao bootstrap lê o ano do vínculo ALUNO ativo. Número USP e dados acadêmicos são fictícios.

A identidade nasce pelo primeiro login Google validado no núcleo. Uma confirmação nominal do operador, exclusiva desse D1, é necessária para habilitar a permissão de equipe; não existe elevação automática na rota pública de login. A configuração real permanece privada. Outros formulários continuam prévias.

Gate local concluído na rodada 135: 24/24 casos, Chromium/D1 local com JWKS fictício, quatro builds e dois dry-runs aprovados. A conferência Windows e o ensaio com Google real ainda estão pendentes. O publicador só pode rodar após gate local aprovado. Nenhuma publicação ou prova remota desta atualização foi feita pelo GPT. Ver [operação](../../laboratorio/trt-demo/README.md) e [rodada 134](../../Contexto/rodadas/2026-11-28-134-google-real-piloto.md). A expiração do piloto em 02/12 às 00h BRT preserva os URLs no build de prévia.

## Estado e escopo

Implementação candidata do piloto escolhido na D-039, preparada em 28/11/2026 a pedido do responsável: “certo, bora tornar o formulario de trancamento total utilizavel”. Base de produto: PR #27 em `68e120eab6dd33dd8c0b98de98ccf89d7db7bb3e`, que contém o banco P3 e a correção já publicada exclusivamente na homologação. A main ainda não contém esse banco; este trabalho não integra os PRs anteriores por inferência.

O formulário passa a receber requerimentos, não a efetivar automaticamente trancamentos no Júpiter. O incremento também permite à equipe autorizada listar, abrir, concluir o atendimento e reabrir pedidos. Histórico avançado, relatórios, notas e aviso manual continuam fora deste incremento. Nenhum pedido legado foi migrado.

**Calibração aplicada:** N2-C2 na interface e N3-C2 na sessão, autorização, escrita transacional e justificativa restrita. O perfil é do incremento, não uma nova classificação uniforme de todo o GRADIP. Controles: núcleo de acesso existente; validação nos dois lados; guarda no batch; idempotência; texto restrito separado; testes D1 e jornada no navegador; revisão independente e aceite antes da ativação compartilhada. Encerrar ao demonstrar esta jornada; não reabrir os critérios P3 já encerrados nem construir outro verificador.

**Etapa:** implementação e verificação local com contas/dados fictícios. Sem migration remota, deploy, e-mail real, acionador ou alteração do ambiente B5. As pendências da campanha P3 permanecem com seus estados próprios. Publicação e uso real têm decisão própria; este documento não os antecipa.

**Apresentação de 30/11:** o responsável autorizou o formulário e o gerenciador nos dois URLs beta existentes, com D1 dedicado a dados fictícios e acesso demonstrativo. Esse modo temporário possui [operação própria](../../laboratorio/trt-demo/README.md), preserva a homologação/B5 e não representa ativação institucional deste candidato. Os demais módulos continuam em prévia.

## Jornada do aluno

1. Abrir o trancamento total no portal do aluno e entrar com a conta Google habilitada. A identidade vem do token conferido pelo Worker; o navegador não escolhe titular ou e-mail de login.
2. Conferir nome/número USP e informar ingresso e contato. Dados do cadastro são inicialmente somente leitura; a opção de correção registra divergência para a equipe, sem modificar o cadastro.
3. Ler as orientações e confirmar o pedido. A justificativa é opcional e limitada a 4.000 caracteres. Havendo pedido pendente, há confirmação adicional explícita, reconferida dentro do batch.
4. Enviar e receber comprovante com a referência efetivamente gravada e o horário. Se o catálogo não atribui protocolo, mostrar o UUID do pedido como identificador, sem inventar sequência ou chamá-lo de protocolo.
5. Consultar até 20 pedidos recentes da própria conta e sair pelo botão de saída. Dados e credenciais não são guardados em localStorage/sessionStorage ou na URL.

Perda de resposta ou HTTP 5xx mantém a intenção em memória e bloqueia novo preenchimento até a confirmação da mesma tentativa. A repetição usa os mesmos identificadores e o mesmo conteúdo. Não há retry automático. Serviço fechado não aceita envio. Falha/negativa nunca aparece como sucesso.

## Escrita e privacidade

`TRT.PEDIDO.ENVIAR` usa `sol.recebimento`: pedido, subtipo, justificativa restrita, evento, auditoria, mensagem e tarefa nascem no mesmo batch. Os campos extras (inclusive tentativas de fornecer titular ou e-mail de login) são recusados. Sessão/conta são revalidadas no instante da decisão. O ano de ingresso não pode ultrapassar o ano desse instante, em BRT.

O recibo é enfileirado para o e-mail da sessão, com uma cópia ao contato somente quando os endereços diferem. A justificativa não entra no recibo nem na trilha de alterações. E-mail é processamento posterior: a interface não promete entrega, `noReply` efetivo ou desfazimento do pedido por falha da mensagem. O comprovante pode ser impresso sem a justificativa.

As leituras da equipe exigem perfil local `trt.LEITOR`/`trt.ADMINISTRADOR`, vínculo confirmado e portal EQUIPE; abrir o texto restrito é auditado. Concluir/reabrir conferem versão e identificação confirmada. A conclusão registra atendimento no GRADIP, sem operação automática no sistema acadêmico.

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
