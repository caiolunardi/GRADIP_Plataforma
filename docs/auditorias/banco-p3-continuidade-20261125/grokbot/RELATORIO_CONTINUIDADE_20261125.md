# Continuidade P3 — relatório do executor (2026-11-25)

**Quem autorizou:** o responsável, com o encaminhamento `../ENCAMINHAMENTO_GROKBOT.md` (PR #26, `8ba8438`)
e as mensagens desta conversa. **Finalidade:** homologação defensiva dos lotes externos B1/B4/B5
e fecho H43. **Produto:** `5c8376c`, sem alteração. **Ambiente:** D1 `gradip-homologacao`, perfil
Wrangler `gradip-institucional`, `<PC_TRABALHO>`. **Harness:** PR #25, `fd1a872` (código em `42959f8`).

## Resultados por tipo de prova

| Tipo | Resultado |
|---|---|
| PASS local Linux (box, Node 24) | 40/40 em `42959f8` |
| PASS local Windows nativo (`<PC_TRABALHO>`, Node 24.18.0) | 40/40 em `42959f8` |
| **PASS Docker sem rede** | **40/40 PASS**, exit 0, em `42959f8` (`--network none --read-only`), imagem `gradip-p3-lab-ad812324:1` `sha256:150469…23af`. Fase A completa (`Rodar.ps1`) na mesma imagem: PASS, 178/178 + 17/17 |
| Prova D1 | H43: leitura completa de 25/11 12:35 (ver [`FECHO_H43_PROPOSTO.md`](FECHO_H43_PROPOSTO.md)). **B1: execução em homologação, 15:15–15:34, CONFERIDA/PASS, limpeza confirmada** ([`B1_RESULTADO_T1_20261125.json`](B1_RESULTADO_T1_20261125.json)) |
| Prova de navegador | nenhuma nesta rodada |
| Efeito Google | **nenhum** (0 e-mails, 0 arquivos, 0 planilhas) |
| Fecho proposto | **H43, H-11, H-13** (propostas para revisão) |

## Revisão do harness (PR #25)
- `42959f8`: limite GRA-2-A1 corrigido para "≥ 38 divergências (código mais longo; ~41 com códigos
  mistos)". No host, com o produto original, H-45/H-40/E-3 nunca recebem `PROPOSTA_DE_FECHO`:
  ficam `PARCIAL_BLOQUEADO_GRA-2-A1`. Teste novo. H-35/H-36 não são afetados.
- `9336557` (antes): gate do arquivo `--config` do Wrangler e validação de configuração por lote.

## Configuração privada (fora do Git, `%LOCALAPPDATA%\GRADIP\P3-externo`)
- `config-b1.json`: conta e UUID tirados da prova P2; URLs públicas do Worker e das origens
  (as mesmas de `publicar_p3.mjs`); checkout limpo `5c8376c`; Wrangler 4.162.0 do P1; `lotes_autorizados: ["B1"]`.
- **Espelho do preparo** `preparo-espelho-20261125`: cópia, conferida por SHA-256, dos 5 arquivos que o
  preflight original lê. O preflight grava `preflight-*` na pasta que recebe, então ele nunca recebe
  o preparo histórico. Manifesto em `ESPELHO.json`.
- **Identidade de teste do B1**: o Gmail de teste já admitido no P3 (planos privados), identidade
  única no backup privado de 24/11. A conferência remota só de leitura de hoje deu `identidade_ok=1`,
  `perfis_pessoa=0`, 0 sessões do plano, atribuições ativas no banco = 3 (os três perfis da
  conta administradora, preservados). As sessões do B1 são sintéticas (hash de token) e não
  representam um login Google.
- Allowlist do B1: só a caixa de teste (o B1 não envia e-mail).

## Execução dos lotes
| Lote | Estado | Motivo |
|---|---|---|
| B1 (H-11, H-13) | **executado, PASS, exit 0** | H-11: 202 antes do prazo; depois de 5 min, 403 `NEGADO/SESSAO_INVALIDA` e navegação 401, negação auditada, a rotina agendada real encerrou com `EXPIRACAO`. H-13: 18 sondas em 18,1 min, 3 mudanças de `ultimo_uso_em`, intervalos 5,45/5,33/5,33 min. Métrica física (`d1 insights`): 4 linhas escritas por 27 execuções do `UPDATE` no banco inteiro em 1 h. Limpeza: sessão restante encerrada com `SAIDA`, auditada; 3 perfis administrativos preservados. |
| B4 (H-31, H-33, H-34, H-44, H-47) | bloqueado | o ID do projeto Apps Script não está em nenhum arquivo local (só a URL de implantação do Web App, que não é o projeto). A identificação pelo editor precisa da sessão Google do responsável. Faltam ainda as 3 caixas da allowlist conferidas contra a propriedade do adaptador e os recursos de Drive de teste. |
| B5 (H-45, H-40, H-35, H-36, E-3) | bloqueado | dependências do B4 (projeto), mais a pasta isolada para os 101+ arquivos fictícios e a planilha G-7 (não encontrada em arquivo local). Com o produto original: H-45/H-40/E-3 afetados pelo GRA-2-A1 (≥ 38 divergências por página), sem fecho por contorno. H-35/H-36 não. |

## Efeitos externos reais desta rodada
- D1 (B1, autorizado): 1 carga de 9 instruções (2 sessões sintéticas EQUIPE para a identidade de teste
  sem perfil, 2 eventos `AUD.MANUTENCAO.REGISTRAR` e 4 `aud_alteracoes`); efeitos do próprio produto
  (negação auditada, encerramento `EXPIRACAO` pela rotina, 3 atualizações de `ultimo_uso_em`); limpeza
  (1 evento + encerramento `SAIDA`). Antes da escrita: bookmark e export privados. Nenhum dado foi apagado.
- Leituras: H43, conferência do B1, consultas do B1 e um `d1 insights`.
- Google: 0. E-mails: 0.
- Preparo histórico: a leitura H43 (verificador original) sobrescreveu `conferencia-retomada.json`
  e criou uma pasta de saídas. A versão anterior continua íntegra (ver o fecho H43). Desde então,
  nenhum programa recebe o preparo histórico como pasta gravável.

## Dependências residuais (lista única)
1. B4/B5: identificar o projeto Apps Script no editor e conferir as propriedades de homologação
   (responsável, na sessão Google dele; sem alterar código/deploy).
2. B4: confirmar as 3 caixas (PARA/CC/CCO) na allowlist do adaptador (responsável/editor).
3. B5: pasta isolada de teste no Drive e acesso de edição à planilha G-7 de homologação
   (responsável indica ou autoriza criar).
4. H43: conferência Drive somente leitura depois da rotina, se o auditor exigir (opcional).

**Critérios abertos neste escopo:** H-31, H-33, H-34, H-44, H-47, H-45, H-40, H-35, H-36, E-3 (10), mais
H43, H-11 e H-13 aguardando revisão dos fechos propostos. **Exigem ação humana:** B4 e B5 inteiros
(itens 1 a 3); H-36 e E-3 também têm passos manuais no próprio roteiro.
