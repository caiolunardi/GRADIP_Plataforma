# Rodada 199 — Etapa 3 da UX: demais telas dos servidores (17/12/2026)

Pedido do responsável (16/12/2026, 23h47): "Pode começar a etapa 3. Só deixe a grade horária de fora, tenho planos especiais pra ela."

Mesmo padrão das etapas 1 e 2: filtros numa linha, com o rótulo ao lado da caixa; listas em cards clicáveis inteiros, com a faixa de 4 px à esquerda; caixa de seleção ao lado do card quando há ação em lote; ajuda curta. Só apresentação. Regras, operações, permissões e campos não mudam. Grade horária fora.

## O que mudou

- **Comunidade IPUSP (Pessoas).** Busca, vínculo, ingresso, Buscar e Exportar CSV/PDF ficam na mesma faixa. Contagem, busca instantânea e filtros aplicados ficam numa linha. A tabela com "Abrir ficha" virou cards clicáveis (nome, Nº USP, e-mail, ingresso e etiquetas de vínculo; pendências da conferência em linha). A ficha continua página (precedente da Colação), em grade de três colunas, com os três vínculos lado a lado. Paginação só aparece com mais de 50 pessoas.
- **Formulários e períodos.** Ano, busca e situação numa linha. Cards clicáveis ("Configurar ›" ou "Consultar períodos ›"). Configuração mais curta: regime e "Recebimento habilitado" na mesma linha, semestres lado a lado.
- **Setores.** O cadastro não fica mais aberto no topo: "Novo setor" e o clique no card abrem a janela sobreposta (a mesma moldura da ficha do pedido, sem janela separada). Excluir fica na janela, só para setor sem uso. Lista em cards (sigla, nome, tipo, localização, telefone, e-mail, pessoas, situação).
- **Estrutura curricular.** Abas e botões menores, filtros com rótulo ao lado, ações em lote numa faixa, disciplinas em cards clicáveis (abrem a ficha) com a caixa "Escolher" ao lado. A situação só aparece quando não é "Ativa".
- **Regras curriculares.** Conjuntos em cards agrupados por habilitação.
- **Auditoria (prévia).** Faixa de título, aviso e indicadores mais baixos; filtros com rótulo ao lado.

`src/design/compacto.css` passa a valer também para `[data-pessoas-host]`, `[data-formularios-host]`, `[data-setores-host]`, `[data-estrutura-host]` e `[data-regras-host]`.

## Medidas (1440 px, dados fictícios)

| Tela | Antes | Depois |
| --- | --- | --- |
| Pessoas (lista) | 1.932 | 1.502 |
| Pessoas (390 px) | 3.684 | 2.466 |
| Pessoas (ficha) | 1.999 | 1.439 |
| Formulários | 1.560 | 1.189 |
| Formulários (config.) | 1.178 | 944 |
| Setores | 1.295 | 944 |
| Estrutura (7 disciplinas) | 2.212 | 1.380 |
| Estrutura (390 px) | 3.862 | 2.776 |
| Regras (4 conjuntos) | 1.213 | 1.012 |
| Auditoria | 2.303 | 2.079 |

## Verificação

- `npm test`: 242/242.
- Navegador: setores, pessoas, pessoas-reais (browser, central, disciplinas, formulários, regras, grade), colação (2/2), estrutura (browser, csp, pdf).
- `npm run verificar -- --sem-navegador`: 637 ok, 0 falhas até o limite de 10 min da sessão.
- Testes ajustados aos cards: "Abrir ficha de …", `.pes-cartao` no lugar de `tbody tr`, "Novo setor" antes do cadastro, Excluir dentro da janela.

Sem migration. Adaptador sem mudança. **Candidata para revisão; nada publicado.**
