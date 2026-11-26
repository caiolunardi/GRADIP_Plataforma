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

O logout pelo fluxo normal não foi possível: o navegador anônimo foi fechado e o cookie `__Host-gradip_sessao` se perdeu. Não foi criado outro login. O banco não foi alterado para forçar o encerramento. A sessão aguarda a expiração natural às 20:17 America/Sao_Paulo (26/11/2026). A conferência no D1, com o motivo real, será acrescida a este pacote depois das 20:25 America/Sao_Paulo.

## B5

Intocado nesta publicação. Permanece para 27/11, no encaminhamento já autorizado.
