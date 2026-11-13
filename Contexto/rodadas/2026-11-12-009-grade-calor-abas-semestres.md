# Rodada 009 — Abas de semestre e mapa de concentração

**Data:** 12/11/2026

## Fonte
`Sistemas_IPUSP_GoogleScript/sistemas/estrutura-curricular/src/PainelAuditoria.html`: `mapaSemana`, `htmlSemana`, `htmlPanorama` (v1.11.3). Revisados também `AuditoriaPainel.gs` e o documento `DESCRICAO_COMPLETA.md`; este último é histórico 1.8.0 e não cobre sozinho o estado posterior. A auditoria inclui mapa dia × hora, detalhes da célula, ritmo de edições e preenchimento por departamento.

## Entrega
- Seletor do **semestre ideal** convertido em barra de abas clicáveis, com **Todos** e semestres válidos; o ano/período da grade continua filtro separado.
- Terceiro modo **Mapa de calor**. Calcula para cada dia/hora quantas disciplinas do filtro atual cruzam aquele intervalo, escala relativa 1–4 níveis e permite clicar para ver disciplinas.
- Resumo do horário de pico e contagem de disciplinas por dia. Não confundir aulas paralelas com conflitos de regras curriculares.
- Ambos os públicos usam o mesmo componente compartilhado `src/modules/grade-preview.js` e CSS `src/design/grade-preview.css`, sem APIs ou dados reais.
- Estado e cliques organizados em `src/main.js`; alteração de filtros limpa a célula selecionada.

## Fora do escopo
Banco, auth, Apps Script, auditoria real de edição, permissões, PDF, publicação real e regras de conflito. Esperar aprovação da arquitetura do banco para isso.

## Próximo passo
Compilar nos dois modos, deploy manual dos Workers, conferir navegadores e documentar feedback.
