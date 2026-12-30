# Rodada 191 — 2ª via do BUSP e Painel BUSP no padrão compacto (16/12/2026)

Etapa 1 da revisão de UX, depois dos Intercambistas (rodada 190). Mesmo pedido do responsável (16/12/2026, 10h53 e 14h43): o modelo da HAB e os filtros com o rótulo ao lado "em todos os gerenciadores, onde for pertinente".

## Regras preservadas

- Emissão só para roubo ou furto em análise e para perda ou extravio depois do recolhimento (mesma conferência de `BUSP.PEDIDO.EMITIR`); a tela agora só oferece "Emitido no Júpiter" quando essa conferência passa.
- Cancelamento pela Graduação exige motivo e não manda e-mail ao aluno, como antes.
- "Avisar o aluno por e-mail" na emissão já existia; continua marcado por padrão.
- O aviso de retirada continua separado, com confirmação para reenviar.
- No Painel BUSP, recibo e recolhimento continuam obrigatórios.

## O que muda na tela

- **Gerenciador da 2ª via:** fila em cartões (nome, protocolo, nº USP, caso, data, e-mail e situação). "Lista" vira seletor com o rótulo ao lado, no lugar dos seis botões, e "Buscar" fica na mesma linha. O pedido abre na janela sobreposta, com os dados em "rótulo: valor" e os anexos. O bloco Atendimento tem **Emitido no Júpiter** ou **Cancelar solicitação** (abre o motivo), o aviso ao aluno e um **Salvar**. Depois de salvar, o pedido reabre com o resultado. Emitido: bloco "Aviso de retirada" com **Avisar o aluno** ou **Reenviar aviso** (depois de "Confirmo o reenvio").
- **Configuração** abre na mesma janela sobreposta.
- **Painel BUSP:** cartões, "Situação [Pendentes | Já processados]", pedido na janela com o bloco Recolhimento (recibo e recolhimento) e **Confirmar recolhimento** no rodapé.
- Sem "Abrir em janela separada" nesta rodada.
- `compacto.css` vale também para `[data-busp-host]`; o formulário do aluno quase não muda (1.000 → 976 px no celular).

Alturas: fila no celular 1.612 → 1.100 px; pedido aberto a 1440 px 1.404 → 944 px (a janela fica sobre a fila); Painel BUSP com pedido aberto 1.214 → 944 px.

## Servidor (sem migration)

- `BUSP.PEDIDOS.LISTAR` devolve também o e-mail do pedido, para o cartão.

## Verificação

- `tests/frontend/busp-acesso.test.mjs`: teste novo (cartões, filtros, janela, opções por situação, motivo escapado, aviso de retirada, Painel BUSP).
- `npm test` 239/239; `tests/banco/p4_busp.test.mjs` 10/10; `seguranca_correcoes_20261207` 18/18; P4 com BUSP/financeiro 42/42.
- Fluxo completo no navegador pelo script de prints (aluno envia roubo e perda; Painel BUSP confirma recolhimento; Graduação marca cancelar, troca para emitir e salva; aviso de retirada; configuração).

Prints antes/depois em `/mnt/project-files/ux-revisao/depois-busp/` (fora do repositório).

Sem migration. Adaptador Apps Script sem mudança.
