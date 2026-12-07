# Rodada 176 — correções da auditoria de segurança de 02/12

07/12/2026, Brasília. Feita pelo Claude a pedido do responsável ("Nosso banco de dados de fato precisa ser auditado e tudo deve ser registrado para quando o repositório ficar público. Mas continue a auditoria ainda."). É o primeiro passo da retomada da auditoria do banco e de segurança; os outros (nova passada em 0061–0071, encerramento dos critérios H/E da P3, decisões de sessão e HMAC, preparo do repositório público e parecer final) vêm em rodadas próprias.

Base: `main` em `5f9153e`. Branch `claude/seguranca-correcoes-20261207`.

Corrigidos: S-02, S-03, S-04, S-05, S-09, S-14, S-15, S-17, o lado do adaptador do S-01 e SEG-001 a SEG-006 (SEG-002 só no Worker). Mapa achado → correção → teste e o que fica aberto de propósito em [CORRECOES_20261207.md](../../docs/auditorias/seguranca-20261202/CORRECOES_20261207.md).

Testes no container: banco 401/403 na rodada completa e os dois arquivos ajustados depois dela 10/10 (com os 16 testes novos), laboratório 57/57, frontend 218/218, B7 no Chromium 2/2, B10 no Chromium 3/3, PDF.js e OCR com a CSP 1/1, telas do portal real no Chromium 5/6. A de Disciplinas (`disciplinas.browser.test.mjs`, célula “PSA9902 Antes: PSA9901”) falha igual na main `5f9153e`, sem estas mudanças.

Nenhuma publicação, migration remota, clasp ou dado real. Depois do merge: `-AtualizarPortais` no PC de casa (CSP e crons do portal da equipe) e colar `Codigo.js` e `Nucleo.js` no editor do adaptador.
