# Rodada 137 — clareza do pedido de trancamento total

Data: 28/11/2026. Continuação do PR #38 em c289d78963b3e8c1c7270b9b5fc72920de7f3da1. Sem merge ou deploy pelo GPT.

## Solicitação

O responsável informou que o formulário funcionou, mas que parecia um formulário de alteração de dados pessoais. O PDF enviado mostrou os quatro campos de identificação e a correção com destaque equivalente ao pedido. A revisão se concentra na organização e no texto da interface.

## Alteração

- Cabeçalho auxiliar descreve a solicitação; o primeiro painel destaca trancamento total, abrangência e início no semestre vigente.
- Nome, número USP, ingresso e contato aparecem em resumo do solicitante, carregados do mesmo cadastro.
- Campos de correção ficam em details/summary, recolhidos quando completos e válidos; abrem se falta dado, existe erro de identificação ou a divergência está marcada.
- A justificativa aparece como motivo do trancamento, com indicação de preenchimento opcional.
- Confirmação e ação final identificam o pedido de trancamento. O texto da declaração e sua versão são preservados.
- Histórico resume as referências e mantém situação/data; o identificador completo continua no comprovante.
- Testes de navegador e gravação local foram ajustados aos rótulos novos; a gravação não exige editar o ingresso já carregado.

Nenhuma mudança na API, dados, migration, perfil, login, regras de recebimento, consentimento exigido, idempotência ou operação da equipe. A correção permanece limitada ao incremento N2-C2 de interface, com reutilização das verificações de acesso/escrita existentes.

## Verificação

| Verificação | Resultado |
|---|---|
| Testes direcionados de operador, piloto, banco, frontend e jornada geral | 29/29 PASS, sem falha/skip/cancelamento; 50,7 s |
| Jornadas | Envio/atendimento, duplicidade, perda de resposta, preservação de rascunho, troca de conta sem vazamento e saída aprovados |
| Acessibilidade e reflow | Zero violações axe nos oito recortes: aluno/equipe, 320/1280 px, claro/escuro; sem overflow global |
| Builds | Quatro builds Vite aprovados |
| Revisão visual | Desktop 1280x800 claro e celular 390x844 escuro; identificação resumida, correções recolhidas e ação explícita |

Google/JWKS são fictícios nos testes; D1 e HTTP/cookie são reais locais. A confirmação de funcionamento remoto veio do responsável, antes desta revisão visual; não se declara este novo layout publicado.

## Publicação

Reutilizar o bootstrap fixado e o login padrão já realizado no PC do responsável. A config nominal, prova, banco, identidade e pedidos já preparados são preservados. Basta novo build/deploy pelos mesmos alvos; não repetir a admissão, criar outro banco ou copiar credenciais. A janela do piloto continua terminando em 02/12 às 00h BRT.
