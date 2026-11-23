# Primeiro login real — ensaio temporario no portal dos servidores

23/11/2026. Admissao inicial confirmada pelo responsavel: APLICADA, tres perfis, auditoria REGISTRADA, catalogo 5/5, 14 migrations, FK zero, SQL privado removido. A pessoa/conta e o e-mail nao sao transcritos ao Git. O login Google ainda nao foi ensaiado.

## Procedimento

1. Executar `preparar_login_p3.ps1` no PC do preparo. Confere o resumo local da admissao, usa somente o ID publico GOOGLE_CLIENTES do arquivo privado ja salvo e substitui o marcador em login_console_p3.js. Nenhum outro segredo e inserido no JavaScript. Grava o codigo pronto localmente, coloca-o na area de transferencia e abre a origem HTTPS ja autorizada do portal dos servidores. Nao executa Wrangler ou SQL, nao publica nem muda a configuracao OAuth.
2. No portal aberto, pressionar **Ctrl+Shift+J** para abrir o Console, **Ctrl+V** e **Enter**. O codigo verifica a origem antes de criar um painel temporario no DOM. Fechar a pagina remove o painel; nenhum arquivo do site e alterado. Pode fechar o Console depois que o painel aparecer.
3. Clicar no botao Google do painel e escolher o mesmo Gmail admitido. A autenticacao acontece no Google. O retorno de identidade vai apenas ao endpoint fixo `/api/sessao` do Worker de homologacao, que valida a identidade.
4. O teste confere HTTP 200/SUCESSO, portal EQUIPE e vinculacao MANUAL. Depois envia DELETE para encerrar a sessao. Somente se esse encerramento autenticado funcionar, o resultado e `login_p3: OK`; login aceito com cookie/saida nao confirmados continua pendente. Ao final, clicar em **Copiar resultado** e enviar somente esse JSON.

O token nao e mostrado, gravado em arquivo, posto na area de transferencia ou impresso no Console pelo ensaio. Cookie HttpOnly fica sob controle do navegador. Nao sao copiados e-mail, sujeito Google ou resposta bruta no resumo. O callback nao grava dados no localStorage/sessionStorage. Qualquer mensagem do Google fora do resumo pode conter informacoes da conta e nao deve ser tratada como relatorio sanitizado.

Uma falha de rede depois do POST pode deixar uma sessao criada no servidor; o ensaio tenta DELETE mesmo nessa situacao. Se o cookie nao estiver disponivel ou o DELETE falhar, nao declara a sessao encerrada; registrar o resultado e diagnosticar. O prazo absoluto aprovado continua valendo. Sem bypass de politica do navegador, CORS ou consentimento Google.

## Validacao e limites

**12/12 controles locais**, com DOM, Google Identity Services e HTTP simulados: sucesso, Gmail recusado, credencial ausente, vinculo automatico, portal divergente, cookie ausente, falha de rede, HTML, falha de saida, motivo bruto omitido, origem divergente e cliente invalido. Callback repetido nao duplica chamadas; nenhum token aparece na saida. `controles_login_console.jsonl` e `VALIDACAO_LOGIN_CONSOLE.json`.

O roteiro para Chromium real com HTTPS/GSI/API interceptados esta em `teste_login_chromium.mjs`; a tentativa neste ambiente foi bloqueada antes da abertura por socket de processo nao permitido. **Nao e prova de navegador, CORS, cookie, Google ou homologacao real.** PowerShell 5.1 foi inspecionado, nao executado neste Linux. O proximo resultado e do navegador real do responsavel.

Referencia primaria consultada em 23/11/2026: [Google Identity Services, initialize/callback/renderButton](https://developers.google.com/identity/gsi/web/reference/js-reference). O ensaio segue o callback e o cliente Web do roteiro original; dispensa copiar o token exibido pela antiga login_ensaio.html para arquivos de credenciais neste primeiro teste.

Depois do login: cadastro do cliente do adaptador pela API com conta institucional de execucao, ensaio do ciclo, H/E e aceite integral do P3. Este teste nao prova autorizacao de todas as operacoes ou integracao com Drive/Gmail e nao substitui H-51 a H-56.
