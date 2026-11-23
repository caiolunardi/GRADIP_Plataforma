# Admissao do Gmail de teste — preparo do H-51

Base do produto: `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. Somente homologacao.

O responsavel informou outra conta Gmail propria. Seu endereco fica no plano privado do PC; nao e transcrito ao Git. A disponibilidade dessa conta ainda nao comprova ausencia de acesso ao Drive/Apps Script institucional.

## Executar agora

1. Copiar `admitir_gmail_envio_console_p3.js` e `preparar_admissao_gmail_envio_p3.ps1`, de um commit fixo da branch de auditoria, para o preparo privado ja utilizado.
2. Executar o PowerShell com `-EmailTeste` apontando para o Gmail de teste. O script confere a admissao administrativa anterior, preserva um unico `envio-gmail-plano.json`, prepara o JavaScript privado e o copia para a area de transferencia.
3. No portal dos servidores aberto pelo script, abrir o Console (Ctrl+Shift+J), colar e executar o codigo. No botao Google, entrar com o **Gmail administrador ja admitido**, que possui `pes.ADMINISTRADOR` e `ace.ADMINISTRADOR`.
4. O painel chama `PES.PESSOA.SALVAR` para criar uma pessoa ficticia e `ACE.ADMISSAO.CONCEDER` para admitir o Gmail de teste. Nao chama operacao de atribuicao de perfis. Encerra a sessao administrativa e mostra o JSON resumido.
5. Enviar somente esse JSON ao auditor. Se houver interrupcao, preservar o plano e todos os arquivos privados. Nao trocar IDs para contornar erros; uma retomada usa as mesmas chaves de execucao e aceita `REPETICAO` apenas com os IDs e o estado esperados.

| Conta | Papel neste passo |
| --- | --- |
| Gmail administrador anterior | Autenticar e conceder a admissao pela API |
| Outro Gmail proprio de teste | Receber a admissao, sem perfil administrativo; seu login vem no ensaio seguinte |

O preparo nao executa operacoes remotas. As duas gravacoes ocorrem quando o responsavel autentica no painel. Pode existir pessoa criada sem admissao se o segundo pedido falhar; o resultado informa cada etapa. Falha de logout e informada separadamente da admissao.

O JavaScript gerado contem o endereco e os IDs do plano privado, mas nao imprime esses dados no resultado. Nao publicar o arquivo gerado ou o plano. A credencial Google fica transitoria no navegador; o cookie e gerenciado pelo Worker.

## Depois do resultado

Seguir a receita original `docs/banco/homologacao/receitas/p3_envio_gmail.json` e o ensaio original `envio_ensaio.html`: perfil de navegador com **somente o Gmail de teste conectado**, sem acesso ao Drive ou ao Apps Script institucional, PDF sintetico, bilhete e verificacao do recebimento/hash. Nao compartilhar recursos institucionais com essa conta para viabilizar o teste.

Manter `ENVIO_DIRETO` ausente/desligado nesta admissao. A abertura temporaria e o fechamento pertencem ao futuro ensaio positivo. O teste anonimo com envio desligado da rodada 091 nao exercitou `getIdentityToken` no `doPost`, bilhete, arquivo ou hash.

Ao final do conjunto de testes, revogar a admissao seguindo a versao vigente retornada pela API e comprovar a recusa do novo login. Ainda nao executar essa limpeza antes dos ensaios. H-51 positivo, H-52 a H-56 e o aceite integral do P3 continuam pendentes.

## Validacao local

- 14/14 controles de DOM/GSI/HTTP simulados: sucesso, retomada, falhas de login, rede, corpo, destino, permissao e logout, plano invalido e omissao de dados privados.
- API original com SQLite real em memoria e identidade Google simulada: pessoa/admissao criadas, repeticao sem duplicacao, zero atribuicoes, login manual da conta ficticia e operacao administrativa recusada, logout e FK sem violacoes.
- PowerShell inspecionado para Windows PowerShell 5.1; nao executado neste ambiente Linux. O ensaio local nao comprova comportamento real do Google, CORS ou cookies.
- Nenhum deploy, alteracao remota de banco ou operacao Google executados pelo auditor.
