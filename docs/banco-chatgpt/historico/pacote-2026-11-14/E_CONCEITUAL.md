# E — Modelo conceitual (linguagem do Serviço de Graduação)

A entidade **Pessoa** pode ser aluna, egressa, docente e servidora simultaneamente ou em períodos distintos. O identificador **Nº USP** é uma chave externa acadêmica, não a PK interna nem um substituto universal de prova de identidade. Uma pessoa pode ter várias contas de login e diversas formas de contato. Um vínculo descreve papel e intervalo temporal.

A **Solicitação** é o ato de enviar um pedido acadêmico com número de protocolo e histórico. O tipo discrimina Abertura de Habilitação, Exclusão, Trancamento Parcial, Trancamento Total e Pedido de Colação, mas o conteúdo especializado permanece em tabelas-filhas. **Pedido de Colação** e **Processo de Diploma** não são sinônimos: o primeiro inicia/retifica, o segundo conduz conferência, histórico, colação e emissão. Uma pessoa pode possuir vários processos de colação ao longo da vida. A **Pasta do Aluno** pertence à pessoa, não a uma solicitação particular.

A **Grade** nasce num período e unidade; agrega propostas e ratificações departamentais; cada oferta relaciona disciplina, docente/vínculo, horário e sala. Sua publicação é ato distinto de um rascunho.

```mermaid
 erDiagram
  PERSON ||--o{ PERSON_IDENTIFIER : possui
  PERSON ||--o{ PERSON_EMAIL : utiliza
  PERSON ||--o{ AFFILIATION : possui
  PERSON ||--o{ ACADEMIC_REQUEST : solicita
  AUTH_ACCOUNT ||--o{ AUTH_GRANT : recebe
  ORG_UNIT ||--o{ AUTH_GRANT : delimita
  ACADEMIC_REQUEST ||--o{ REQUEST_ITEM : inclui
  ACADEMIC_REQUEST ||--o{ HABILITATION_REQUEST : pede
  ACADEMIC_REQUEST ||--o| DEGREE_CASE : origina
  DEGREE_CASE ||--o{ DEGREE_STAGE : passa_por
  PERSON ||--o{ PERSON_FOLDER : possui
  PERSON_FOLDER ||--o{ DOCUMENT_OBJECT : abriga
  DOCUMENT_OBJECT ||--o{ DOCUMENT_RELATION : vincula
  GRADE_CYCLE ||--o{ GRADE_SUBMISSION : recebe
  GRADE_SUBMISSION ||--o{ GRADE_OFFER : propoe
  DISCIPLINE ||--o{ GRADE_OFFER : ofertada_em
  CURRICULUM ||--o{ CURRICULUM_DISCIPLINE : compoe
  CURRICULUM ||--o{ CURRICULUM_REQUIREMENT : exige
  ACADEMIC_REQUEST ||--o{ REQUEST_HISTORY : registra
  INTEGRATION_JOB ||--o{ INTEGRATION_JOB_ATTEMPT : possui
  MIGRATION_BATCH ||--o{ MIGRATION_LINEAGE : rastreia
```

## Cardinalidades e casos-limite

- Uma `PERSON` → **0..N** vínculos, e-mails, documentos e solicitações; um e-mail pode mudar; um vínculo pode vencer.
- Uma solicitação de exclusão/trancamento parcial → **1..6 itens pelo legado**, mas o SQL de base permite 1..30 para reutilizar estrutura; a API precisa validar o máximo por tipo, e isso é uma lacuna física a corrigir.
- Uma solicitação de abertura → 1..2 programas conhecidos; a proposta não limita fisicamente a dois até homologar catálogo.
- Uma pessoa → 0..N `degree_case`; **duas colações diferentes compartilham uma pasta física**, mas não um mesmo estado de processo.
- Um documento pode ser associado a mais de um processo sem ser fisicamente duplicado, mediante relação de proveniência e decisão explícita de reutilizar.
- Um ciclo de grade → 0..N departamentos → 0..N ofertas; a mesma disciplina pode ter ofertas múltiplas, e deve haver uma chave de turma a ser definida.
- Uma revogação de grant impede novas operações privilegiadas sem apagar o histórico de ações anteriores.

## Regras que não podem ser inferidas

Se o aluno pode ter duas colações do mesmo tipo e semestre, quais os critérios legais de conclusão, qual fonte de matrícula oficial deve prevalecer e se a abertura de habilitação tem restrição específica são **decisões funcionais pendentes**, não fatos deduzidos do modelo.
