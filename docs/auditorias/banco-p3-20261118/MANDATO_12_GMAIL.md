# Mandato 12 — Login com Gmail autorizado no P3

Data: 18/11/2026. Responsável pela implementação: Claude. Revisão independente: ChatGPT.
Base técnica: PR #22, `2a904de5e6c2fe79e2bd1e6343dda56e241f8c39`.
Decisão de requisito: D-048; projeto OAuth pessoal de homologação: D-047.

## 1. Objetivo e alcance

O responsável informou que ele e os usuários usarão contas `@gmail.com`. O cliente OAuth deve ser Externo e o backend precisa aceitar essas contas quando admitidas pelo GRADIP. Aceitar um token Google e conceder acesso administrativo são decisões separadas.

É uma mudança de requisito em relação ao aceite local anterior, não uma regressão dos mandatos 09–11. Implementar e testar localmente no PR #22, em commits novos, sem rebase, merge ou operação remota. Usar somente identidades fictícias e Google simulado; validação local sem GitHub Actions (D-042).

## 2. Leituras e estado que precisa ser preservado

Ler Contexto/ATUAL.md, PENDENCIAS.md e DECISOES.md nesta branch de auditoria, incluindo D-045 a D-048 e rodadas 061–072. Ler o próprio PR #22 e:
- `worker/banco/google.mjs`, `api.mjs`, `identidade.mjs`, `modulos/ace.mjs`, `unidade.mjs` e `servico.mjs`;
- `docs/banco/AUTENTICACAO_E_PERMISSOES.md`, `INTEGRACOES_GOOGLE.md` e regras ACE;
- `tests/banco/p3_login.test.mjs`, autorização e arquitetura;
- `docs/banco/ensaios/P3_HOMOLOGACAO.md` e o guia `docs/auditorias/banco-p3-20261118/GOOGLE_HOMOLOGACAO_INICIO.md` da auditoria.

**Estado remoto informado pelo responsável:** as 13 migrations 0001–0008 e 0041–0045 já foram aplicadas em `gradip-homologacao`. Catálogo/checksums 5/5, FK zero, reaplicação sem pendências. Nenhum Worker foi publicado por esse roteiro. O preparo local de homologação fixa o código antigo `2a904de`; precisará de revisão após a entrega.

## 3. Evidência do desencontro atual

No código-base:
- `api.mjs:75` passa `lista(env.DOMINIOS_PERMITIDOS)` ao verificador no login.
- `google.mjs:72–73` exige `hd`, domínio permitido e correspondência do sufixo de e-mail.
- Gmail pessoal não é conta de domínio hospedado institucional. Acrescentar `gmail.com` à lista atual não resolve a ausência de `hd`.
- `modulos/ace.mjs:30,55–69` vincula automaticamente uma identidade pendente à pessoa de um e-mail em `pes_emails`. Rever esse caminho no novo modelo para impedir que uma simples edição de contato habilite uma nova credencial de acesso a uma pessoa com privilégios.
- `ace_identidades.dominio_hospedado` já admite NULL; não inventar `hd` para Gmail.

A evidência acima é inspeção estática do SHA-base. O auditor não executou o fluxo Gmail contra Google real nem declarou uma vulnerabilidade em produção.

## 4. Implementação requerida

### Autenticação Google

Preservar assinatura, algoritmo, emissor, audiência correta, expiração e e-mail verificado. Usar `(provedor, sub)` como identidade estável. O navegador não escolhe pessoa, escopo, unidade ou papel.

Separar a verificação do token da política de admissão do portal. Manter a rota Workspace com `hd` aceito e criar a rota Gmail pessoal explicitamente admitida. Não remover globalmente o filtro de domínio nem usar o caminho do adaptador para contornar o login.

O requisito cobre Gmail pessoal. Contas Google com outros e-mails externos e sem `hd` ficam fora desta mudança. Não normalizar pontos ou sufixos `+` para unir identidades: qualquer equivalência adicional requer decisão e teste próprios.

### Admissão e vínculo no GRADIP

Adotar admissão explícita, revogável e auditável para Gmail, sem atribuição automática de privilégios por domínio, propriedade do cliente OAuth ou simples inclusão em contatos. Preferir reutilizar o mecanismo de identidade, vínculo e bloqueio existente; justificar qualquer estrutura nova.

Documentar o fluxo mínimo para o responsável admitir uma conta nova: como indicar inicialmente o e-mail verificado sem conhecer o `sub`, como fixar o `sub` no primeiro acesso válido, quem pode vincular à pessoa/unidade e como bloquear. Se houver convite ou autorização pendente por e-mail, sua vinculação ao `sub` deve ser atômica e não pode ser consumida por outra conta.

Não elevar um Gmail desconhecido a usuário autorizado. Caso o desenho conserve registro pendente para atendimento, ele não recebe acesso útil a dados protegidos nem atribuições. Explicar o resultado de cada estado: desconhecido, pendente, admitido, vinculado e bloqueado.

A autorização administrativa continua por operação, perfil e escopo. Preservar DP-02: conta de setor somente leitura, mesmo com atribuição de escrita indevida; Gmail não significa automaticamente conta pessoal. Preservar os limites dos dados próprios no portal do aluno.

A admissão/vinculação precisa continuar válida no instante em que abre a sessão; a revogação ou o bloqueio posterior precisa impedir operações protegidas, inclusive quando ocorre entre preparação e batch. Reutilizar os bloqueios e encerramentos existentes quando bastarem; não acrescentar uma segunda fonte de permissão sem necessidade.

Rever o contrato `CONTA_INSTITUCIONAL`: explicar seu significado para os Gmails admitidos e as operações de dados próprios, sem permitir que o nome antigo oculte uma regra de domínio removida. Evitar renomear códigos/catálogos aplicados somente por terminologia; se houver mudança funcional, refletir código, guarda e migration nova.

### Banco, configuração e adaptador

Não alterar nenhuma das 13 migrations aplicadas, nem seus checksums registrados. Se necessário evoluir o banco, criar migration **0046**, com DDL anotado, conferências e preservação dos dados. Se não houver necessidade de schema, demonstrá-la e não criar tabela apenas para cumprir uma forma.

Manter `GOOGLE_CLIENTES` e `ADAPTADOR_AUDIENCIAS` separados. Login Gmail do usuário não transfere Drive, Gmail de serviço, planilha de âncoras ou execução do Apps Script à conta pessoal. O adaptador institucional e seu contrato de identidade não serão relaxados.

Configuração ausente, inválida ou ambígua deve recusar o acesso. Nenhum e-mail real, `sub`, ID de cliente, token ou segredo vai para Git, relatório ou log público. Fornecer modelos fictícios e instrução de configuração privada.

Preservar D-046: equipe 480 min e aluno 720 min, absolutos. Último uso 5 min, bilhete 10 min e transferência 120 s continuam propostas separadas; este mandato não as aprova.

## 5. Provas de aceite

Acrescentar testes que comprovem comportamento, aproveitando a infraestrutura existente:
1. Gmail admitido entra sem `hd`; recebe somente seu perfil e escopo. Gmail não admitido não obtém dados protegidos.
2. Token adulterado, audiência/emissor incorretos, expirado ou e-mail não verificado continua recusado; e-mail externo fora do requisito não é aceito por omissão.
3. Workspace permitido continua funcionando; domínio Workspace não permitido continua recusado.
4. Dono do projeto OAuth não recebe permissão especial; conta de setor Gmail continua sem escrita.
5. Mesmo `sub` conserva a identidade; conta diferente não captura convite, vínculo ou pessoa privilegiada.
6. Editar um contato em `pes_emails` para um Gmail não autoriza a conta a assumir a pessoa ou seus perfis.
7. Revogar admissão/bloquear entre checagem e abertura de sessão impede a abertura; revogação/bloqueio entre preparação e escrita impede a escrita e produz a trilha prevista. Repetir as regressões C12/C13 e ACE-R09.
8. Preservar cookie, CSRF/origem, expiração absoluta, isolamento entre portais e separação do adaptador.
9. Se houver 0046: aplicar em D1 local vazio e expandir **P3 já povoado** com as 13 migrations; preservar identidades, sessões/histórico e dados fictícios; reaplicar sem pendências; verificar catálogo/checksums/FK e imutabilidade das 13 migrations.

As provas positivas de Gmail devem demonstrar o requisito ausente no SHA-base; distinguir testes novos de regressões e controles já válidos. Rodar a suíte completa apropriada em checkout limpo e registrar SHA testado, versão Node/Wrangler, comandos, resultados e saídas. Não afrouxar teste para conservar números anteriores; atualizar matrizes.

## 6. Entrega e retomada da homologação

Atualizar documentação de autenticação, regras, configuração e H-04:
- Gmail admitido: sucesso e permissões esperadas;
- Gmail não admitido: recusa/pendência sem acesso protegido;
- Workspace não permitido: recusa;
- demais recusas de token mantidas.

Explicar que OAuth Externo não torna o portal aberto. Para os escopos básicos de login, o modo Teste não é uma barreira suficiente por lista de usuários do Google.

Atualizar as receitas para cadastrar as contas fictícias e preparar a configuração sem expor identificadores. Declarar se os cinco segredos anteriores bastam ou quais novos parâmetros privados são necessários. Não substituir o preparo fixado em `2a904de` silenciosamente nem pedir que o responsável publique aquele código para testar Gmail antes da reauditoria.

Registrar implementação e decisões em Contexto/ATUAL.md, PENDENCIAS.md, DECISOES.md e rodada nova. A D-048 é a decisão do responsável; escolhas técnicas devem ser identificadas como implementação/recomendação do autor, sem inventar novas aprovações institucionais.

Entregar commits, diff, SHA inicial, SHA de código testado, SHA final e evidências no PR #22 em rascunho. Encaminhar à reauditoria independente antes de novo comando remoto. Não fazer merge, deploy, criação de recurso ou qualquer operação real Google/Cloudflare.

## Referências oficiais

- [Público OAuth e exceção de escopos básicos](https://support.google.com/cloud/answer/15549945).
- [Validação do ID token, Gmail, domínio hospedado e sujeito estável](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

Documentação consultada em 18/11/2026.
