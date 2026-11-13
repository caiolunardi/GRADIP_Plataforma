# G — Jornadas

Execução somente por teclado em Chromium headless (Playwright 1.65), dados fictícios, preview local do SHA auditado. Evidência: `evidencias/08-jornadas.json` (passo a passo com foco e mensagens) e `02-teclado-foco-estado.json`. "Tabs" = pressionamentos de Tab até o alvo a partir do foco anterior.

Leitores de tela, dispositivos reais e usuários representativos: **NAO_EXECUTADO** (ver N). Jornadas que dependem de backend (protocolo real, notificação, permissão) não existem no produto e não foram tratadas como defeito.

## Portal do aluno

| ID | Jornada | Resultado | Observações | Achados |
|---|---|---|---|---|
| J-A1 | Abrir pedido de habilitação → Ajuda → preencher → Simular envio | Concluída | Link alcançado em 4 Tabs; Ajuda abre com foco em Fechar e ESC devolve o foco a "Ajuda" (bom); envio com só 1 campo preenchido exibe "Prévia concluída…" sem nenhum erro; título da aba não muda | GUX-005, GUX-003, GUX-008 |
| J-A2 | Exclusão: adicionar 3 disciplinas → remover a 2ª → limpar | Concluída com falhas | Adicionar move o foco ao novo campo (bom); após remover, restam "Disciplina 1" e "Disciplina 3" e o foco cai em BODY; "Limpar prévia" apaga sem confirmar | GUX-033, GUX-001, GUX-006 |
| J-A3 | Grade (390 px): escolher cenário 2026/2 → abrir ficha → fechar | Concluída com falhas | Após trocar o select o foco vai a BODY; 18 Tabs até o 1º card; ficha abre e devolve o foco ao card (bom); chip do cabeçalho segue "Prévia 2027/1" (e nem aparece em 390 px) | GUX-001, GUX-017 |
| J-A4 | Tema e modo de navegação (script 02) | Concluída com falhas | Escuro/claro persistem; Sistema acompanha o SO; seletor fica errado após mudança em outra aba; modo Abas persiste sem expor estado (K21, K22) | GUX-024, GUX-025 |
| J-A5 | Recuperação após navegação acidental (script 02) | Falha | Voltar ao formulário perde o preenchimento (K11) | GUX-006 |

## Portal de servidores

| ID | Jornada | Resultado | Observações | Achados |
|---|---|---|---|---|
| J-S1 | Abrir categoria → Pessoas → buscar → ficha → fechar | Concluída | 6 Tabs até a categoria (fechada por padrão), Enter abre; link alcançado; foco fica no link após navegar; ficha com retorno de foco | GUX-026 (item oculto até abrir categoria), GUX-003 |
| J-S2 | Gerenciador: trocar abas, buscar, "Ver pedido" (script 02) | Concluída com falhas | Foco a BODY após cada aba; sem setas; busca sem estado vazio (K05, K15) | GUX-001, GUX-004, GUX-022 |
| J-S3 | Fluxo da grade: rascunho → envio → conferência (ajustes, revisado) → consolidação (devolver, pronto) | Concluída com falhas | Todas as ações funcionam e as mensagens são honestas ("nada foi lançado no Júpiter"); foco cai em BODY após **todas** as 7 ações; nenhuma decisão pede confirmação; o toast é o único feedback | GUX-001, GUX-007, GUX-008, GUX-040 |
| J-S4 | Auditoria: buscar → Detalhar → ação demonstrativa | Concluída com falhas | Busca preserva foco/cursor (bom); "Detalhar" e a ação levam o foco a BODY; botões indistinguíveis | GUX-034, GUX-001, GUX-040 |
| J-S5 | Grade: semestre → dia → mapa de calor → célula → ficha (script 02) | Concluída com falhas | Foco perdido nos botões de grupo; célula do mapa mantém foco (bom); estado não sobrevive a recarregar (K06, K29) | GUX-001, GUX-036 |
| J-S6 | Diplomas/Estrutura: abas e filtros (script 02) | Concluída com falhas | Selects sem efeito (K16) | GUX-022 |

## Síntese

- 11 jornadas exercitadas (5 aluno, 6 servidores); todas chegam ao fim por teclado — **nenhum bloqueio total** —, mas 9 de 11 têm falhas de foco, feedback ou recuperação. As exceções (J-A1 e J-S1) ainda carregam GUX-003/005.
- O custo dominante para usuário de teclado é estrutural (GUX-001): cada ação devolve o usuário ao topo do documento.
- O protótipo comunica honestamente que nada é gravado (LUX-054 atendido nesse aspecto).
