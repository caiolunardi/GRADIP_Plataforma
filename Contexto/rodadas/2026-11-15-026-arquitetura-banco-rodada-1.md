# Rodada 026 — Arquitetura de dados, rodada 1: parecer final e PR #13

**Data local:** 15/11/2026, 09h23 (America/Sao_Paulo), retomada da rodada iniciada em 12/11/2026. **Branch:** `claude/arquitetura-banco-rodada-1`. **PR:** [#13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13), rascunho, **sem merge**. **Mandato:** arquitetura de dados, extensibilidade e governança técnica, de 12/11/2026 ([MANDATOS_BANCO_CLAUDE_GROK.md](../MANDATOS_BANCO_CLAUDE_GROK.md), seção B).

## Comprovações

- Commit do parecer final: `1ca8cd8455e762673fd4f6934d0b35f3864bd216`. Links das fontes oficiais e datas das conferências: `92d391ad062067bff8418a339cd4b023478ce306`. O commit que traz este registro só muda `Contexto/`.
- Última `main` incorporada à branch antes do fechamento: `c337c65addbc0295c8cc09d0a6617023f114c6c7` (merge `7e73fb558023719141cca744477e512f2c4768c4`).
- Ferramenta, da raiz do repositório na branch, com Node.js 22.23.4 e SQLite 3.53.4 em memória, só com dados fictícios: `node --no-warnings docs/banco/ferramentas/ddl.mjs conferir` terminou com código 0 e "RESULTADO: tudo conferido." (103 tabelas, 196 índices, 2 visões, 8 gatilhos; 30 verificações dos cenários C1 a C11; 13 planos de consulta com índice). `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir` terminou com código 0.
- **Teste em SQLite local não é prova do D1 remoto.** Os portões G-D1-01 a G-D1-03 e as medições do plano Free são do pacote P1.

## O que foi entregue

Em `docs/banco/`: o índice com os 20 entregáveis do mandato (`README.md`, seção 3); o parecer final, seções A a H (`PARECER_RODADA_1.md`); princípios P1 a P17; arquitetura com 18 módulos e regras R1 a R5; inventário do legado e mapa de dependências; modelos conceitual e lógico; DDL proposto em `ddl/proposta/`, nunca aplicado; dicionário e 8 diagramas gerados do DDL; 161 regras de negócio com fonte e confiança; autenticação e permissões; integridade e concorrência; integrações; migrações e estratégia de migração do legado; extensibilidade, com o teste do serviço hipotético, e guia de novo módulo; governança; contratos e READMEs de domínio; ADR-B001 a B010, todos PROPOSTOS; riscos, lacunas e decisões pendentes; plano de implementação em pacotes P0 a P6; e a ferramenta de conferência.

## Veredito

**APTA COM RESSALVAS**, no parecer do autor, que não é auditoria independente: pronta para a auditoria do pacote P0, **não pronta para implementação**. Ressalvas: o D1 não foi testado; o plano Free não foi medido (RI-17, RI-04); as lacunas L-01, L-14, L-18, L-21 e L-24 podem mudar tabelas de um módulo; DP-11, DP-16, DP-17 e DP-25 são decisões institucionais indispensáveis antes da produção, e DP-10 e DP-21, antes do pacote P3.

## Decisões e ajustes registrados nesta retomada

- Banco: D1, escolha do responsável em 12/11/2026 às 21h48 (D-016). Free ou Paid continua na DP-16, a decidir pelas medições.
- DP-01 fechada no essencial pela D-015; os detalhes de `docs/banco/GOVERNANCA.md`, seção 2, ficam para o P0.
- Comparação com as prévias da `main`, sem tratá-las como funcionais: DP-13 em duas etapas (para manter a consulta às grades anteriores e o PDF), DP-29 nova (grade pública na hora ou só a versão publicada) e o fluxo departamental registrado como extensão possível de `gh`.
- Numeração: os pacotes P0 a P6 do banco não são as rodadas P0 a P5 da frente de interface.

## Independência

As outras propostas de arquitetura do banco (PRs #1 e #11) não foram lidas, para que as propostas continuem independentes até a auditoria comparativa (seção D do MANDATOS).

## Limites respeitados

Nenhum banco D1 criado, nenhum SQL em banco remoto, nenhuma migration, Worker, API, login, Apps Script ou planilha real alterados; nenhum dado pessoal, ID real ou credencial no Git; nenhum merge nem deploy.

## Próximo passo

Pacote P0: auditoria independente da proposta, pelo roteiro de `docs/banco/PLANO_IMPLEMENTACAO.md`, seção 3, e decisões do responsável. O merge do PR #13 e o pacote P1 (D1 descartável, só com dados fictícios) exigem autorizações próprias.
