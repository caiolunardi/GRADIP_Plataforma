# GRADIP P3 — Relatório para revisão independente (PR #25)

**Contexto:** revisão de qualidade de uma bateria de testes do nosso próprio produto (GRADIP Plataforma), em ambiente de homologação. Este pacote contém apenas código de teste e dados fictícios. Nada foi executado contra serviços reais e o produto não foi alterado.

## Referências
- Produto testado (imutável): `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`
- Laboratório Docker: `535e29284056149b04b55ff8c56e961285f8477f` (Fase A aprovada no alcance local, PR #24, head `b48f4b7`)
- PR #25: https://github.com/caiolunardi/GRADIP_Plataforma/pull/25
- Branch `audit/grokbot-p3-drivers-20261124-a1`, commit final `0193d06`; base = branch do PR #24
- Diff restrito a `laboratorio/p3-externo/` (25 arquivos)

## O que foi entregue
Executores de teste para três lotes do plano de homologação:

| Lote | Tema | Critérios cobertos pelo executor | Só roteiro escrito | Testes locais |
|---|---|---|---|---|
| B1 | Tempo e sessões | H-11, H-13 | — | 5/5 |
| B4 | Fila e integrações | H-31 (4 tipos), H-33, H-34, H-44, H-47 | H-30, H-32, H-41 | 4/4 |
| B5 | Auditoria e reconciliação | H-35, H-36, H-40, H-45, E-3 (opcional) | H-38 | 6/6 |
| — | Validações de configuração e alvo | — | — | 8/8 |

**Total: 23/23**, em duas rodadas:
- ambiente Linux: cerca de 35 s;
- contêiner do laboratório sem rede e com sistema de arquivos somente leitura (imagem `gradip-p3-lab-a9358885:1`, Node 24.11.1): cerca de 69 s, saída 0.

A primeira tentativa no contêiner falhou antes de rodar qualquer teste, por permissão da pasta temporária. A correção está no commit `bcea96b`, e o registro da falha está em `RESULTADOS.md`.

## Características de projeto
- O modo padrão só gera o plano. Execução real exige a opção explícita `--executar`.
- A configuração fica em arquivo externo ao repositório. Só um exemplo fictício é versionado.
- Antes de agir, o executor confere o ambiente-alvo pelo identificador único, nunca pelo nome.
- Antes de qualquer escrita, faz ponto de restauração e cópia de segurança.
- Os dados de teste são auditados e a limpeza é confirmada ao final.
- O fluxo pode ser retomado a partir do estado salvo.
- Cada caso declara o método de prova: API hospedada ou consulta direta ao banco.

## Achado no produto (não corrigido; proposto para revisão)
**GRA-2-A1:** `worker/banco/modulos/int.mjs:90` rejeita o campo `retorno` acima de 4000 caracteres. Uma página de reconciliação com cerca de 41 ou mais diferenças nunca conclui: a tarefa esgota as tentativas e a mesma página volta a ser processada todos os dias. Há teste que reproduz o caso. Correção sugerida a avaliar: paginar ou resumir o retorno, ou ampliar o limite com teto definido.

## Limites
- Nenhum critério H/E foi fechado. Executor testado não é o mesmo que critério executado.
- Não houve contato com Cloudflare, Google, Apps Script, rotinas agendadas, caixas de e-mail ou portais hospedados.
- O adaptador do banco remoto foi validado apenas contra uma ferramenta simulada.

## Pendências para a execução real
1. Material de preparação da homologação, que está em outro computador ainda a localizar.
2. Projeto Apps Script de homologação identificado por prova documental.
3. Lista de caixas de teste autorizadas (mínimo 3) e identidade de teste sem perfis.
4. Pastas de teste no Drive com 101 ou mais arquivos (H-45). Arquivos de E-3 são opcionais.
5. Conta de equipe para H-33 e acesso de edição à planilha G-7.
6. Autorização específica do responsável para cada lote.

## Pedido ao revisor
- Avaliar se a cobertura por lote corresponde aos critérios da matriz P3.
- Avaliar a robustez das validações de alvo e de limpeza.
- Avaliar a severidade e a correção proposta para GRA-2-A1.
