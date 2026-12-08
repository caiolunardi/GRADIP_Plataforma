# Fluxo e contratos para implementação da Grade Horária

**Status:** RASCUNHO — em construção pelo Caio.

**Propósito.** Este arquivo é o guia de referência para implementar o fluxo da grade horária na plataforma GRADIP (área do departamento, com secretarias e docentes). Qualquer agente de código — e o próprio Caio — deve seguir o que estiver escrito aqui, e só isso.

**Como usar.** O Caio alimenta este documento ao longo do tempo. Quando um ponto deixar de estar em aberto, o Caio (ou quem ele autorizar) marca o item como **DECIDIDO** e registra a data na seção 13. Agentes não alteram o status de uma decisão nem preenchem regra no lugar do Caio.

**Base lida (somente a `main`, só leitura):** commit `4a566b511ac8517d7b2ee39e1e206ab2ab45a93c` (03/12/2026). As citações de arquivo e linha deste esqueleto referem-se a esse ponto. Nada deste documento altera `Contexto/`, a `main` ou os PRs #1 e #11.

## Regra de ouro para agentes

1. Implementar **somente** o que estiver marcado **DECIDIDO**.
2. **Nunca inventar regra** de negócio, contrato, permissão, prazo, e-mail ou estado.
3. O que estiver **EM ABERTO**, **PROPOSTA** ou apenas **FATO DO CÓDIGO** não autoriza implementação daquele ponto.
4. Na dúvida, **perguntar ao Caio** e esperar a resposta neste guia (ou em mensagem expressa dele).
5. Não tratar prévia visual, DDL proposto ou documentação de domínio como contrato aprovado.

## Legenda de marcadores

| Marcador | Significado |
| --- | --- |
| **DECIDIDO (Caio)** | O Caio decidiu. Pode ser implementado, nos termos registrados. |
| **PROPOSTA (autor)** | Sugestão documentada (arquitetura, prévia ou autor deste esqueleto). Não implementar até o Caio marcar DECIDIDO. |
| **EM ABERTO** | Falta decisão do Caio. Agente pergunta; não completa o vazio. |
| **FATO DO CÓDIGO** | O que já existe na `main` no commit citado. Descreve o presente; não é aceite nem regra nova. |

---

## 1. Objetivo e escopo

**DECIDIDO (Caio), 06/12/2026:** priorizar neste recorte o fluxo das disciplinas teóricas, com dia e horário. O fluxo de práticas será detalhado separadamente, só depois de fechado o das teóricas (**DECIDIDO (Caio), 06/12/2026**), usando como referência a planilha atual; suas regras básicas já confirmadas estão no §9.2. O restante do escopo da primeira versão funcional segue **EM ABERTO**.

Prompt: quem elabora a grade, em que período, e o que a plataforma passa a fazer no lugar da planilha.

- Objetivo da 1ª versão funcional:
  -
- Recorte (o que entra agora):
  -
- Resultado esperado para cada ator:
  -

## 2. Fora do escopo

**EM ABERTO**, com os itens abaixo já estacionados ou documentados — não implementar por conta própria.

- [ ] **EM ABERTO / já reservado pelo Caio:** o recurso administrativo “ver como” (painel mestre) fica para um PR posterior, fora deste fluxo.
- [ ] **FATO DO CÓDIGO / documentação existente:** a prévia visual e o protótipo colaborativo **não** autenticam, **não** persistem, **não** enviam e-mail e **não** lançam no Júpiter (`docs/FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md`).
- [ ] **DECIDIDO (Caio) para este recorte:** lançamento no Júpiter manual pela Graduação, sem gravação automática pela plataforma. **DECIDIDO (Caio), 06/12/2026:** para registrar o que já foi lançado, a Graduação marca uma caixa “turma aberta” em cada turma.
- [ ] Não modificar nem republicar os Apps Scripts da grade legada (`docs/GRADE_HORARIA_PREVIA.md`, “Próxima etapa e limites”).
- Outros itens fora do escopo (o Caio completa):
  -

## 3. Atores e perfis

**EM ABERTO.** Preencher papéis, o que cada um faz e o perfil de acesso correspondente. Não assumir correspondência automática entre os perfis já gravados no banco e os papéis do fluxo novo.

| Ator | O que faz neste fluxo | Perfil no sistema (quando DECIDIDO) | Situação |
| --- | --- | --- | --- |
| Administrador mestre | | | **DECIDIDO (Caio), 06/12/2026 (America/Sao_Paulo):** só o administrador mestre cadastra pessoas e concede ou revoga permissões. O detalhe operacional do fluxo da grade (o que o mestre faz na elaboração) permanece **EM ABERTO**. |
| Secretaria de departamento | Confere e corrige os dados na plataforma. Se ninguém indicar quem ministra uma disciplina do departamento, a secretaria resolve a pendência. Encaminha a grade departamental validada dentro do prazo definido pela Graduação. | Mapeamento técnico **EM ABERTO**; existe `gh.DEPARTAMENTO` (**FATO DO CÓDIGO**, §10). | **DECIDIDO (Caio)**. **DECIDIDO (Caio), 06/12/2026:** só a secretaria encaminha a grade à Graduação e dá o aval do departamento. Uma `470` sem ministrante não é pendência de nenhuma secretaria (§9.10). Devolução e reabertura continuam **EM ABERTO**. Edição compartilhada pelos co-docentes está no §9.7. |
| Docente | Na entrada da grade, vê disciplinas do próprio departamento e as interdepartamentais (`470`), incluindo teóricas e práticas. O que informa em cada tipo está no §9. | Mapeamento técnico **EM ABERTO**; existe `gh.DOCENTE` (**FATO DO CÓDIGO**, §10). | **DECIDIDO (Caio), 06/12/2026**, para o recorte da entrada. **DECIDIDO (Caio), 06/12/2026:** o cadastro do docente já existe em Pessoas; todo ano o administrador vincula o docente ao departamento e concede a permissão da grade (versão docente) (§8). Quem se declara ministrante edita a ficha da turma (§9.7) e pode dividir a aula em encontros (§9.3); depois do envio do departamento, o docente só consulta (§4). Contrato técnico de atribuição e revisão de interdepartamentais ainda **EM ABERTO**. |
| Serviço de Graduação | Prepara e confere horários fixos, define o prazo e libera o ciclo. Recebe as grades departamentais validadas, consolida e lança manualmente no Júpiter. | Mapeamento técnico **EM ABERTO**; existe `gh.OPERADOR` (**FATO DO CÓDIGO**, §10). | **DECIDIDO (Caio)**; formalização da avaliação pela CG **EM ABERTO**. **DECIDIDO (Caio), 06/12/2026:** a Graduação também marca a modalidade (teórica ou prática) antes de liberar, define as vagas das obrigatórias (§6), registra as vagas das optativas enviadas com “Definir vagas conforme oferecimento anterior” (§9.4), trata com o presidente da CG as `470` sem ministrante (§9.10) e marca “turma aberta” ao lançar no Júpiter (§2). |
| Comissão de Graduação (CG) | Avalia em reunião as justificativas de não oferta das optativas ativas. | Perfil, acesso direto e formato de encaminhamento **EM ABERTO**. | **DECIDIDO (Caio)** para a avaliação das justificativas. |
| Aluno | | | **EM ABERTO.** Hoje existe só a consulta demonstrativa `grade-aluno` (**FATO DO CÓDIGO**, ver §10). |
| Chefia do departamento | Ajuda a secretaria a resolver pendências com o docente responsável antes do encaminhamento. | Não foi definido perfil próprio, acesso ou botão de aprovação. | **DECIDIDO (Caio)** para a atuação na resolução; procedimento interno do departamento. |
| Outro (completar): | | | **EM ABERTO.** |

**Atenção (FATO DO CÓDIGO vs PROPOSTA).** Os perfis aplicados no banco (`gh.DEPARTAMENTO`, `gh.DOCENTE`, `gh.OPERADOR` em `migrations/0048_pes_gerenciador.sql`) **não são os mesmos** da proposta de DDL ainda não aplicada (`gh.LEITOR`, `gh.SECRETARIA`, `gh.ADMINISTRADOR` em `docs/banco/ddl/proposta/30_gh.sql`). Agente não escolhe um conjunto no lugar do Caio.

## 4. Fluxo ponta a ponta, etapas e estados

**Como funciona hoje (relato confirmado do Caio).** A Graduação compartilha a planilha-mãe com as secretarias. Cada secretaria faz uma cópia, exclui as abas dos outros departamentos e compartilha com os docentes a sua aba e a de Interdepartamentais. Os docentes preenchem a cópia; a secretaria confere e redigita na planilha-mãe. As validações da planilha não impedem que chegue à Graduação, por exemplo, uma oferta sem vagas informadas ou sem ministrante.

**DECIDIDO (Caio), 06/12/2026:** no fluxo novo, o docente preenche direto na plataforma; a secretaria confere os mesmos dados, sem duplicação da digitação, e encaminha a grade à Graduação. A submissão só é permitida com 100% dos dados obrigatórios aplicáveis preenchidos (§9.4). A Graduação dá a decisão final. Se o departamento quiser levar a grade ao seu Conselho antes de encaminhá-la, isso é política interna: não impor reunião ou aprovação do Conselho como etapa do sistema.

**DECIDIDO (Caio):** antes do preenchimento, a Graduação prepara e confere os horários das obrigatórias, fixa a data-limite de entrega e libera o ciclo com os ministrantes ainda em branco. A secretaria pode corrigir os dados dentro desse prazo e resolve a falta de ministrante em disciplina do seu departamento. A Graduação recebe os conjuntos preenchidos e validados, organizados por departamento, sem exigir cópias de abas.

**Depois do envio (DECIDIDO).** A entrega departamental fica **somente para leitura** para o departamento, inclusive para os docentes (**DECIDIDO (Caio), 06/12/2026**). Se precisar de correção, a secretaria solicita à Graduação, que faz o ajuste. Não reabrir a edição para a secretaria; para ofertas comuns, não inferir obrigação de ratificar novamente. Para as `470`, mudanças relevantes seguem a regra específica de aval (§9.10), inclusive quando outro departamento muda a ficha depois de um envio. O canal do pedido, o registro de quem alterou e os efeitos sobre avaliações e sobre um lançamento já realizado no Júpiter permanecem **EM ABERTO**.

**Avaliação da CG:** vem depois de confeccionar a grade. Caio propôs a ordem **consolidar → levar à CG → lançar manualmente no Júpiter**. **EM ABERTO:** se haverá registro ou trava de aprovação no sistema, o que fazer com mudanças após a reunião, envio docente separado, devolução antes do envio, estados persistidos e publicação.

Há um protótipo visual de quatro telas no Portal dos Servidores (**FATO DO CÓDIGO**, §10). O próprio documento do protótipo declara que **não constitui regra de negócio aprovada** (`docs/FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md`). Não copiar esses estados para o código funcional sem o Caio marcar DECIDIDO.

| Ordem | Etapa | Quem age | Estado de entrada | Estado de saída | Situação |
| --- | --- | --- | --- | --- | --- |
| 0 | Preparar e conferir horários fixos, definir prazo e liberar | Graduação | **EM ABERTO** | **EM ABERTO** | Responsabilidade **DECIDIDA** |
| 1 | Preencher diretamente na plataforma | Docente | **EM ABERTO** | **EM ABERTO** | Responsabilidade **DECIDIDA** |
| 2 | Conferir e corrigir os dados; resolver falta de ministrante | Secretaria | **EM ABERTO** | **EM ABERTO** | Responsabilidade **DECIDIDA** |
| 3 | Encaminhar a grade conferida; bloquear se faltarem dados obrigatórios | Secretaria / sistema | **EM ABERTO** | **EM ABERTO** | Responsabilidade e trava de completude **DECIDIDAS** |
| 4 | Receber grades departamentais validadas e consolidar | Graduação | **EM ABERTO** | **EM ABERTO** | Responsabilidade **DECIDIDA** |

O diagrama representa responsabilidades e a bifurcação do preenchimento, **não** nomes de estados, rotas ou botões aprovados. A grade visual acompanha a escolha de horário das optativas, sem substituir a validação (§9.5).

```mermaid
flowchart TD
    Z["Graduação confere horários fixos, dá prazo e libera"] --> A["Docente abre a grade: seu departamento + 470"]
    A --> B["Vê disciplinas teóricas e práticas"]
    B --> A1["Na etapa docente, marca as disciplinas que vai ministrar"]
    A1 --> M{"Qual é a modalidade da disciplina marcada?"}
    M -->|Teórica: recorte prioritário| C{"Qual é o tipo da disciplina?"}
    C -->|Obrigatória| D["Registra o docente; sem formulário de dia, horário ou vagas"]
    C -->|Optativa eletiva ou livre que vai ministrar| V["Consulta a grade visual atual para escolher o horário"]
    B -.->|Não oferta decidida, em fluxo separado da seleção pessoal| N["Registra justificativa obrigatória; não ocupa horário no quadro"]
    N --> H
    V --> A2["Se quiser, informa dia disponível ou horário mínimo para ver sugestões"]
    A2 --> E["Escolhe dia e início, informa vagas; sistema calcula fim"]
    M -->|Prática: fluxo separado| P["Docente informa somente o número de vagas"]
    P --> Q{"Quantidade informada é zero?"}
    Q -->|Sim| R["Não abre turma"]
    Q -->|Não, há vagas| S["Oferta de prática: dia e horário variáveis"]
    S --> T["Conferência e envio da prática: a detalhar"]
    E --> F{"Cruza obrigatória do mesmo semestre ideal ou segunda 13h30–18h?"}
    F -->|Sim| G["Bloqueia o salvamento do horário e avisa sem limpar a digitação"]
    G --> E
    F -->|Não| H["Secretaria confere os dados que o docente registrou na plataforma"]
    D --> H
    H --> Y["Secretaria corrige e resolve ministrante ausente no departamento"]
    Y --> J{"Todos os dados obrigatórios estão completos?"}
    J -->|Não| K["Envio bloqueado; secretaria resolve com chefia e docente"]
    K --> H
    J -->|Sim| L["Servidor revalida; secretaria encaminha a grade conferida"]
    L --> I["Graduação recebe as entregas validadas e consolida"]
    I --> X["CG avalia a grade confeccionada e as justificativas"]
    L -.-> K1["Entrega departamental fica somente para leitura"]
    K1 -.-> K2["Se precisar corrigir, secretaria solicita ajuste à Graduação"]
    X -.-> W["Graduação lança manualmente no Júpiter"]
```

O retorno indica nova conferência quando a pendência for resolvida. A linha pontilhada indica a ordem desejada, CG antes do Júpiter, não uma trava de aprovação já definida.

## 5. Calendário e prazos

**DECIDIDO (Caio).** Primeiro ciclo na plataforma: **2027/2**. A Graduação abre o preenchimento depois de conferir os horários fixos e já define a data-limite de envio departamental. A secretaria pode corrigir e deve enviar a grade validada dentro desse prazo.

**DECIDIDO (Caio) — prorrogação.** A Graduação pode estender a data-limite. A entrega segue o prazo vigente; se ele já venceu, a secretaria só volta a poder enviar quando a Graduação prorrogar. A eventual tratativa do atraso com a CG é institucional; não automatizar encaminhamento, penalidade ou mensagem à comissão.

**EM ABERTO:** datas concretas, prazo intermediário para docentes (se houver), se a prorrogação é geral ou por departamento, e relação com o calendário de formulários (`formularios` / `ins`). A prorrogação não reabre entrega já enviada (§4).

## 6. Dados

**EM ABERTO**, com o que já existe citado em **FATO DO CÓDIGO** ou **PROPOSTA**. Não criar tabelas `gh_*` enquanto o modelo não estiver DECIDIDO.

| Entidade | Campos essenciais | Origem dos dados | Situação |
| --- | --- | --- | --- |
| | | Ex.: Júpiter, estrutura curricular (`ec`), cadastro de pessoas (`pes`), preenchimento na plataforma, outro | **EM ABERTO** |
| | | | **EM ABERTO** |
| | | | **EM ABERTO** |

Notas para o Caio preencher (não são regras):

- **DECIDIDO (Caio):** para **2027/2**, a Graduação monta e cadastra manualmente a pré-grade, usando a grade **2026/2** do Júpiter como referência. A carga inicial de disciplinas, turmas e dados fixos das obrigatórias (dia, horário e vagas) é preparada pela Graduação; os ministrantes começam em branco. Conferir antes de liberar às secretarias e aos docentes. Quando houver histórico no sistema, o reaproveitamento aprovado é dos **horários fixos** do mesmo semestre do ano anterior (por exemplo, **2028/1 ← 2027/1**), sempre com revisão antes da abertura. Não estender essa automação a vagas, ministrantes, optativas ou decisões antigas.
- **DECIDIDO (Caio), 06/12/2026 — universo do ciclo.** Entram na grade todas as disciplinas da Estrutura Curricular do semestre do ciclo (ímpar → 1º semestre, par → 2º semestre). A Graduação marca a modalidade de cada disciplina (teórica ou prática) e põe dia e horário das obrigatórias antes de liberar aos departamentos. A completude da lista depende de a Estrutura Curricular estar correta: com ela correta, nenhuma optativa ativa fica de fora.
- **DECIDIDO (Caio), 06/12/2026 — turma.** Cada disciplina teórica tem uma turma no ciclo. **EM ABERTO:** turmas paralelas de teóricas (raras; as várias turmas são das práticas, que seguem fluxo próprio, §9.2).
- **DECIDIDO (Caio), 06/12/2026 — vagas das obrigatórias.** A Graduação define as vagas: 70, o número de ingressantes pelo vestibular. Ajustes posteriores, quando aparecem mais interessados, são feitos direto no Júpiter, fora da plataforma. **EM ABERTO:** vagas de alunos de fora, intercambistas e Programa 60+ nas obrigatórias (zero, em branco ou não se aplicam).
- **DECIDIDO (Caio), 06/12/2026 — docentes.** O cadastro dos docentes já existe na base de Pessoas. Todo ano o administrador vincula cada docente ao seu departamento e concede a permissão da grade (versão docente).
- **FATO DO CÓDIGO no candidato B10 (PR #77, revisão `57776d8`, não na base da §10):** [preparação da Estrutura Curricular](https://github.com/caiolunardi/GRADIP_Plataforma/blob/57776d8d83f3c0992149e716f55e63d867cd3860/docs/estrutura/CONTRATO.md#seleção-e-preparação) agrupa as disciplinas selecionadas por PSA, PSC, PSE, PST, prefixo `470` e Outras Unidades. A preparação carrega oferta/tipo/período efetivos; a Estrutura distingue créditos-aula, créditos-trabalho, carga horária e modalidade. O agrupamento não concede acesso docente. Ainda falta decidir como a seleção vira o ciclo da grade, como representar a carga manual ao relacioná-la à Estrutura Curricular e o que fazer com disciplina exclusiva do Bacharelado. As referências Psicólogo × Bacharelado e Psicólogo × Licenciatura estão definidas no §9.1.
- A estrutura curricular já existente alimenta o envio da grade? (Há **PROPOSTA** em `docs/banco/dominios/grade-horaria/README.md`; não aplicada.)
- Sala e turmas práticas: origem e obrigatoriedade? (Turma das teóricas, vagas das obrigatórias e docentes: ver acima; vagas das optativas: §§9.1 e 9.4.)

**FATO DO CÓDIGO.** A consulta demonstrativa do aluno e do servidor usa dados estáticos no front (`src/modules/grade-preview.js`, snapshot `src/modules/grade-2027-1-snapshot.js` para 2027/1; 2026/2 é cenário fictício). Não há leitura de D1 nem de planilha em produção nessa prévia (`docs/GRADE_HORARIA_PREVIA.md`).

### Conferência da pré-grade: origem e diferenças

**DECIDIDO (Caio), 08/12/2026.** Na preparação, antes de liberar aos departamentos, a tela da Graduação mostra **qual grade serviu de base** (identificar ano/semestre; se não houver grade anterior e a carga vier da Estrutura Curricular, indicar essa origem). Mostrar **quais disciplinas entraram, saíram ou mudaram de semestre ideal** em relação à base. A comparação é apoio à conferência de Caio: não cria trava adicional, não altera oferta automaticamente e não substitui a conferência já prevista. A regra de reaproveitamento do mesmo semestre consta também em [Implementação das teóricas](https://github.com/caiolunardi/GRADIP_Plataforma/pull/88).

**PROPOSTA (UX):** um resumo na abertura (`Origem: 2026/2 · [Ver diferenças]`), com a lista recolhida por padrão, código da disciplina e indicação de “semestre anterior → atual”. Onde não houver grade-base, não apresentar toda a lista como mudanças; mostrar a origem sem inventar uma comparação.

## 7. Contratos (operações do worker)

**EM ABERTO.** Nenhuma operação `GH.*` está implementada no Worker da `main` (**FATO DO CÓDIGO**, §10). Agente não cria operação, payload, e-mail ou código de erro até o Caio decidir.

Há uma **PROPOSTA (autor da arquitetura de banco, revisão de 13/11/2026)** em `docs/banco/dominios/grade-horaria/README.md` e `docs/banco/ddl/proposta/30_gh.sql`, com os nomes `GH.GRADE.CONSULTAR`, `GH.LINHAS.CONSULTAR`, `GH.LINHA.SALVAR`, `GH.ENVIO.PREVIA`, `GH.ENVIO.APLICAR`, `GH.ESCOPO.SALVAR` e `GH.AUDITORIA.CONSULTAR`. Essa lista **não está aplicada** em `migrations/` e **não entra no catálogo do Worker**. Não implementar esses nomes só porque existem no texto.

| Operação (`GH.*`) | Natureza (leitura/alteração) | Entradas | Saídas | Pré-condições | Erros | E-mails / notificações | Situação |
| --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | **EM ABERTO** |
| | | | | | | | **EM ABERTO** |
| | | | | | | | **EM ABERTO** |

## 8. Permissões e escopo por setor / departamento

### Já decidido pelo Caio (plataforma, não só este fluxo)

- **DECIDIDO (Caio), 06/12/2026 (America/Sao_Paulo):** só o administrador mestre cadastra pessoas (nome, nº USP, e-mail, telefones) e concede permissões por módulo no painel Pessoas. Ninguém além dele edita esse cadastro.
- **DECIDIDO (Caio), 06/12/2026 (America/Sao_Paulo):** o login vale para a conta Google USP ou para o Gmail alternativo já cadastrado (importação feita pelo administrador). Qualquer e-mail que não esteja no cadastro é recusado.

### Decidido para este fluxo

- **DECIDIDO (Caio), 06/12/2026 — escopo do docente.** O docente vê as disciplinas do departamento do seu vínculo, que o administrador atualiza todo ano, e as `470` (§9.7). A permissão de acesso à grade (versão docente) é concedida pelo administrador a cada pessoa. O docente edita só a ficha da turma em que se declarou ministrante (§9.7).
- **DECIDIDO (Caio), 06/12/2026 — papéis.** Só a secretaria encaminha a grade do departamento à Graduação e dá o aval. Quem se declara ministrante pode mexer na disciplina. Depois do envio, secretaria e docentes do departamento só consultam (§4).
- **EM ABERTO (técnico):** como o servidor aplica esse escopo (unidade do vínculo em `pes_vinculos.unidade_id`, regra do setor em `ace_portal_acessos`, ou os dois) e qual perfil corresponde a cada papel.
- **DECIDIDO (Caio), 06/12/2026 — autorização no servidor** (proposta da auditoria independente, aceita pelo Caio): a autorização das futuras operações `GH.*` confere no servidor a pessoa e o objeto, não só o nível do menu: ser ministrante declarado da turma para editar a ficha; ser da secretaria do departamento para encaminhar e dar aval; ser da Graduação para as ações dela. Não se concedem ao perfil `PORTAL_GERENCIADO` todas as operações do módulo de uma vez, como fazem as migrations de outros módulos (por exemplo, `0052` e `0056`).

### Fatos do código (não fecham a pergunta acima)

- `pes_vinculos.unidade_id` — departamento ou setor do vínculo; pode ser nulo (`migrations/0003_pes_cadastro_unico.sql`, linhas 111 e 122).
- `ace_atribuicoes.escopo_unidade_id` — setor que limita o acesso individual, distinto da unidade destinatária da atribuição (`migrations/0048_pes_gerenciador.sql`, linhas 36–37).
- `ace_portal_acessos` — configuração de seções e menus por pessoa **ou** por setor, um alvo por linha (`migrations/0049_ace_portal_real.sql`, linhas 23–32). A política atual (`worker/banco/portal-politica.mjs`, função `valor`, linha 6) lê primeiro a regra da pessoa e, se não houver, a do setor (vínculo `SERVIDOR`/`DOCENTE` vigente ou identidade com `unidade_id`).
- Contas de setor (identidade com `unidade_id` preenchido) têm o nível de menu limitado a consulta (1), não a edição (2) (`worker/banco/portal-politica.mjs`, `nivelMenuSql`, linha 7).
- Os menus da grade no portal já apontam para o módulo `gh` (`shared/portal-acessos.mjs`, linhas 6–7), mas **não há operação `GH.*` no Worker**. A guarda `guardaPortal` (`worker/banco/portal-politica.mjs`, linhas 9–13) não mapeia o módulo `gh` a menu nenhum: uma operação `GH.*` que fosse criada hoje, com o código atual, cairia na regra residual (somente mestre). Isso é o presente do código, não o desenho aprovado do fluxo.
- A tela de equipe, quando o gerenciador de pessoas está ativo, só abre rota de `gh` se o acesso tiver sido concedido; perfil `DOCENTE` só abre `fluxo-grade-docente` (`src/modules/pessoas.js`, linhas 12–18). URLs de servidor sem permissão caem em “Acesso não liberado” (`src/pages/render.js`, linhas 222–225).

### Cadastro de setores

- **FATO DO CÓDIGO.** Já existe a operação `INS.SETOR.SALVAR` (“Cadastra ou edita um setor/departamento para os vínculos das pessoas.”) em `migrations/0048_pes_gerenciador.sql`, linha 83. Isso não descreve a tela completa nem o fluxo da grade.
- **Em andamento, fora desta branch:** um cadastro de setores nas configurações do administrador está sendo construído em PR separado. Não duplicar esse trabalho aqui e não presumir que ele já esteja na `main`.

## 9. Regras de negócio e validações

### 9.1 Teóricas: preenchimento docente (DECIDIDO por Caio, 06/12/2026)

| Tipo | O docente informa | O sistema mostra ou calcula |
| --- | --- | --- |
| Obrigatória | Se vai ministrar a disciplina ou não. A informação identifica quem vai dar aula para o cadastro no Júpiter. | Dia, horário e vagas já fixados, sem edição pelo docente. |
| Optativa eletiva ou livre | Dia, horário inicial e vagas para cada público: alunos de Psicologia, alunos de fora, intercambistas e Programa 60+. | Horário de fim automático. No encontro semanal único, fim = início + horas correspondentes aos **créditos-aula**. Ex.: quatro créditos-aula, início às 08:00, fim às 12:00. |

A tabela acima vale para as teóricas. As práticas aparecem no recorte do §3, mas seguem regras próprias (§9.2); não solicitar dia ou hora nem aplicar o cálculo de fim a uma prática.

**Conflito (DECIDIDO).** Optativa livre ou eletiva não pode ocupar horário que se sobreponha ao de uma obrigatória **do mesmo semestre ideal**. Comparar pelo dia e pela interseção dos horários. Uma obrigatória de outro semestre ideal não invalida a optativa por esse critério; optativas eletivas e livres podem coincidir entre si. Ex.: uma optativa do 6º semestre não pode coincidir com uma obrigatória do 6º, mas a coincidência com uma obrigatória do 2º não aciona essa regra.

**Proveniência do cálculo.** A [planilha legada](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/docs/sistemas/planilha-grade-secretarias/README.md) usa a coluna **Créditos Aula**, não créditos totais nem a carga horária total do semestre. Ela também permite que um intervalo comece no exato fim do outro, sem sobreposição. O legado apaga campos de horários ao detectar conflito; isso não é decisão de interface para o portal novo.

**DECIDIDO (Caio) — referência curricular para grade e conflitos.** A grade usa **Formação de Psicólogo** como referência principal e contempla também **Licenciatura**. Quando a mesma disciplina é comum à Formação de Psicólogo e ao Bacharelado, mas tem semestres ideais divergentes, usar o semestre ideal da **Formação de Psicólogo** na grade e na validação de conflito; não somar um segundo bloqueio por causa do semestre do Bacharelado. As sugestões de horário seguem o mesmo recorte. **EM ABERTO:** tratamento de disciplina exclusiva do Bacharelado. (Cada teórica tem uma turma no ciclo, §6.)

**DECIDIDO (Caio), 06/12/2026 — conflito entre habilitações.** Só as obrigatórias da Formação de Psicólogo bloqueiam o horário de uma optativa, pelo semestre ideal do Psicólogo. Uma optativa (eletiva) do Psicólogo pode coincidir com uma obrigatória da Licenciatura, e uma disciplina que é só da Licenciatura não bloqueia optativa. Ex.: `4705291` é eletiva no Psicólogo e obrigatória na Licenciatura; na grade segue como eletiva, e o docente escolhe o horário.

**DECIDIDO (Caio) — horário em conflito não é gravado.** Ao informar o horário de uma optativa de qualquer tipo, a interface mostra imediatamente a obrigatória do mesmo semestre ideal que cruza o intervalo, identificando a disciplina e o departamento. O servidor rejeita salvar esse horário como horário da oferta. Enquanto não houver horário válido salvo, a digitação conflitante não vira oferta provisória e não substitui o último horário válido já registrado. Manter o valor digitado no formulário para correção segue a decisão anterior (§9.4); **não** significa gravá-lo como horário da turma.

**PROPOSTA (autor) — sugerir alternativas no aviso.** Oferecer “Ver horários que encaixam” junto ao conflito, reaproveitando a lógica do §9.8 e as preferências de dia/horário já informadas. Ao escolher uma alternativa, preservar vagas e os demais dados digitados e validar novamente. Ex.: se uma **obrigatória** do 6º semestre ocupa 08h–12h, uma **optativa** do 6º não pode ficar 10h–12h no mesmo dia. Se as duas forem **optativas**, a sobreposição por si só é permitida.

### 9.2 Práticas: regras confirmadas, fluxo separado

**DECIDIDO (Caio), 06/12/2026.** No Instituto de Psicologia, as práticas têm **dia e horário variáveis**. O docente informa somente o número de vagas. Se declarar **0 vagas**, não se abre turma para aquela disciplina. Não solicitar dia, hora de início, hora de fim ou confirmação separada de abertura. Ausência de preenchimento não é zero declarado.

**Operação atual informada pelo Caio.** A Graduação cadastra no Júpiter as turmas práticas que têm vagas, sem informar dia ou horário. No campo **Atividade didática**, indica **aulas práticas com horário variável** e define a carga horária que vai para o currículo do docente. Esse relato não autoriza o portal a lançar no Júpiter nem a calcular automaticamente a carga da atividade.

**FATO DA PLANILHA 2027/1 (estrutura confirmada pelo Caio):** há um bloco separado para as práticas nas abas de departamento e de Interdepartamentais, com colunas para docente ministrante e turma, e uma coluna de vagas para cada prática. Isso descreve a planilha, não define campos adicionais a preencher no portal.

**EM ABERTO:** definir como apresentar a prática, como organizar quando também há componente teórico e como passa por conferência, envio e consolidação. Não aplicar às práticas, por inferência, a divisão de vagas por público prevista para optativas teóricas.

### 9.3 Pontos ainda em aberto

- **DECIDIDO (Caio), 06/12/2026 — divisão em encontros.** O docente pode dividir sozinho a aula de uma optativa teórica em mais de um encontro semanal, sem passar pela secretaria; o encontro único continua o caminho comum. Ex.: quatro créditos-aula em 2 h na terça e 2 h na quinta. A soma das durações é igual às horas dos créditos-aula. O sistema verifica em cada encontro o conflito com as obrigatórias (§9.1), e cada encontro segue as regras de horário dos §§9.9 e 9.11. Nas obrigatórias, dia e horário continuam fixados pela Graduação. **EM ABERTO:** como a tela pede a duração de cada encontro.
- **Obrigatórias:** a Graduação informa e confere dias e horários; a secretaria resolve ausência de indicação de ministrante. Em aberto: correção de horário após a abertura, vínculo entre turmas antigas e novas, falta de histórico para uma obrigatória nova e identificação de turmas paralelas.
- **Escopo:** turma das teóricas decidida no §6 (uma por ciclo) e `470` sem ministrante no §9.10; falta definir como tratar docentes externos ao departamento. Para a ficha compartilhada, o direito de edição é de quem se declarou ministrante daquela turma (§9.7); só enxergar uma disciplina na lista não concede edição.
- **Validação:** aviso imediato sem apagar os dados e nova validação pelo servidor no envio à Graduação estão decididos (§9.4). Definir tratamento de rascunho e eventual envio separado do docente. Várias habilitações: decidido no §9.1. Esclarecer casos sem horário e conflitos de sala, docente ou entre obrigatórias.

### 9.4 Completude antes do envio à Graduação

**DECIDIDO (Caio), 06/12/2026.** O encaminhamento da grade conferida só acontece com **100% dos dados obrigatórios aplicáveis**. Uma oferta marcada para ocorrer não pode seguir sem ministrante identificado nem sem vagas informadas. Para a teórica obrigatória, isso não cria um campo de vagas para o docente: a vaga vem do que já está fixado (§9.1). Para a optativa teórica, os dados de horário e vagas seguem o §9.1. Não contar campo vazio como resposta ou como zero declarado; não exigir campos que não se aplicam ao tipo de disciplina.

**DECIDIDO (Caio), 06/12/2026 — optativa sem vagas e opção “conforme oferecimento anterior”.** Uma optativa teórica marcada para ser oferecida sem nenhuma vaga informada (todos os públicos vazios ou zero) fica pendente para a secretaria e impede o envio. Docente e secretaria têm a opção “Definir vagas conforme oferecimento anterior”. É só uma marcação: o sistema não busca nem preenche vagas. Com a opção marcada, a falta de vagas deixa de ser pendência do departamento e a grade pode ser enviada. Quando a grade chega, a Graduação vê como a disciplina foi oferecida antes, cadastra no Júpiter e registra as vagas na plataforma. A partir do ano seguinte, o sistema já tem as vagas do oferecimento anterior.

**DECIDIDO (Caio), 06/12/2026 — tela da opção de vagas** (proposta da auditoria independente, aceita pelo Caio): com a opção marcada, travar os campos de vagas; mostrar à Graduação a lista das disciplinas marcadas assim; ao registrar as vagas, retirar a marcação e guardar quem preencheu; liberar “turma aberta” (§2) só com as vagas preenchidas. A partir do ano seguinte, mostrar ao lado da opção as vagas do último oferecimento.

**DECIDIDO (Caio), 06/12/2026 — universo.** As disciplinas aplicáveis ao ciclo, inclusive `470`, são as da Estrutura Curricular do semestre, uma turma por teórica (§6).

**EM ABERTO:** quem registra a não oferta; se sala ou observações adicionais entram na lista; se haverá entrega docente separada e quem corrige cada pendência. A optativa ativa declarada não ofertada só está completa com justificativa (§9.6); não basta deixar a ficha em branco.

**DECIDIDO (Caio), 06/12/2026.** A interface avisa na hora, sem apagar o que a pessoa digitou. No envio à Graduação, o servidor revalida a completude e as regras de conflito confirmadas, e bloqueia o envio se houver pendência. A tela da secretaria mostra **o que falta por disciplina**, sem substituir a lista por um percentual: “Falta informar o ministrante”, “Faltam vagas para 60+” ou “Falta justificar a não oferta”.

**DECIDIDO (Caio) — pendências se resolvem no departamento.** Oferta incompleta, optativa ativa sem resposta e não oferta sem justificativa impedem o envio. A secretaria vê a pendência, articula a solução com a chefia e consulta o docente responsável; registra ou confere a correção na própria ficha e encaminha quando tudo estiver válido. Não repassar à Graduação a tarefa de buscar os dados que faltam, nem acrescentar um aval formal da chefia no sistema.

### 9.5 Grade visual para escolher horário durante o preenchimento

**DECIDIDO (Caio), 06/12/2026.**

- O docente tem acesso à **grade visual do ciclo em elaboração** para escolher o dia e o horário de uma optativa. Ao abrir a visualização, vê os **últimos horários já registrados** no ciclo. Alteração já salva por outro docente antes da abertura deve aparecer, mesmo antes da conferência departamental ou da decisão da Graduação. Não depender de uma cópia ou de um snapshot antigo.
- Uma optativa com horário informado passa a aparecer como **oferta provisória**: “pré-reservado” quer dizer que o horário fica visível para os demais. **Não** é exclusividade, trava de edição, reserva de sala ou aprovação. Optativas podem coincidir entre si; o cruzamento com obrigatória do mesmo semestre ideal (§9.1) e a faixa institucional reservada (§9.9) são bloqueios distintos. A grade ajuda a distribuir ofertas e a evitar concentração, por exemplo na quarta-feira, sem impor preferência por um dia.
- Práticas de horário variável não ocupam bloco no quadro semanal (§9.2). A consulta de planejamento do docente não decide o que ou quando publicar para alunos (§12).

**FATO DO CÓDIGO — Apps Script legado, v2.1 versionada.** [`Codigo.gs`, `obterGrade` e filtro de linhas](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/grade-horaria-visual/src/Codigo.gs#L121-L216): a consulta atual abre a planilha central das secretarias pelo `ID_INDEX` e lê seu conteúdo a cada carregamento, sem cache de conteúdo (a referência da planilha continua em cache por 10 min). Só entram linhas das seis abas previstas com oferta “SIM”, sem modalidade prática, semestre ideal de 1 a 10 e dia e horários válidos. [`GradeGrid.html`, carga do quadro](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/blob/01f944dd429880365e681a8cfb2c3746f5243930/sistemas/grade-horaria-visual/src/GradeGrid.html#L2016-L2048): a interface busca a grade ao carregar/trocar a grade consultada, e desenha cartões em colunas por dia e altura pela duração. Não confundir releitura ao abrir/recarregar com atualização contínua em outra aba já aberta. Como o leitor consulta a planilha central, **não lê as cópias departamentais**: um horário digitado em uma cópia não aparece antes de chegar à central. A documentação do legado não confirma que a v2.1 tenha sido implantada no `/exec`. Na plataforma, a prévia atual usa snapshot (§10.3), não dados de edição.

**PROPOSTA (autor), pendente de aceite.** Abrir o quadro junto ao formulário de optativa, já filtrado pelo semestre ideal da disciplina, com “Todos” para ver concentração geral. Mostrar separadamente “Obrigatória deste semestre: bloqueia”, “Optativa informada: pode coincidir” e “Sem aulas registradas neste recorte”, sem prometer disponibilidade de sala, docente ou turma. Incluir botão “Atualizar” e horário da última leitura; atualizar também o quadro de quem acabou de salvar. Se a leitura falhar, avisar que o quadro está desatualizado, sem apresentar ausência de dados como horários livres. Validar a regra de conflito no servidor quando confirmar o horário; a visualização sozinha não garante consistência.

**EM ABERTO:** quais dados de outras unidades e departamentos ficam visíveis e com qual nível de detalhe; em que momento persistir/exibir uma oferta provisória (por exemplo, ao salvar um dia e horário válidos mesmo que faltem vagas), ou removê-la; atualização com o quadro já aberto; apresentação dos filtros por semestre ideal/habilitação, respeitando a referência do §9.1 e comportamento de correções. Nada aqui cria um estado persistido chamado “pré-reservado” nem altera as permissões de edição.

### 9.6 Não oferta de optativas ativas no período

**DECIDIDO (Caio), 06/12/2026.**

- **Obrigatórias:** são sempre ofertadas quando fazem parte do período em elaboração. Não existe opção de marcar “Não será oferecida” nem campo de justificativa nesse fluxo. O docente dizer “Não vou ministrar” é somente uma resposta sobre sua participação, não o cancelamento da oferta.
- **Optativas eletivas e livres ativas:** ao marcar “Não será oferecida” no período, é obrigatório registrar o motivo. Justificativa em branco não resolve a pendência e impede o encaminhamento à Graduação. Nessa opção, não exigir horário, vagas ou ministrante relativos a uma turma que não vai abrir.
- A não oferta não aparece como bloco na grade visual, inclusive se já havia um horário provisório registrado. A disciplina e a justificativa continuam no fluxo de conferência para o período e seguem para a **Comissão de Graduação avaliar em reunião**. Isso não é a reunião de Conselho de Departamento, que permanece política interna (§4).

**EM ABERTO:** quem registra a justificativa quando houver mais de um docente, o que acontece se a decisão de não oferta for revertida, como a CG recebe e registra a avaliação (lista, exportação ou acesso próprio), prazos e consequências da avaliação. O tratamento das práticas continua separado (§9.2); não inferir de uma indicação de zero vagas para uma turma prática que a disciplina inteira não será ofertada.

### 9.7 Seleção docente e co-docência

**DECIDIDO (Caio).** Na entrada, o docente vê as disciplinas de seu departamento e as interdepartamentais `470` e marca apenas as que vai ministrar. A etapa seguinte filtra a lista pela participação indicada. Nas obrigatórias, a própria indicação já informa o ministrante: não entram na fila de preenchimento de horário e vagas, pois os dados são fixos. Para as optativas teóricas livres e eletivas que o docente marcou, aplicar dia, horário e vagas da oferta (§9.1). Práticas seguem caminho separado (§9.2).

**Importante:** não marcar uma disciplina significa não declará-la como participação pessoal nessa seleção. **Não** marca a disciplina como não ofertada, não altera a resposta de outro docente e não retira a disciplina da conferência da secretaria. A decisão de não ofertar uma optativa ativa continua explícita e exige justificativa (§9.6). A indicação de ministrante deve continuar recuperável na conferência.

**DECIDIDO (Caio) — co-docência.** Uma ficha compartilhada **por oferta/turma**, sem dono e sem botão “Assumir preenchimento”. Todos que marcarem que vão ministrar **aquela turma** podem editar os mesmos campos de oferta que se aplicam ao tipo de disciplina. Em uma optativa teórica, qualquer co-docente pode preencher ou ajustar dia, horário e vagas. As vagas são os totais da turma por público, não cotas separadas por professor: se o primeiro informou 20 vagas de Psicologia e o segundo acrescentar duas, a ficha fica com 22. A secretaria confere e corrige como de costume. Nas obrigatórias, cada docente registra sua participação e dia, horário e vagas continuam fixos. Turmas paralelas reais ficam em fichas distintas. Não exigir aprovação de um docente sobre o outro nem reunião do departamento como etapa do sistema.

**EM ABERTO:** como identificar a turma quando houver mais de uma; se um docente pode indicar colegas ou só a si; qual secretaria responde pelas `470`; como implementar o aviso de edições simultâneas e quais alterações ficam no histórico. Uma declaração de participação não decide a não oferta, nem muda os limites da autorização por turma.

**DECIDIDO (Caio) — proteção de edição simultânea:** se dois docentes mexerem no mesmo dado ao mesmo tempo, o sistema avisa antes de sobrescrever uma alteração mais recente, preservando o que a pessoa digitou. Isso não cria dono, fila de aprovação ou bloqueio enquanto alguém está com a ficha aberta. O mecanismo de detecção e a apresentação da revisão (por exemplo, valor atual ao lado da edição local) continuam **EM ABERTO**.

```mermaid
flowchart LR
    subgraph S["Seleção e fila pessoal"]
      A["Marca as disciplinas que vai ministrar"] --> B{"Tipo"}
      B -->|Obrigatória| C["Indicação registrada; sem formulário de horário e vagas"]
      B -->|Optativa teórica| D["Abre a ficha de oferta"]
      B -->|Prática| P["Segue fluxo próprio"]
    end
    subgraph T["Co-docência: edição compartilhada"]
      D --> E["Uma ficha por turma, sem dono"]
      E --> F["Quem marcou que vai ministrar pode editar horário e vagas da mesma optativa"]
      F --> H["Secretaria confere os dados da turma e seus ministrantes"]
    end
```

### 9.8 Sugestões de dia e horário para optativas teóricas

**DECIDIDO (Caio).** Oferecer uma ação opcional de sugestão em dois sentidos:

| O docente informa | O sistema sugere |
| --- | --- |
| Dia em que pode ir ao Instituto (ex.: quarta) | Horários que cabem naquele dia, ordenados com preferência pelos de menor sobreposição com outras optativas. |
| Hora a partir da qual pode começar (ex.: 16h) | Dias e horários com início nessa hora ou depois, dentro das faixas válidas do ciclo, com preferência pelos de menor sobreposição com outras optativas. |

Considerar **todo o intervalo da aula**, não apenas o início. Excluir os horários que cruzam obrigatória do mesmo semestre ideal (§9.1) ou a faixa institucional de segunda à tarde (§9.9). Sobreposição com outra optativa ajuda a ordenar, mas **não invalida** a opção. Ler os horários já registrados no ciclo, incluindo as ofertas provisórias nas condições do §9.5. Quem escolhe o horário é o docente; a sugestão não grava nem reserva por conta própria, não garante sala nem substitui a validação ao salvar/enviar.

**PROPOSTA (UX):** permitir combinar dia e hora mínima, exibir só algumas opções na primeira tela com o motivo (“sem optativas sobrepostas”, “cruza 1 optativa”) e avisar quando a carga inteira não cabe no recorte, sem mudar o filtro automaticamente. **EM ABERTO:** granularidade das opções de início dentro das janelas (§9.11), regras de desempate e quais optativas usar no cálculo, inclusive habilitações. A divisão em encontros foi aprovada (§9.3); se e como as sugestões propõem encontros divididos continua **EM ABERTO**.

### 9.9 Horário institucional reservado: segunda-feira à tarde

**DECIDIDO (Caio).** Toda segunda-feira, **das 13h30 às 18h**, fica reservada para reuniões institucionais (CG, Congregação e CTA). Docentes e secretarias não podem cadastrar ou alterar horários de modo que uma aula ocupe qualquer parte desse intervalo. Excluir a faixa da sugestão e bloquear também a tentativa de informar horário manualmente, com aviso imediato sem apagar a digitação e verificação no servidor. Ex.: segunda das 13h às 15h cruza a faixa e é inválida, mesmo começando antes das 13h30. Terminar exatamente às 13h30 não é cruzar a faixa; começar às 18h não é impedido **por esta regra**, mas depende dos demais horários permitidos.

**Exceção (DECIDIDO).** Somente o Serviço de Graduação cadastra aula nesse intervalo, mediante autorização especial da **Comissão de Graduação**. Não criar um botão de exceção para docentes ou secretarias; não tratar a existência de uma aula autorizada como liberação da faixa para outras ofertas. A exceção à faixa não dispensa as demais regras. **EM ABERTO:** como comprovar, registrar e auditar a autorização, como representar exceções históricas no carregamento e como a Graduação trata correções de exceções já cadastradas.

### 9.10 Conferência das interdepartamentais `470`

**FATO DA PLANILHA 2027/1.** Na aba Interdepartamentais, linhas 4–7 da tabela principal: quatro códigos `470` distintos. Três linhas têm modalidade teórica e oferta “SIM”, cada uma com código distinto; a quarta não tem modalidade nem oferta preenchidas. A amostra é compatível com uma linha/turma por disciplina teórica, não garante que sempre seja assim. O bloco de práticas é separado e fora desta conferência.

**DECIDIDO (Caio).** Atribuir a conferência da **mesma oferta/turma** aos departamentos dos docentes que se declararam ministrantes. Um docente do PST e um do PSC → uma ficha compartilhada, com PST e PSC conferindo. Três departamentos representados → três avais. Dois docentes do mesmo departamento contam como um aval departamental. A oferta só segue para consolidação quando **todos os departamentos envolvidos** deram aval. Consolidar uma vez, ainda que a ficha seja visível em várias filas. Não confundir co-docência (quem ministra/edita) com conferência (quem dá o aval).

**DECIDIDO (Caio).** Uma mudança de horário, vagas, ministrantes ou decisão de oferta exige aval sobre a versão nova. Isso não reabre a edição da secretaria após o envio: correções passam à Graduação (§4).

**DECIDIDO (Caio), 06/12/2026 — mudança por outro departamento depois de um envio.** Se um departamento já enviou e outro departamento envolvido muda a `470` depois, basta o aval do departamento que fez a mudança, sobre a versão nova. Não consultar de novo nem exigir novo aval do departamento que já tinha enviado; do contrário, essas disciplinas nunca chegariam à Graduação. Para o departamento que já enviou, a ficha continua só para leitura (§4).

**DECIDIDO (Caio), 06/12/2026 — `470` sem ministrante.** Vale para optativa e para obrigatória (ex.: `4701381`). Sem ministrante declarado, não há departamento a quem perguntar: a `470` não abre turma, não é pendência de nenhuma secretaria e aparece como pendência da Graduação. Na prática, a Graduação trata com o presidente da CG, que aciona os docentes fora da plataforma; não criar envio automático à CG. Se um ministrante se declarar, a ficha segue a conferência normal pelos departamentos representados. Se a `470` for declarada não ofertada, manter a justificativa quando aplicável.

**PROPOSTA de interface:** mostrar “PSC conferiu · falta PST” e identificar a versão conferida, sem expor as demais turmas de outro departamento.

**DECIDIDO (Caio) — encaminhamento independente.** Se faltar aval de outro departamento para uma `470`, a secretaria pode encaminhar as demais turmas válidas do seu departamento. Só a ficha compartilhada permanece pendente na consolidação até o aval do último departamento envolvido, com a regra de mudança por outro departamento acima; isso não libera uma oferta incompleta nem dispensa o aval do próprio departamento. A Graduação pode acompanhar e cobrar a secretaria pendente fora da plataforma; não criar notificações automáticas por inferência.

**EM ABERTO:** quem confere uma `470` declarada não ofertada; como identificar turmas paralelas e departamentos dos docentes com múltiplos vínculos ou de fora da unidade; como registrar os avais sobre versões e operacionalizar correções depois da entrega (§4).

O diagrama representa a conferência **decidida**, não estados persistidos ou contratos de operação já definidos.

```mermaid
flowchart LR
    A["Uma ficha 470 por turma"] --> B{"Há ministrantes declarados?"}
    B -->|Sim| C["Uma conferência por departamento representado"]
    C --> D{"Todos os departamentos envolvidos deram aval?"}
    D -->|Sim| E["Graduação consolida a ficha uma vez"]
    D -->|Não| F["Mostrar departamentos ainda pendentes"]
    C -.->|Outro departamento muda depois de um envio| H["Basta o aval de quem mudou, sobre a versão nova"]
    H --> D
    B -->|Não| G["Não abre turma; pendência da Graduação, tratada com a CG fora da plataforma"]
```

### 9.11 Janelas de aula

**DECIDIDO (Caio).** As aulas com dia e horário fixos acontecem **das 08h às 12h** ou **das 13h30 às 18h**, como no quadro visual. Cada aula precisa caber inteira em uma das janelas; não começar fora delas, ultrapassar o fim do turno ou atravessar o almoço de 12h a 13h30. Pode terminar exatamente às 12h ou às 18h. A regra vale para a carga da pré-grade, o preenchimento manual e as sugestões. A faixa de segunda à tarde é uma restrição a mais (§9.9): uma exceção autorizada pela CG não permite sair da janela regular.

**Exemplos:** 10h–12h e 16h–18h cabem na janela; 11h–13h e 16h–19h não cabem. Segunda 16h–18h continua reservada, salvo exceção formal. Práticas de horário variável não ganham horário fixo por esta regra (§9.2).

**PROPOSTA de interface:** oferecer inícios em meia hora no seletor, no mesmo ritmo da grade visual; isso não define sem confirmação eventual suporte a inícios fora dessa malha. Em qualquer granularidade, validar pelo início e fim reais da oferta.

## 10. Integração com o que já existe (FATO DO CÓDIGO)

Leitura da `main` em `4a566b511ac8517d7b2ee39e1e206ab2ab45a93c`. Nada do que segue está homologado como fluxo funcional da grade.

### 10.1 Menus e prévias no front, sem operação de backend `GH.*`

- Portal dos servidores, seção Planejamento: menu `grade` (“Grade horária”), módulo `gh`. Seção Grade colaborativa: `fluxo-grade` (secretaria de departamento), `fluxo-grade-docente` (visão docente), `fluxo-grade-revisao` (conferência e ratificação), `fluxo-grade-consolidacao` (consolidação) — todos módulo `gh` (`shared/portal-acessos.mjs`, linhas 6–7; `src/modules/catalog.js`, linhas 103–109 e 125–126).
- O Worker **não** declara módulo `gh`: `worker/banco/catalogo.mjs` importa `sis`, `ins`, `pes`, `ace`, `int`, `aud`, `doc`, `sol`, `trt`, `hab`, `ec`, `exc`, `trp` e `rc` (linhas 9–22). `MODULOS_DE_DOMINIO` é `[trt, hab, ec, exc, trp, rc]` (linha 25). Não existe `worker/banco/modulos/gh.mjs`.
- A pasta `migrations/` da `main` **não** contém a migration proposta `0030_gh_grade_horaria`. Não há tabelas `gh_*` criadas por migration aplicada.
- Com o gerenciador de pessoas ativo, o portal dos servidores só entrega a página se o acesso da equipe estiver confirmado e `podeAbrirEquipe` liberar a rota; caso contrário, mostra “Acesso não liberado” (`src/pages/render.js`, linhas 222–225). As quatro telas colaborativas e a grade visual, quando liberadas, ainda são prévia (`type` `timetable` / `grade-workflow`, linhas 242–243).

### 10.2 Perfis e registro do módulo `gh`

- O módulo `gh` está registrado em `sis_modulos` como “Grade horária”, camada `DOMINIO`, estado `PLANEJADO`, documentação `docs/banco/dominios/grade-horaria/README.md` (`migrations/0001_sis_registro.sql`, linha 94). O comentário da migration 0048 diz que módulos futuros podem receber configuração de perfil **sem** implementar o fluxo nem habilitar operações inexistentes (`migrations/0048_pes_gerenciador.sql`, antes dos `INSERT` de perfis).
- Perfis aplicados (`migrations/0048_pes_gerenciador.sql`, linhas 66–68):
  - `gh.DEPARTAMENTO` — “Secretaria de departamento. Grade na perspectiva do departamento, limitada ao setor atribuído.”
  - `gh.DOCENTE` — “Docente. Participação docente na grade, limitada ao setor atribuído.”
  - `gh.OPERADOR` — “Serviço de Graduação. Operação da grade no Serviço de Graduação.”
- A migration 0049 inclui `gh` no perfil `PORTAL_GERENCIADO` (`migrations/0049_ace_portal_real.sql`, linhas 94–96), mas, como não há linhas em `ace_operacoes` do módulo `gh` nas migrations aplicadas, esse `INSERT` de operações do perfil não cria contrato `GH.*`.

### 10.3 Consulta do aluno (“Grade Horária”)

- O cartão e o atalho `grade-aluno` estão na seção “Matrícula e disciplinas” e também no grupo “Consultas acadêmicas” (`src/modules/aluno-secoes.js`, linhas 3 e 10; `src/modules/catalog.js`, linhas 104 e 120).
- É consulta demonstrativa (`type: "timetable"`), com o aviso de que edição e publicação ficam para a fase funcional no item do servidor (`src/modules/catalog.js`, linha 103). Documentação: `docs/GRADE_HORARIA_PREVIA.md` e `docs/portal/ALUNO_POR_SECOES.md`.
- A organização visual das seções do aluno “não define autorização nem prazos” (`src/modules/aluno-secoes.js`, linha 1).

**Mapa de calor existente (prévia).** [`calcularMapaCalor` e a exibição](https://github.com/caiolunardi/GRADIP_Plataforma/blob/main/src/modules/grade-preview.js#L95-L135) contam as linhas filtradas que cruzam cada faixa de 1 h, das 08:00 às 18:00, e mostram a lista ao selecionar a célula. Incluem paleta azul relativa ao pico do filtro atual, selo de pico e barras de disciplinas por dia. A faixa pode incluir aulas em metades diferentes (08:00–08:30 e 08:30–09:00 contam duas no intervalo 08:00–09:00, mas não são simultâneas). Não usa dados de edição em tempo real nem mede conflito acadêmico.

### 10.4 Protótipo do fluxo colaborativo

- Quatro rotas no Portal dos Servidores, estado só em memória, dados fictícios, sem rede, sem banco, sem e-mail: documentado em `docs/FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md`. Implementação em `src/modules/grade-workflow-preview.js` e `src/design/grade-workflow-preview.css`. O documento pede, antes da fase funcional, definir quem ratifica, contratos de turmas práticas, validações, autenticação e autorização no backend.

### 10.5 Proposta de domínio (não aplicada)

- `docs/banco/dominios/grade-horaria/README.md` — estado **PROPOSTO** (rodada 1, revisado em 13/11/2026). Declara que o DDL nunca foi aplicado em banco nenhum.
- `docs/banco/ddl/proposta/30_gh.sql` — cabeçalho: “PROPOSTA DE DDL — NÃO EXECUTAR EM NENHUM BANCO.”
- `docs/banco/diagramas/grade-horaria.md` — diagrama gerado do DDL proposto; “Estado: PROPOSTO, não aplicado em nenhum banco.”

### 10.6 Menções em `docs/` e `Contexto/` (somente leitura)

Encontradas na busca na `main`. Não foram editadas. Não tratar rodada antiga como decisão vigente sem o Caio confirmar.

- `docs/GRADE_HORARIA_PREVIA.md` — prévia da consulta (V1.7–V1.9), limites e origem do snapshot 2027/1.
- `docs/FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md` — teaser do fluxo colaborativo; não é regra aprovada.
- `docs/NAVEGACAO_SERVIDORES_CATEGORIAS.md` — grupos visuais do menu, inclusive “Grade colaborativa (prévia)”.
- `docs/portal/ALUNO_POR_SECOES.md` — Grade na seção Matrícula e disciplinas e atalho na sidebar.
- `docs/banco/dominios/grade-horaria/README.md`, `docs/banco/ddl/proposta/30_gh.sql`, `docs/banco/diagramas/grade-horaria.md` — proposta de domínio, não implementada.
- `Contexto/rodadas/2026-11-12-008-grade-horaria-web-previa.md`, `2026-11-12-009-grade-calor-abas-semestres.md`, `2026-11-12-010-grade-snapshot-cards-modais.md`, `2026-11-12-011-teaser-fluxo-grade-departamental.md` — registros das prévias.
- `Contexto/ATUAL.md` e `Contexto/PENDENCIAS.md` mencionam as entregas visuais da grade (V1.7–V2.0) e pendências de homologação visual; não descrevem um fluxo funcional em produção. Em `PENDENCIAS.md` há ainda um item futuro de “sistema de chamados” depois de todos os formulários, “incluindo grade horária”.
- `Contexto/DECISOES.md`, na busca por “grade horária” / “grade-hor” / fluxo da secretaria, **não** devolveu menções nesta leitura da `main`.

## 11. Critérios de aceite e testes

**EM ABERTO.** O Caio lista o que precisa passar para a implementação ser aceita. Enquanto estiver vazio, agente não declara a implementação concluída.

Cenários de aceite propostos para as regras já decididas (não encerram o checklist):

- Uma teórica ofertada sem ministrante, ou sem alguma vaga obrigatória, não pode ser encaminhada à Graduação.
- O dado registrado pelo docente aparece na conferência sem redigitação; após conferir uma grade completa, a secretaria pode encaminhá-la sem marcar reunião do Conselho no sistema.
- Uma obrigatória com vagas fixas não exige que o docente digite essas vagas.
- Um docente abre a grade visual após outro registrar um horário de optativa: vê o novo bloco antes de qualquer aval da secretaria. Duas optativas sobrepostas continuam permitidas; sobreposição com obrigatória do mesmo semestre ideal continua inválida. Prática de horário variável não aparece no quadro semanal.

- Não oferta de optativa ativa sem justificativa impede envio; com justificativa, não exige horário, vagas ou ministrante. Se havia bloco provisório, ele não aparece após a não oferta registrada. O motivo permanece no fluxo de conferência para avaliação pela CG.
- A interface informa conflito sem limpar os valores, identifica a obrigatória e seu departamento, e o servidor rejeita o horário inválido ao salvar e revalida no encaminhamento. O horário tentado não ocupa a grade visual nem substitui um horário válido anterior. A secretaria vê a disciplina e o motivo de cada pendência. Uma resposta docente “Não vou ministrar” nunca converte uma obrigatória em não oferta.

- Antes de liberar 2027/2, a Graduação confere dias e horários cadastrados manualmente a partir de 2026/2. Em 2028/1, a preparação traz horários de 2027/1, não 2027/2. Nada é liberado automaticamente.
- Diante de disciplina sem ministrante, a secretaria consegue localizar e resolver a pendência do seu departamento. A Graduação recebe a entrega validada, separada por departamento.

- Ao marcar uma obrigatória, a indicação chega à secretaria sem abrir formulário de horário ou vagas. Não selecionar uma optativa na lista pessoal não é declaração de não oferta. Quatro co-docentes editam a mesma optativa sem assumir titularidade; o ajuste de 20 para 22 vagas altera um único total. A mesma disciplina em duas turmas tem edições independentes; quem só vê uma turma na lista não ganha edição.

- O filtro “quarta” só sugere horários de quarta que acomodam a aula inteira; “a partir das 16h” só sugere inícios às 16h ou depois. Obrigatória do mesmo semestre exclui candidato; sobreposição com optativa muda a preferência, sem tornar o horário inválido.
- Sugestão e cadastro manual rejeitam um horário que cruza segunda 13h30–18h, mesmo se começa antes da faixa; tentativa por docente ou secretaria também é rejeitada no servidor. O cadastro excepcional fica restrito à Graduação com autorização da CG.

- Em 2027/2, quando a grade abre, os horários fixos das obrigatórias aparecem e o ministrante fica em branco. O sistema não copia ministrantes de 2026/2.
- Para uma disciplina comum que é 6º na Formação de Psicólogo e 8º no Bacharelado, usar o 6º na grade e na validação, mantendo a Licenciatura no escopo conforme seu currículo.
- Depois da entrega, secretaria consulta mas não edita. Se precisar de alteração, solicita à Graduação; não há reabertura automática.

- A secretaria não consegue encaminhar enquanto uma oferta estiver incompleta ou uma optativa ativa não tiver resposta/justificativa. A correção é feita na ficha do departamento; a Graduação só recebe a entrega válida.

- A pré-grade de 2027/2 é cadastrada pela Graduação com referência em 2026/2. Um horário que cruza 12h–13h30 ou termina após 18h é recusado, sem oferta de sugestão inválida.
- Uma `470` pendente de aval do PSC fica fora da consolidação, mas não impede o PST de enviar suas demais turmas válidas. Prazo vencido bloqueia envio novo até a Graduação prorrogar, sem reabrir o que já foi enviado.

- A lista do ciclo traz todas as disciplinas da Estrutura Curricular daquele semestre, com a modalidade marcada pela Graduação antes da liberação; cada teórica tem uma turma; as obrigatórias abrem com 70 vagas definidas pela Graduação.
- Um docente divide uma optativa de quatro créditos-aula em 2 h na terça e 2 h na quinta, sem passar pela secretaria. Se um dos encontros cruza obrigatória do Psicólogo do mesmo semestre ideal, esse horário é recusado; uma divisão cuja soma não dá 4 h também é recusada.
- Uma optativa do Psicólogo que coincide com obrigatória só da Licenciatura é aceita sem aviso de bloqueio. `4705291` aparece como eletiva, com horário escolhido pelo docente.
- Uma `470`, optativa ou obrigatória, sem ministrante no fim do prazo não abre turma, não impede o envio de nenhum departamento e aparece na lista de pendências da Graduação. Nenhuma mensagem é enviada à CG pelo sistema.
- O PSC envia; depois, o PST muda o horário de uma `470` compartilhada e dá o aval ao enviar. A ficha segue para consolidação sem novo aval do PSC, e o PSC continua só consultando.
- Depois do envio do departamento, um docente desse departamento consegue consultar, mas não editar, a ficha.
- Uma optativa “será oferecida” sem nenhuma vaga impede o envio. Com “Definir vagas conforme oferecimento anterior” marcada, o envio passa e a disciplina aparece para a Graduação registrar as vagas.

Outros tópicos propostos (não são critérios ainda):

- [ ] Autorização no servidor por operação, perfil e escopo (não só menu visível)
- [ ] Estados e transições do §4
- [ ] Validações do §9 que forem DECIDIDAS
- [ ] E-mails e notificações do §7
- [ ] Consulta do aluno (o que pode ver, e quando)
- [ ] Testes locais em D1 com dados fictícios; o que não fazer (remoto, produção, legado)
- [ ] Roteiro de auditoria visual e funcional do Caio
  -

## 12. Perguntas em aberto

Além das lacunas das seções anteriores, estas perguntas já aparecem na documentação existente ou neste pedido de guia. O Caio responde aqui (ou na seção 13, com data).

1. O escopo será a unidade do vínculo, a regra do setor, ou os dois? (§8) — Regra de negócio respondida em 06/12/2026 (departamento do vínculo docente, atualizado todo ano, e permissão por pessoa); a forma técnica continua em aberto.
2. A secretaria confere e encaminha; deliberação em Conselho é política interna. O encaminhamento basta para registrar o aval no sistema ou será necessário algum registro adicional?
3. A grade em edição é distinta da grade publicada / visível ao aluno? Quando a consulta pública passa a mostrar o que foi gravado? (DP-29 na proposta de domínio; também em `docs/GRADE_HORARIA_PREVIA.md`)
4. Qual o contrato de turmas práticas, colaboradores, docente responsável, vagas e sala?
5. Nas `470`, formalizar a identificação de turmas paralelas. A `470` sem ministrante e a mudança por outro departamento depois de um envio foram respondidas em 06/12/2026 (§9.10). Aguardar aval de outro departamento não impede encaminhar as demais turmas válidas (§9.10).
6. Envio fecha a edição departamental; correções passam à Graduação. Como a secretaria solicita ajuste, como fica o registro e quais avais são exigidos quando a versão validada mudar? (Para a `470` mudada por outro departamento, respondido no §9.10.)
7. Chefia ajuda a secretaria a resolver pendências antes do envio; nenhum perfil de acesso ou aprovação formal da chefia foi definido.
8. Quais e-mails o sistema envia, para quem, e em que idioma?
9. A CG avalia depois da consolidação, idealmente antes do lançamento manual. Como levar grade e justificativas à reunião e registrar o resultado? Haverá trava de aprovação ou só controle operacional?
10. Outras:
    -

## 13. Registro de decisões

| Data | Decisão | Fonte (mensagem / trecho) | Situação |
| --- | --- | --- | --- |
| 06/12/2026 (America/Sao_Paulo) | Este arquivo passa a ser o guia que o Caio alimenta, e que qualquer agente de código segue, para implementar a grade horária. | Pedido do Caio para criar o guia de fluxo e contratos. | **DECIDIDO (Caio)** — refere-se ao processo de documentação, não ao fluxo acadêmico em si. |
| 06/12/2026 (America/Sao_Paulo) | Só o administrador mestre cadastra pessoas e concede permissões; e-mail fora do cadastro é recusado. | Confirmação do Caio sobre o modelo de acesso da plataforma. | **DECIDIDO (Caio)** — vale para a plataforma; o recorte fino do fluxo da grade ainda é **EM ABERTO** (§3 e §8). |
| 06/12/2026 (America/Sao_Paulo) | Docentes veem o próprio departamento e as disciplinas interdepartamentais `470`, teóricas e práticas. Nas obrigatórias, indicam apenas se ministrarão; dia, horário e vagas são fixos. | Mensagem de Caio sobre a primeira etapa docente. | **DECIDIDO (Caio)**, §§3–4 e 9. |
| 06/12/2026 (America/Sao_Paulo) | Docentes informam dia, início e vagas por público nas optativas eletivas e livres. Fim automático pelas horas de aula; não pode haver sobreposição com obrigatória do mesmo semestre ideal. Optativas podem coincidir entre si. | Mensagem de Caio, cotejada com a fórmula de créditos-aula do legado. | **DECIDIDO (Caio)**, §9. Divisão em encontros fica como **PROPOSTA**. |
| 06/12/2026 (America/Sao_Paulo) | Nas práticas, o docente informa somente vagas. Zero não abre turma; dia e horário são sempre variáveis. A Graduação usa a atividade didática de prática com horário variável no Júpiter e informa a carga do docente. Teóricas são o primeiro recorte; o fluxo das práticas será detalhado à parte. | Esclarecimento de Caio sobre práticas e o cadastro atual no Júpiter. | **DECIDIDO (Caio)**, §§1, 4 e 9.2. |
| 06/12/2026 (America/Sao_Paulo) | Docente preenche direto na plataforma; secretaria confere os mesmos dados e encaminha à Graduação, que dá a decisão final. Conselho é política interna, não uma etapa obrigatória da plataforma. | Relato de Caio sobre a cópia departamental e o fim da dupla digitação. | **DECIDIDO (Caio)**, §§3–4. |
| 06/12/2026 (America/Sao_Paulo) | A secretaria não consegue encaminhar a grade enquanto houver informações obrigatórias faltando; nenhuma oferta chega à Graduação sem vagas informadas ou ministrante. | Pedido de trava de 100% e exemplos reais de pendências no cadastro no Júpiter. | **DECIDIDO (Caio)**, §§4 e 9.4. |
| 06/12/2026 (America/Sao_Paulo) | Docente consulta a grade visual ao escolher o horário de uma optativa. O quadro reflete, na abertura, os últimos horários registrados, inclusive ofertas provisórias. Horário visível não é horário exclusivo. | Pedido de Caio para recuperar a grade visual do Apps Script no fluxo docente, com o exemplo da concentração de aulas na quarta. | **DECIDIDO (Caio)**, §§4 e 9.5; detalhes técnicos e wireframe permanecem em proposta. |
| 06/12/2026 (America/Sao_Paulo) | Aviso imediato no site sem limpar a digitação; revalidação no servidor e pendências específicas por disciplina para a secretaria, não percentual. | Caio concordou com as duas validações e pediu a lista do que falta preencher. | **DECIDIDO (Caio)**, §§4 e 9.4. |
| 06/12/2026 (America/Sao_Paulo) | Optativa eletiva ou livre ativa não ofertada exige justificativa para a CG e fica fora da grade visual. Obrigatória sempre é ofertada; o docente não cancela a oferta ao dizer que não vai ministrar. | Regra de Caio para não oferta e avaliação da justificativa em reunião da Comissão de Graduação. | **DECIDIDO (Caio)**, §§3–4 e 9.6. |
| 06/12/2026 (America/Sao_Paulo) | Graduação confere e libera com prazo. Horários de 2027/2 entram manualmente com base em 2026/2 no Júpiter; com histórico, usar o mesmo semestre do ano anterior, sempre com conferência antes da liberação. | Caio descreveu a estreia e deu o exemplo 2028/1 ← 2027/1. | **DECIDIDO (Caio)**, §§4–6. |
| 06/12/2026 (America/Sao_Paulo) | Secretarias corrigem, resolvem ausência de ministrante e enviam dentro do prazo. Graduação recebe as entregas validadas, consolida e lança manualmente no Júpiter. | Resposta de Caio sobre ministrante, correções, prazo e recebimento. | **DECIDIDO (Caio)**; ordem desejada e detalhes da CG no §4. |
| 06/12/2026 (America/Sao_Paulo) | Docente marca as disciplinas que vai ministrar e passa para uma lista filtrada. Obrigatórias ficam sem ação adicional de horário/vagas; seguem para preenchimento detalhado apenas as optativas teóricas aplicáveis, com práticas separadas. | Caio aprovou a triagem inicial e pediu sugestão para turmas com vários docentes. | **DECIDIDO (Caio)** para a triagem, §9.7. A proposta levantada na ocasião foi substituída pela decisão de edição compartilhada abaixo. |
| 06/12/2026 (America/Sao_Paulo) | Uma ficha por turma, sem dono. Todos que marcarem que ministram aquela turma podem editar os campos compartilhados da optativa. Obrigatórias continuam com horários e vagas fixos. | Caio descartou “Assumir preenchimento” e pediu edição pelos co-docentes, inclusive ajuste do total de vagas. | **DECIDIDO (Caio)**, §9.7. |
| 06/12/2026 (America/Sao_Paulo) | Avisar quando editar o mesmo dado simultaneamente para não sobrescrever uma alteração recente sem aviso, preservando o que foi digitado e sem travar a ficha. | Caio concordou com a proteção sugerida para a ficha de co-docência. | **DECIDIDO (Caio)**, §9.7. |
| 06/12/2026 (America/Sao_Paulo) | Sugestões para optativas a partir do dia disponível ou do horário mínimo; considerar a duração inteira, excluir choque com obrigatórias do mesmo semestre e preferir menos sobreposição com optativas. | Caio deu os exemplos “só vou de quarta” e “só posso a partir das 16h”. | **DECIDIDO (Caio)**, §9.8. |
| 06/12/2026 (America/Sao_Paulo) | Segunda-feira, 13h30–18h, bloqueada para horários de aulas, salvo cadastro pela Graduação mediante autorização especial da CG. | Caio explicou a reserva para CG, Congregação e CTA. | **DECIDIDO (Caio)**, §9.9. |
| 06/12/2026 (America/Sao_Paulo) | Primeiro ciclo abre com dias e horários das obrigatórias cadastrados pela Graduação e ministrantes em branco. Grade considera Formação de Psicólogo e Licenciatura, com preferência da primeira quando a mesma disciplina diverge do Bacharelado. | Caio respondeu sobre a carga inicial de 2027/2 e a referência curricular. | **DECIDIDO (Caio)**, §§4, 6 e 9.1. |
| 06/12/2026 (America/Sao_Paulo) | Depois de enviar, a entrega fica só para leitura; a secretaria solicita correções à Graduação, em vez de reabrir a própria edição. | Caio confirmou leitura após o envio e atribuiu correções ao Serviço de Graduação. | **DECIDIDO (Caio)**, §4. |
| 06/12/2026 (America/Sao_Paulo) | `470`: uma ficha por turma, um aval por departamento representado, consolidação só após todos os avais da mesma versão. Mudança relevante exige novo aval; oferta sem ministrante ou não ofertada aparece como pendência da Graduação. | Caio aprovou o desenho discutido para as interdepartamentais. | **DECIDIDO (Caio)**, §9.10; detalhes de sincronização e atribuição ainda em aberto. |
| 06/12/2026 (America/Sao_Paulo) | Incompletude, optativa ativa sem resposta e não oferta sem justificativa bloqueiam o envio. A secretaria resolve com a chefia e o docente antes de encaminhar. | Caio explicou que a Graduação não deve correr atrás dos dados faltantes. | **DECIDIDO (Caio)**, §§3–4 e 9.4. |
| 06/12/2026 (America/Sao_Paulo) | Horário com conflito de optativa × obrigatória do mesmo semestre não é salvo; o aviso identifica a obrigatória e o departamento. | Caio pediu bloqueio já ao gravar e sugeriu oferecer alternativas. Mantida a decisão anterior de não apagar a digitação; alternativas no aviso como **PROPOSTA**. | **DECIDIDO (Caio)** para o bloqueio e aviso, §9.1. |
| 06/12/2026 (America/Sao_Paulo) | Graduação cadastra manualmente a pré-grade de 2027/2 a partir da referência de 2026/2 no Júpiter. Aulas fixas cabem integralmente em 08h–12h ou 13h30–18h. | Caio fechou a carga inicial e as janelas de aula. | **DECIDIDO (Caio)**, §§6 e 9.11. |
| 06/12/2026 (America/Sao_Paulo) | Aval externo pendente segura só a ficha da `470`; Graduação pode prorrogar o prazo de envio. | Caio confirmou envio independente das demais turmas e possibilidade de prorrogação. | **DECIDIDO (Caio)**, §§5 e 9.10. |
| 06/12/2026 (America/Sao_Paulo) | Entram na grade todas as disciplinas da Estrutura Curricular do semestre (ímpar/par). A Graduação marca teórica ou prática e põe dia e horário das obrigatórias antes de liberar. | Resposta do Caio à auditoria independente do guia. Registro feito pelo Claude com autorização expressa dele (06/12/2026, 23h05). | **DECIDIDO (Caio)**, §§6 e 9.4. |
| 06/12/2026 (America/Sao_Paulo) | Vagas das obrigatórias: 70, definidas pela Graduação; ajustes posteriores direto no Júpiter. Docentes já cadastrados em Pessoas; o administrador os vincula ao departamento todo ano e concede a permissão da grade. | Idem. | **DECIDIDO (Caio)**, §§3, 6 e 8. Vagas dos demais públicos nas obrigatórias continuam **EM ABERTO**. |
| 06/12/2026 (America/Sao_Paulo) | Caixa “turma aberta” por turma para marcar o lançamento no Júpiter. Práticas só depois de fechar as teóricas. | Idem. | **DECIDIDO (Caio)**, §§1–2. |
| 06/12/2026 (America/Sao_Paulo) | Cada teórica tem uma turma. O docente pode dividir sozinho a aula em encontros, com soma igual aos créditos-aula e verificação de conflito em cada encontro. | Idem; exemplo de 4 créditos em 2 h na terça e 2 h na quinta. | **DECIDIDO (Caio)**, §§6 e 9.3. Substitui a **PROPOSTA** de divisão em encontros. Turmas paralelas continuam **EM ABERTO**. |
| 06/12/2026 (America/Sao_Paulo) | Só as obrigatórias da Formação de Psicólogo bloqueiam; eletiva do Psicólogo pode coincidir com obrigatória da Licenciatura. | Idem. | **DECIDIDO (Caio)**, §9.1. |
| 06/12/2026 (America/Sao_Paulo) | Só a secretaria encaminha e dá o aval; quem se declara ministrante edita a disciplina; depois do envio, docentes também só consultam. | Idem. | **DECIDIDO (Caio)**, §§3, 4 e 8. |
| 06/12/2026 (America/Sao_Paulo) | `470` sem ministrante, optativa ou obrigatória, não abre turma e vira pendência da Graduação, tratada com o presidente da CG fora da plataforma. Se outro departamento muda uma `470` depois de um envio, basta o aval do departamento atual. | Idem. | **DECIDIDO (Caio)**, §9.10. Substitui a exigência de novo aval de todos sobre a mesma versão. |
| 06/12/2026 (America/Sao_Paulo) | Optativa ofertada sem vagas fica pendente e impede o envio, salvo a marcação “Definir vagas conforme oferecimento anterior”, que a Graduação resolve ao receber a grade. | Idem; esclarecido pelo Caio às 21h31. | **DECIDIDO (Caio)**, §9.4. |
| 06/12/2026 (America/Sao_Paulo) | Aceitas as duas propostas da auditoria: autorização das operações `GH.*` conferida no servidor pela pessoa e pelo objeto (turma, departamento), sem conceder ao `PORTAL_GERENCIADO` todas as operações do módulo; e a tela da opção de vagas (campos travados, lista da Graduação, quem preencheu, “turma aberta” só com vagas). | Caio deu por fechadas as regras de negócio e os contratos da grade das teóricas (06/12/2026, 23h13), depois de ver as duas propostas no PR. | **DECIDIDO (Caio)**, §§8 e 9.4. |
| 08/12/2026 (America/Sao_Paulo) | A Graduação vê a origem da pré-grade e as disciplinas novas, retiradas ou com mudança de semestre ideal antes de liberar, sem criar trava extra. | Caio confirmou a proposta de mostrar a grade-base e o que mudou. | **DECIDIDO (Caio)**, §6; apresentação detalhada em proposta. |
| | | | |

Quando o Caio decidir um item dos §§1–9 ou 11–12, acrescentar uma linha aqui, com a data (America/Sao_Paulo) e o marcador **DECIDIDO (Caio)**, e atualizar o item na seção correspondente.


## 14. Esboços de tela para discussão

**PROPOSTA (UX), não autorizada para implementação.** Estes wireframes propõem a posição e a prioridade dos componentes, não novos estados, campos, permissões ou transições. Textos e ações são ilustrativos. Revisar conforme as próximas decisões dos §§3–9; a estrutura da planilha 2027/1 já foi confirmada pelo Caio. A ordem geral usada como referência é: docente preenche → departamento confere → GRADIP decide.

### 14.1 Docente: um caminho curto por tipo de disciplina

```text
GRADE HORÁRIA · [período letivo]
[Meu departamento] [Interdepartamentais · 470]
[Disciplinas teóricas e práticas do grupo]

TEÓRICA OBRIGATÓRIA                  TEÓRICA ELETIVA OU LIVRE
┌───────────────────────────────┐     ┌───────────────────────────────┐
│ [Código · disciplina · turma]│     │ [Código · disciplina · turma]│
│                               │     │ Será oferecida? [Sim] [Não] │
│ Dia, horário e vagas fixos   │     │ [Dia] [Início] [Fim calculado]│
│ Vou ministrar?   [Sim] [Não]  │     │ Vagas: [Psicologia] [De fora]│
│                               │     │   [Intercambistas] [60+]     │
│            [Ação principal]   │     │ [Ver grade visual] [Aviso]   │
└───────────────────────────────┘     │            [Ação principal]  │
                                      └───────────────────────────────┘
```

- Os dois cartões exemplificam tipos diferentes, não duas colunas obrigatórias. No celular, organizar tudo em coluna. Deixar os dados fixos na própria ficha, sem parecerem editáveis.
- **DECIDIDO:** avisar na hora e manter os dados digitados. **PROPOSTA de texto:** identificar no aviso a obrigatória, o semestre e o horário que gerou o conflito.
- Optativa ativa marcada “Não”: no lugar de horário, vagas e ministrante, mostrar `[Justificativa obrigatória: por que não será oferecida?]`. A posição e o texto são ilustrativos; a exigência consta no §9.6.
- Não mostrar campos extras de divisão de encontros no caminho comum. A divisão foi aprovada (§9.3): revelar o segundo encontro só depois de acionada.
- O cartão de prática fica fora deste wireframe de teóricas. Esboço mínimo para discutir o fluxo separado: `[Disciplina] · Prática (horário variável) · [Número de vagas]`. Sem campos de dia/hora; se o docente informar zero, a prática não abre turma (§9.2).

### 14.2 Departamento: conferir sem copiar e colar

```text
GRADE HORÁRIA · [período] · [departamento]
[Busca] [Ver somente pendências]
[PSA0001: falta ministrante]
[PST0002: faltam vagas para 60+]
[PSE0003: falta justificativa de não oferta]

┌─ Turmas ─────────────────┬─ Turma em conferência ─────┐
│ [Disciplina / situação]  │ [Dados que o docente enviou]│
│ [Disciplina / situação]  │ [Diferenças ou pendências]  │
│ [Disciplina / situação]  │ [Ações permitidas na turma] │
└──────────────────────────┴────────────────────────────┘
[Encaminhar à Graduação]
[Enquanto houver dados obrigatórios faltando: envio bloqueado]
```

- O resumo e o filtro de pendências ficam no topo; a ação do departamento, no rodapé. A lista de pendências deve indicar onde olhar, não exigir que a secretaria inspecione cada registro. Em tela estreita, abrir o detalhe a partir da lista e conservar os filtros ao voltar.
- O botão ilustra o encaminhamento já decidido; texto e posição são **PROPOSTA**. Corrigir dentro do prazo está decidido; devolver ao docente e registrar aval separado continuam **EM ABERTO**. Não acrescentar uma confirmação obrigatória de Conselho.

### 14.3 GRADIP: comparar departamentos antes da decisão final

```text
GRADE HORÁRIA · Consolidação · [período]
[Andamento por departamento] [Filtro]
[Lista consolidada] [Visão semanal] [Justificativas para a CG · proposta]

┌─ Ofertas / pontos de atenção ─┬─ Detalhe ───────────────┐
│ [Disciplina · turma · setor]  │ [Versão e origem]      │
│ [Outra oferta relacionada]    │ [Dados para conferência]│
└────────────────────────────────┴────────────────────────┘
[Ações de decisão definidas no contrato]
```

- Exibir o panorama geral antes do detalhe. Usar a visão semanal como apoio à conferência; não rotular sobreposições como conflito sem a regra correspondente.
- Não tratar conferência da turma, decisão final, lançamento no Júpiter e publicação para alunos como sinônimos. A relação entre esses atos ainda depende dos §§2, 4 e 12.

### 14.4 Grade visual junto da escolha de horário (PROPOSTA)

```text
[Optativa em edição · código / nome]
┌─ Escolher horário ────┬─ Grade visual do ciclo em elaboração ───┐
│ Dia      [    ▾]      │ [Meu semestre ideal] [Todos]            │
│ Início   [    ▾]      │ Vista às 14:32                   [Atualizar]
│ Fim      [automático] │ Hora     Seg   Ter   Qua   Qui   Sex   │
│ [Aviso contextual]    │ 08–10    [O]    ·    [P]    ·     ·    │
│ [Campos de vagas…]    │ 10–12     ·     ·   [P][P]  ·     ·    │
└───────────────────────┴─────────────────────────────────────────┘
O = obrigatória deste semestre  ·  P = optativa informada
· = sem aulas registradas neste recorte
```

- No computador, quadro ao lado da escolha. No celular, comando “Ver grade visual” junto aos campos de dia/horário, sem perder o preenchimento ao voltar. Legendas em texto, não só cor, e cartões simultâneos legíveis.
- O desenho não implica clique para reservar, atualização automática contínua ou publicação de rascunhos. A grade é uma ajuda à escolha, não a lista definitiva de todos os horários utilizáveis.

### 14.5 Propostas de UX para o piloto

| Tela | O que aparece primeiro | Interação para poupar trabalho |
| --- | --- | --- |
| Docente, inclusive no celular | **O que falta fazer**, com as disciplinas atribuídas em destaque se esse contrato for aprovado. No mesmo lugar, acesso ao departamento e às `470`. | Obrigatória: nome, horário fixo e “Vou ministrar” / “Não vou ministrar”. Optativa: “Vai oferecer?” mostra apenas dia/horário e vagas **ou** a justificativa. “Ver grade visual” junto ao horário, preservando o formulário ao voltar. |
| Secretaria | **O que falta para enviar**, com disciplina, pendência e prazo visível. Manter acesso à grade completa. | Clicar em “Falta ministrante” ou “Falta justificativa” abre a ficha no ponto certo para corrigir; não exigir inspeção linha por linha. |
| Graduação | Na abertura: período, origem dos horários e prazo. Na consolidação: departamentos que entregaram e pendências. | Destacar horários novos, divergentes ou sem referência na revisão antes de liberar. Na saída, duas visões propostas: grade conferida para o lançamento manual e justificativas para a reunião da CG. |

**Proposta de rascunho:** guardar o progresso e mostrar “Salvando…”, “Salvo” ou “Não foi possível salvar”. Preservar a digitação se houver falha e oferecer nova tentativa. Isso não define quando o horário provisório fica visível aos colegas (§9.5).

**Teste de usabilidade proposto:** observar docentes e secretaria de um departamento, com dados fictícios e sem tutorial. Pedir a um docente que confirme uma obrigatória, escolha o horário e as vagas de uma optativa e justifique uma não oferta. Pedir à secretaria que localize um ministrante ausente, corrija e encaminhe. Testar em celular e computador e corrigir onde alguém precisou de ajuda antes de expandir o piloto.

### 14.6 Seleção inicial e ficha de co-docência

Formato **PROPOSTO** para as decisões de triagem e edição compartilhada:

```text
ETAPA 1 · O que você vai ministrar?
[Meu departamento] [Interdepartamentais 470] [Buscar disciplina]
[✓] Obrigatória A · Turma 01 · qua 08–12
[✓] Optativa B    · Turma 01
[ ] Optativa C    · Turma 01
[Continuar]

ETAPA 2 · O que ainda precisa preencher?
Obrigatórias: 1 participação registrada [Rever seleção]
Optativa B · Turma 01
  Ministrantes: [Você], [Docente B], [Docente C]
  Ficha compartilhada pelos ministrantes da turma
  [Dia] [Início] [Fim automático] [Vagas totais por público…]
```

Manter “Rever seleção” disponível para voltar à lista completa; não obrigar o docente a marcar “Não” para cada disciplina que não vai ministrar. Exibir os mesmos dados para todos os co-docentes; não pedir que cada professor envie separadamente nem esconder campos atrás de um botão para assumir. Nome, ações e posicionamento são ilustrativos.

### 14.7 Mapa de concentração e melhorias da grade

**PROPOSTA — mapa de calor enxuto.** Continuar como modo separado, ao lado de Semana/Agenda, com o mesmo recorte de semestre ideal e opção “Todos”; não ocupar espaço no formulário de optativa por padrão. Ordenar o conteúdo: filtro na primeira linha, matriz semanal no centro, uma legenda curta. Remover o selo de pico e as barras laterais da visão padrão. Detalhes só ao abrir uma célula, abaixo da matriz ou em painel no celular. Exibir o número além da cor; zero significa “nenhuma turma registrada neste recorte”, não “horário garantidamente disponível”.

```text
GRADE · [Semana] [Agenda] [Mapa de calor]
Semestre ideal: [6º ▾]
            Seg   Ter   Qua   Qui   Sex
08:00–08:30  1     ·     3     1     ·
08:30–09:00  2     1     3     1     ·
09:00–09:30  ·     1     4     ·     1
 · = nenhuma turma neste recorte   |   Azul mais forte = mais turmas
 [Ao tocar em Qua 09:00–09:30, lista das 4 turmas]
```

**Proposta de contagem:** blocos de 30 min alinhados à grade e faixas de cor fixas com legenda (por exemplo, 1 / 2–3 / 4+), para que a mesma contagem não troque de cor ao mudar de filtro. Usar a grade do ciclo e contar cada turma com aula naquele intervalo, incluindo ofertas provisórias conforme §9.5; não contar um bloco por ministrante, práticas sem horário ou ofertas retiradas. Rotular “turmas no intervalo”, não “simultâneas”, se os inícios e fins puderem cair dentro do bloco. Não usar o mapa para acusar conflito ou inferir disponibilidade de sala.

**Sugestões de horário (funcionalidade decidida; desenho proposto):**

```text
[Ver horários que encaixam]
Dia disponível  [Qualquer dia ▾]  Ex.: quarta
Posso começar a partir de [__:__]  Ex.: 16:00
[Mostrar opções]
  Qua 08:00–11:00 · sem optativa sobreposta      [Escolher]
  Qua 09:00–12:00 · cruza 1 optativa              [Escolher]
```

O exemplo de resultados representa o filtro só por quarta, sem hora mínima preenchida. Se o intervalo reservado aparecer no quadro semanal ou mapa, distinguir visualmente **“Reservado para reuniões”** de **“sem aulas registradas”**. Se houver aula autorizada, ela aparece conforme as regras normais de visibilidade sem tornar a faixa disponível para edição docente.

**PROPOSTA — ver mudanças desde a última conferência.** Após correção pela Graduação, oferecer à secretaria e à Graduação uma visão “O que mudou?” com o essencial, por exemplo “quarta 08h → quinta 10h” ou “20 → 22 vagas”. Mostrar alterações sob demanda, não pôr histórico no meio da ficha. Depende dos contratos de revisão e do histórico (§§4, 9.7, 12).

### 14.8 Recorte recomendado para o piloto de teóricas (PROPOSTA)

- **Implementável com dados fictícios a partir das decisões registradas:** abertura pela Graduação, seleção docente, confirmação de obrigatória, ficha compartilhada de optativa, declaração de não oferta, validações de horário, quadro visual, conferência departamental, aval das `470` e entrega somente para leitura, com correção pela Graduação. A funcionalidade opcional de sugestões (§9.8) pode vir após a validação do calendário de horários.
- **Fechar ao detalhar os contratos para uso real:** permissões da turma no cadastro de pessoas (dois vínculos, turmas paralelas); formato da autorização da CG para segunda à tarde; registro e alcance de prorrogação; granularidade do seletor de horário. A carga inicial, os turnos, o efeito de aval externo pendente, a turma única das teóricas, a divisão em encontros e a `470` sem ministrante já estão decididos (§§5–6, 9.3 e 9.10–9.11); o modelo de dados aceita mais de um encontro por turma desde o início.
- **Não condicionar o piloto** ao refinamento do mapa de calor, histórico visual, módulo de aprovação da CG ou ao fluxo completo das práticas. Não presumir publicação oficial, integração de escrita com o Júpiter ou permissões não formalizadas.
- Antes de passar para uso real, revisar contratos de dados e operações (§§6–8), prever teste de autorização no servidor e executar o roteiro de ponta a ponta dos §§11 e 14.5 com secretarias e docentes.

### 14.9 Como passar isto para o agente de código

Para cada tela, parear o desenho com as decisões aprovadas: **quem vê**, **o que vem preenchido**, **o que pode editar**, **o que cada botão faz** e **o que aparece no sucesso, na falha ou quando não há dados**. Os exemplos de wireframe não preenchem lacunas do contrato nem substituem os diagramas de fluxo e estados.
