# Rodada 060 — Banco, P3: resíduos da reauditoria do mandato 10 (mandato 11)

**Data local:** 17/11/2026 (America/Sao_Paulo). **Branch:** `claude/p3-acesso-adaptador`, PR [#22](https://github.com/caiolunardi/GRADIP_Plataforma/pull/22) em rascunho, sem merge, para `claude/p2-migrations-nucleo`. **Partida:** `1e9b1ff` (HEAD reauditado). **Pedido:** o [mandato 11](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0ef2484ebb3c4db0498ddbb314630c4bbf90466e/docs/auditorias/banco-p3-20261117/MANDATO_11.md) e a [reauditoria](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0ef2484ebb3c4db0498ddbb314630c4bbf90466e/docs/auditorias/banco-p3-20261117/REAUDITORIA_MANDATO_10.md) da [rodada 059](https://github.com/caiolunardi/GRADIP_Plataforma/blob/0ef2484ebb3c4db0498ddbb314630c4bbf90466e/Contexto/rodadas/2026-11-17-059-banco-p3-reauditoria-mandato-10.md), na branch `audit/chatgpt-p0-banco-claude-20261115` em `0ef2484`.

**Natureza.** Correção e validação local, sem conta. Nenhum D1 remoto, conta da Cloudflare, conta Google, gatilho, envio real ou CI foi usado. Os dados são fictícios e o Google é simulado.

## Versões

| | SHA |
|---|---|
| Partida (reauditado) | `1e9b1ff7ef40e99f4f2a37baa774204f301f8af2` |
| Código e testes (testado, árvore limpa) | `fdcc0571b2333ebb694854aff79be410527254a5` |
| Documentação e evidências | o commit seguinte, só `docs/` e `Contexto/` |

## Resultado

| Item | Resposta |
|---|---|
| Resíduo da P3-B-01 | Todo marcador `{{NOME}}` do corpo do modelo é obrigatório, sem literal, escape nem campo opcional. O adaptador lê o corpo antes de trocar: marcador sem valor dá FALHA_DEFINITIVA `CAMPOS_AUSENTES`, mesmo fora do payload, com a cópia única em COPIA e o texto intacto; marcador fora do formato dá `MARCADOR_INVALIDO`; nome ou valor inválido dá `CAMPO_INVALIDO`; sobra depois da troca dá `DOCUMENTO_INCOMPLETO`. Só sem sobra vira PRONTO e SUCESSO. |
| Resíduo da P3-NB-02 | O preflight lê a saída pelo leitor estrito do R-05 e confere a linha única (campos exatos, tipos, contagens e instantes coerentes). Toda leitura inválida dá `RECUSADO`, saída 2, sem orientação de aplicar; OK, JA_APLICADA, PARADA e TRATAR não mudaram. |
| P3-NB-04 | A configuração temporária da I-3 serializa o caminho com `JSON.stringify`; um teste novo confirma que o Wrangler lê um caminho do Windows. |

As regressões novas falham em `1e9b1ff` pelos motivos esperados e passam em `fdcc057`. O roteiro local completo rodou em `fdcc057` com saída 0: 159 de 159 testes em 15 arquivos, 100 casos, migrations 72 de 72, catálogos 5 de 5 (D1 vazio e expansão de um P2 povoado). O detalhe, os comandos e as saídas estão na seção 0 de `docs/banco/ensaios/P3.md` e em `docs/banco/ensaios/p3-local/saidas/`. O roteiro de homologação ganhou a saída 2 do preflight e o cenário H-47.

**Preservado:** P2 aceito e migrations 0001 a 0045 sem mudança; P3-B-02, B-03, B-04, NB-01 e NB-03 (não reabertos, a suíte deles passa); COPIA/PRONTO, retomada e repetição do documento; DP-02, DP-09, DP-10 e DP-21.

## Pendências

- Reauditoria final do PR #22.
- O responsável prepara o Google de teste e os segredos e, com a autorização da D-040, roda o preflight (só segue com a saída 0), aplica 0041 a 0045 na homologação e executa H-01 a H-47 e E-1 a E-7.
- Os prazos seguem propostos, sem decisão: sessão da equipe 480 min, do aluno 720 min, último uso 5 min, bilhete 10 min e transferência do bilhete 120 s.
- O aceite do P3 é do responsável.
