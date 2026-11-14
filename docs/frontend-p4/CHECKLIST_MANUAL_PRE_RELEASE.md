# GRADIP P4 — Checklist de homologação manual antes de integração/publicação

**Status:** aprovação expressa do responsável das Rodadas 1 e 2 (aceite agregado), snapshot 2027/1 declarado autorizado e PR #9 **autorizado para merge**. Automatização 86/86 Node + 286/286 Chromium/axe PASS na revisão de código `d5465e3`. Evidências individuais de NVDA/VoiceOver e outras verificações não discriminadas; não é certificação WCAG. **Deploy institucional não autorizado.**

## Segurança de execução

- Rodar preferencialmente os **portais locais** de demonstração a partir do checkout homologado, sem login real e sem publicar dados ou executar deploy.
- Abrir **dois PowerShell separados** no checkout P4. No primeiro: `npm run dev:aluno -- --host 127.0.0.1 --port 5187 --strictPort`. No segundo: `npm run dev:servidores -- --host 127.0.0.1 --port 5188 --strictPort`. Acessar respectivamente `http://127.0.0.1:5187` e `http://127.0.0.1:5188`. Scripts verificados em `package.json` da branch P4.
- Alternativamente, comparar visualmente os portais V3 institucionais **apenas como versão anterior**, pois não contêm a correção P4 até um novo deploy aprovado.
- Não compartilhar prints/traces com nomes de docentes ou dados acadêmicos sem sanitização. Não usar cadastros reais para testes.

## Gates manuais obrigatórios

| ID | Gate | Procedimento verificável | Evidência | Resultado |
|---|---|---|---|---|
| M01 | Zoom 200% | Chrome/Edge em 200%, portal Aluno Grade e formulário; Servidores Auditoria e fluxo; verificar leitura/reflow e que nenhum botão fica inacessível | Nota descritiva + rota + sistema + navegador | ACEITE AGRUPADO — zoom sem estouro relatado |
| M02 | Zoom 400% | 400% em janela desktop, verificar menus, campos, modais, rolagem interna da tabela e retorno ao foco | Nota sobre controles acessíveis ou bug | ACEITE AGRUPADO — zoom sem estouro relatado |
| M03 | Espaçamento de texto | Aumentar altura de linha, entre caracteres/palavras e espaçamento entre parágrafos com ferramenta local; verificar sem truncar campos informativos | Estado visual e conteúdo legível | ACEITE AGRUPADO — execução individual não discriminada |
| M04 | Teclado físico | Sem mouse: Tab/Shift+Tab, Enter/Espaço, Escape, Home/End/setas; percorrer menus, abas, formulário, modal e Grade; verificar foco sempre visível | Sequência por rota e bloqueios | ACEITE AGRUPADO — execução individual não discriminada |
| M05 | Leitor de tela | NVDA/Firefox preferencial; VoiceOver/Safari se houver; conferir nomes de botões, feedback de erros, cabeçalhos/tabelas, foco e status | Ambiente, versão, rota, sintoma ou “sem achados” | ACEITE AGRUPADO — leitor de tela específico não comprovado |
| M06 | Dispositivo de toque | Celular ou emulação com gesto; conferir menus, controles, seleção da Grade, scroll local em Auditoria e áreas de toque | Equipamento + observações | ACEITE AGRUPADO — equipamento não discriminado |
| M07 | Revisão das 4 etapas do fluxo | Em claro/escuro, verificar coerência de chip Obrigatória/Eletiva/Livre, tags de status e leitura em 320/1440px | Texto com tipo de rótulo e tema | ACEITE AGRUPADO — verificação individual não discriminada |
| M08 | Funcionalidade demonstrativa | Mensagem de prévia, ausência de persistência, ausência de envio acadêmico, comportamento sintético das interações | Rota e comprovação sem dados reais | ACEITE AGRUPADO — execução individual não discriminada |
| M09 | Revisão de regressão visual | Comparar portais V3 aprovados com checkout P4 em desktop/mobile, sem trocar identidade, marcas, sidebar nem fluxos de navegação | Parecer visual por público | ACEITE AGRUPADO — identidade visual aprovada |
| M10 | Governança CFUX-015 | Obter decisão institucional formal sobre exposição de docentes/grade 2027/1 em beta pública; se pendente, bloquear promoção pública | Responsável + decisão + data | SNAPSHOT AUTORIZADO — declaração do responsável; documento externo não anexado |
| M11 | Gate de promoção | Revisar PR #9, plano de rollback, conta Cloudflare institucional correta, aprovação explícita para merge e eventual deploy separado | Decisão humana documentada | MERGE AUTORIZADO — deploy permanece pendente |

**Parecer:** aprovação técnica da P4 pelo responsável **com ressalva de rastreabilidade manual**. A autorização M11 aqui é **somente do merge do PR #9**. A divulgação do snapshot foi autorizada conforme relato do responsável, não por documento institucional anexado. **A promoção Cloudflare requer autorização e plano de rollback próprios; não ocorreu.**

## Registro de execução

- Data local do aceite: 13/11/2026; navegador/versão individuais não especificados:
- Máquina e resolução / zoom:
- Portal e rotas:
- IDs com aceite agrupado: M01–M09; M10 autorizado por declaração; M11 merge expressamente autorizado:
- Evidência qualitativa: zoom sem nenhum estouro visual relatado; demais procedimentos não detalhados:
- Riscos residuais: ausência de evidência individual de tecnologias assistivas; comprovação institucional externa do snapshot não anexada:
- Responsável pelo parecer: responsável pelo projeto (manifestação em chat):
- Decisão de CFUX-015: autorizado pelo responsável; sem comprovante externo fornecido:
- Autorização para merge: **sim — explícita para PR #9 na main**:
- Autorização para deploy: **não — requer ato separado**:

**Referências:** `docs/frontend-p4/VALIDACAO.md`, `MATRIZ_DE_HOMOLOGACAO.md`, `Contexto/rodadas/2026-11-14-023-gate-automatizado-p4-aprovado.md`.
