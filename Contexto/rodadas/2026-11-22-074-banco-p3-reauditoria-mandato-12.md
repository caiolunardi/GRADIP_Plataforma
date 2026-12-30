# Rodada 074 — Reauditoria independente do mandato 12

22/11/2026, São Paulo. ChatGPT, revisor independente.
PR #22: `5a21edc48f6466786d4473184ea81d8c04a4d5dd`; código do autor `803dc8b0e3cc8ba654b46f162f34fa9ba6a03d14`.
Branch de auditoria: audit/chatgpt-p0-banco-claude-20261115.

## Resultado

Parecer favorável ao núcleo local de admissão/login Gmail e à 0046. Sem bloqueante demonstrado nessa parte. P3 integral continua sem aceite: envio direto do adaptador ainda com acesso DOMAIN, incompatível com usuário apenas Gmail se implantado assim pela conta institucional.

## Verificação independente

- Fonte integral de 582 arquivos e 73 deltas, blobs/árvore/commit conferidos; checkout limpo antes/depois.
- Windows/Node 24.18.0; Wrangler 4.162.0; D1 local e Google simulado.
- Execução integral: 171 testes, 169 passam e duas falhas do ambiente de temporários. Retestes das duas suítes, sem mudar fonte, passaram; consolidado **171/171**, 134 registros de casos.
- Provas adicionais: **6/6**, incluindo concorrência, rollback e mudanças entre preparação e escrita.
- Migrations **77/77**, catálogos **5/5**, FK/checksums, expansão de P3 povoado e 13 migrations anteriores preservadas.
- Verificador DDL: **saída 1 por C13g**, mantida no relatório. Observador reproduziu diferença de 1–2 ms em duas execuções da base e duas do HEAD, com instante entre horas SQLite, datas iguais e marca limpa.

Não se declara saída global 0. A causa interna dos erros do Wrangler em temporários do sandbox não foi demonstrada; o controle mudando apenas TEMP/TMP para pasta local resolveu as duas suítes.

## Achados

| ID | Classificação e encaminhamento |
|---|---|
| P3-M12-B-01 | Impede homologar envio direto Gmail: manifesto e roteiro DOMAIN. Conclusão estática apoiada na documentação Google, sem recusa remota observada. |
| P3-M12-N-01 | Verificação preexistente C13g compara relógios diferentes. Corrigir a medição, sem afrouxar a autorização. |
| P3-M12-N-02 | Recusa CONTA_NAO_ADMITIDA persiste como DOMINIO_NAO_PERMITIDO; ressalva não bloqueante da precisão da auditoria. |
| P3-M12-N-03 | G-1/G-3/G-4 ainda misturam o projeto pessoal do login com o institucional do adaptador. Unificar o roteiro. |

## Entregas e continuidade

[Parecer](../../docs/auditorias/banco-p3-20261122/PARECER_MANDATO_12.md), [reexecução](../../docs/auditorias/banco-p3-20261122/REEXECUCAO_MANDATO_12.md), [evidências](../../docs/auditorias/banco-p3-20261122/RESUMO_MANDATO_12.json) e [mandato 13](../../docs/auditorias/banco-p3-20261122/MANDATO_13.md), além de ATUAL, PENDENCIAS, DECISOES e guia Google atualizados. Registro 073 do autor preservado nesta branch.

O responsável encaminha o mandato 13 ao Claude; depois vem reauditoria. Nenhuma nova aprovação institucional foi inventada. Não publicar `2a904de` para Gmail.

D1 remoto continua com 13 migrations; 0046 somente local nesta rodada. Sem CI, merge, deploy, acesso remoto Google/Cloudflare, dados reais, mensagens a terceiros ou alteração da branch do Claude. D-040 preservada.
