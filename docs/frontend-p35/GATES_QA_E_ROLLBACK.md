# P3.5 — Gates de qualidade, teste visual, integração e rollback

**Atualização de release institucional (13/11/2026):** o Wrangler 4.162.0 publicou os builds Vite 7.3.8 (42 módulos cada) na conta `gradip@usp.br`, com seleção explícita do Account ID `80fa192357019bda58d1f7812ca2d8d9`. **Aluno** `gradip-plataforma-beta.gradip-usp.workers.dev`, Current Version ID `4d07ceee-f550-4865-8e2c-a1a1dc64e7cf` (segundo deploy e último); **Servidores** `gradip-servidores-beta.gradip-usp.workers.dev`, ID `3223561d-b114-43ac-bf82-78ccd931852c`. O incidente de destino incorreto foi resolvido **no deploy**. As ressalvas antigas de URL Lunaris abaixo representam etapas anteriores. **Não há evidência ainda de smoke/browser, axe/AT/zoom e QA P4.** A conta Lunaris pode conter duplicatas, remoção exige autorização separada.


**Deploy V3 em 13/11/2026 — confirmado por logs do usuário, destino requer verificação.** `main@f1637511`, Vite 7.3.8: Aluno/Servidores **42 módulos compilados cada, PASS**; Wrangler 4.162.0 `Deployed` ambos. Version IDs: Aluno `b9b10bec-b933-4c56-ae14-b29840c7956a`, Servidores `16bc5cd8-98c6-4cd8-84b8-8903e9056476`. **Os novos hosts são `*.lunarisgestaodetrafego.workers.dev`, enquanto a P2 foi publicada em `*.gradip-usp.workers.dev`.** Os configs não fixam `account_id`. Não encerrar gate de release sem verificar conta/URLs, smoke público e eventuais sites anteriores. Build laboratório e homologação P4 ainda pendentes.


**Novidade 13/11/2026:** responsável informou que **todos os testes passaram no PowerShell** após a consolidação. Este é aceite do resultado relatado, não log de 68 casos/Node com SHA. Três builds Vite e publicação Cloudflare **não estão confirmados** nessa mensagem. Gate formal de acessibilidade P4 continua pendente.


**Status atualizado em 13/11/2026:** integração de P3 (#7) e P3.5 (#8) à `main` confirmada, após aprovação visual. Gate G3 de integração GitHub concluído; **gate G1 (68 Node + 3 builds), gate G2 (QA completo) e publicação Cloudflare ainda não comprovados/executados**. Os passos abaixo sobre branch e merge são históricos; para a próxima prova usar `git switch main` e `git pull --ff-only origin main`.


**Situação:** não homologada. Implementação visual em branch empilhada na P3. Os Workers públicos continuam com P2, a menos que novo log demonstre atualização posterior.

## Gate G0 — escopo, base e segurança

- [x] Branch separada `feat/p35-design-system-v3-20261113`, baseada na P3 `3db990ae...`.
- [x] Arquitetura dos componentes P1/P2 mantida; alterações de markup restritas aos atributos de design.
- [x] Token original institucional `--gradip-*` e logos não alterados.
- [x] Sem integração com backend, API, banco, OAuth, Apps Script, migradores ou Cloudflare.
- [x] Showroom com dados inventados e sem rede, `noindex` e sem persistência.
- [ ] Confirmar compare do PR contra P3 com revisão humana dos arquivos.

## Gate G1 — automação em checkout real

```powershell
git fetch origin
git switch feat/p35-design-system-v3-20261113
git pull --ff-only
npm install --package-lock=false
npm test
npm run build:aluno
npm run build:servidores
npm run build:laboratorio
```

- **Esperado:** 68 testes declarados P1–P3.5, sem falhas; 3 builds Vite concluídos. Não afirmar estes resultados antes da saída do PowerShell.
- Os 16 testes novos V3 foram executados apenas em V8 isolado com asserções simuladas: 16/16 PASS. Não é substituto de Node.
- O `design-lab.html` não deve ser usado como entrypoint da SPA publicada; confirmar que não foi inadvertidamente incluído no diretório `dist/aluno` ou `dist/servidores`.
- Comparar tamanho de CSS/JS com os builds P3, sem impor otimização prematura. Investigar crescimento de CSS gzip elevado em relação ao ganho de layout; metas específicas depois de medir.

## Gate G2 — experiência visual

Matriz mínima, sempre com **Claro e Escuro**, e Sistema quando há preferência do SO:

| Cenário | Local | Verificação |
|---|---|---|
| V3-01 | showroom | todos os blocos, logos, contraste, dark e system |
| V3-02 | Servidores > Painel | cards, topbar e sidebar; nenhuma área cortada |
| V3-03 | Servidores > Pessoas | filtro/tabela/ficha; foco, hover e estados |
| V3-04 | Servidores > Habilitações | Tabs, tabela, vazio e ação demo |
| V3-05 | Servidores > Estrutura | subtelas, campos, leitura de tabelas |
| V3-06 | Servidores > Diplomas | painéis, forms, modal/etapas |
| V3-07 | Aluno > Solicitações | entrada, escolha de cinco procedimentos e Grade |
| V3-08 | Aluno > Abertura | required, erros, progresso, descartes |
| V3-09 | Aluno > Colação | uploads ilustrativos, tipografia e longa descrição |
| V3-10 | Aluno e Servidores > Grade | Semana/Agenda/Calor, períodos, cartão e modal |
| V3-11 | Servidores > Auditoria | header, tabela e painel de detalhes |
| V3-12 | Servidores > Secretaria/Docente | status, contagem, validações e ratificação demo |
| V3-13 | Navegação por abas vs sidebar | rotas e acessibilidade intactas |
| V3-14 | Tema Sistema | alteração SO enquanto a tela está aberta |
| V3-15 | Mobile e reflow | 320/360/390/480/768/1024/1440; zoom 200/400 |
| V3-16 | Teclado, leitor de tela e axe | foco, tablist/tabpanel, modal, formulário, anúncios |

**Aceite por cenário:** PASS, FAIL ou OBS, ambiente/navegador, SHA, largura, tema e screenshot quando necessário. Falha em foco, modal, navegação ou ilegibilidade essencial bloqueia o merge. Preferência estética pode motivar outra rodada sem representar automaticamente uma falha técnica.

## Gate G3 — integração em ordem

1. O responsável já relatou testes da **P3** em ambos os localhost; isso não é autorização formal de merge do PR #7.
2. Revisar e integrar a P3 **somente após aceite humano específico**, preservando o SHA e a documentação.
3. **Depois** retargetear/revisar o PR da V3 para `main` e verificar se a base está atualizada, sem misturar futuras mudanças de banco.
4. Repetir G1/G2 no commit final do PR V3, obter aceite humano da estética V3 e autorização de merge.
5. Fazer deploy apenas após autorização explícita, separando os Workers de Aluno e Servidores, guardando `Current Version ID` de cada um e executando smoke dos URLs.

## Rollback

**Antes do merge:** abandonar/revisar a branch, sem afetar P2 publicada. **Após merge:** revert do PR V3 inteiro; retirar `data-design-system` e as quatro importações CSS em conjunto. A P3 é funcional/UX anterior e não deve ser revertida incidentalmente.

**Após deploy:** se houver regressão grave, interromper e voltar à versão anterior dos Workers de forma coordenada, registrando versões. Não usar revert parcial de CSS enquanto a regra acadêmica e os dados não estiverem envolvidos.

## Ressalvas vigentes

- Não existe screenshot capturada nem medição de CSS computado nesta sessão.
- 16 testes V8 isolados não são execução real de Node, Playwright/axe, Chrome ou tecnologia assistiva.
- Novos estilos V3 **não** encerram CFUX-036 da cascata histórica; limpeza global exige uma rodada própria com baseline visual.
- G05–G07 do Lunaris DEV e a norma LUX não são modificados pela P3.5.
