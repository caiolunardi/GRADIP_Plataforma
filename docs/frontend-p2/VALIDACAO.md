# Validação e gate de integração — P2

## Evidência de publicação efetiva — 13/11/2026 (atualização posterior)

O responsável enviou logs da estação Windows após `git switch main` e `git pull --ff-only origin main`; checkout `2a290e59066e50762836663ae1c67fee4c5385e0`.

- **Aluno:** `npm run build:aluno` PASS (Vite 7.3.8; 34 módulos; 115,29 kB JS e 68,21 kB CSS); `npx wrangler deploy --config wrangler.jsonc`: upload de 3 arquivos e deploy `gradip-plataforma-beta` confirmado, versão `ea77deca-cba5-4e72-b7aa-c1ed70f2d5df`.
- **Servidores:** `npm run build:servidores` PASS (Vite 7.3.8; 34 módulos; 115,30 kB JS e 68,21 kB CSS); `npx wrangler deploy --config wrangler.servidores.jsonc`: upload de 3 arquivos e deploy `gradip-servidores-beta` confirmado, versão `0ff61684-8eeb-4c52-892b-791c5050db59`.
- **Estado:** P2 **mergeada e publicada** nos dois Workers conforme logs. Não inferir `npm test` 36/36 nem teste laboratório, axe, navegador público/AT pós-deploy: tais resultados não aparecem nesta evidência.

Os trechos históricos abaixo que declaram publicação “pendente” representam um **corte anterior** e estão superados exclusivamente quanto aos dois deploys confirmados acima.


## Atualização após aceite (13/11/2026)

- Responsável informou “tudo perfeito, pode fazer merge e deploy” após receber instruções de testes da P2. Não foi fornecida saída detalhada de `npm test`, builds ou axe desta P2: não atribuir resultados numéricos sem logs.
- **PR #6 efetivamente mergeado:** `main@80018b64e2d86b6b44f14e40468ddbe25b426da7`. Nenhum código de Worker ou banco alterado.
- **Deploy P2 autorizado, porém ainda pendente:** a conta Cloudflare não está conectada à sessão do agente. Publicação deve ocorrer na máquina do responsável via `npm run deploy:aluno` e `npm run deploy:servidores`. Registrar versões e validar ambos os sites.
- Se surgirem defeitos após o deploy, registrar regressões e revert em PR específico, não alegar ausência absoluta de bugs.


**Executado nesta sessão em V8 isolado (não Node real):** 24/24 testes em testes/frontend/components-p2.test.mjs, 20/20 rotas renderizadas com shell, sintaxe do controlador após substituição exclusiva de import.meta no ensaio. Contraste de texto do mapa de calor: #2563eb/#fff = 5.169:1 e #286db4/#fff = 5.334:1.

A P1 tinha 12 testes aprovados no PowerShell do responsável. A P2 adiciona 24: **36 testes declarados**. Não declarar 36 PASS sem executar npm test no checkout. Os 3 builds da P1 também não substituem os builds P2.

## Gates P2 pendentes

1. Node em checkout real: npm test — exigir 36 testes, 0 falhas.
2. Compilar 3 públicos: npm run build:aluno; npm run build:servidores; npm run build:laboratorio.
3. Chrome/Firefox: modais, Tabs, formulário fictício e docente, dirty state, Toast, filtros e tabelas.
4. Playwright/axe: rotas principais em 7 larguras (320, 360, 390, 480, 768, 1024 e 1440) e temas claro/escuro.
5. Leitor de tela e teclado real: Tab/Shift+Tab/Enter/Escape/setas/Home/End, descrição de campo e anúncio de erro.
6. Reflow e zoom 200/400, captura de regressão visual.
7. Após resultados, revisão do PR e aceite humano para merge; deploy Cloudflare exige autorização e verificação posterior dos dois Workers.

**Veredito:** implementação e prova funcional isolada concluídas; P2 não homologada em DOM/WCAG. Sem autorização implícita de merge ou deploy.
