# Rodada 176 — correções da auditoria de segurança de 02/12

07/12/2026, Brasília. Feita pelo Claude a pedido do responsável ("Nosso banco de dados de fato precisa ser auditado e tudo deve ser registrado para quando o repositório ficar público. Mas continue a auditoria ainda."). É o primeiro passo da retomada da auditoria do banco e de segurança; os outros (nova passada em 0061–0071, encerramento dos critérios H/E da P3, decisões de sessão e HMAC, preparo do repositório público e parecer final) vêm em rodadas próprias.

Base: `main` em `5f9153e`. Branch `claude/seguranca-correcoes-20261207`.

Corrigidos: S-02, S-03, S-04, S-05, S-09, S-14, S-15, S-17, o lado do adaptador do S-01 e SEG-001 a SEG-006 (SEG-002 só no Worker).

Decisões do responsável em 07/12/2026 (cartões nesta rodada): prazos de sessão mantidos; sem HMAC no adaptador; S-12 com o ano de ingresso do cadastro em TRT, HAB e EXC (outro ano só com divergência); S-13 com o botão “Sair de todos os lugares” no menu da conta. As duas últimas vão num segundo PR, porque o #91 (primeira entrega) foi mesclado antes delas. Mapa achado → correção → teste e o que fica aberto de propósito em [CORRECOES_20261207.md](../../docs/auditorias/seguranca-20261202/CORRECOES_20261207.md).

Testes no container (primeira entrega): banco 401/403 na rodada completa e os dois arquivos ajustados depois dela 10/10 (com os testes novos), laboratório 57/57, frontend 218/218, B7 no Chromium 2/2, B10 no Chromium 3/3, PDF.js e OCR com a CSP 1/1, telas do portal real no Chromium 5/6. A de Disciplinas (`disciplinas.browser.test.mjs`, célula “PSA9902 Antes: PSA9901”) falha igual na main `5f9153e`, sem estas mudanças.

Nenhuma publicação, migration remota, clasp ou dado real. Depois do merge: `-AtualizarPortais` no PC de casa (CSP e crons do portal da equipe) e colar `Codigo.js` e `Nucleo.js` no editor do adaptador.

S-12 e S-13 (segunda entrega): `seguranca_correcoes_20261207.test.mjs` 18/18. Suítes de TRT, HAB, EXC, períodos e Colação 304/306; as 2 falhas eram do `trt-liberacao.test.mjs`, que mandava 2024 com vínculo de 2023 e passou a mandar o ano do cadastro (7/7 depois). Login, autorização e auditoria do banco com o frontend 264/264. Telas do portal real no Chromium de novo 5/6, com a mesma falha antiga de Disciplinas.
