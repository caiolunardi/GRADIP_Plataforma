# Base no GRADIP e perguntas para o mandato

Conferido no `main` em 24/12/2026 (`9e5e333`).

## O que já existe e pode ser usado

| Peça | Onde | O que dá ao chamado |
| --- | --- | --- |
| Núcleo de pedidos | `sol_tipos`, `sol_estados`, `sol_solicitacoes` | Tipo novo com situações próprias, nome interno e nome para o aluno, e proteção contra envio repetido |
| Número | `sol_sequencias_protocolo` | Protocolo por tipo e semestre |
| Linha do tempo | `sol_eventos` | Quem fez o quê e quando, com marca do que o aluno pode ver |
| Texto do aluno | `sol_textos_restritos` | Até 4.000 caracteres, com a proteção mais alta |
| Notas da equipe | `sol_notas` | Internas ou visíveis ao aluno |
| E-mail | `int_mensagens` e o adaptador | Fila de envio, com registro de falha |
| Anexos | `doc_solicitacao_documentos` | PDF, JPEG e PNG na pasta do aluno no Drive |
| Lista do aluno | Página [Pedidos](../portal/ALUNO_PEDIDOS.md) | Em andamento e concluídos, num lugar só |
| Fila da equipe | Central de notificações | Tudo o que espera atendimento, com selo no menu |
| Setores e permissões | Setores e Pessoas | Acesso por subsistema, em leitura ou edição |

Um chamado entra como tipo novo sobre esse núcleo, seguindo o [guia de módulo novo](../banco/GUIA_NOVO_MODULO.md).

## O que falta construir

1. **Assuntos e filas**, com equipe, instruções e campos próprios, editados pela tela.
2. **Conversa.** Há nota da equipe visível ao aluno, mas não há resposta dele.
3. **Responsável pelo atendimento.** Hoje nenhum pedido registra quem assumiu.
4. **"Aguardando solicitante"**, com a volta automática para a fila quando ele responde.
5. **Prazo.** O banco não guarda feriados nem conta dias úteis.
6. **Reabertura pelo solicitante.** Hoje, nos serviços que permitem reabrir, só a equipe reabre.
7. **Entrada de externos.** Fora das contas da USP, o login aceita só o e-mail que já está no cadastro. O envio exige cadastro, e o anexo vai para a pasta do aluno, que o externo não tem.

O item 7 é o mais delicado: abre o portal a quem o cadastro não conhece. Pede proteção contra envio automático, confirmação do e-mail, conferência da identidade antes de entregar qualquer documento e revisão de segurança própria. Pode ser a segunda etapa, com o sistema já rodando para os alunos.

## Perguntas para o mandato

1. **Assuntos:** quais entram na estreia? Já se sabe de cancelamento de matrícula, encerramento de habilitação e histórico de formado antigo.
2. **Equipe:** só o Serviço de Graduação atende, ou outros setores terão fila?
3. **Distribuição:** cada um pega o seu, ou a chefia distribui?
4. **Prazo:** quantos dias, se são úteis, se varia por assunto, se para enquanto se espera o aluno, e se o aluno vê a data prevista.
5. **Externos:** entram com conta Google, com um código enviado por e-mail, ou só depois que a equipe cadastrar? O que precisam provar para receber um documento?
6. **Encerramento:** por quantos dias dá para reabrir? O chamado sem resposta do aluno fecha sozinho?
7. **WhatsApp e e-mail:** o que chegar por lá vira chamado registrado pela equipe, ou continua fora?
8. **Quem vê:** toda a equipe vê todos os chamados, ou assunto sensível fica restrito?
9. **Guarda:** por quanto tempo ficam as conversas e os anexos? É a DP-11, ainda aberta com a instituição.
