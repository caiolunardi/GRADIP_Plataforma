# Fronteira de segurança da renderização — P1

**A técnica `innerHTML` não foi proibida.** O risco depende da fonte e do contexto de cada interpolação. `renderPage`, `renderShell` e módulos continuam devolvendo strings HTML; esta P1 introduz uma única função `esc` e uma API `safeHtml` para novos componentes. P2 deverá tratar os helpers de trusted fragments e os demais pontos, com migração por família.

## Mudanças realizadas

- Quatro cópias de regex `esc/escapeHtml` substituídas por import de `src/ui/escape.js` em `render.js`, `grade-preview.js`, `grade-workflow-preview.js` e `auditoria-preview.js`.
- `render.js` mantém `export { esc }` para compatibilidade; IDs `data-id` de pessoas e `periodo/creditos` são escapados.
- `grade-workflow-preview.js`: campos `d.id`, `x.id`, `d.semestre`, `d.creditos` e texto de dia passado por `escapeHtml` nas concatenações de HTML. Dados digitados do formulário docente já tinham escape e não foram reescritos.
- `safeHtml` usa tagged template e sempre codifica placeholders como **texto**, inclusive dentro de `attr="..."`; é proibido usar placeholders de atributo inteiro, nomes de tag, URLs, CSS ou JavaScript inline. HTML literal do template é tratado como confiável e só pode vir do código revisado.
- `renderViewFeedback` também escapa mensagens, sem usar `innerHTML` com resposta de API.
- `renderSafely` não imprime stack, inputs ou IDs sensíveis na UI em caso de erro.

## Entradas e sinks a revisar antes do backend

| Fonte | Sink | Estado P1 | Regra futura |
|---|---|---|---|
| Catalog/People demo `id`, período/créditos | text/quoted attr em `render.js` | Corrigido nos pontos verificados | novo dado de API precisa tipo/esquema e escape por contexto |
| Workflow `id,semestre,creditos,dia` | atributos `data-id/data-course-id`, texto de tabela/cartão | Corrigido nos padrões `'+field+'` | garantir que não restem fontes não confiáveis em outros templates |
| Grade, Auditoria | `esc` de texto/attrs | centralizado, sem mudança de regras | regressão com fixtures hostis |
| `button(label,action,type,extra)`, `panel(title,...)`, `note(text)` | recebem HTML literal confiável de chamadas do próprio código | **não migrado** para `safeHtml` | separar `TrustedMarkup` de `Text` ou trocar por DOM APIs; não passar dados de backend a argumentos `extra` |
| URLs, `href` e hash | navegação por catálogo | constante/rota canônica | validar protocolo/origem quando incorporar URLs externas |
| CSS inline `style` em layout da Grade | valores derivados de algoritmo local | não modificado | não inserir valor CSS externo sem validação de unidade/faixa |
| Eventos demonstrativos e dados 2027/1 | strings do bundle | origem fornecida / não oficial | autoridade humana define exposição; não é validação automática do browser |

## Ensaios dirigidos

A rodada P1 executou em funções JS isoladas a compilação/render de 20/20 entradas, além de um ID de Pessoa e um ID do Workflow contendo `<img src=x onerror=...>` em estado sintético e verificou que a tag ficou escapada. Os **testes versionados** em `tests/frontend/foundation.test.mjs` devem ser rodados por Node em checkout real e depois por Playwright em DOM. Não declarar vulnerabilidade explorável no beta nem ausência definitiva de XSS apenas com esse teste.
