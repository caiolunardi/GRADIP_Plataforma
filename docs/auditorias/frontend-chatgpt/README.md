# GRADIP — Auditoria frontend independente ChatGPT (13/11/2026)

**NOTA DE ISOLAMENTO:** o mandato nomeava a branch/pasta `grok/auditoria-frontend-ux` / `frontend-grok`, mas esse namespace já estava sendo usado por outro executor (checkpoint operacional do Grok Bot). Para preservar duas auditorias confrontáveis, este trabalho foi colocado exclusivamente em `chatgpt/auditoria-frontend-ux` / `docs/auditorias/frontend-chatgpt/`. Não houve leitura de achados, pareceres ou recomendações daquela auditoria; foi visto incidentalmente apenas o início do checkpoint operacional que evidenciou a colisão. Portanto esta rodada não reivindica cegamento perfeito nem identidade Grok.

- **Código-base:** [GRADIP @ 4ed21cf52095328140bd15440bcf4f613a2c1de6](https://github.com/caiolunardi/GRADIP_Plataforma/tree/4ed21cf52095328140bd15440bcf4f613a2c1de6). Nenhum arquivo produtivo alterado.
- **Norma canônica:** [LUX @ 1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c](https://github.com/caiolunardi/Context/blob/1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c/lunaris-dev/v1/FRONTEND_UX_STANDARD.md); DEC-003.
- **Identidade:** design system do legado GRADIP, não substituir pela norma universal.
- **Objeto:** dois portais Vite/JS/CSS, prévios e não operacionais; sem autorização, login ou persistência.
- **Métodos:** leitura de todo frontend; varredura automatizada de texto; execução de funções de 9 módulos JS extraídos na revisão exata em runtime JS isolado; referências W3C/OWASP; sem engine de DOM ou rede externa.
- **Prova negativa:** browser beta, teste manual de teclado/viewport, axe-core, Lighthouse, build em checkout completo e CWV de campo = `NAO_EXECUTADO` ou `NAO_DISPONIVEL`; nunca homologado.

## Índice de entregáveis

| Sigla | Artefato | Objetivo |
|---|---|---|
| A | [EXECUTIVO.md](EXECUTIVO.md) | Veredito limitado e próximos passos |
| B | [ARQUITETURA.md](ARQUITETURA.md) | Responsabilidades, dependências e riscos |
| C | [INVENTARIO_COMPONENTES.md](INVENTARIO_COMPONENTES.md) | Componentes lógicos e consumidores |
| D | [MATRIZ_LUX.md](MATRIZ_LUX.md) | 60 IDs normativos e situação da prova |
| E | [COMPONENTES.md](COMPONENTES.md) | Auditoria por família de componente |
| F | [PAGINAS.md](PAGINAS.md) | Auditoria de 20 entradas de rota |
| G | [JORNADAS.md](JORNADAS.md) | Jornadas: simuladas em função vs. browser pendente |
| H | [ACESSIBILIDADE_RESPONSIVIDADE.md](ACESSIBILIDADE_RESPONSIVIDADE.md) | Evidências e matriz viewport |
| I | [DESEMPENHO.md](DESEMPENHO.md) | Peso-fonte, riscos e CWV pendentes |
| J | [SEGURANCA.md](SEGURANCA.md) | Entradas sintéticas e escopo da ameaça |
| K | [ALTERNATIVAS.md](ALTERNATIVAS.md) | A/B/C, custos e recomendação condicionada |
| L | [BACKLOG.md](BACKLOG.md) | Remediação por alcance e dependência |
| M | [PROPOSTAS_LUX.md](PROPOSTAS_LUX.md) | Não conformidades vs. receitas vs. novas regras |
| N | [PROVAS.md](PROVAS.md) e [probe.mjs](probe.mjs) | Testes, resultados e lacunas |
| O | [CHECKPOINTS.md](CHECKPOINTS.md) | Proveniência e reprodução |
| transversal | [ACHADOS.md](ACHADOS.md) | Fichas GUX com todos os campos obrigatórios |

Nenhum número de screenshot, score Lighthouse, contraste de elemento real ou uso de navegador foi inventado.
