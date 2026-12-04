# Colação — campos do aluno e responsabilidade da equipe

Decisão do responsável de 03/12/2026: o formulário do aluno deve manter os campos do formulário Apps Script. Históricos escolares são anexados e analisados pela equipe no gerenciador, não pelo aluno.

Fonte: [ColacaoApp.html em 01f944dd](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/pedido-colacao-grau/src/ColacaoApp.html), seção do formulário; validação em [ColacaoPedidos.gs](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/pedido-colacao-grau/src/ColacaoPedidos.gs). O campo de e-mail reflete a conta autenticada; o login alternativo já autorizado continua válido.

| Campo no legado | Campo no portal | Responsabilidade/comportamento |
|---|---|---|
| Nome completo | `nome_informado` | Declaração do aluno, sem escolher outra pessoa no cadastro. |
| Nº USP | `numero_usp_informado` | Declaração; identificação continua sendo confirmada pelo servidor/equipe. |
| Ano de ingresso | `ingresso_ano_informado` | Informação do pedido; não confundir com ano de conclusão. |
| E-mail USP, somente leitura | `email_acesso`, exibido como E-mail de acesso | Vem da própria sessão. Não é editável nem recebido como escolha de destinatário. O rótulo contempla o login alternativo já admitido. |
| O seu nome ou nº USP está errado? | `divergencia_apontada` | Texto opcional até 1.000 caracteres, preservado por versão e mostrado à equipe. Não altera o cadastro. |
| CIN / RG | Campo de arquivo `RG` | Documento de identificação enviado pelo aluno, com frente/verso. |
| Nº RG/CIN | `rg_numero` | Número do documento de identificação. |
| Certidão de Nascimento | Campo de arquivo `CERTIDAO` | Certidão enviada pelo aluno; mantida a aceitação de certidão de casamento já existente no portal. |
| Curso concluído | `concluidas` | Checklist de Psicólogo(a), Bacharelado e Licenciatura. Ano derivado do semestre configurado pela equipe. |
| Permanecerá matriculado no próximo semestre? | `permanecera_matriculado` | Sim/Não explícito. |
| Quais habilitações permanecerá cursando? | `pendentes` | Condicional à resposta Sim; uma habilitação concluída não pode aparecer também como pendente. |
| Telefone Celular | `telefone_celular` | Contato declarado, com DDD. |
| E-mail alternativo | `email_alternativo` | Declaração do aluno; não cadastra nem autoriza automaticamente um novo destino de e-mail. |
| Colação por procuração? | `por_procuracao` | Sim/Não explícito. |
| Nome e RG/CIN do procurador | `procurador_nome`, `procurador_documento` | Exigidos quando há procuração. |
| Colação antecipada (Urgência) | `colacao_antecipada` | Sim/Não explícito; não conclui nem defere o pedido por conta própria. |
| Observações | `observacoes` | Texto livre, até 2.000 caracteres na página como no legado; compatibilidade de leitura com registros anteriores preservada. |

Não há campo de histórico escolar ou de ano de conclusão no formulário do aluno. Reuso/retomada de anexos na página contempla somente RG e certidão. Os tipos HISTORICO_PSI, HISTORICO_BACH e HISTORICO_LIC continuam disponíveis para envio, substituição, leitura e análise em Colação e Diplomas pela equipe autorizada.

Limites de anexos já existentes no portal são preservados: PDF/JPEG/PNG, até 10 MiB por arquivo e até dois arquivos por campo de identificação. A paridade aqui é de campos e responsabilidades; não se copiam limites antigos incompatíveis com as decisões de armazenamento do portal.
