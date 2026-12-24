# Rodada 220 — Contagem em cards, selo do psi e conta na tela cheia (23/12/2026)

Correções pedidas pelo responsável depois de publicar a rodada 219.

## O que mudou

- **Currículo:** a lista mostra o código do curso (47011, 47012…), e não o semestre. As habilitações só aparecem depois da escolha. Se a mesma habilitação tiver dois conjuntos ativos, o semestre vai entre parênteses no nome dela.
- **Resultado em cards:** cada habilitação é um card fechado com a porcentagem e o que falta; ao abrir, mostra todos os requisitos. Isso corrige o quadro do Bacharelado, em que o texto do grupo de disciplinas quebrava letra por letra.
- **Disciplinas recolhidas** no formulário, com quantas já foram marcadas, para diminuir a rolagem.
- **Selo do psi (100%):** azul do IPUSP (`#00509d`) no tema claro, no lugar do vermelho, e em pontos de luz no tema escuro. Vale também para a GRADIP Bridge (0.5.3), que usa o mesmo desenho. Continua fora do cérebro pequeno da ficha.
- **Menu da conta** na faixa do topo da contagem e da grade em tela cheia.

As regras do cálculo não mudaram.

## Fica para a próxima

Colação e diplomas com a escolha da colação, as etapas em abas e a lista de alunos, e o selo nos cards de quem pode colar grau ou já encerrou o Psicólogo.

## Verificação

Testes de `tests/frontend/`, `tests/extensao/` e `laboratorio/pessoas-reais/` (regras e portal real) atualizados. Conferido em imagem nos dois temas, em 1440, 1000 e 390 px. **Não testado:** celular de verdade nem a extensão 0.5.3 no Júpiter.

## Publicação

Portal (`publicar.ps1`) e pacote novo da extensão. Sem migration e sem mudança no adaptador.
