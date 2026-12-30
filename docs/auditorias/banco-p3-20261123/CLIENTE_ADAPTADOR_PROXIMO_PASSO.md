# Login real aprovado; cadastrar a conta de execucao do adaptador

23/11/2026. Produto 5c8376c. O responsavel enviou login_p3 OK no navegador real: HTTP 200, EQUIPE, MANUAL, vinculada, cookie funcionou e DELETE 200/SUCESSO encerrou a sessao. A imagem mostra avisos COOP/window.postMessage que nao impediram esse ensaio; nao ha diagnostico da causa nem alteracao de cabecalhos nesta rodada. Isso prova esse fluxo de login/saida, nao todas as permissoes ou a homologacao integral do P3.

## Duas identidades distintas

- No PowerShell, informar **o e-mail institucional da conta que executou diagnosticoIdentidade no Apps Script**. E a conta executora institucional G-5, que autorizou os escopos do adaptador. Nao presumir seu endereco, nem usar o Gmail administrador nesse campo.
- No botao Google do painel, entrar com **o Gmail administrador ja admitido**. Essa sessao autoriza INT.CLIENTE.SALVAR pelo perfil int.ADMINISTRADOR; ela nao passa a ser a conta executora do Apps Script.

## O passo preparado

`preparar_cliente_adaptador_p3.ps1` confere a admissao local, pede a conta executora e cria `cliente-adaptador-plano.json` fora do Git, com e-mail e UUID da execucao. Retomadas reutilizam os dois; nao apagar ou alterar o plano para forcar outra tentativa. Usa o ID publico do cliente Web ja salvo e gera o codigo temporario do painel, copia-o e abre o portal dos servidores. O codigo pronto contem o e-mail institucional, mas nenhum token ou outro segredo do Worker; e local e nao deve entrar no Git.

No portal, Ctrl+Shift+J, Ctrl+V, Enter. O painel temporario executa: login Google no Worker; conferencias MANUAL/EQUIPE; POST `/api/operacoes/INT.CLIENTE.SALVAR` com cliente fixo ADAPTADOR_WORKSPACE, conta_execucao do plano, ativo true e execucao_id persistido; encerramento da sessao. Segue a receita original p3_cliente_adaptador.json. Sem SQL direto, migration, deploy ou mudanca nos arquivos do site.

O resultado do cadastro so e OK com HTTP 200, SUCESSO ou REPETICAO e retorno codigo ADAPTADOR_WORKSPACE, ativo=1 e configurado=1. O retorno nao expoe o e-mail. Esse sucesso tambem exercita a autorizacao real de INT.CLIENTE.SALVAR. A saida da sessao e registrada separadamente: cadastro OK com falha na saida nao e cadastro desfeito nem sessao encerrada. Em resposta incerta, preservar o plano e repetir o mesmo comando; o servidor confere o identificador/conteudo pela idempotencia auditada do P2/P3. Uma resposta REPETICAO sem resultado de sucesso confirmado e recusada pelo painel.

O painel imprime somente status, codigos, execucao_id e indicadores; nao imprime token, cookie, conta de execucao, e-mail do administrador ou resposta bruta. A chamada por API grava trilha pela unidade de trabalho do produto, com a politica de omissao DP-21. O preparo nao afirma que o banco foi alterado antes do retorno real do responsavel.

## Verificacao

16/16 controles com DOM/GSI/HTTP simulados: sucesso, repeticao, falta de perfil, NEGADO com HTTP 200, erro bruto omitido, HTML, falha de rede, retorno nao configurado, cliente errado, inativo, Gmail executor, UUID invalido, login recusado, vinculo divergente, falha de saida e rede no login. Entrada de credencial congelada aceita; callback duplicado nao repete a operacao. Nenhum e-mail/token nas saidas. PowerShell 5.1 inspecionado, nao executado neste Linux. Google e API reais pendentes para este cadastro.

## Depois

Com cliente configurado, executar cicloDoAdaptador manualmente no projeto institucional, conferir token/conta/politicas, tarefas e retorno antes do gatilho e dos ensaios subsequentes. Ainda faltam H/E, incluindo envio direto H-51 a H-56, parametros separados propostos e aceite integral do P3. Nao declarar Drive/Gmail, fila ou envio homologados pelo login nem pelo cadastro do cliente.
