# Rodada 036 — Banco, P1, mandato 06: o roteiro da prova remota, preparado e testado no local

**Data local:** 16/11/2026, 13h26 (America/Sao_Paulo). **Branch:** `claude/p1-prova-remota`, aberta a partir de `e50aa5b` (PR #19). **PR:** [#20](https://github.com/caiolunardi/GRADIP_Plataforma/pull/20), ensaio em rascunho, **sem merge**, com destino `claude/p1-ensaio-local-d1` (a branch do PR #19), para o diff mostrar só a preparação da prova remota. **Mandato:** [Rodada 035 e Mandato 06](https://github.com/caiolunardi/GRADIP_Plataforma/blob/5186231873b434e2156da074c183ad8a40b5994f/Contexto/rodadas/2026-11-16-035-banco-p1-local-auditoria-e-mandato-06.md), na branch `audit/chatgpt-p0-banco-claude-20261115`, pedido pelo responsável em 16/11/2026 às 09h58. **Decisões:** D-039 e D-040.

**Natureza.** Preparação, sem conta. O roteiro foi testado só no modo local, com o D1 local do Wrangler 4.162.0 e dados fictícios. Nenhum banco remoto foi criado ou consultado, nenhuma conta ou token da Cloudflare foi usado e nenhum Worker foi publicado. A execução remota cabe ao responsável, depois da auditoria, do registro do G0 e da autorização própria da parte remota (D-040). Os resultados remotos são registrados depois, em outra rodada. Parecer do autor não é aprovação.

## Versões

| | SHA ou versão |
|---|---|
| Partida | `e50aa5b3997189763cf2b1f539dc5dae7a4af356` (PR #19); as provas continuam usando a árvore de `docs/banco` de `743a406`, extraída por `git archive` |
| Roteiro, SHA testado | `4c57bf3687e950a7d57b3826194468a9051241b3`: roteiro, etapas e matriz em `docs/banco/ensaios/p1-remoto/` e correções em `docs/banco/ensaios/p1-local/` |
| Relatório e evidências | `ab84f11`: `docs/banco/ensaios/P1_REMOTO.md`, `p1-remoto/saidas-teste-local/` e `p1-local/saidas/` refeitas |
| Entrega | o commit que traz este registro, que só muda `Contexto/`; o SHA está na descrição do PR |
| Ferramentas | Node.js v22.23.4 e npm 10.9.9 (linux-x64); Wrangler 4.162.0, Miniflare 5.20261113.0-beta e workerd 1.20261113.1, fora do repositório; PowerShell 7.7.0 (linux-x64) |

## Resultado

- **As três correções da auditoria.** A matriz termina com código 1 quando um item falha, também quando falta uma saída. Os avisos de runtime (`UNDICI-EHPA`, proxy) ficam separados do erro de SQL, que é escolhido pela causa do workerd, e o log bruto de cada chamada fica em `brutos/`. O C9 é julgado pelo efeito esperado em cada motor: recusada, esquema preservado, 0 violações e sem tabela intermediária. O controle de falha da matriz passou 10 de 10, com os códigos `[0,1,1,1,1,1,1,1,1,1]`. Os erros de SQL selecionados e os critérios do C9 estão na seção 3 do `P1_REMOTO.md`.
- **Ensaio local refeito.** 41 de 41 itens, com controle 10 de 10. Contra as saídas do mandato 05, mudaram só o critério do C9, o `erro_sql` sem o prefixo do Wrangler, o campo novo `avisos_runtime` e o `lib_sha256` (a ferramenta montada exporta também as consultas e as guardas).
- **Roteiro da prova remota.** `prova_remota.ps1` tem dez etapas e paradas com texto exato antes de criar, aplicar, abrir a sessão remota, restaurar, publicar o Worker e excluir. As saídas não levam o ID do banco, a conta, e-mails nem caminhos locais. No modo local, a matriz deu 48 de 48 itens.
- **G0.** Não há registro no `Contexto/`. O modo remoto para na parada 0 sem `-G0` e sem a palavra `AUTORIZADO`.
- **Recursos.** R1 é o D1 descartável `gradip-ensaio-p1-descartavel`. R2 é a sessão remota do Wrangler, um Worker de proxy temporário criado e encerrado pelo próprio Wrangler, nas etapas pelo binding. R3, opcional, com `-AutorizarWorker`, é um Worker temporário de medição para a CPU (RI-17) e o limite por invocação (H-P1-08).
- **Forma do DDL.** A forma A é a padrão: os 18 arquivos como estão, pelo `migrations apply --remote`. Ela não grava `sis_migracoes_registro`, e o registro com checksum vale a partir da `0041`. Se ela falhar, o resultado é registrado, e a prova recomeça com `-Forma B`.
- **Limites, conferidos em 16/11/2026.** Valem os mesmos de 12/11, mais um limite novo de 50 MB por resultado, desde 04/11/2026. Para o H-P1-08, a página diz que um `batch()` conta como uma consulta e que os limites de cada instrução continuam valendo. A medição fica para o R3.
- **Volume, preliminar.** Com os volumes do cenário base do segundo parecer, o DDL real projeta 756 MB em 10 anos (529 MB com páginas cheias). Isso fica acima da metade do limite do Free, e o valor de 11/11/2026 era 183 MB, com um esquema mais simples. As amostras são pequenas e há três proporções de hipótese. A calibração é remota. Se o número se confirmar, a decisão volta ao responsável antes do P2 (MODELO_LOGICO, seção 7; DP-16).
- **Achado da recuperação.** A exportação do D1, como sai, não recarrega num D1 vazio depois de uma reconstrução de tabela: `no such table: main.gh_grupos`, porque a tabela mãe recriada vem depois das filhas e o D1 mantém as chaves ligadas. Reordenada (tabelas, dados, depois o resto), ela carrega e fica igual ao ponto. Isso afeta a DP-25.
- **Recuperação.** Exportação do ponto escolhido. A cópia é carregada num D1 local vazio, fora da Cloudflare, e confere com o ponto depois de reordenada (DP-25). No remoto, há a restauração pelo Time Travel ao bookmark do ponto, com o bookmark de desfazer. A integridade é conferida na cópia exportada, com o alcance de cada conferência descrito. A exportação sai na ordem de criação das tabelas, com `defer_foreign_keys`. A limpeza é uma etapa separada.

## Como refazer

```bash
bash docs/banco/ensaios/p1-local/reproduzir.sh /tmp/ensaio-p1 /tmp/ensaio-p1-saidas
pwsh -NoProfile -File docs/banco/ensaios/p1-remoto/prova_remota.ps1 -Modo Local -Trabalho /tmp/ensaio-p1r -Instalar -Automatico
```

Os comandos do responsável para o modo remoto, os resultados esperados, o tratamento de falhas e o que copiar de volta estão na seção 11 do `P1_REMOTO.md`.

## Pendências

- Auditoria independente do roteiro e dos insumos.
- Registro do G0 e autorização própria da parte remota. Autorização à parte para o R3, se for medir a CPU.
- Execução pelo responsável e registro dos resultados remotos. Só então se decidem ADR-B004, ADR-B007, a forma do DDL (CL-2 na rota remota), o volume (DP-16) e o registro de recusa e conflito no batch.
