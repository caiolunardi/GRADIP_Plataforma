# H — Segurança, autorização e auditoria

> Fase 7. Princípios obrigatórios do mandato: **autorização sempre no backend**; **toda mudança de negócio e sua auditoria numa única unidade atômica**. Ambos estão implementados no DDL/serviço de referência e verificados (G).

## 1. Modelo de ameaças (resumo)

| # | Ameaça | Origem no legado | Controle proposto | Verificação |
|---|---|---|---|---|
| T1 | Usuário forja e-mail/perfil no navegador | menus como única barreira; ACE-10/ACE-11 | identidade só do `id_token` validado no Worker; permissões consultadas no banco a cada comando | V-SEG-01/02 |
| T2 | Perfil desconhecido concede leitura | ACE-06 (Painel/Estrutura = LEITOR) | papel é FK para `ace_papel`; sem atribuição ⇒ nada (fail closed) | V-NEG-13, V-SEG-01 |
| T3 | Revogação demora (cache 60 s) ou não alcança sessões | ACE-08 | autorização avaliada **dentro do batch** (`SQL_AUTORIZADO`); revogação encerra sessões | V-SEG-03 |
| T4 | Mudança sem rastro | exclusões físicas (COL-04, REG-03); auditoria não atômica (AUD-02) | gatilhos proíbem DELETE; histórico por gatilho; evento no mesmo batch | V-NEG-05/06, V-ATO-01, V-AUD-01 |
| T5 | Adulteração da trilha por quem tem acesso ao banco | — | append-only + selo SHA-256 encadeado + verificação periódica (e export do último hash para fora do banco, ver §5) | V-AUD-03 |
| T6 | Corrida de escrita / perda de atualização | ScriptLock por projeto, não entre projetos | versão otimista + asserção; D1 serializa escritas | V-CONC-01/02/03 |
| T7 | Reenvio duplicado (duplo clique, retry de rede) | só a Colação 2.0 tinha chave de envio | `sys_idempotencia` em todo comando | V-IDEM-01..04 |
| T8 | Vazamento de dado pessoal sensível em logs/auditoria | — | `aud_alteracao` mascara nível ≥ 3 (hash); `contexto_json` sem conteúdo pessoal; logs do Worker sem corpo de requisição | revisão de código (Fase 10 do plano M) |
| T9 | Injeção de fórmula ao exportar para planilha | SOL-15 | neutralizar `= + - @` **na exportação** | teste a criar no adaptador |
| T10 | Credencial do executor Apps Script vazada | IDs/URLs literais em código fora do Git (LAC-07/08) | executor autentica por OIDC de conta de serviço (sem segredo compartilhado), papel único `EXECUTOR_INTEGRACAO`, escopo só `/int/*` | P-15 |
| T11 | CSRF / sequestro de sessão | n/a (Apps Script) | cookie `__Host-`, `HttpOnly`, `Secure`, `SameSite=Lax`; comandos exigem cabeçalho `Idempotency-Key` + verificação de `Origin`; sessão guarda só hash | a testar com o Worker |
| T12 | Esgotamento de cota (negação de serviço "de carteira") | — | limite de taxa por pessoa no Worker; alerta de uso D1 (`meta`); modo "fail closed" para a rota (Workers Free retorna 1027 ao exceder 100 mil req/dia) | I §5 |

## 2. Autenticação (D-013)

1. Navegador obtém `id_token` do Google (Google Identity Services).
2. Worker valida assinatura (JWKS do Google, cache conforme `Cache-Control`), `iss ∈ {accounts.google.com, https://accounts.google.com}`, `aud` = client ID do portal, `exp`, `iat` com tolerância ≤ 5 min, `email_verified = true`; `hd` conferido quando o público exigir domínio institucional.
3. Resolve a pessoa por `GOOGLE_SUB` (preferencial, estável) e, no primeiro acesso, por e-mail com `uso_login = 1`, gravando o `GOOGLE_SUB` (evento `SESSAO.ABRIR`).
4. Cria `ace_sessao` com hash SHA-256 de um identificador aleatório de 256 bits; expiração curta (ex.: 8 h) — parâmetro.
5. **Nunca** armazena `id_token`, `access_token` ou senha.

Ponto aberto (P-04): e-mail secundário como login (aceito no Trancamento, recusado na Colação no legado). O modelo suporta ambos via `uso_login`.

## 3. Autorização

- `ace_permissao` = recurso.operação; `ace_papel_permissao`; `ace_atribuicao` com escopo `GLOBAL` / `UNIDADE` / `SOL_TIPO`, vigência e revogação.
- **Dentro do batch**: o comando inclui `INSERT INTO sys_assercao … EXISTS(ace_permissao_efetiva …)` — a decisão e a mudança acontecem na mesma transação (fecha a janela entre checar e gravar).
- Transições: a permissão exigida vem de `sol_transicao.permissao_codigo`; permissões `*_propria` exigem titularidade.
- Leitura: filtros obrigatórios por titularidade (aluno) e por escopo (servidor). Leituras sensíveis (`ace_permissao.sensivel = 1`) geram `aud_evento` de leitura fora do batch crítico (AUD-05).
- Papéis iniciais (11) e permissões (33) em `F_DDL/30_catalogo_base.sql`. A matriz é **proposta**; o responsável decide a atribuição real (P-01, P-08).

## 4. Auditoria atômica

Ordem fixa do batch: **asserções (versão primeiro) → autorização → negócio → `aud_evento` + `aud_alteracao` → `int_job` → `sys_idempotencia`**. Qualquer falha desfaz tudo — inclusive a falha da própria auditoria (V-ATO-01 no SQLite; D1-06/D1-07 no D1 local).

| Elemento | Onde | Garantia |
|---|---|---|
| Evento de negócio | `aud_evento` (FK para `aud_dicionario_evento`) | no mesmo batch; append-only |
| Antes/depois | `aud_alteracao` | nível ≥ 3 mascarado por SHA-256 (`mascarado = 1`) |
| Histórico de estado | `sol_historico_estado`, `col_historico_etapa` | gravado por gatilho — impossível pular |
| Integridade | `aud_selo` | cron sela em ordem (`criado_em`, `id`); `seq` contínuo e `hash_anterior` conferidos por gatilho |
| Importação do legado | `aud_evento.origem = 'IMPORTACAO_LEGADO'`, `hash_legado` | hash do núcleo Apps Script preservado, **não recalculado** |

**Separação histórico × auditoria** (exigência do alvo): o histórico do pedido é dado de negócio visível ao aluno (estados e comentários públicos); a auditoria é controle interno (quem, quando, com qual permissão), acessível só com `auditoria.ler`.

## 5. Selagem e verificação

- Cron (1 por conta basta; Workers Free permite 5 Cron Triggers) executa: selar eventos pendentes → verificar os últimos N selos → expirar leases → expurgar `sys_idempotencia` vencida.
- Âncora externa recomendada: publicar diariamente `(data, seq, hash)` do último selo num destino fora do banco (ex.: e-mail ao responsável ou planilha somente leitura) — permite provar que a cadeia não foi reescrita por quem controla o banco. **Proposta** (sem destino definido; P-16).

## 6. Classificação e minimização

- Classificação 0–4 por coluna no dicionário E (gerado). Colunas nível 3: justificativas, observações livres de pedidos, resumo de análise de histórico, conteúdo versionado do pedido.
- Não guardar: arquivos (só metadados + SHA-256), texto extraído de histórico escolar, RG/telefone fora da versão do pedido de colação (ficam em `sol_versao.conteudo_json`, nível 3, acesso por `colacao.ler`).
- Retenção: **A VALIDAR INSTITUCIONALMENTE** (LAC-11, P-14). O modelo não apaga; expurgo futuro exigirá decisão formal e será feito por anonimização registrada (evento `MIGRACAO.APLICAR`-like), não por DELETE.

## 7. Segredos e configuração

- Nenhum ID real, token ou dado pessoal versionado (varredura do diretório em cada fase; critério do mandato).
- `sys_recurso_externo.referencia` só existe no banco do ambiente.
- Segredos do Worker (client ID não é segredo; chave de assinatura de cookie é) ficam em *secrets* do Worker — **não criados aqui**.

## 8. Pendências de segurança

P-01 (perfil desconhecido), P-04 (login por e-mail secundário), P-08 (escopo departamental e ratificação), P-14 (retenção), P-15 (credencial do executor), P-16 (âncora externa do selo).
