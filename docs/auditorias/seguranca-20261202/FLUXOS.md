# Mapa de fluxos — auditoria 02/12/2026

Base `d40dfe4`. Classe no sentido do projeto: N1 identificador técnico, N2 pessoal, N3 texto restrito, N4 segredo. “Linha” é o ponto em que o salto foi conferido, não o único.

## Login

| Salto | Dado | Classe | Credencial | Barreira | Onde |
|---|---|---|---|---|---|
| Navegador → GIS | nenhum segredo nosso | — | cliente OAuth público | script em `accounts.google.com` | `src/ui/google-login.js` |
| Navegador → `POST /api/sessao` | JWT de identidade | N4 em trânsito, não gravado | o token | origem na lista, `X-Gradip-Requisicao: 1`, `application/json` | `worker/banco/sessao.mjs` `conferirRequisicao`; o portal repete a origem em `laboratorio/trt-demo/worker.mjs` |
| Worker confere o JWT | `iss`, `aud`, `exp`, `iat`, `email_verified`, `sub`, `email`, `hd` | N4 / N2 | chaves JWKS do Google | RS256, emissor, público, prazo. `nbf` não entra (S-05) | `worker/banco/google.mjs` |
| Rota | Workspace, Gmail ou CADASTRO | N1 | configuração do Worker | domínio ou, no opt-in, contato atual | `rotaDeEntrada`; guarda em `unidade.mjs` `CONTA_CADASTRADA` |
| Worker → D1 | hash SHA-256 do cookie, `sub`, e-mail de login | N4 o hash; N2 o e-mail | sessão nova | batch `ACE.SESSAO.INICIAR`; e-mail não vai para o evento | `worker/banco/modulos/ace.mjs` |
| Resposta | `Set-Cookie` | N4 | cookie `__Host-` | HttpOnly, Secure, SameSite=Strict, Path=/, sem Domain | `sessao.mjs` linhas 36–40 |

Quem lê: o titular, no cookie. Quem altera a sessão: o próprio (`DELETE /api/sessao`) ou a equipe ao bloquear, revogar perfil ou trocar o e-mail que deixou de ser contato (`acessosAposTrocaEmail`).

## Sessão no meio do uso

Cada operação de perfil ou de conta passa de novo por conta não bloqueada, sessão aberta e, na escrita, conta pessoal (`unidade.mjs` `CONTA_ATIVA`, `SESSAO_ABERTA`, `CONTA_PESSOAL`). O prazo é absoluto (`expira_em` na criação); `tocarSessao` não empurra o fim. Portal da origem diferente do portal gravado: `PORTAL_DIVERGENTE`.

## Formulário do aluno (TRT, HAB, EXC, TRP)

| Salto | Dado | Classe | Credencial | Barreira | Onde |
|---|---|---|---|---|---|
| Página → `*.FORMULARIO.CONSULTAR` | a própria ficha | N2 | cookie | portal ALUNO; histórico por `CONTAS_DA_PESSOA` (TRT) ou `DA_PESSOA` (HAB, EXC, TRP) | módulos `trt.mjs`, `hab.mjs`, `exc.mjs`, `trp.mjs` |
| Página → `*.PEDIDO.ENVIAR` | nome, Nº USP, textos, `email_contato` no TRT | N2 / N3 | cookie | validação no Worker; chave de envio; serviço aberto no relógio do banco; pessoa do ator, não do JSON | `sol.mjs` `recebimento`; `janelas-servicos.mjs` `servicoAberto` |
| D1 | pedido, texto restrito, fila de e-mail | N2 / N3 | marca do batch | justificativa em `sol_textos_restritos`; não volta na consulta do aluno | TRT `FORMULARIO.CONSULTAR` |
| Equipe → ficha | justificativa, notas | N3 | perfil + portal EQUIPE | `exige: PERFIL`; escopo do TRT é o portal, não a unidade (`ACE.PERFIL.SALVAR` recusa escopo no módulo `trt`) | `trt.mjs` `PEDIDO.ABRIR` |

Id do pedido é UUID escolhido pelo cliente e recusado se já existe. Não é sequência. IDOR provado no TRT (teste 8). HAB, EXC e TRP usam o mesmo `recebimento` e `DA_PESSOA` na leitura do aluno; a ficha da equipe não filtra por unidade. Inferido: o mesmo isolamento de titular, sem um segundo teste HTTP nesta rodada para HAB/EXC/TRP.

`divergencia: true` impede `CONFIRMADA` e impede concluir até decisão da equipe. O nome informado aparece para a equipe quando não há `solicitante_pessoa_id`. Não é troca de pessoa.

## Gerenciadores e catálogo

| Fluxo | Quem altera | Barreira |
|---|---|---|
| Pessoas, ficha, exportação | perfil no portal EQUIPE, escopo de unidade em `noSetor` | `pes.mjs` `PES.FICHA.SALVAR`; e-mail de outra pessoa recusado; pasta Drive com regex |
| Catálogo EC | perfil EQUIPE | aluno só `EC.CATALOGO.CONSULTAR` com sessão |
| Regras RC | perfil EQUIPE; aluno só conjuntos `ATIVO` | `rc.mjs` `RC.CONTAGEM.CONSULTAR`; corpo extra recusado; cálculo não volta ao servidor |
| Formulários e períodos | perfil, no portal real também a matriz | `INS.SERVICO.SALVAR` |
| Perfis e portal | mestre (`MESTRE_ATOR`) | `ace.mjs` `ACE.PERFIL.SALVAR`, `ACE.PORTAL.CONFIGURAR` |

A matriz de menu (`guardaPortal`) só entra com `PORTAL_REAL=1` (`servico.mjs`). Sem esse flag, o perfil do catálogo basta.

## Anexo

| Salto | Dado | Classe | Credencial | Barreira | Onde |
|---|---|---|---|---|---|
| Página calcula SHA-256 | bytes ficam na página | N3 o arquivo | sessão ainda não | formato pelos magic bytes | `src/modules/anexos.js` |
| Envio do pedido | id, tipo, tamanho, sha | N1 / N2 o nome depois | cookie | `validarAnexos`; nome montado no servidor | `doc.mjs` `anexosNoEnvio` |
| `DOC.ANEXO.LIBERAR` | bilhete cru só na resposta `devolvido` | N4 | cookie do titular | `pessoa_id` do ator; prazo 24 h | `doc.mjs` por volta da linha 373 |
| Página → Web App | bilhete + base64, `text/plain`, sem cookie | N4 + arquivo | o bilhete | `conferirEnvio` recusa outro formato antes do Worker | `Nucleo.js` `conferirEnvio`; `Codigo.js` `doPost` |
| Adaptador → Worker | Bearer da conta de execução | N4 | `ADAPTADOR_AUDIENCIAS` + `int_clientes.conta_execucao` | `DOC.BILHETE.USAR` / `CONCLUIR` | `api.mjs` `adaptador` |
| Drive | arquivo na pasta do aluno | N3 | a conta de execução | id de pasta conferido; aluno não recebe o id na consulta | `CONSULTA_DOCUMENTOS` |

Nenhum formulário B1–B6 chama `anexosNoEnvio` ainda. O mecanismo está no banco e na página; o primeiro uso previsto é o B7. `renderAnexosDoPedido` existe e não está ligado às fichas que li.

## E-mail

| Salto | Dado | Classe | Barreira | Onde |
|---|---|---|---|---|
| Recibo | protocolo e texto fixo | N1 / N2 o destinatário | PARA = e-mail da sessão; CC = `email_contato` | `sol.mjs` `corpoDoRecibo`; `int.mjs` `copiaDaMensagem` |
| Aviso / indeferimento | primeiro nome, motivo ou texto livre | N2 / N3 | PARA = `email_envio`; CC = o mesmo contato | `trt-aviso.mjs` |
| Fila → adaptador | assunto, corpo, destinatários | N2 / N3 | token do adaptador; reserva por versão | `int.mjs` `reservadas` |
| Gmail | a mensagem | N2 / N3 | lista fechada **só fora de produção** (S-01) | `Nucleo.js` 75–81 |

Corpo vai em `corpo_texto`. O `INSERT` de `instrucoesDeMensagem` não preenche `corpo_html`. O mock de produção recebeu texto, não HTML.

## Importação e operação

`laboratorio/pessoas-reais/ImportarPessoas.ps1` é o operador no PC autenticado. Não foi executado (exigiria D1 remoto ou planilha real). A leitura dos modos `-AtualizarPortais` na documentação da rodada 151 diz que não reimporta pessoas. Não conferi o script inteiro linha a linha; não há `envios-privado.json` versionado. Configuração pública do build: `.env.example` vazio. Segredos do Worker (`GOOGLE_CLIENTES`, `DOMINIOS_PERMITIDOS`, `ORIGENS`, `ADAPTADOR_AUDIENCIAS`, `IMPRESSAO_CHAVE`) estão comentados em `wrangler.banco.jsonc` como `wrangler secret`, não como `vars`. As `vars` versionadas são prazos, módulos e `AMBIENTE`.

O worker que os scripts de publicação usam é `laboratorio/trt-demo/worker.mjs`, também com `PORTAL_REAL=1` em `laboratorio/pessoas-reais/operacao.mjs`. Não é um segundo produto esquecido: é o entrypoint do portal. O entrypoint `worker/banco/index.mjs` não tem a lista de operações (S-08).

## Auditoria e navegação

`POST /api/navegacao` grava só módulo, código, tela, instante e um detalhe de três chaves numéricas ou de tema (`aud.mjs` `limparEventoDeNavegacao`). Conta e sessão vêm do cookie, rechecadas no `INSERT`. Termo de busca não entra. O portal real, na lista `OPS` que li, **não** inclui `/api/navegacao`: o worker do piloto responde 404 para essa rota (`OPERACAO_FORA_DO_PILOTO`). O worker do banco aceitaria. Inferido a partir da lista; não houve um HTTP só para essa rota.

Evento de alteração: HMAC do conteúdo, ator, operação. Valores de e-mail e texto livre ficam com `valor_omitido = 1` quando a classe em `campos.mjs` não é `COPIA` (`aud.mjs` `alteracao`).
