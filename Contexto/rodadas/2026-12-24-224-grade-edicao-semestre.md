# Rodada 224 — Editar a grade durante o semestre (24/12/2026)

Pedido do responsável: a grade 2027/1 que está no sistema, preenchida pelos departamentos na planilha, é a oficial, e ele precisa abrir, fechar ou alterar turma no meio do semestre.

## O que havia

A página dos alunos mostrava a planilha como prévia estática. O banco da grade (B11) não a tinha: publicar o 2027/1 criado pela Estrutura mostraria só o que fosse digitado à mão. A Graduação já alterava ficha depois do envio, mas não fechava obrigatória, nem abria disciplina nova com o ciclo liberado.

## O que mudou

- Migration 0080 (aditiva): `fechada_em`, `fechada_por_pessoa_id` e `fechada_motivo` em `gh_turmas`; operações `GH.GRADE.CARREGAR`, `GH.TURMA.FECHAR` e `GH.TURMA.REABRIR`, só com o menu Serviço de Graduação.
- Carga da planilha (GH-R17), edição durante o semestre (GH-R16) e lista das mudanças ainda não publicadas.
- Busca por código, nome ou docente na lista de disciplinas.
- `src/modules/grade-2027-1-snapshot.js` passou a `shared/grade-horaria/planilha-2027-1.js`, usado pela página e pelo Worker.
- A publicação continua manual (DP-29): editar não muda o que os alunos veem até publicar de novo.

## Paridade com o legado

No legado, a página lia a planilha, e qualquer edição aparecia na hora. Aqui vale a DP-29. Os campos da carga são os do contrato da página pública (GH-R12), já extraídos na V1.9.

## Limites

Só teóricas, sem sala (GH-R12: "A definir") e sem turmas paralelas. Docente da planilha que não está no cadastro com vínculo docente não entra e é listado.

## Verificação

Banco (`p4_gh`), telas e a jornada completa no Chromium (`grade.browser`): criar 2027/1, carregar, publicar, fechar, alterar, abrir, publicar de novo e reabrir. **Não testado:** o banco real; quantas das 52 disciplinas entram depende do que já está preenchido lá, e a tela mostra antes de carregar.

## Publicação

Portal (`publicar.ps1`), que aplica a 0080. Sem mudança no adaptador nem na extensão.
