# GRADIP P4 — Checklist de homologação manual antes de integração/publicação

**Status:** preenchimento pendente. Automatização 86/86 Node + 286/286 Chromium/axe **PASS** na revisão de código `d5465e3`. **Não confundir esta folha com homologação já concluída.**

## Segurança de execução

- Rodar preferencialmente os **portais locais** de demonstração a partir do checkout homologado, sem login real e sem publicar dados ou executar deploy.
- Abrir **dois PowerShell separados** no checkout P4. No primeiro: `npm run dev:aluno -- --host 127.0.0.1 --port 5187 --strictPort`. No segundo: `npm run dev:servidores -- --host 127.0.0.1 --port 5188 --strictPort`. Acessar respectivamente `http://127.0.0.1:5187` e `http://127.0.0.1:5188`. Scripts verificados em `package.json` da branch P4.
- Alternativamente, comparar visualmente os portais V3 institucionais **apenas como versão anterior**, pois não contêm a correção P4 até um novo deploy aprovado.
- Não compartilhar prints/traces com nomes de docentes ou dados acadêmicos sem sanitização. Não usar cadastros reais para testes.

## Gates manuais obrigatórios

| ID | Gate | Procedimento verificável | Evidência | Resultado |
|---|---|---|---|---|
| M01 | Zoom 200% | Chrome/Edge em 200%, portal Aluno Grade e formulário; Servidores Auditoria e fluxo; verificar leitura/reflow e que nenhum botão fica inacessível | Nota descritiva + rota + sistema + navegador | PENDENTE |
| M02 | Zoom 400% | 400% em janela desktop, verificar menus, campos, modais, rolagem interna da tabela e retorno ao foco | Nota sobre controles acessíveis ou bug | PENDENTE |
| M03 | Espaçamento de texto | Aumentar altura de linha, entre caracteres/palavras e espaçamento entre parágrafos com ferramenta local; verificar sem truncar campos informativos | Estado visual e conteúdo legível | PENDENTE |
| M04 | Teclado físico | Sem mouse: Tab/Shift+Tab, Enter/Espaço, Escape, Home/End/setas; percorrer menus, abas, formulário, modal e Grade; verificar foco sempre visível | Sequência por rota e bloqueios | PENDENTE |
| M05 | Leitor de tela | NVDA/Firefox preferencial; VoiceOver/Safari se houver; conferir nomes de botões, feedback de erros, cabeçalhos/tabelas, foco e status | Ambiente, versão, rota, sintoma ou “sem achados” | PENDENTE |
| M06 | Dispositivo de toque | Celular ou emulação com gesto; conferir menus, controles, seleção da Grade, scroll local em Auditoria e áreas de toque | Equipamento + observações | PENDENTE |
| M07 | Revisão das 4 etapas do fluxo | Em claro/escuro, verificar coerência de chip Obrigatória/Eletiva/Livre, tags de status e leitura em 320/1440px | Texto com tipo de rótulo e tema | PENDENTE |
| M08 | Funcionalidade demonstrativa | Mensagem de prévia, ausência de persistência, ausência de envio acadêmico, comportamento sintético das interações | Rota e comprovação sem dados reais | PENDENTE |
| M09 | Revisão de regressão visual | Comparar portais V3 aprovados com checkout P4 em desktop/mobile, sem trocar identidade, marcas, sidebar nem fluxos de navegação | Parecer visual por público | PENDENTE |
| M10 | Governança CFUX-015 | Obter decisão institucional formal sobre exposição de docentes/grade 2027/1 em beta pública; se pendente, bloquear promoção pública | Responsável + decisão + data | PENDENTE |
| M11 | Gate de promoção | Revisar PR #9, plano de rollback, conta Cloudflare institucional correta, aprovação explícita para merge e eventual deploy separado | Decisão humana documentada | PENDENTE |

**Regra de decisão:** `APROVADO` somente com evidência de todos os gates obrigatórios executados e ausência de bloqueios. `APROVADO_COM_RESSALVAS` exige descrição, risco residual, responsável e aceite formal; `PENDENTE` não autoriza merge/deploy. Falta de ferramenta assistiva deve ser registrada como lacuna e não como PASS.

## Registro de execução

- Data e navegador/versão:
- Máquina e resolução / zoom:
- Portal e rotas:
- IDs de gates executados:
- Achados (passo a passo mínimo, sem identificadores acadêmicos):
- Riscos residuais:
- Responsável pelo parecer:
- Decisão de CFUX-015:
- Autorização para merge (sim/não):
- Autorização para deploy institucional (sim/não):

**Referências:** `docs/frontend-p4/VALIDACAO.md`, `MATRIZ_DE_HOMOLOGACAO.md`, `Contexto/rodadas/2026-11-14-023-gate-automatizado-p4-aprovado.md`.
