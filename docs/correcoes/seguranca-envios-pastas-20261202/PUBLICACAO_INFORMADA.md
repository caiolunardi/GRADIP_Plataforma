# Publicação informada — correções S-01 e SEG-007

02/12/2026, São Paulo. Registro das informações enviadas pelo responsável nesta conversa. Código publicado informado: `3c69a1457884d148e95d64a21d4b6a9701726e34` (merge do PR #72). Implementação revisada: `8adacc5ea47fb8bd8fad45c61ea4ee6c4764616a`.

## Integração e revisão

O Grok aprovou a integração das duas correções após testes locais, sem exigir ajuste. Parecer preservado na branch `audit/revisao-pr72-20261202`, commit `903b2bb`, em [PARECER.md](https://github.com/caiolunardi/GRADIP_Plataforma/blob/903b2bb/docs/auditorias/revisao-pr72-20261202/PARECER.md). O PR #72 foi integrado com merge e a árvore de produto foi conferida como idêntica à revisão aprovada.

## Workers — resultado recebido do operador

O responsável executou o roteiro fixado no merge `3c69a14`, em worktree separado, e enviou o resultado final abaixo:

```json
{
  "atualizacao_portal": "OK",
  "portais_publicados": 2,
  "urls": {
    "ALUNO": "https://gradip-plataforma-beta.gradip-usp.workers.dev",
    "EQUIPE": "https://gradip-servidores-beta.gradip-usp.workers.dev"
  },
  "banco": "PRESERVADO",
  "importacao_repetida": false,
  "migrations_aplicadas": 0,
  "migrations": 28,
  "formularios": "ATIVOS",
  "violacoes_fk": 0,
  "mestre_preservado": true,
  "envios": "CONFIGURADOS",
  "anexos": "ABERTOS",
  "emails_enviados": 0,
  "operacoes_drive": 0
}
```

Os contadores de e-mail/Drive são os declarados pelo operador de publicação; não constituem leitura independente de toda atividade externa.

## Apps Script

O responsável confirmou que a nova versão do Web App já está implantada, após a orientação para substituir e salvar Codigo.gs/Nucleo.gs e atualizar a implantação existente. O número da versão não foi fornecido e a implantação não foi consultada pelo agente.

Antes, a captura enviada mostrou execução manual de `cicloDoAdaptador` concluída sem erro e `tarefas: []`. Essa captura demonstra o resultado daquela consulta, não um envio real nem a versão do Web App. A confirmação posterior do responsável é a evidência recebida da implantação.

Em esclarecimento posterior, o responsável informou que não alterou os acionadores; permaneceram como estavam. Portanto, a etapa condicional de recriação não se aplica a esta publicação. O teste do campo de anexo no portal depende do B7, que ainda não usa os componentes nesta revisão.

## Alcance

Publicação informada pelo responsável, sem nova consulta do agente aos portais, Cloudflare, D1, Apps Script, Drive ou Gmail. Não houve declaração de homologação geral de produção. As sugestões não bloqueantes e os outros achados da auditoria continuam para a consolidação posterior.

Este fechamento altera apenas documentação e não exige novo deploy. Os resultados e hashes do pacote de implementação continuam referidos ao SHA revisado `8adacc5`.
