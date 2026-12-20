# Relatório — gate local, rodada LA e inventário (26/11/2026)

## Declarações

- **Autor:** executor no computador de trabalho (CAIO-MATERIAIS), mandato t38u / pt38u do responsável pelo GRADIP.
- **Finalidade:** conferir a suíte completa no Windows nativo e no Docker do laboratório; executar **uma** rodada LA no host de homologação; reconciliar aliases de contas por leitura; preparar campos e janelas de E-1/E-2/E-7/H-38/H-39; entregar evidências sanitizadas em ramo e PR próprios, sem merge.
- **Alvo:** banco e Worker de homologação (`gradip-homologacao`, perfil Wrangler `gradip-institucional`, origem/Worker de homologação). Não é produção.
- **Versão:** produto de referência, somente leitura, `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. Runtime de homologação relatado e reconfirmado `06949b7beeba4d1d2211ad755722e541b3b74e52` (GRA-2-A1, tag `gra2a1-06949b7`). Laboratório da preparação: `55c9deec094d7aa20981cd99b324e7b49a68de3d` (PR #33). Correção de laboratório (apenas o runner Docker): `89b0c7d3f0076147b69c913ca59cdee4fcc597d5`.
- **Recursos:** somente as quatro identidades fictícias próprias e os recursos descritos no manual LA, com limpeza automática. Dez operações HTTP no Worker de homologação. Wrangler 4.162.0. Não foram usados contas do responsável, identidade de B1, Gmail real, perfis reais, filas ou recursos de B4/B5 como alvo. As configs e os recursos de B4/B5 não foram modificados. Os campos de `identidade_teste` permaneceram no schema e não foram usados pelo LA.
- **Efeitos reais no D1:** ver secção «Efeitos no D1». A limpeza não apaga cadastros da fixture (não há DELETE).
- **Limpeza:** `CONFIRMADA`. `erro_original` e `erro_limpeza` são nulos.
- **Método:** preflight original; conta e UUID do D1 conferidos contra a prova privada de P2; autorização de leitura e, depois, de escrita, ligadas ao mesmo alvo; backup e bookmark antes da carga; configuração Wrangler exclusiva; plano e jornal privados. PLANO primeiro (efeitos 0, exit 0); `--executar` exatamente uma vez. Depois da rodada, `conferirCatalogo` e as consultas oficiais de preservação/estado em autorização somente leitura, com pasta de saídas distinta, sem repetir HTTP.
- **Limites:** H-12 permanece PARCIAL — este lote não produz novo login Google real e o PASS local não fecha o critério remoto. H-23/H-24/H-04e são propostas de fecho com identidade e sessão sintéticas; a revisão deve aceitar essa equivalência explicitamente. O resultado geral é FAIL (exit 2) enquanto H-12 estiver parcial; isso não foi repetido nem foi retirado H-12 da lista. Os testes nativos e Docker são prova local, não remota. O `base_digest` da imagem Docker é `null` (ver gate). As versões de Node diferem entre o Linux de referência (24.22.3), o Windows nativo (24.18.0) e a imagem (24.11.1); isso é limitação, não falha. Saldo: 31 itens não condicionais abertos. Sem declaração de P3 integral ou passagem a P4. Fora deste encaminhamento: produção, merge, deploy, H-37/restauração e novos e-mails.

## 1. Revisão fixada

A preparação que acrescenta `LA_PREPARO_20261126.md`, `CONTAS_E_MEDICOES_20261126.md` e `laboratorio/p3-externo/lotes/LA.md` é o PR #33, cabeças `55c9deec094d7aa20981cd99b324e7b49a68de3d`, ramo `audit/chatgpt-p3-la-20261126`. A base documental permanece o PR #31 em `7ead9e74c96450ca6c0c723cad62886845f9c7e2`. Os executores incorporam os gates revistos do PR #25 em `fd1a872df0932017103ec79a2cb865e209d473aa` e acrescentam LA. A cópia antiga `f3eff30` não foi usada. O trabalho correu em clone/worktree separado; o checkout de trabalho `GRADIP_Plataforma` e os planos antigos não foram alterados.

A prova privada de publicação GRA-2-A1 foi reconfirmada: revisão `06949b7`, Worker `gradip-banco-homologacao`, `codigo.head CONFERE`, único arquivo de código distinto `worker/banco/modulos/int.mjs` (sha256 `6a459d0865840b4f96525b974073f2b88f142007222043940ce16665f24c9048`), S0 vigente na nova revisão, tag `gra2a1-06949b7`, catálogo 5/5, 14 migrations, FK 0, bindings 14 iguais, segredos 5 iguais, fila intacta, publicado OK. Conta e UUID do D1: `CONFERE_PROVA`.

Equivalência dos módulos usados em relação à referência `5c8376c`: `ace.mjs`, `pes.mjs`, `ins.mjs`, `api.mjs` e `sessao.mjs` são idênticos; somente `int.mjs` diverge, e essa divergência já é a correção conhecida GRA-2-A1. Não houve diagnóstico de divergência desconhecida e não houve novo deploy.

Diferença do código executado em relação a esta preparação: apenas `laboratorio/p3-externo/testes/Rodar-Testes.ps1` (commit `89b0c7d3f0076147b69c913ca59cdee4fcc597d5`). O lote LA (`executar.mjs` e `lotes/la.mjs`) permaneceu o de `55c9dee`. O produto em `5c8376c` permaneceu limpo e não foi editado.

## 2. Gate local (prova local)

Referência da preparação, não refeita aqui: 53/53 no Linux nativo (40 testes anteriores + 13 de LA), duração 94127,7 ms, exit 0, Node 24.22.3.

### Windows nativo (CAIO-MATERIAIS)

- Resultado: **53/53**, fail 0, skipped 0, **exit 0**. Prova **local**.
- `duration_ms` do runner Node: 109992,1258 (cronómetro de parede 110162,94 ms).
- Node: v24.18.0.
- JUnit original (privado, UTF-8, contém caminhos do clone): 13034 B, sha256 `e9c0abadb30f18578251fb39de9a97d7eaf22aa3b2a7bd64c12ebbccb367f643`. Cópia sanitizada neste pacote: `gate-nativo-junit-sanitizado.xml`.
- Log original (privado, UTF-16 LE por redirecionamento do PowerShell): 11966 B, sha256 `97e215eb9c93c8ba8d4a5e229175bc824d2242cb6e9cf3a5660a9e5af3a6749a`. Cópia transcodificada para UTF-8 e sanitizada: `gate-nativo-testes-utf8-sanitizado.log` (sha256 `e35093c80040323f2dd437d837779e72b3a9db8938bdd739fd0e51682610a5eb`). A suíte nativa não foi repetida só para trocar a codificação.

### Docker

Imagem reutilizada: tag `gradip-p3-lab-ad812324:1`. ID completo `sha256:150469166870143eb211f7092f3ee105278f2cbb8b766363c8c8b93aca9e23af`, criada em 25/11/2026 15:03:56 America/Sao_Paulo (2026-11-25T18:03:56Z), linux/amd64. Origem: imagem local do laboratório com rótulos `org.opencontainers.image.ref.name=ubuntu` e `version=24.04`, projeto/serviço de compose `gradip-p3-lab-ad812324` / `ensaio`. Parent: nenhum. Não há `org.opencontainers.image.base.digest`. **`base_digest`: `null`**, com esta limitação; o digest não foi inventado. A tag default do script continua `gradip-p3-lab-a9358885:1`; a execução passou `-Imagem gradip-p3-lab-ad812324:1`.

Condições mantidas: `--network none`, raiz somente leitura, produto e laboratório montados somente leitura, temporários em tmpfs, pasta de saída gravável específica. Sem perfil de navegador, preparos privados, credenciais ou socket Docker no contêiner.

- **Tentativa 1 (FAIL, preservada):** exit imediato, ~1,05 s. Log privado 38 B, sha256 `db1c49e415ff84d9a2fe5d94f84e637fb889e4777cacbee4a1e6435d7a0fc5c5`. Mensagem: `/bin/sh: 1: set: Illegal option -`. Causa: o checkout Windows (CRLF) fez o here-string `set -eu` chegar com CR ao `/bin/sh`; `-c $script` também ia sem aspas. Cópia sanitizada: `gate-docker-tentativa1-testes-sanitizado.log`. O runner original (2108 B, sha256 `94ee294d31a6bb12d0e9aa72ccc8d40590146420bb91b2ad7b4868cf6868650e`) permanece só no arquivo privado de backup da tentativa.
- **Correção de laboratório:** normalizar o script interno para LF e passar `-c "$script"`. Commit próprio `89b0c7d3f0076147b69c913ca59cdee4fcc597d5`. Sem edição de produto e sem merge.
- **Tentativa 2 (PASS), com a correção:** **53/53**, fail 0, skipped 0, **exit 0**. Prova **local**. `duration_ms` 197638,983131 (cronómetro de parede 202608,52 ms). Node na imagem: v24.11.1. JUnit 11233 B, sha256 `f62f01e618e62edeee03223af17e447cf9231fa8fa4ff8610bc09a0d1673d343` (sem caminhos pessoais; a cópia do pacote tem o mesmo hash). Log privado 6344 B, sha256 `37070f6b3f228547ddb697ff5e6f9db65055aab28b02fcdf90f4b3cf55f36cef`; cópia sanitizada `gate-docker-tentativa2-testes-sanitizado.log`.

## 3. Rodada LA no host de homologação

Configuração privada nova, fora do Git, com `lotes_autorizados: ["LA"]` e pasta de saídas nova. Configs e recursos de B4/B5 intactos (marcas de escrita 26/11/2026 10:24:44 e 10:35:03 America/Sao_Paulo). Diagnóstico inicial do lote: `VAZIO` (sem execução anterior a preservar).

- **PLANO:** exit 0, 183,58 ms, modo PLANO, efeitos 0, critérios H-12, H-23, H-24, H-04e. Passo externo apenas em H-12 (novo login Google real permanece separado). Nenhum endereço no plano.
- **`--executar`:** uma vez, tentativa 1. Início 26/11/2026 15:48:52 America/Sao_Paulo (2026-11-26T18:48:52.094Z); fim 15:49:30 (2026-11-26T18:49:30.968Z). Cronómetro de parede 61531,65 ms. `metodo_d1`: `SQL_REMOTO_WRANGLER`. Preflight: conta CONFERE, UUID do D1 CONFERE, Wrangler 4.162.0, produto limpo (601 arquivos), catálogo 5/5, 14 migrations, FK 0, backup e bookmark registrados antes da carga.
- **Resultado geral: FAIL**, exit 2, situação `CONFERIDA`, `motivos_fail`: `H-12:PARCIAL`. Não repetido. sha256 do resultado privado: `9bb389b61419daa21978e9ceb1e0335fdb1669ef62e67a3fd7353437249909a5`.

### Por critério

| Critério | Status | Provas HTTP/D1 (síntese) | Limitação |
|---|---|---|---|
| H-12 | PARCIAL | `controle_bloqueio` 200 SUCESSO; `bloquear` 200 SUCESSO; `negada_bloqueio` 403 CONTA_BLOQUEADA; `sessoes_bloqueio` 2; preservação externa verdadeira; `novo_login_google_real` falso | O lote não produz novo login Google real após o bloqueio; PASS local não fecha H-12 remoto |
| H-23 | PROPOSTA_DE_FECHO | `dentro` 200 SUCESSO; `fora` 403 FORA_DO_ESCOPO | Identidade e sessão sintéticas; a revisão deve aceitar a equivalência |
| H-24 | PROPOSTA_DE_FECHO | `escrita_setor` 403 CONTA_DE_SETOR; `alvos_criados` 0; `leitura_preservada` 200 SUCESSO | Identidade e sessão sintéticas; a revisão deve aceitar a equivalência |
| H-04e | PROPOSTA_DE_FECHO | `controle_admissao` 200 SUCESSO; `revogar` 200 SUCESSO; `negada_admissao` 403 CONTA_BLOQUEADA; `revogacao_atomica` 1; `bloqueio_auditado` 1 | Admissão consumida e sessão carregadas como fixture; não representa concessão, primeiro acesso nem novo login Google real |

As dez operações HTTP ocorreram nesta ordem e com estes resultados: controle_bloqueio 200 SUCESSO; controle_admissao 200 SUCESSO; dentro 200 SUCESSO; fora 403 FORA_DO_ESCOPO; escrita_setor 403 CONTA_DE_SETOR; leitura_preservada 200 SUCESSO; bloquear 200 SUCESSO; negada_bloqueio 403 CONTA_BLOQUEADA; revogar 200 SUCESSO; negada_admissao 403 CONTA_BLOQUEADA. `alteracoes_em_negativas` 0; `logins_bloqueados` 0 (esperado no host, sem login Google real).

### Efeitos no D1 e limpeza

Carga: 24 linhas da fixture presentes e corretas (0 divergentes); 4 identidades ativas, 5 perfis ativos, 5 sessões abertas, 1 admissão ativa, 4 recursos ativos; `carga=1`. Depois das operações HTTP, a limpeza dirigida revogou os perfis e a admissão sintéticos, bloqueou as quatro contas, encerrou as sessões e o vínculo; **não houve DELETE**. Conferência da limpeza: 24 presentes e corretos, 0 divergentes, `limpeza=1`, 0 identidades/perfis/sessões/admissões/recursos ativos, estado `ENCERRADA`, `avaliarLimpeza` verdadeiro. Ocupações: 36 após a carga, 47 após a limpeza (inclui eventos de auditoria da retirada). `limpeza CONFIRMADA`; `erro_original` nulo; `erro_limpeza` nulo.

### Preservação de contas, perfis e admissões externos

O driver compara um digest agregado de perfis, identidades e admissões **fora** da fixture (sessões externas e seus prazos naturais ficam de fora), antes e depois das operações HTTP. Os três retratos — antes do HTTP, depois do HTTP e depois da limpeza (leitura oficial posterior) — e o retrato obtido do backup privado anterior à carga têm o mesmo digest `eac44b30d7635f3459746dfb6734010186f797b75935413a0e96d873d27a6ef7`. `perfis_contas_admissoes_externos_preservados`: verdadeiro. Nenhum dado desse retrato entra neste extrato.

### Leitura posterior (somente leitura)

Nova autorização de leitura, pasta de saídas distinta, sem autorização de escrita e sem repetir HTTP: catálogo **5/5**, **14** migrations, **FK 0**; estado `ENCERRADA`; limpeza ainda confirmada. O catálogo também estava 5/5, 14, FK 0 no preflight e imediatamente antes da carga.

## 4. Inventário de contas e medições

Ver `inventario-contas-sanitizado.md` e `plano-medicoes-sanitizado.md`. Somente o que as provas privadas já demonstram foi preenchido. Lacunas agrupadas para a futura rodada de login. Não houve criação de conta Google, segundo cliente OAuth, nem alteração de admissão ou perfil real. B5 permanece na janela de 27/11 e não foi executado. E-5 continua pendente (teto de envios 2/2, sem novos envios). A prova real de expiração da sessão administrativa perdida ainda não foi anexada: a hora calculada (20:17:17 America/Sao_Paulo) não basta, e esta entrega ocorreu antes da janela de confirmação D1 após 20:25; não foi criado login substituto.

## 5. O que não foi feito

Sem merge, deploy, produção, H-37/restauração, novos e-mails, instalação de gatilhos, esgotamento de cotas, repetição do LA, retirada de H-12, edição de produto, republicação do Worker, ou uso da cópia `f3eff30`.
