# Rodada 080 — Diagnóstico manual do adaptador concluído

**Data:** 23/11/2026, America/Sao_Paulo. **Branch do auditor:** `audit/chatgpt-p0-banco-claude-20261115`, PR #15.

O responsável informou "rolou o true" e enviou imagem da execução de **diagnosticoIdentidade** no Apps Script dedicado. A tela mostra os arquivos `Codigo.gs`, `Nucleo.gs`, `appsscript.json` e o serviço Drive, com execução iniciada e concluída sem erro.

O JSON mostra audiência presente, emissor Google, validade, **email_verified true** e **tem_hd true**. Comparando as duas telas enviadas pelo responsável, a audiência do adaptador é diferente da do cliente Web do login. Nenhum ID, token, e-mail, valor de expiração ou captura é copiado ao repositório.

**Alcance da evidência:** obtenção e leitura manual do ID token dentro do Apps Script institucional. Não é prova de verificação de assinatura/audiência pelo Worker, autenticação do cliente no backend, execução no `doPost` anônimo, CORS ou operação de Drive/Gmail. A configuração do tipo de projeto Cloud também não é mostrada nessa tela; não se declara homologação integral da alternativa do projeto automático apenas por esse log.

**Próximo passo:** recursos Google fictícios (pasta raiz, RECEBIDOS, planilha vazia das âncoras e modelo simples) e propriedades do script. [Instruções](../../docs/auditorias/banco-p3-20261123/RECURSOS_GOOGLE_PROXIMO_PASSO.md). Guardar IDs e público no canal privado; não executar fila/gatilho/publicação nessa preparação.

Estado preservado: cliente Web criado com duas origens (rodada 079); D1 de homologação com 14 migrations, catálogo 5/5 e FK zero (rodada 078). Segredos, admissão inicial, publicação isolada e H/E permanecem pendentes para aceite integral do P3. Nenhuma alteração de código, merge, CI ou operação remota pelo auditor; D-040 e demais decisões preservadas.

[Resumo sem IDs](../../docs/auditorias/banco-p3-20261123/DIAGNOSTICO_ADAPTADOR_OK.json) · [Guia Google](../../docs/auditorias/banco-p3-20261118/GOOGLE_HOMOLOGACAO_INICIO.md).
