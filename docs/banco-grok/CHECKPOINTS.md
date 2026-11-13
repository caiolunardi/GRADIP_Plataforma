# CHECKPOINTS — Arquitetura de banco independente (Grok)

Branch: `grok/arquitetura-banco-independente` (criada a partir de `main` @ `5827c1a`). Datas e horas em America/Sao_Paulo (UTC-3).

## CP-01 — Fase 1: Reconhecimento (13/11/2026)

- **Commits analisados:** legado `Sistemas_IPUSP_GoogleScript@a08959c557bce551907e75f1db3e1183c5647064`; alvo `GRADIP_Plataforma@5827c1a9d553a5427a1792c416febc5351c85a06`.
- **Sistemas examinados:** os 11 do mandato + geradores de documentos, integrações e `shared/` (mapa em `A_INVENTARIO_LEGADO.md` §3.5). No alvo: `README.md`, `Contexto/*`, `docs/*`, `src/modules/catalog.js`, `src/modules/*`, `src/pages/render.js` (telas tratadas só como prévia visual).
- **Arquivos produzidos:** `A_INVENTARIO_LEGADO.md` (§1–3), `CHECKPOINTS.md`, `README.md` (índice inicial).
- **Decisões tomadas:** (1) legado é fonte primária e o comportamento dele é *evidência*, não regra; (2) recursos citados só pela chave lógica do `ID_INDEX`; (3) branch do Claude não será aberta antes do commit da proposta independente (fases 1–7).
- **Decisões pendentes:** nenhuma nova nesta fase (as do alvo D-013/D-004 viram restrições).
- **Testes executados:** 20 suítes de backend do legado (cópia em `/tmp`), 20/20 com saída 0 (contagens em `A_INVENTARIO_LEGADO.md` §3.4). Varredura de segredos nos `.gs`: nenhum ID literal; URLs `/exec` públicas no Painel de Solicitações (não copiadas).
- **Riscos conhecidos:** sistemas com código fora do Git (gerenciadores de Exclusão, Trancamento Parcial, BUSP, Intercambistas; Colação legado; Habilitação form v1.0; Trancamento Total ger. v1.0); snapshot real de 2027/1 versionado no alvo.
- **Próxima ação exata:** Fase 2 — engenharia reversa por sistema (endpoints, estados, gravações, travas) e fichas de 15 itens das planilhas em `A1_FICHAS_PLANILHAS.md`; registrar lacunas formais.
