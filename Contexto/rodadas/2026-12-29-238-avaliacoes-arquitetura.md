# Rodada 238 · Retomada da arquitetura de avaliações

**29/12/2026 · GRADIP-HERMES-ARQ-01 · Análise e parecer, sem implementação.**

A [retomada do portal](2026-12-29-238-portal-1a.md) trata da 1A e da integração. Esta conversa cuida da avaliação do atendimento e da qualidade dos registros que ficarão disponíveis a partir da entrega pretendida para janeiro de 2027. Os trabalhos são independentes.

## Onde paramos

O responsável pediu um parecer do Claude, em conversa separada e com esforço extra alto, sobre a convergência entre GRADIP, Hermes, Ariadne e HKE. O mandato independente `GRADIP-HERMES-ARQ-01.md` foi entregue ao responsável. O retorno esperado é `PARECER_GRADIP_HERMES_ARQ_01.md`. Nenhum parecer de arquitetura foi recebido neste corte. O APTO de CHAMADOS-AUD-1A05 diz respeito à correção da tela da 1A.

Na retomada, verificar se o parecer já chegou e confrontá-lo com o mandato e com os contratos vigentes. Se ainda estiver pendente, manter as questões abaixo como propostas. O mandato integral e as referências de projetos privados ficam nos arquivos do responsável. Não copiar acervos, documentos internos ou dados pessoais para o portal público.

## Direção definida pelo responsável

- Ao fim do atendimento, permitir nota de **1 a 5 estrelas** e opinião livre opcional. Experiência simples, sem questionário extenso. A avaliação é sobre o atendimento. A intenção é que seja voluntária e que o usuário possa consultar o resultado independentemente dela.
- Preservar a memória institucional para que, mesmo com a saída de servidores, seja possível entender decisões, mudanças de prática, exceções e fundamentos. O portal precisa operar e formar histórico antes da chegada do Hermes.
- Guardar os fatos necessários uma única vez, com qualidade, autoria, vínculos e tempo. Aproveitar o que já se registra nos processos. Evitar colunas redundantes para médias, produtividade, sentimentos, resumos ou outras interpretações que possam ser produzidas sob demanda.
- Permitir investigação futura sobre os diversos módulos do GRADIP e a memória documental. A IA interpreta a pergunta, solicita evidências, avalia se bastam e pode pesquisar novamente ou reconhecer que não há base para concluir. As perguntas exemplificam capacidades, sem exigir uma consulta fixa por cenário.
- Preservar a autonomia de cada unidade. A gestão superior poderá comparar indicadores e entendimentos quando as fontes, os conceitos e as permissões permitirem. A intenção de apoiar decisões sobre organização do trabalho não autoriza classificação individual automática.

## Hipótese mínima da avaliação

| Campo de trabalho | Pergunta de projeto |
|---|---|
| `id` | É necessária uma identidade própria além da chave que impede duplicatas? |
| `ciclo_id` | Qual referência identifica sem ambiguidade a conclusão avaliada e o atendimento de origem? |
| `nota` | Inteiro entre 1 e 5. Ausência de resposta fica fora da média. |
| `comentario` | Opinião opcional. Quem poderá ler e em que circunstâncias? |
| `avaliado_em` | Momento efetivo do envio, distinto de quando o atendimento foi concluído. |

**É uma hipótese de cinco campos, sem aprovação de esquema.** A [arquitetura REV-02](../../docs/chamados/rev-02/CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md), §§4, 5 e 13.2, prevê ciclos de abertura e reabertura para chamados. Um ciclo numerado dentro de um pedido pode não ter identificador global. Conferir as diferenças entre chamados diversos (`CHA`), formulários (`SOL`) e processos de diploma (`DIP`). Uma solicitação de colação e seu processo de diploma podem pertencer à mesma experiência.

**Exemplo para distinguir as medidas.** Um pedido avaliado com 2 estrelas é reaberto e depois recebe 5. Outro termina sem resposta à pesquisa. Um terceiro recebe 4. Para a hipótese de uma avaliação por ciclo, há três notas em quatro ciclos elegíveis, com média 11/3. Dois dos três pedidos elegíveis receberam alguma avaliação. A média da última nota por pedido avaliado é 4,5. Preservar a distinção entre última nota recebida e nota do último ciclo. Uma repetição de envio não cria outra nota.

## Perguntas abertas para o parecer

1. Quais fatos se perderiam já na 1B ou no primeiro atendimento real? Para cada fato, mostrar fonte, chave, vigência, possibilidade de reconstrução e custo de adiar. Separar o que já está no código do que consta apenas da arquitetura. Considerar autor de cada ato, papel que o autorizou, lotação à época, participantes, atribuições e transferências, reclassificação, primeira resposta, prazo, calendário, pausas, desfecho e reabertura. AUD-1A05-01 ilustra a diferença entre cargo e autoridade exercida.
2. Qual unidade avaliar, em que momento, por quanto tempo e com qual possibilidade de edição? Comparar pedido, ciclo e evento de conclusão. Incluir concorrência, envio repetido, janela antiga durante reabertura e atendimento sem conta. Quem digitou pela equipe não assume a identidade do solicitante.
3. Quem pode avaliar e em quais desfechos? Tratar indeferimento, orientação, duplicidade, cancelamento e silêncio. Separar elegibilidade, convite oferecido, convite visto e resposta. Não presumir que a pessoa viu a pesquisa. Conferir se a versão da pergunta e os critérios históricos podem ser reconstruídos sem guardar uma cópia por nota.
4. Quem pode ler notas, comentários e identidades? Definir proteção de quem critica, inclusive em equipe pequena ou reabertura. Considerar chefia, substituta, mestre, retenção, retificação e acesso de externos. Anonimato, envio de e-mail, lembretes, prazo e tamanho máximo do texto ainda não foram decididos.
5. Em qual etapa caberia cada mudança? Distinguir preparação indispensável antes da 1B, coleta com o núcleo da etapa 2, extensão a formulários, relatórios e integração posterior. Não há decisão de incluir IA na entrega de janeiro.

## Contratos que precisam conversar

- **GRADIP.** O pedido começa em Pedidos e a equipe também pode registrar. A §14.6 mantém relatórios agregados, sem ranking ou comparação individual. A carga por pessoa serve à distribuição. A §15.2 prevê API com identidade própria e operações listadas, sem acesso direto do Hermes ao banco e sem escrita pela IA. Preservar as exclusões de dados por padrão, os limites do usuário assistido e a exigência de decisão institucional para processamento externo. A visão de consultar o portal inteiro não revoga esses limites.
- **Hermes.** A ADR-029 prevê solicitação preparada na conversa e confirmada pela pessoa. Conciliar com o GRADIP sem duplicar protocolo, histórico, fila ou avaliação. Distinguir conversa transitória de registro administrativo formal. As ADRs 038 e 039 tratam da investigação experimental. As ADRs 041 e 042 estabelecem portas substituíveis, custódia local e consolidação com controle determinístico antes do modelo. Federação é um princípio de projeto.
- **Ariadne.** A IA consumidora conduz a investigação e a Ariadne recupera evidências. O backend do Hermes controla escopo, orçamento, evidência autorizada e divulgação. Distinguir candidatos de evidências lidas e amostras de contagens completas. O adaptador experimental conhecido para a publicação anterior do HKE não comprova compatibilidade com o novo SQLite ou com o GRADIP.
- **HKE.** A direção é memória documental publicada, consultável e rastreável, com leitor independente. Separar permissão do serviço para pesquisar, dados que podem chegar ao modelo e conteúdo liberado à pessoa. Avaliar elaboração e revisão em contextos separados pelo mesmo modelo, além dos controles de acesso. Conferir o estado vigente no projeto próprio antes de inferir aceite de uma especificação. Nenhum acesso a acervo ou banco real foi autorizado aqui.

## Perguntas de referência do responsável

| Caso | O que uma boa resposta precisa distinguir |
|---|---|
| GRADIP no último ano | Carga e tempo de espera, participação de várias pessoas, adesão, notas e temas dos comentários. Evitar inferir desempenho pessoal a partir do volume bruto. |
| Licenciatura em 2027 | Pessoas que solicitaram abertura, pessoas que efetivamente colaram grau e interseção. Conferir `hab_pedido_programas`, `col_versao_habilitacoes`, `dip_habilitacoes.colacao_realizada` e a evidência de data efetiva. Ano declarado, data da cerimônia e atualização da ficha podem divergir. |
| CG e matrícula com menos de 12 créditos em 2027 versus 2015–2020 | Argumento individual, parecer, ata, prática, exceção e decisão formal. A decisão colegiada permanece reservada em D-36. |
| IPUSP e POLI sobre aproveitamento de estudos externos | Norma, interpretação e prática de cada unidade, com vigência e limites de comparabilidade. |
| POLI e FFLCH sobre satisfação e treinamento | Verificar primeiro a diferença alegada, comparar públicos, serviço, adesão, escala e cobertura. Separar associação temporal e evidência de efeito de treinamento. |

São casos hipotéticos. A futura resposta deve distinguir falta de dados, acesso limitado, consulta não executada, zero ocorrências, evidência insuficiente e conclusão demonstrável. Nenhum resultado institucional foi inferido nesta rodada.
