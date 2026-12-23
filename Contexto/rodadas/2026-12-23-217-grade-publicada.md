# Rodada 217 — Grade horária publicada para os alunos (23/12/2026)

Pedido do responsável: a grade horária também precisa de uma versão pública para todos, só para ver. A página do aluno já abria sem login, mas com o retrato da planilha 2027/1 e um 2026/2 fictício. Esta rodada liga a página à grade do B11, na opção recomendada da DP-29: os alunos veem só o que a Graduação publica. **Aguarda a escolha dele.**

## O que mudou

- Migration 0079 (aditiva): `gh_publicacoes`, retrato do que os alunos veem, uma publicação vigente por semestre; as trocadas e as retiradas ficam no histórico.
- `GH.GRADE.PUBLICAR` e `GH.GRADE.RETIRAR`, só com o menu Serviço de Graduação. A publicação confere se a grade não mudou desde que a tela foi aberta.
- `GET /api/catalogo/grade`, sem login, nos dois portais (GH-R15).
- Tela da Graduação: bloco "Grade para os alunos", com aviso quando a grade mudou depois da publicação.
- Página do aluno: lista os semestres publicados; o fictício e a prévia só aparecem enquanto nada foi publicado. Falha na leitura mostra aviso e "Tentar novamente", sem cair na prévia.

## Limites

Só disciplinas teóricas, como no B11. A sala não existe no B11 e aparece como "A definir". Quem já está com a página aberta vê a publicação nova ao recarregar.

## Verificação

Banco (`p4_gh`: autorização, retrato, troca, retirada e rota), telas (`grade-tela`, `pages-p3`) e a jornada completa com o Worker (`grade.browser`): da criação do semestre à página pública. Conferência das migrations: 242 itens. **Não testado:** banco real e celular de verdade.

## Publicação

Portal (`publicar.ps1`), que aplica a 0079. Sem mudança no adaptador e sem pacote novo da extensão. O ramo sai do ramo da rodada 216.
