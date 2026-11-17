# Decisões de arquitetura do banco (ADR)

> **Estado: decidido no pacote P0 (16/11/2026).** Os ADRs foram propostos na rodada 1 (12/11/2026). Depois da revisão independente do confronto das três propostas, o responsável aceitou a recomendação, e a [decisão D-039](https://github.com/caiolunardi/GRADIP_Plataforma/blob/45263ac171efa0c523a98908f713f8d2ca216365/Contexto/DECISOES.md#d-039--base-do-banco-escolhida-na-p0-16112026) do repositório fixou o estado de cada um: oito aprovados, dois deles com uma condição de implementação, e dois mantidos PROPOSTOS até as provas do pacote P1 do [PLANO_IMPLEMENTACAO.md](../PLANO_IMPLEMENTACAO.md). Parecer de IA não aprovou nenhum deles: a aprovação é o ok do responsável registrado na D-039.

Um ADR registra uma escolha que afeta a evolução futura do banco, com os nove campos da seção 6.4 do mandato. Ele não substitui as fichas de decisão pendente (DP-*nn*, em [RISCOS_E_LACUNAS.md](../RISCOS_E_LACUNAS.md)), que são escolhas administrativas ou institucionais, nem as decisões gerais do repositório (série D-*nnn*, em `Contexto/DECISOES.md`). A série `ADR-Bnnn` não colide com o ADR-001 do repositório legado, que registra por que o legado usa Sheets e Apps Script.

## Índice

| ADR | Decisão | Estado |
|---|---|---|
| [ADR-B001](ADR-B001-monolito-modular-escritor-unico.md) | Monólito modular, um Worker como único escritor e um banco por ambiente | APROVADO (16/11/2026, D-039) |
| [ADR-B002](ADR-B002-modelo-hibrido-de-solicitacoes.md) | Supertipo comum para pedidos de pessoas, tabelas próprias para processos internos, sem motor de workflow | APROVADO (16/11/2026, D-039) |
| [ADR-B003](ADR-B003-chaves-e-referencias.md) | UUID em texto como chave das entidades, IDs estáveis na migração e referências polimórficas só em seis colunas | APROVADO (16/11/2026, D-039), com a condição CL-3 no P2 |
| [ADR-B004](ADR-B004-unidade-de-trabalho-em-um-batch.md) | Toda alteração num único batch, com marca de execução, autorização e pré-condição em SQL | APROVADO pela D-041 (17/11/2026), depois das provas do P1; implementado no P2 (mandato 08) |
| [ADR-B005](ADR-B005-auditoria-so-acrescimo-e-selo.md) | Auditoria no mesmo batch, só de acréscimo, separada da linha do tempo, com selo e âncora | APROVADO (16/11/2026, D-039) |
| [ADR-B006](ADR-B006-google-por-adaptador-e-fila.md) | O Google é alcançado só por um adaptador Apps Script que busca tarefas numa fila | APROVADO (16/11/2026, D-039), com a condição I-4 no P3 |
| [ADR-B007](ADR-B007-ddl-anotado-como-fonte.md) | O DDL anotado é a fonte; dicionário e diagramas são gerados e conferidos por ferramenta | APROVADO pela D-041 (17/11/2026), com a CL-2 tratada no gerador do P2 (mandato 08) |
| [ADR-B008](ADR-B008-governanca-por-pr-para-o-banco.md) | Mudanças do banco entram por PR com revisão independente (essencial adotado pela D-015 do repositório) | APROVADO (16/11/2026, D-039) |
| [ADR-B009](ADR-B009-habilitacao-de-modulos-por-ambiente.md) | Catálogo global nas migrations; habilitação de cada módulo pela configuração do Worker do ambiente | APROVADO (16/11/2026, D-039) |
| [ADR-B010](ADR-B010-direcao-das-dependencias-em-execucao.md) | Leitura e composição na direção das dependências; marca no módulo de baixo e reação declarada para o sentido contrário | APROVADO (16/11/2026, D-039) |

## Formato

```markdown
# ADR-Bnnn — <decisão em uma frase>

| Campo | Conteúdo |
|---|---|
| Data e estado | <data>; PROPOSTO, APROVADO (data e quem aprovou), REJEITADO ou SUBSTITUÍDO (por qual) |

## 1. Contexto
## 2. Problema
## 3. Alternativas avaliadas
## 4. Decisão
## 5. Justificativa
## 6. Consequências
## 7. Riscos
## 8. Data e estado de aprovação
## 9. Critérios para revisão
```

## Regras

- **Quando escrever.** Quando a mudança cria dependência entre domínios, é destrutiva ou irreversível, ou escolhe entre desenhos com consequências duradouras ([GOVERNANCA.md](../GOVERNANCA.md), seção 3). Mudança comum de tabela não precisa de ADR.
- **Nada some.** Um ADR substituído muda de estado para SUBSTITUÍDO, ganha o número do que o substitui e continua no índice. Um ADR rejeitado fica, com o motivo.
- **Número nunca reaproveitado.** O próximo é sempre o maior mais um.
- **Aprovação humana.** O estado APROVADO só é escrito com o ok expresso do responsável, com data. Parecer de IA, inclusive o da auditoria independente, não aprova ADR.
