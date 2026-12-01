# Rodada 158 — B3: disciplinas completas no catálogo

**Executor:** Claude. **Pedido:** o responsável quer as disciplinas com todas as informações da planilha (cargas, créditos, oferta por habilitação, requisitos), porque o catálogo vai ser a base da grade horária e da estrutura curricular. Complementa a [rodada 157](2026-12-01-157-b3-catalogo-disciplinas.md).

## O que mudou

1. **Migration 0055 (`docs/banco/ddl/proposta/09_ec_disciplinas_completas.sql`).** Traz da proposta do B10 (`10_ec.sql`) para agora: em `ec_disciplinas`, tipo de departamento, cargas de estágio, práticas, extensão e ATPA, semestre de oferecimento, na estrutura atual, adicionada à grade, unidade e curso atendidos, modalidade, observações (grade e interna) e ativação/desativação no Júpiter; e as tabelas `ec_curriculos`, `ec_ofertas` e `ec_requisitos`. Semeia o curso de Psicologia (47012) e as habilitações 0000, 0100 e 0200 quando ainda não existem. Só acrescenta; `-AtualizarPortais` a aplica.
2. **Regra EC-R23.** A oferta e os requisitos da planilha substituem os dos currículos presentes no arquivo; os de outros currículos ficam; disciplina com alguma linha de oferta recusada mantém a oferta que tinha.
3. **Operador.** `-Disciplinas` lê o .xlsx baixado do Planilhas Google (leitor próprio, sem dependência nova, `xlsx.mjs`) com as abas DISCIPLINAS, OFERTA_HABILITACAO e HISTORICO. Requisitos em texto (`A`, `A e B`, `(A ou B) e C`) viram grupos com relação E/OU. Currículos novos são criados ligados à habilitação cadastrada. Carga em grupos de 40, requisitos por último, conferência das contagens de oferta e requisitos. CSV continua aceito, sem mexer na oferta. Coluna ausente não apaga valor.
4. **Ficha.** Seção "Dados da planilha" (só leitura) com cargas, modalidade, grade, observações e ativação, e tabela da oferta por habilitação com tipo, período, semestre e requisitos com nomes. O histórico rotula os campos novos, a oferta e os requisitos.
5. **Consulta.** `EC.DISCIPLINAS.CONSULTAR` (ficha) devolve `completo` e `ofertas`. Salvar a ficha não mexe nos campos da planilha.

## Ensaio com a planilha real

O .xlsx real, só no container e fora do repositório, carregado num D1 local: 217 disciplinas, 3 currículos, 399 ofertas, 236 requisitos (112 únicos, 74 em grupos "ou", 50 em "e"), 0 divergências e 0 avisos. Repetir deu `NADA_A_IMPORTAR`. A aba HISTORICO só tem as 217 criações.

## Testes locais

Frontend 147/147, banco 253/253, laboratório 51/51 (inclui os testes de navegador e o novo `disciplinas-completas.test.mjs`, com planilha .xlsx fictícia).

## Falta

- Revisão e merge do PR (responsável).
- No PC de casa: `-AtualizarPortais` (aplica a 0055 junto com 0053 e 0054), baixar a planilha em .xlsx, `-Disciplinas <arquivo.xlsx> -Plano` e, conferido o plano, o mesmo sem `-Plano`.
- B10: unidade atendida (depende do cadastro de unidades), ajustes de oferta por semestre e edição da oferta pela tela.
