# Rodada 209 — GRADIP Bridge 0.2.0: janela flutuante e busca pelo número USP (23/12/2026)

Depois do primeiro uso real, o responsável pediu para analisar um aluno sem abrir o histórico antes e para trocar o painel lateral, que apertava a tela, por algo mais elegante. Aprovou os prints da janela e escolheu o logo.

## O que mudou (só a extensão)

- **Busca:** número USP e TAB; aparecem as habilitações abertas da Psicologia, já marcadas; "Analisar" puxa um histórico de cada e mostra em guias.
- **Janela flutuante** translúcida no lugar do painel lateral, com X, Esc, minimizar e arrastar. Volta sozinha quando a página do Júpiter muda.
- **Logo** novo: o psi que vira ponte.
- Corrigido: ao trocar de conta no portal, a tela da conta anterior podia não ser redesenhada.

## Segurança

- Continua só leitura (EXT-06). Ao Júpiter saem dois comandos, escritos por extenso e travados por teste, mais o pedido do PDF.
- As rotas aceitas pelo portal não mudam. Nenhum dado do aluno vai a ele.
- Permissões: sai `sidePanel`, entra `storage`, usada só em memória (`chrome.storage.session`).
- PDF de outro aluno ou de outra habilitação é descartado.

## Verificação

- `tests/extensao/`: 18 testes, com portal (com a CSP real) e Júpiter simulados no Chromium, nos temas escuro e claro.
- Janela anônima do Chromium, à mão: o cookie do portal não chegava ao quadro da janela. Os pedidos passaram para o service worker, e a extensão entrou sozinha.

**Não testado:** Júpiter com login real, Brave, Licenciatura e histórico com disciplinas em curso.

## Publicação

O portal não muda. Só a extensão, com pacote novo. Sem migration e sem mudança no adaptador.
