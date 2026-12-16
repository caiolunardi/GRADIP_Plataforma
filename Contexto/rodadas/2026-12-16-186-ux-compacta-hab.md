# Rodada 186 — padrão compacto no Gerenciador de Habilitações (16/12/2026)

Pedido do responsável em 15/12/2026 (revisão de UX): o portal novo está bonito e rápido, mas disperso, com muita rolagem, caixa dentro de caixa e rótulo em cima do valor. A referência é o gerenciador do Apps Script, "enxuto". No Gerenciador de Habilitações, o pedido abria esticando a página abaixo da fila. Ele pediu um modal compacto, arrastável pela barra de título, e aprovou o botão "Abrir em janela separada" (para o segundo monitor, ao lado do Júpiter).

Antes de mexer, foi feito o levantamento das 41 telas (main c05cdbb, dados fictícios, 1440 e 390 px). As causas e as etapas 0 a 4 estão no documento da revisão. Esta rodada é a **etapa 0 (fundação) com o piloto na HAB**. O responsável aprovou os prints de antes e depois em 16/12/2026, 00h54.

Decisões dele que valem para as próximas etapas:

1. Orientações dos formulários continuam visíveis, mas compactas, como no legado.
2. Ações secundárias do pedido ficam em **abas**. Se não gostar no uso, trocam por seções expansíveis.
3. **Painel dos Servidores sai** e a Central de notificações vira a única entrada: linha de pendentes por serviço no topo, fila em tabela compacta e o modal do pedido abrindo na própria Central. O portal nunca abre abas sozinho; a única janela extra é a separada, por clique. Fica para a etapa 1.
4. Conversão para React/Next.js descartada por enquanto.

## O que mudou

- `src/ui/ficha-modal.js` (novo, reutilizável): modal da ficha com cabeçalho arrastável (posição guardada em variáveis CSS, limitada à janela; dois cliques recentralizam), Esc fecha, foco preso no modal, abas no padrão APG (setas, Home, End), ficha em `dl` "rótulo: valor" e a janela separada (`window.open` nomeada, rota com `janela=1`, `BroadcastChannel` para a principal atualizar a fila e para a separada abrir o pedido escolhido na fila).
- `src/ui/hab-gerenciador.js`: ficha da HAB no modal, dados em duas colunas, abas Histórico, Notas, E-mails ao aluno e Indeferir (as duas últimas só quando a operação é permitida, como antes); guia em uma linha ("N pedidos aguardam", idade do mais antigo, "Abrir o mais antigo") com os passos recolhidos; ajuda da busca recolhida; relatórios com título e botão na mesma linha.
- `src/modules/abertura-habilitacoes.js`: ações `aba` e `janela`; `voltar` fecha a janela separada; com a separada aberta, "Abrir pedido" na principal abre o pedido lá.
- `src/modules/routes.js`: preserva `janela=1` na rota da HAB.
- `src/design/compacto.css` (novo): espaçamentos, filtros numa linha, tabela baixa, modal e janela separada. Os seletores da página levam `.app-shell[data-design-system]` na frente porque o tema v3 usa `.app-shell[data-design-system="v3"] .panel/.btn/td`. O modal fica acima da faixa do ambiente (z-index 10000) e abaixo dos diálogos de confirmação (20000) e dos avisos (22000). No celular o botão da janela separada some.

Só apresentação: regras, textos, campos, operações e permissões iguais. Sem migration; adaptador Apps Script sem mudança.

## Medidas (1440 px, tema escuro, dados fictícios)

| Tela | Antes | Depois |
|---|---|---|
| Lista da HAB | 2.512 px | 1.629 px |
| Lista da HAB, 390 px | 3.409 px | 2.691 px |
| Pedido aberto | página de 4.613 px | modal sobre a fila, sem rolar a página |

Prints de antes e depois: pasta do projeto `ux-revisao/depois-hab/` (fora do repositório).

## Verificação

- `npm run verificar` no contêiner: dados, frontend (236/236), banco (441), serviços (87) e laboratório (62) ok. Navegador 17 de 19 na rodada completa; as duas restantes (Setores e TRT) passaram rodando sozinhas, depois de apontar o Playwright para o Chromium instalado (a revisão de navegador esperada não existe no contêiner).
- P4 (`playwright.p4.config.mjs`): 524/524, com `executablePath` do Chromium local.
- Teste da HAB ajustado: modal com `role=dialog`, barra arrastável, botão da janela separada, abas e campo de nota só na aba Notas.

## Fora desta rodada

Etapas 1 (demais gerenciadores e Central como entrada única), 2 (formulários, piloto no TT), 3 (demais telas) e 4 (celular e moldura).
