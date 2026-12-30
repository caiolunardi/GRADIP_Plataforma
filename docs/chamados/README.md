# Sistema de chamados

**30/12/2026.** [Fechamento da 1A](../../Contexto/rodadas/2026-12-29-241-fechamento-1a.md). PR #154 integrado e publicado. A chave foi ligada em observação às 23h06, e a semana ainda não começou a contar. A [Frente B](../../Contexto/rodadas/2026-12-29-242-frente-b-aviso-busp.md) foi integrada em 30/12 (#158) e espera a publicação. Frente A publicada apenas no Worker. Frente D publicada. [Etapa 1B](etapa-1b/README.md) implementada em rascunho, à espera de auditoria, pelo [mandato](PROPOSTA_MANDATO_1B.md).

| Documento | Para quê |
| --- | --- |
| [REFERENCIA_USPDEV.md](REFERENCIA_USPDEV.md) | O que aproveitar, o que adaptar e o que deixar de fora do sistema de chamados da USPdev |
| [BASE_NO_GRADIP.md](BASE_NO_GRADIP.md) | O que o portal já tem pronto, o que falta construir e as perguntas para o mandato |

## Ponto de retomada vigente (29/12)

| Documento | Uso |
| --- | --- |
| [Etapa 1A](etapa-1a/README.md) | Cargos, configuração e alcance em observação: telas, chave, limites, [matriz de aceite](etapa-1a/MATRIZ_DE_ACEITE.md), [roteiro da observação](etapa-1a/OBSERVACAO.md) e [inventário](etapa-1a/INVENTARIO_ALCANCE.md) |
| [Etapa 1B](etapa-1b/README.md) | Filas, painel e recusa por alcance, em rascunho: [matriz de aceite](etapa-1b/MATRIZ_DE_ACEITE.md), [projeto](etapa-1b/PROJETO.md) e [roteiro de ativação](etapa-1b/ATIVACAO.md) |
| [Parecer independente Dot](rev-02/PARECER_DOT.md) | Veredito, 20 achados, provas, ressalvas vinculantes de leitura e próximo passo |
| [Arquitetura revisada](rev-02/CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md) | Especificação completa; ler a seção da etapa em execução, não a história inteira |
| [Cronograma](rev-02/CHAMADOS-AUD-01_CRONOGRAMA_DEFINITIVO.md) | Ordem, dependências, gates e rollback |
| [Matriz REV-02](rev-02/CHAMADOS-REV-02_MATRIZ_CORRECOES.md) | 20 achados, decisões, evidências e limites |
| [Matriz AUD-01](rev-02/CHAMADOS-AUD-01_MATRIZ_22_ACHADOS.md) | Rastreabilidade dos 22 achados anteriores |
| [Parecer Claude](rev-02/CHAMADOS-REV-02_PARECER.md) e [relatório de remediação](rev-02/CHAMADOS-AUD-01_RELATORIO_REMEDIACAO.md) | Registro histórico das revisões |
| [Maquete](rev-02/central-navegavel.html) e [testes e logs](rev-02/CHAMADOS-REV-02_TESTES_MAQUETE.md) | Demonstração sem dados reais; relatório 52/52 do Claude, não teste do produto |
| [Capturas e manifesto do pacote](rev-02/CAPTURAS/INDICE.md) | ZIP original integral preservado pelo responsável; binários não duplicados no Git |
| [Mandato GPT — Frente A](rev-02/MANDATO_GPT_FRENTE_A.md) e [parecer do Claude](frente-a/CHAMADOS-AUD-A01_PARECER.md) | Escopo e revisão da Frente A, rodadas [229](../../Contexto/rodadas/2026-12-27-229-frente-a-adaptador.md) e [230](../../Contexto/rodadas/2026-12-27-230-frente-a-correcoes.md) |

O pacote CHAMADOS-REV-02 foi preservado byte a byte nos arquivos textuais/maquete/testes versionados, com manifesto original e índices locais de referência. O [parecer Dot](rev-02/PARECER_DOT.md) resolve a leitura de frases desatualizadas e delimita condições de implementação; não declara testes de produção aprovados. Os documentos de 24/12 abaixo são base histórica e a arquitetura revisada prevalece sobre propostas anteriores de chamados. O restante do portal permanece inalterado.

## O que já está decidido

| Decisão do responsável | Data |
| --- | --- |
| O sistema de chamados vem depois dos formulários e da grade horária, e atende também usuários externos | 01/12/2026 |
| Entra na página Pedidos como o tipo "Outros": texto livre, com fila, número e prazo | 24/12/2026 |
| O aluno começa sempre em Pedidos. Os formulários existentes continuam como estão e continuam pedindo login | 24/12/2026 |
| Exemplo de externo: alguém formado em 1980 que precisa do histórico escolar | 24/12/2026 |
| O parecer vai para a equipe, e só a equipe responde a quem pediu. Prevalece sobre a resposta direta da arquitetura REV-02 | 28/12/2026 |
| A etapa financeira da 2ª via do BUSP é de qualquer pessoa cadastrada no apoio financeiro, chefe ou não | 28/12/2026 |
| Pessoa externa poderá ter prazo maior que os 10 dias úteis do aluno regular | 28/12/2026 |
| Cancelamento de matrícula e encerramento de habilitação ficam por e-mail até o "Outros" existir | 24/12/2026 |
| Até lá, a página Pedidos mostra "Não achou o que precisa? Fale com o atendimento" | 24/12/2026 |

## O que não é

- **Não substitui os formulários.** Trancamento, exclusão, habilitação, BUSP, colação e intercambistas têm regra própria e seguem nos seus gerenciadores.
- **Não é um segundo portal.** O aluno acompanha o chamado na mesma lista dos outros pedidos, e a equipe recebe na mesma Central de notificações.

O sistema antigo em Apps Script não tinha chamados. A [premissa de paridade](../portal/PREMISSA_DE_PARIDADE_COM_LEGADO.md) vale para o que esta frente tocar dos serviços existentes; as regras novas vêm do mandato.

## Avaliação do atendimento e cronograma vigente (29/12/2026)

| Documento | Uso |
| --- | --- |
| [CHAMADOS-ARQ-02](avaliacao/CHAMADOS-ARQ-02_AVALIACAO_E_REGISTROS.md) | Avaliação por estrelas e os registros que não podem se perder. Complementa a REV-02 e prevalece onde divergir |
| [Cronograma vigente](CRONOGRAMA.md) | Ordem das etapas com a avaliação, sem a etapa 7 e com a conferência final. Os critérios detalhados continuam no cronograma da REV-02 |
