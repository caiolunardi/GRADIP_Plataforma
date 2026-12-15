# Rodada 070 — Projeto pessoal para o login da homologação

**Data:** 18/11/2026 (São Paulo).
**Decisão:** D-047, autorizada pelo responsável no chat: “como isso é só pra login, vou criar da minha conta pessoal mesmo”.
**Estado anterior:** D1 atualizado com 13 migrations e catálogo 5/5; criação de projeto na raiz institucional recusada por IAM.

## Escopo e consequência

Aceito o projeto pessoal **para o cliente OAuth do login da homologação**, com público Externo, estado inicial Teste e somente escopos básicos de identidade. O projeto não foi confirmado como criado nesta rodada. O dono do cliente e a identidade autorizada no portal são coisas distintas.

A restrição institucional continua sendo aplicada pelo Worker. A inspeção de `worker/banco/google.mjs` no código auditado `2a904de` confirmou validação de assinatura, emissor, `aud`, expiração, e-mail verificado e `hd` permitido. Não há liberação de Gmail pessoal no portal nem mudança nas permissões.

A documentação oficial informa que Sign in with Google/escopos básicos têm exceção à restrição de usuários de teste. A lista não será considerada barreira de autorização. H-04 será exercitado com recusa da conta externa no Worker; a expectativa de recusa prévia pelo Google por ser Interno foi substituída para esse cliente.

## Adaptador institucional

D1, execução Apps Script, Drive, Gmail e âncoras continuam institucionais. O projeto pessoal não receberá os escopos de acesso aos arquivos/e-mails do adaptador. `GOOGLE_CLIENTES` e `ADAPTADOR_AUDIENCIAS` continuam diferentes.

Foi verificada na documentação a possibilidade de um Apps Script usar seu projeto automático, com API do serviço avançado habilitada automaticamente. O manifesto auditado já declara Drive v3, openid e userinfo.email. Esse caminho será avaliado para o adaptador institucional; não foi executado nem homologado. O diagnóstico de identidade real continua necessário. Nenhum código de autenticação foi alterado.

## Registro e continuidade

[D-047](../DECISOES.md#d-047--projeto-pessoal-para-o-cliente-de-login-da-homologação-18112026) · [Guia atual](../../docs/auditorias/banco-p3-20261118/GOOGLE_HOMOLOGACAO_INICIO.md).

O responsável cria o projeto pessoal e configura o consentimento Externo. Depois vêm o cliente Web e as origens do ensaio, o adaptador/recursos institucionais e os cinco segredos do Worker. Contas reais, políticas do Workspace e casos negativos serão verificados na homologação.

Sem criação de recurso, configuração de segredo, publicação, merge ou CI pelo auditor. O P3 integral permanece pendente, e as demais decisões e prazos de sessão continuam preservados. Propriedade definitiva de produção não foi decidida por esta rodada.
