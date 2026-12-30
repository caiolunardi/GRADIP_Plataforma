# Rodada 072 — P3: usuários Gmail e mandato 12

Data: 18/11/2026. Autor: ChatGPT, revisor independente.
Repositório: caiolunardi/GRADIP_Plataforma. Branch de auditoria: audit/chatgpt-p0-banco-claude-20261115.

## Requisito recebido

O responsável informou que sua conta e as contas das pessoas que usarão o portal são Gmail. Registrada D-048: público OAuth Externo e suporte a Gmails autorizados pelo GRADIP. É requisito novo em relação à propriedade pessoal do cliente da D-047.

## Conferência e limites da evidência

Inspecionado o PR #22 no SHA `2a904de5e6c2fe79e2bd1e6343dda56e241f8c39`:
- `api.mjs:75` fornece os domínios ao verificador de login.
- `google.mjs:72–73` exige `hd` permitido e e-mail correspondente. Gmail pessoal não atende ao contrato atual.
- `modulos/ace.mjs:30,55–69` vincula automaticamente por e-mail de contato; o novo fluxo deve impedir que esse caminho permita assumir pessoa privilegiada por mera edição de contato.
- O schema já admite `dominio_hospedado = NULL`.

A documentação oficial confirma Externo para outras contas Google, a distinção Gmail/Workspace e a exceção dos escopos básicos à lista de teste. Esta rodada fez inspeção estática, não reexecução da suíte nem autenticação real.

## Entregas

- D-048, ATUAL e PENDENCIAS atualizados.
- [Mandato 12](../../docs/auditorias/banco-p3-20261118/MANDATO_12_GMAIL.md) para implementação local pelo Claude em commits novos no PR #22.
- [Guia Google](../../docs/auditorias/banco-p3-20261118/GOOGLE_HOMOLOGACAO_INICIO.md) revisado para substituir a recusa genérica de Gmail no H-04.
- Recomendação técnica: admissão explícita, revogável, auditável e vinculada ao sujeito estável, preservando perfis, escopos, DP-02 e bloqueio/revogação na transação.

## Estado de saída

D1 permanece com as 13 migrations aplicadas da rodada 068; são imutáveis. Se necessário, evolução por 0046 e teste de expansão de P3 povoado. O preparo `2a904de` aguarda revisão após a entrega, antes de publicação. O responsável pode concluir Branding/cliente Web Externo.

Sem alteração do código ou da branch do Claude; sem merge, deploy, CI ou operação remota pelo auditor. Nenhum usuário real cadastrado, segredo configurado ou Gmail homologado. D-040 e demais decisões preservadas.

## Próximo responsável

Caio encaminha o mandato 12 ao Claude; Claude implementa e registra o SHA testado/resultados locais; ChatGPT reaudita. A homologação real continua com o responsável, conforme D-040.
