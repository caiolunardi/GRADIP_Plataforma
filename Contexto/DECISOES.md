# Decisões — GRADIP Plataforma

## D-001 — Repositório independente e privado (11/11/2026)
Evitar misturar um laboratório Cloudflare com os aplicativos Apps Script atualmente em produção.

## D-002 — Fluxo deliberadamente leve (11/11/2026)
Trabalhar diretamente na main; sem PR obrigatório, CI e suíte extensa no beta. Registrar apenas decisões, estado, pendências e rodadas úteis. Isto não é uma autorização para usar dados reais ou segredos no protótipo.

## D-003 — Interface antes do banco (11/11/2026)
Primeiro experimentar a identidade visual e as páginas com dados fictícios. Depois avaliar modelagem beta de banco relacional compartilhado. Não antecipar migrations ou OAuth.

## D-004 — Apps Script pode permanecer como auxiliar (11/11/2026)
Rotinas como emissão de e-mail, documentos e auditorias dependentes do Workspace não precisam ser reescritas sem ganho claro. Futuramente estudar comunicação segura por API/fila; não usar google.script.run diretamente na Cloudflare.

## D-005 — Google Sites como porta de entrada candidata (11/11/2026)
Buscar endereço institucional, mas não assumir que iframe com login funciona. Link em guia própria é alternativa válida. Sem alterações no Sites nesta etapa.

## D-006 — Stack provisória de baixo atrito (11/11/2026)
Para testar a aparência, usar Vite + JavaScript e CSS puros, sem framework e sem CI. Reavaliar antes da integração funcional se React/TypeScript trouxerem ganho efetivo.
