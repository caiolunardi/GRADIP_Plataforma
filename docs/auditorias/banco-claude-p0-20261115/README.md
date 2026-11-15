# GRADIP — auditoria independente P0 do banco proposto por Claude

**Estado após reauditoria de 15/11/2026.** B-02 encerrado para `0bfa1b9` e `a5e58d5`. A revogação transacional foi confirmada em SQLite sintético. A P0 aguarda o ajuste da vigência temporal da concessão e da sessão no momento da escrita. [PR #13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13)

## Reauditoria da Rodada 027

- [REAUDITORIA_P0.md](REAUDITORIA_P0.md) registra o parecer, o achado residual e as condições do próximo aceite.
- [REEXECUCAO_B02.md](REEXECUCAO_B02.md) contém os comandos, os SHAs, os hashes e os logs integrais dos dois checkouts.
- [Ponto de retomada](../../../Contexto/rodadas/2026-11-15-banco-p0-retomada.md) deixa a próxima ação registrada no `Contexto/`.

## Parecer inicial sobre `0bfa1b9`

- [PARECER_P0.md](PARECER_P0.md) registra o veredito original, os achados classificados, a amostra de dez regras e o ensaio de extensibilidade.
- [MATRIZ_DECISOES_P0.md](MATRIZ_DECISOES_P0.md) cobre as 29 decisões DP.
- [EVIDENCIAS_P0.md](EVIDENCIAS_P0.md) registra a proveniência, a contagem do DDL, o rastreamento do legado e as provas da primeira rodada.
- [repro_p0.py](repro_p0.py) contém as reproduções mínimas da primeira rodada com SQLite em memória e dados fictícios.
