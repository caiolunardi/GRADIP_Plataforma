# V — Checkpoints e continuidade controlada

## 2026-11-14 — Base independente em laboratório

- Escopo: somente `docs/banco-chatgpt/` no branch `chatgpt/arquitetura-banco-independente-20261114`.
- Base da branch confirmada: `c337c65addbc0295c8cc09d0a6617023f114c6c7` de `GRADIP_Plataforma/main`.
- Fontes independentes: documentação e algumas funções de `Sistemas_IPUSP_GoogleScript/main`, frontend demonstrativo de `GRADIP_Plataforma/main`, metodologia `Context/lunaris-dev/`.
- Entregáveis locais: A–Q, S–U, SQL 001–004, suíte de testes, README e este checkpoint; R separado para confronto somente após commit independente.
- Evidência: `evidencias/sqlite-results.json`, sem dados pessoais reais. Nenhuma implantação, merge, alteração do legado, criação de D1 remoto ou leitura de dados Google.
- Limitadores: auditoria funcional parcial, Worker e D1 não executados, LGPD/jurisdição e regras de domínio sem aceite.

## Regra de continuidade

1. Congelar a versão independente do branch em commit identificável.
2. Registrar SHA do commit **antes** de abrir Claude/Grok.
3. Só então consultar concorrentes e escrever `R_COMPARATIVO.md` como comparação separada; nunca reescrever a proposta anterior para se aproximar das rivais sem relatório de alteração.
4. Atualizar este checkpoint com SHA do PR em rascunho e estado de evidência, não declarar implantação.
5. Para qualquer migração futura, exigir nova autorização. O presente mandato autoriza pesquisa, documentação, testes sintéticos locais e PR documental apenas.
