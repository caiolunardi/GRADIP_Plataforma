# Rodada 237 — Mestre em substituição (29/12/2026)

O responsável pediu a correção da ressalva de tela registrada na rodada 236. No `d18a567`, o servidor já permitia ao mestre administrar as substituições. A tela ocultava os comandos quando a mesma conta substituía a chefia.

## CAR-R04

Em `src/modules/servicos-destinos.js`, a tela combina o indicador de mestre de `ATE.CARGOS.MEUS` com o papel no setor de `ATE.CONFIG.CONSULTAR`. Preserva a indicação de quem está em exercício e aplica a mesma regra na aba, nos avisos e no afastamento. A substituta comum continua sem poder indicar outra pessoa. Configuração própria da etapa 1A, sem equivalente no legado. Nenhuma alteração no servidor, nas permissões, no banco ou no Apps Script.

## Provas com pessoas fictícias

- Os dois novos testes falharam antes da correção e passaram depois. A etapa frontend passou em 292 de 292 casos, incluindo os 34 de `chamados-1a.test.mjs`.
- No D1 local, o novo caso de `ate_confirmacao.test.mjs` confirmou as indicações do mestre pela aba e pelo afastamento. O servidor recusou a tentativa da substituta comum.
- Em Chromium com o serviço conectado ao D1 local, o mestre viu Indicar, Trocar pessoa, Mudar e Encerrar e indicou a substituta seguinte. Na vigência dela, os quatro comandos ficaram ocultos para ela.

Conferir CI e validação em contêiner do novo commit no [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154). As execuções de `d18a567` são históricas. Sem publicação ou observação real. Aguardar revisão e aceite.
