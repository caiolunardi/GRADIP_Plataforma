# Rodada 226 — Pedidos do aluno numa página só (24/12/2026)

O responsável pediu que o aluno comece por um lugar só, com menu de três entradas, e que os formulários não fossem mexidos: "só muda o caminho". Aprovou os prints em 24/12/2026 às 19h41, antes do PR. O portal estreia em janeiro de 2027 com o site novo. Sai depois do PR #149 (rodada 225).

## O que mudou

- **Pedidos** (`#/aluno/pedidos`) é a página inicial. Em cima, Meus pedidos, com Em andamento e Concluídos. Embaixo, Novo pedido, com Disponíveis agora, Fora do período e Intercambistas.
- **Menu:** Pedidos; Informações acadêmicas, com Grade horária e Contagem de créditos; Atendimento online. Saem as cinco seções e a busca global.
- **Período:** o catálogo público devolve também quando fecha a próxima janela (`proximo_encerramento`), para o cartão mostrar as duas datas.
- **Meus pedidos** passa a listar os pedidos dos intercambistas, que ficavam fora, e filtra por andamento (`estado` `ABERTA` ou `ENCERRADA` em `TRT.FORMULARIO.CONSULTAR`). A 2ª via do BUSP emitida e com aviso de retirada conta como concluída.
- **Atendimento online** deixa de ser "em preparação": WhatsApp com botão e QR code, balcão e e-mail.
- **Endereços antigos** abrem Pedidos. Os dos formulários não mudam.
- **2ª via do BUSP:** o subtítulo da página dizia "em caso de defeito", contra a decisão de que defeito é no balcão. Corrigido. O formulário não mudou.
- **Meus documentos** só consulta depois que a conta é reconhecida, porque a página agora é pública.

## Correspondência com o legado

Fonte: `acervo/legado-apps-script`, painel de solicitações v1.5.

| Legado | Aqui |
| --- | --- |
| Categorias no menu e cards de formulário (`Codigo.gs`, `Painel.html`) | Uma página, com os cards agrupados por disponibilidade. Mudança pedida pelo responsável |
| Situação e prazo de cada formulário no card | Mantidos, com abertura e fechamento |
| Texto, horário, mensagem modelo e QR code do atendimento (`PainelAtendimento.html`, `PainelAtendimentoQR.html`, `ATENDIMENTO_ONLINE`) | Mesmo número, horário, mensagem e desenho. Texto enxugado |
| "Este número não recebe ligações" | "O atendimento é só por mensagem, não por chamada" |
| Resposta fora do horário "a partir do próximo dia útil" | "Quando o atendimento voltar", porque a mensagem pode chegar antes das 9h de um dia útil |
| Sem balcão na página | Balcão das 14h às 18h ao lado, informado pelo responsável em 24/12/2026 |

## Verificação

No contêiner, com pessoas, Google e banco fictícios:

- `laboratorio/pessoas-reais/pedidos.browser.test.mjs`, novo: entrada sem login, endereços antigos, lista em andamento e concluída, pedido aberto, períodos, falha do catálogo, atendimento e menu do celular. Dois temas, 390 e 1440 px, com axe.
- Frontend 258/258; serviços 129/129; laboratório 63/63; banco nos quatro arquivos afetados 40/40.
- As 21 telas da equipe têm menu, cabeçalho e rodapé idênticos aos da `main`.
- Jornadas de navegador: pessoas, formulários e períodos, textos de produção, regras, colação, navegação e demonstração do trancamento passaram.
- Prévia (P4): 448 combinações de tela, largura e tema, e 21 jornadas. A P4-F02, da ficha da grade da equipe, falhou uma vez no contraste e passou 4 em 4 na repetição; a tela não foi alterada.
- `tests/trt/browser.test.mjs` trava neste contêiner ao esperar o fim das animações, também na `main` sem esta mudança. Com limite de tempo nessa espera, a jornada inteira passa. O arquivo ficou com a espera original.
- O QR code foi lido e devolve o mesmo endereço do botão.

**Não testado:** a câmera de um celular de verdade e a abertura da conversa no WhatsApp.

## Publicação

`publicar.ps1`, junto com a rodada 225 ou depois dela. Sem migration. O adaptador não muda por causa desta rodada.
