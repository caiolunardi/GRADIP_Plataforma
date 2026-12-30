# Rodada 195 — Etapa 2, piloto: formulário do Trancamento total compacto (16/12/2026)

Pedido do responsável (16/12/2026, 17h39): "Você pode começar a etapa 2, formulários dos alunos". O piloto é o Trancamento total, como no cronograma da revisão de UX. O padrão segue as decisões de 15/12: as orientações continuam visíveis, em texto compacto, como no legado.

## O que muda (só apresentação)

- **Moldura única.** O formulário fica numa moldura só, com a faixa de destaque à esquerda, a mesma dos cards. As cinco seções deixam de ser cartões separados: cada uma tem título e uma linha fina acima. O padrão vale para "O que você está solicitando", "Quem está solicitando", "Motivo", "Confirme".
- **Rótulo e valor na mesma linha.** Abrangência, "A partir de", e os dados de quem está solicitando (Aluno, Número USP, Ingresso e E-mail de contato) ficam em duas colunas no computador e em uma no celular, como na ficha dos gerenciadores.
- **Textos de orientação e dicas.** Ficam visíveis, com fonte menor e menos espaço entre parágrafos.
- **Selo "Opcional".** Fica ao lado do título "Motivo do trancamento".
- **Caixa da justificativa.** Passa de 4 para 3 linhas.
- **Envio.** O botão "Enviar" fica logo abaixo da confirmação, com o aviso do comprovante ao lado.
- **Meus pedidos deste serviço.** O título e os botões ficam numa linha, e a lista ficou mais baixa.
- **Comprovante.** Também tem a faixa à esquerda e os dados em rótulo e valor. A impressão do comprovante não muda.

Textos, campos, validações, a declaração (`TRT-3761-8752-20261128-v1`) e as operações são os mesmos. As mudanças estão em:

- `src/modules/trancamento-total.js`: classe `trt-meus` e linha de título;
- `src/design/compacto.css`: bloco "Etapa 2", com escopo `[data-trt-host] #trt-form`, que não atinge os gerenciadores.

## Medidas

Altura da página do aluno, com dados fictícios:

| Largura | Antes | Depois |
| --- | --- | --- |
| 1440 px | 1.778 px | 1.390 px |
| 390 px | 2.629 px | 2.099 px |

## Verificação

- `npm test` 241/241.
- Testes de navegador `trt/browser` e `pessoas-reais/formularios.browser`: 2/2.
- P4 do trancamento total: 14/14.
- Roteiro de prints:
  - formulário vazio;
  - erro de confirmação;
  - correção aberta;
  - envio e comprovante;
  - formulário com pedido pendente.

Prints em `/mnt/project-files/ux-revisao/formularios-tt/`. Sem migration. Adaptador Apps Script sem mudança. Depois do ok do responsável, o mesmo padrão vai para Habilitação, Exclusão, Parcial, Colação, Add & Drop, BUSP e Meus pedidos.
