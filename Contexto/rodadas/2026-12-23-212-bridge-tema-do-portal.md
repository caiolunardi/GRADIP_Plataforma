# Rodada 212 — GRADIP Bridge 0.4.1: tema do portal (23/12/2026)

No primeiro teste real, o responsável trocou o portal para o tema claro e a janela da extensão continuou escura: ela seguia o tema do computador.

## O que mudou (só a extensão)

- A janela acompanha o tema do portal, na hora, com ela aberta ou minimizada.
- No Júpiter, ela usa o tema do portal aberto ou o último visto. Sem nenhum dos dois, o do computador.
- Requisito que o histórico não traz aparece como "?" no cérebro. Antes aparecia 0%, como se o aluno não tivesse feito nada (visto na AAC, no Júpiter real).

## Segurança

Da página do portal, a extensão passa a ler só a marca de tema (`data-theme`). O valor fica em `chrome.storage.session`. Sem permissão nova.

## Verificação

`tests/extensao/`: 21 testes, com dados fictícios. **Não testado:** Brave e Júpiter real.

## Publicação

O portal não muda. Só a extensão, com pacote novo. Sem migration e sem mudança no adaptador.
