# Registro de continuidade — lote B4 (26/11/2026, America/Sao_Paulo)

Complementos ao pacote sanitizado, para revisão. Sem caminhos operacionais, contas, identificadores Google, cabeçalhos ou tokens.

## t3

A tentativa 3 (11:27:56–11:28:01) ficou em `AGUARDANDO_PASSO_EXTERNO` / `FAIL`, com limpeza adiada. **Não houve efeitos efetivos**: nenhuma escrita no D1, nenhum acionamento Google, nenhum envio, nenhuma limpeza e nenhum fecho. O status não foi inferido pelo tamanho do arquivo. A tentativa não foi repetida. Ver `resumo-t3-sanitizado.json`.

## Âncoras e G7

As três âncoras do ciclo 10:27 corresponderam às linhas 1–3 da G7 na leitura somente leitura das 14:15 (CSV). Seq 39/109/123, hashes iguais aos `aud_selos`, D = `aud-selo/1`, sem cabeçalho, last row 3. Ver `g7-correspondencia-sanitizado.json`. sha256 do CSV privado: `e81ce6bfec8e28b23fff03ebaae6526a6cecf86dcc111c922b784bb179cc0335`.

## S1

Aprovado somente para páginas pequenas (2/8/8). S2–S4 pendentes, depois do B5 (não iniciado nesta publicação; permanece para 27/11).

## Envios e H-33

Teto 2/2 esgotado. O `ENVIO_INCERTO` de H-33 foi sintético (semente da fixture; não houve primeiro envio real dessa mensagem). Depois: recusa `REENVIO_NAO_CONFIRMADO`, conferência da caixa, um único `confirmar_reenvio`.

## Gestos

Os gestos no navegador e no console foram feitos pelo agente. Os logins SSO foram feitos pelo responsável.

## Critérios não executados

H-30, H-32 e H-41 permanecem `NAO_EXECUTADO_ROTEIRO` (fora das restrições; terceiro envio e escopo; inserção D1 de H-41 recusada).

## Sessão EQUIPE de ensaio (seq 148, id 5d8aa1b3-…)

O logout pelo fluxo normal não foi possível: o navegador anônimo foi fechado e o cookie `__Host-gradip_sessao` se perdeu. Não foi criado outro login. O banco não foi alterado para forçar o encerramento.

A conferência D1 somente leitura, depois das 20:25 America/Sao_Paulo (lida às 20:32:37; relógio D1 20:32:48), mostrou a sessão já carimbada pela rotina: `encerrada_em` 20:20:03.375 America/Sao_Paulo (2026-11-26T23:20:03.375Z), `motivo_encerramento` = `EXPIRACAO`. A expiração prevista era 20:17:17.521 America/Sao_Paulo. O `ultimo_uso_em` permaneceu 12:24:37.489 America/Sao_Paulo. Evento `ACE.SESSOES.EXPIRAR` seq 171, resultado SUCESSO, canal `ROTINA_AGENDADA`, no mesmo instante (cron `*/5`; cerca de 2 min 46 s após `expira_em`; detalhe `expiradas`: 1). Preflight: perfil `gradip-institucional`, conta e UUID CONFERE contra a prova P2. Ver `sessao-equipe-expiracao-sanitizado.json`. sha256 da evidência privada: `25e7e6b126a293654cbbc509e820a88caeac87821f2361370a5303b6a2452de1`.

## B5

Intocado nesta publicação. Permanece para 27/11, no encaminhamento já autorizado.
