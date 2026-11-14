# P4 — Reprodução local no Windows PowerShell 5.1

## Etapa atual — testes automatizados concluídos (14/11/2026)

Todos os comandos previstos foram executados pelo responsável na revisão `d5465e3`: **86/86 Node, 3/3 builds, 6/6 @fix e 286/286 Playwright/axe**; relatório `reports/p4/RESUMO.md` com 0 falhas. **Não há necessidade de repetir a matriz** sem alterações de código ou nova evidência de regressão.

Próxima fase: `docs/frontend-p4/CHECKLIST_MANUAL_PRE_RELEASE.md` e decisão independente de divulgação CFUX-015. Se for realizado outro commit de código antes de promoção, repetir os gates adequados no novo SHA. Nenhum comando Wrangler ou merge está autorizado neste estágio.



## Reteste direcionado P4-011 após a matriz 258/285 (13/11/2026)

As 27 falhas atuais são apenas `axe color-contrast` nos tipos/chips do Fluxo em **tema claro**. A correção deste PR acrescenta **P4-RN06** (Node) e **P4-F06** (Playwright). Não há motivo para repetir instalação de Chromium.

```powershell
cd D:\Projetos\GRADIP_Plataforma
git status
git fetch origin
git merge --ff-only origin/feat/p4-homologacao-ux-a11y-20261113

npm test
npm run build:aluno
npm run build:servidores
npm run build:laboratorio

# Primeiro: somente regressão nas 4 etapas em 360 e 1440px/light
npx playwright test -c playwright.p4.config.mjs --grep P4-F06 --reporter=list

# Segundo: as 6 regressões dirigidas
npm run test:p4:fix

# Terceiro: somente com tudo verde, a matriz final
npm run test:p4:all
npm run test:p4:report
```

Metas: `npm test` **86**, builds **3**, `F06` **1** (8 scans axe internos), `@fix` **6**, `test:p4:all` **286**. O reporter substitui resultados em `reports/p4`; copiar a síntese anterior se quiser manter a comparação 258/285. **Falha de contraste não pode ser suprimida para obter verde.** Não executar Wrangler nem publicar anexos com nomes acadêmicos sem inspeção.



## Gate após aprovação do F04 no Chromium (13/11/2026)

Já confirmado em `6ed253e`: `npm test` **85/85 PASS**, `P4-F04` **1/1 PASS** em 320px/light e 480px/dark. **Não repetir F04 isolado** sem motivo. Próxima bateria na MESMA revisão:

```powershell
cd D:\Projetos\GRADIP_Plataforma
npm run test:p4:fix
npm run build:aluno
npm run build:servidores
npm run build:laboratorio
npm run test:p4:all
npm run test:p4:report
```

Esperados: cinco fixes, 3 builds, **285 casos completos** no browser. `test:p4:report` deve ser executado **após** `test:p4:all` para refletir a execução completa; a saída fica em `reports/p4/RESUMO.md`, ignorada pelo Git. Se algum teste falhar, registrar seu identificador/resultado e a síntese do relatório sem divulgar dados acadêmicos. Playwright inicia os dois servidores em localhost e não publica nada na Cloudflare.



## Reteste focal F04 — revisão de largura intrínseca do grid (13/11/2026)

Último log recebido: **85/85 Node PASS**, **4/5 @fix Playwright**; apenas `P4-F04` Auditoria 320px/light apresentou **317px** de overflow global. Nova correção foi aplicada na branch após essa execução e não foi homologada em browser.

```powershell
cd D:\Projetos\GRADIP_Plataforma
git status
git fetch origin
git switch feat/p4-homologacao-ux-a11y-20261113
git merge --ff-only origin/feat/p4-homologacao-ux-a11y-20261113
npm test
npm run build:aluno
npm run build:servidores
npm run build:laboratorio
npm run test:p4:fix
```

Se F04 ainda falhar, consultar o anexo `auditoria-overflow-320-light.json` (dentro de `reports/p4/artifacts/`) junto ao relatório de erro e informar as classes que ultrapassaram a viewport; não publicar a trace com dados sem revisão. Se 5/5 passarem, executar `npm run test:p4:all` e `npm run test:p4:report` (285 casos). Não executar Wrangler.

---

## Reteste direcionado após 67 achados na primeira matriz

Na primeira execução, houve **80/80 Node, 3/3 builds, 13/13 smoke e 213/280 na bateria completa**. Não repetir instalação do Chromium se já estiver presente. O PR #9 agora contém correções da Grade, Auditoria e Fluxo, **cinco testes Node adicionais (total 85)** e cinco cenários de regressão `@fix` (**285 browser no total**). Não executar Wrangler ou deploy.

```powershell
cd D:\Projetos\GRADIP_Plataforma
git status
git fetch origin
git switch feat/p4-homologacao-ux-a11y-20261113
git pull --ff-only

# Primeiro: confirmar contratos e recompilar após a correção
npm test
npm run build:aluno
npm run build:servidores
npm run build:laboratorio

# Segundo: 5 verificações específicas das correções (Chromium + axe)
npm run test:p4:fix

# Terceiro: somente após analisar correções locais, rodada completa
npm run test:p4:all
npm run test:p4:report

# Relatório: D:\Projetos\GRADIP_Plataforma\reports\p4\RESUMO.md
```

Se `test:p4:fix` falhar, envie o caso P4-Fxx e o resumo do erro antes de rodar tudo. O `test:p4:all` **sobrescreve os resultados locais da primeira rodada**, portanto o resumo anterior deve ser preservado fora da pasta `reports/p4` caso queira guardar comparativo. Os traces/screenshot podem conter nomes do snapshot 2027/1 e não devem ir ao repositório ou ser enviados sem sanitização.

---

## Pré-requisito seguro

O repositório privado já está clonado. Execute na pasta real; use `git status` primeiro para não perder alterações. **Não executar Wrangler/deploy:** P4 ainda está em branch de homologação. Os testes usam localhost e não fazem operações reais.

```powershell
cd D:\Projetos\GRADIP_Plataforma
git status
git fetch origin
git switch feat/p4-homologacao-ux-a11y-20261113
git pull --ff-only

# Instala dependências de desenvolvimento já fixadas em package.json.
# Não cria lockfile fictício (pendência CFUX-018 ainda aberta).
npm install --package-lock=false

# Primeiro uso: instala o Chromium compatível com o Playwright fixado.
npx playwright install chromium

# Unidade/contrato: esperado 85 casos P1–P4 após a correção
npm test

# Builds de prevenção de regressão para os três modos
npm run build:aluno
npm run build:servidores
npm run build:laboratorio

# Primeiro corte: 13 jornadas representativas em browser real
npm run test:p4:smoke
```

Os dois servidores Vite de teste são iniciados e encerrados pelo Playwright nas portas **5187** (Aluno) e **5188** (Servidores). Não abra outros serviços nessas portas. A suíte falhará em vez de reutilizar servidores existentes.

### Matriz e relatório final

Quando as jornadas `@smoke` estiverem analisadas, execute:

```powershell
# P4 completa: 266 matriz/axe + 13 smoke + 1 perf + 5 fixes = 285 testes
npm run test:p4:all

# Gera RESUMO.md local com SHA, número real de testes e falhas
npm run test:p4:report
```

O relatório fica em `reports/p4/RESUMO.md`, e os anexos (falhas, screenshots e traces) ficam em `reports/p4/`. A matriz completa pode ter duração significativa porque executa axe em **cada** combinação (266 scans). É adequado começar por smoke antes de rodar a suíte completa. Um resultado FAIL significa trabalho de correção, não desperdício do teste.

**Atenção:** as invocações `test:p4:smoke` e `test:p4:all` reescrevem o arquivo JSON do Playwright; o relatório final deve ser gerado **logo após test:p4:all**, não após teste parcial. Para investigar somente a matriz use `npm run test:p4:matrix`; para o benchmark `npm run test:p4:perf`.

### Gate manual de acessibilidade

- Verificar 320/360/390/480/768/1024/1440 px em Claro e Escuro, inclusive modo de menu Abas/Sidebar, conteúdo longo e labels.
- Zoom real no navegador 200%/400% e espaçamento aumentado: painel, formulário, tabela, Grade Agenda/Semana/Calor e modal.
- Tab/Shift+Tab/Escape, Home/End/setas em abas e filtros, retorno do modal, foco após navegação e retirada de linha, avisos de erro.
- NVDA + Firefox (Windows) e VoiceOver + Safari (em Mac/iOS quando disponível): mensagens de erro, Toast, modal, Tabela, Grade, fluxo e Auditoria. Não afirmar passagem se não testado.
- Documentar **PASS/FAIL/OBS por cenário, browser/version, viewport, tema, SHA, ambiente e reprodução**. Usar dados fictícios; capturas podem conter nomes de docentes do snapshot e não devem ser postadas sem sanitização/aprovação.

### Como compartilhar comigo

Prefira colar o final de `npm test` e o texto `reports/p4/RESUMO.md` (retire dados pessoais dos erros). Se um teste falhar, envie o identificador P4-S/P4-M e mensagem resumida. **Não envie arquivo trace/video/print de Grade com nomes de docentes sem revisão de sigilo.**

### Política operacional

- O resultado de `npm test` não é o resultado de `test:p4:all`.
- Os novos testes são dependências de desenvolvimento, **não** alteram o bundle de produção por import estático.
- Sem lockfile versionado ainda: versões diretas de Playwright/axe estão fixas, mas dependências transitivas e instalação geral ainda não são totalmente determinísticas. Não declarar CFUX-018 encerrado.
- Scripts de deploy da GRADIP permanecem inalterados. Quando houver mandato de promoção P4, conferir \`gradip@usp.br\` e a conta institucional explicitamente **antes** de qualquer Wrangler.
