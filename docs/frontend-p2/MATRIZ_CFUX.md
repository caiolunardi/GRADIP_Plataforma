# P2 — rastreabilidade do parecer P0 e da norma LUX

Fonte: backlog F2 e matriz CFUX do P0 na branch chatgpt/p0-parecer-consolidado-frontend-ux-20261113. O significado de **implementado** é somente código existente, não resultado de homologação de acessibilidade.

| Onda | CFUX | LUX | Resultado em código | Evidência ainda necessária |
|---|---|---|---|---|
| F2-01 | CFUX-002 | 031/032 | Dialog com foco, inert e Escape | browser, leitor de tela |
| F2-02 | CFUX-004/024 | 031/042/044 | Tabs e ToggleGroup, nome Menu/Abas | teclado real |
| F2-03 | CFUX-005/006/007/008 | 050/051/052/054/055/022 | required, erro persistente, DirtyGuard e Toast | validação real com leitor de tela |
| F2-04 | CFUX-011/020/031 | 032/063/004/093 | caption, th scope, tabela rolável, EmptyState; sem DEMO-006 fabricado | zoom 200/400 e filtros |
| F2-05 | CFUX-009/010 | 033/031/091 | heatmap n3 5.17:1 no claro, 5.33:1 no escuro; label do alternador | axe e medição dos demais pares |
| F2-06 | CFUX-016/023 | 054/110/021/022 | fonte de Grade não oficial, chip mobile; tema segue P1 | duas abas, 320/390 px |
| F2-07 | CFUX-019/021/030/032 | 010/011/004/093 | ficha inexistente, fallback docente, movimento reduzido | fixtures alteradas |
| F2-08 | CFUX-025 | 042/044 | menu original preservado; chip visível | jornada de descoberta mobile |
| F2-09 | CFUX-036 | 021/111 | CSS separado importado após estilos legados | regressão visual claro/escuro |

**Não encerrados:** CFUX-014 (headers/CSP), CFUX-018 (lockfile/build SHA), varredura integral de contraste, testes assistivos, descoberta mobile e regressões com dados grandes. Parecer P0 e norma LUX não foram modificados. Permissões, dados reais e D1 pertencem a trabalho independente.
