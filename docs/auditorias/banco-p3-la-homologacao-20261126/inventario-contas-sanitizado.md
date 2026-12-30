# Inventário de contas — estado comprovado e lacunas

Leitura somente, 26/11/2026, America/Sao_Paulo. Nenhum endereço, ID Google, UUID de identidade ou sujeito é publicado. Os aliases são os de `CONTAS_E_MEDICOES_20261126.md`. Não houve criação de conta, segundo cliente OAuth, nem alteração de admissão ou perfil real.

A configuração privada de destinos da campanha (B4/B5) tem três caixas distintas, na ordem de papel PARA / CC / CCO: dois Gmail diferentes e um endereço de domínio institucional. A identidade de teste do schema (não usada pelo LA) coincide com a caixa PARA e com a allowlist de B1.

## Preenchido com prova existente

| Alias | Estado comprovado | Base da prova (tipo, sem identificadores) | Limite que permanece |
|---|---|---|---|
| GMAIL_TESTE | Existe; é a caixa PARA da campanha e coincide com a identidade de teste/B1. Já foi usada em envios e permissões da campanha (teto de envios 2/2 consumido). | Allowlist privada B4/B5 e B1; leitura do adaptador de homologação (25/11); histórico de envios B4 | Confirmar estado atual de perfis/admissão por leitura dirigida a este alias antes de reutilizar; LA não o tocou |
| WORKSPACE_RESPONSAVEL | Existe pelo menos uma conta institucional do responsável na allowlist (caixa CC). Há ainda um segundo endereço do mesmo domínio institucional, distinto da caixa CC, que figura como conta/executor do projeto Apps Script de homologação. Logins USP foram relatados historicamente. | Allowlist privada; leitura do adaptador (propriedades e implantação, 25/11) | Existência não comprova cenário AUTOMATICA, `hd` nem o conjunto atual de vínculos/perfis de cada endereço; não alterar o acesso real |
| ADMIN_GMAIL | Existe; é a caixa CCO, distinta de GMAIL_TESTE. Na campanha figura como administrador; a sessão EQUIPE/ADMINISTRADOR desta data (login 12:17:17 America/Sao_Paulo, prazo 480 min, expiração calculada 20:17:17) teve o cookie perdido com o fecho da janela anónima, e a prova real de expiração no D1 ainda está pendente após 20:25. | Allowlist privada; leitura do adaptador; registo da sessão na continuidade de 26/11 | Não bloquear, revogar nem converter esta conta para ensaio; não criar login substituto |

Retrato externo agregado no D1 no momento da rodada LA (excluída a fixture sintética, sem mapear linha a alias): 10 identidades (todas com vinculação MANUAL; 8 bloqueadas e 2 não bloqueadas), 12 atribuições de perfil (11 ADMINISTRADOR e 1 LEITOR; 3 vigentes e 9 revogadas; módulos pes/int/ace), 2 admissões (ambas consumidas e vigentes). Este agregado **não** substitui a confirmação do estado atual de cada alias antes de uma alteração.

O projeto Apps Script de homologação foi lido em 25/11: ambiente de homologação, propriedade de cliente `ADAPTADOR_WORKSPACE`, **acionadores = 0**, 34 execuções em 7 dias, última execução de conferência em 24/11. Isso informa E-1 e não autoriza instalar gatilho.

## Lacunas (lista única, para a futura rodada de login)

1. **WORKSPACE_SEM_CADASTRO** — disponibilidade ainda não demonstrada nas provas revistas. Destina-se a H-02. Não apagar cadastro institucional para fabricar o cenário.
2. **ALUNO_WORKSPACE** — disponibilidade ainda não demonstrada. Destina-se a H-03 e a um `hd` real; o login é do dono da conta; não substituir por `hd` inventado.
3. **WORKSPACE_OUTRO_DOMINIO** — disponibilidade ainda não demonstrada. Destina-se a H-04h e, quando aplicável, H-30 (restrições de alvo de H-30 mantidas).
4. **GMAIL_NAO_ADMITIDO_A** e **GMAIL_NAO_ADMITIDO_B** — duas contas distintas sem admissão ainda não foram identificadas nas provas. Destinam-se a H-04a/H-04g. Não supor que GMAIL_TESTE ou ADMIN_GMAIL estejam livres; não revogar acesso real para isso.
5. **TERCEIRO_GMAIL_SETOR** — terceira conta Gmail ainda não demonstrada. Destina-se a H-49. A conta de setor sintética do LA não fecha H-49.
6. **CLIENTE_OAUTH_TESTE** — segundo cliente de teste (G-1) ainda não localizado nas provas revistas. Destina-se a H-05. Não criar OAuth ou projeto novo nesta fase.
7. **Complemento real de H-12** (e o arranjo H-04e/H-04f / preparo H-48) — falta o novo login Google real após bloqueio, numa identidade de ensaio autorizada; não foi feito nesta rodada.
8. **Estado atual por alias** (`hd`, vínculos, perfis vigentes, admissão vigente) — o retrato agregado e as provas de existência não dispensam uma leitura dirigida antes de qualquer alteração.
9. **Prova real de expiração da sessão administrativa perdida** — a hora calculada não basta; a coleta D1 após 20:25 America/Sao_Paulo desta data ainda não entra neste pacote.

Nada disto pede senha, cookie, ID token ou arquivo de credenciais.
