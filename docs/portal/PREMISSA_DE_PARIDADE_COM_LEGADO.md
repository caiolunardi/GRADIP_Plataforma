# Premissa de paridade com o legado GRADIP

**Diretriz do responsável, 04/12/2026:** as implementações novas seguem os contratos, as regras de negócio e as funcionalidades já estabelecidas no [Sistemas_IPUSP_GoogleScript](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript). A modernização deve preservar o que aluno e equipe conseguem fazer e o significado administrativo dos resultados, respeitando as mudanças já autorizadas para a plataforma.

Esta diretriz vale para os serviços em desenvolvimento e para suas correções. Não representa uma auditoria retroativa de paridade de todos os módulos já escritos.

## 1. Fontes e decisões

Antes de implementar ou revisar cada serviço, consulte:

- Os contratos e as decisões vigentes da plataforma, incluindo as orientações atuais do responsável.
- A pasta do sistema no legado: README, manuais, contratos, regras, formulário, gerenciador e funções que validam, gravam, consultam, encaminham, notificam e concluem o atendimento.
- Os testes antigos e os exemplos fictícios pertinentes, quando existirem.
- A [matriz de regras da migração](MATRIZ_REGRAS_MIGRACAO.md) e o [cronograma por pares funcionais](CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md), como índices de trabalho.

Registre o commit e os caminhos consultados. A referência do legado conferida nesta rodada é `01f944dd429880365e681a8cfb2c3746f5243930`; cada entrega deve identificar a revisão que realmente utilizou. Não tratar o nome da branch, o README geral ou uma tela isolada como prova de toda a regra, nem presumir que o código mais recente do Git já esteja publicado.

O próprio [guia de migração do legado](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/arquitetura/GUIA_DE_MIGRACAO_TECNOLOGICA.md), especialmente as seções 1, 4 e 8, distingue regra administrativa, algoritmo, persistência e interface e exige rastrear a fonte e a verificação de cada regra.

**Mudanças já autorizadas prevalecem sobre o comportamento antigo correspondente.** A paridade não reabre decisões como o login alternativo admitido, os destinos de e-mail, a identificação humana ou as regras de armazenamento do portal. Uma incompatibilidade nova deve ser explicada e ligada à decisão aplicável; não pode aparecer como alteração silenciosa do processo.

Quando documentação e código divergirem, registre a divergência e seu efeito. Comportamento observado não é automaticamente norma acadêmica. Defeito histórico não deve ser reproduzido como requisito. Resolva com as decisões já disponíveis; se faltar uma decisão funcional necessária, esclareça somente esse ponto, continuando o trabalho que não depende dele.

## 2. O que preservar e verificar

| Parte do contrato | Verificação necessária no serviço novo |
|---|---|
| Campos do formulário | Mesmos dados e finalidade; obrigatoriedade, limites, condicionais, opções e declarações de ciência. Não acrescentar uma obrigação ao aluno por conveniência técnica. |
| Responsabilidades | Quem informa, anexa, confere, decide, retifica e configura cada informação. Não transferir trabalho da equipe ao aluno sem decisão. |
| Prazos e referências | Abertura, encerramento, fuso, semestre acadêmico e configurações aplicáveis; distinguir ingresso, envio, conclusão e cerimônia. |
| Identidade e permissões | Quem pode pedir, ver e alterar; declaração não equivale a cadastro confirmado; decisão humana não equivale a deferimento acadêmico. Aplicar as autorizações vigentes da plataforma. |
| Recebimento e versões | Pedido persistido, protocolo verdadeiro, repetição, correção, resposta perdida e histórico. Não exigir um novo pedido para encontrar o que já foi recebido. |
| Anexos e documentos | Responsável pelo envio, tipos admitidos, pertencimento, reutilização/substituição, leitura e preservação das versões anteriores. |
| Entrada da equipe | Aviso, selo da categoria/menu, rota correta, filtros, listas e abertura do pedido/ficha. Um pedido ainda sem processo precisa ter caminho de atendimento. |
| Gerenciador | Estados, conferências, decisões, motivos, encaminhamento, reabertura/retorno e operações por item ou lote, quando existentes. |
| Saídas e integrações | Recibos, destinatários autorizados, documentos, exportações, avisos e tratamento de falhas. Solicitar uma tarefa não equivale a concluir ou entregar seu resultado. |
| Acompanhamento | Situação coerente para aluno e equipe, inclusive pendência, retenção, recusa e conclusão; autoria e histórico preservados. |

Pode-se mudar organização do código, banco, mecanismo de integração e apresentação para atender ao contrato. Não se exige manter uma particularidade técnica de planilha que já tenha equivalente adequado no banco, nem copiar a disposição visual de telas antigas. A funcionalidade e o resultado esperado precisam continuar acessíveis e corretos.

Configurações são as pertinentes ao serviço e ao ambiente já decidido. Esta diretriz não exige recriar em cada formulário uma configuração institucional comum já existente, nem antecipa o Drive por secretaria previsto em etapa própria.

## 3. Correspondência rastreável por entrega

No contrato ou relatório de cada pacote, manter uma tabela como esta, com linhas reais preenchidas:

| Regra ou funcionalidade | Fonte antiga: commit, caminho e trecho/função | Correspondência no novo app | Diferença e decisão aplicável | Evidência e situação |
|---|---|---|---|---|
| Identificador da regra ou descrição concreta | Referência verificável | Tela, configuração, operação e resultado | Preservada, adaptação equivalente ou mudança já autorizada | Teste/jornada executada e resultado; ou pendência explícita |

A matriz geral pode fornecer identificadores e fontes, mas não substitui o detalhamento necessário do pacote. Campos e responsabilidades precisam ser confrontados antes da implementação, não deduzidos de uma prévia visual ou de uma fixture.

Usar entradas fictícias equivalentes nas duas implementações quando o algoritmo legado puder rodar localmente. Comparar resultados observáveis, incluindo casos válidos, limites, recusas e correções pertinentes. Quando isso não for possível, registrar o fundamento e a limitação da prova, com verificação dirigida do contrato e da jornada nova. Não chamar inferência de teste executado.

Uma funcionalidade crítica sem implementação ou sem a evidência necessária fica explicitamente pendente. Contagem alta de testes, build concluído e código integrado não encerram essa pendência por si sós.

## 4. Jornada mínima de um par funcional

Para fechar a entrega de um formulário e seu gerenciador:

1. A equipe configura pelo app o recebimento e as demais opções operacionais necessárias, partindo do estado inicial do serviço.
2. O aluno abre o formulário pertinente, preenche os campos estabelecidos e envia com seus anexos aplicáveis.
3. O sistema confirma o pedido persistido e permite consultar seu protocolo e a situação real, inclusive após recarga ou retomada pertinente.
4. A equipe encontra a pendência no aviso e no menu corretos; o clique abre o atendimento correspondente. O filtro da referência acadêmica encontra o pedido, inclusive antes de haver processo, se esse for um estado válido.
5. A equipe autorizada abre o pedido, confere a identificação quando necessário e executa as funcionalidades do gerenciador até o resultado previsto. O acesso de consulta não passa a permitir uma decisão de edição.
6. O aluno acompanha o resultado coerente, e o histórico conserva o que foi recebido, aplicado, retido ou concluído. Documentos e comunicações aplicáveis têm resultado verificável.

Testar os casos de recusa e recuperação relevantes ao serviço, sem inventar um fluxo idêntico para todos. A jornada pode usar integrações simuladas localmente, desde que isso seja declarado. Homologação de Drive, Docs, Gmail ou outros recursos reais continua distinta da aprovação local.

Esta é a condição de fechamento de um par funcional, não uma exigência de repetir todo o projeto em cada ajuste de texto. As verificações de cada alteração continuam proporcionais ao seu efeito.

## 5. Referência concreta: Colação e Diplomas

As decisões e correções já registradas ilustram a aplicação da premissa:

- Aluno envia RG/CIN e certidão. Históricos escolares são anexados e analisados pela equipe; não criar esse campo no formulário do aluno. [Mapa dos campos](../correcoes/b7-campos-aluno-20261203/CAMPOS_LEGADO.md).
- A configuração reúne abertura, encerramento e semestre da colação, inclusive prazo que atravessa o ano. O aluno não precisa informar ano de conclusão calculável pela referência configurada. [Contrato COL/DIP](../formularios/COLACAO_DIPLOMAS.md).
- Protocolo recebido com identificação pendente ainda não precisa ter processo, mas deve ser encontrado e aberto em Diplomas. Aviso, selo e filtro fazem parte da funcionalidade; identificação humana e suas permissões permanecem preservadas. [Correção da entrada no gerenciador](../correcoes/b7-gerenciador-20261204/RELATORIO.md).

As evidências desses recortes não comprovam automaticamente a paridade de todos os demais formulários. Cada serviço precisa de sua própria correspondência e fechamento.

## 6. Acervo histórico: intenção futura

O responsável considera trazer as fontes do repositório antigo para o novo como **acervo histórico**, sem execução como parte da plataforma. A transferência fica para uma etapa futura; esta rodada apenas registra a intenção.

Quando essa etapa for definida, o acervo deve conservar a origem e a revisão das fontes, os contratos/documentação e sua identificação como histórico. Deve ficar separado dos pontos de entrada, builds, publicação e execução operacional do app. A estratégia de preservação do histórico Git será definida nessa etapa, sem pressupor apagar o repositório original.

Até lá, consultar o repositório antigo normalmente. Esta intenção não autoriza copiar tudo agora, desativar os Apps Scripts em uso ou iniciar migração de dados acadêmicos. Arquivamento das fontes, migração de dados e mudança do sistema em operação são trabalhos distintos.
