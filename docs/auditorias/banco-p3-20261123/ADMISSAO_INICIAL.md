# Admissao inicial do responsavel — P3

23/11/2026. Produto fixado em `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`.

O responsavel enviou o diagnostico HTTP com tres provas aprovadas: OPTIONS dos portais aluno/equipe com 204 e CORS correto; credencial ficticia com 401 TOKEN_MALFORMADO. Sem redeploy. A causa da divergencia inicial nao foi comprovada. O Git anterior terminava na rodada 082: esta entrega registra o resultado recebido, sem afirmar nova verificacao remota do auditor.

## Operacao preparada

`admitir_p3.ps1` pede Gmail e nome completo no PC. `admitir_p3.mjs` usa o gerador original `docs/banco/homologacao/p3_admissao_inicial.mjs`, cria pessoa, admite o Gmail e concede `ace.ADMINISTRADOR`, `int.ADMINISTRADOR` e `pes.ADMINISTRADOR`. Registra AUD.MANUTENCAO.REGISTRAR e seis alteracoes, com nome/e-mail omitidos na trilha. A conta e o sujeito Google so sao fixados no primeiro login valido.

Somente o D1 **gradip-homologacao**, vinculado a prova P2 e ao perfil **gradip-institucional**. Sem migration, deploy, leitura/rotacao de segredos, login ou acesso Google nesta operacao. A autorizacao do responsavel para prosseguir cobre a preparacao e o comando, executado por ele conforme D-040 e o passo 5 do roteiro de homologacao.

## Conferencias e retomada

- 63 fontes fixadas por blobs Git, incluindo dependencias do gerador, migrations e catalogo; CRLF normalizado apenas para a conferencia e para copias SQL.
- Prova P2, preparo, publicacao local e ultimo diagnostico HTTP aprovado. Conta, nome/UUID do D1, 14 migrations, checksums, catalogo 5/5 e FK zero conferidos antes e depois.
- Plano com UUIDs preservados fora do Git. Um arquivo de trava impede execucoes simultaneas no mesmo pacote. Nao apague plano/trava para forcar uma nova tentativa; trava antiga apos interrupcao abrupta pede diagnostico antes de remove-la.
- Antes da escrita: bookmark do Time Travel e exportacao SQL privada; reconferencia do alvo, fontes e ausencia de admissao anterior. A guarda no proprio batch recusa outra admissao inicial concorrente ou identidade preexistente para o Gmail.
- A consulta posterior confere pessoa, admissao, tres perfis, evento e seis alteracoes. Resposta perdida depois de gravar: repetir o mesmo comando confere os mesmos IDs e retorna JA_CONFIRMADA, sem reaplicar. Estado parcial, revogado ou diferente e recusado.
- SQL de admissao removido apos confirmacao; plano, backup e provas ficam privados no pacote. O plano e os backups contem dados pessoais: nao compartilhar ou versionar. O resumo nao expoe nome, Gmail, token, cookie ou IDs da conta Cloudflare/D1.

**Validacao: 25/25 controles** com SQLite real em memoria e transportes simulados. **Wrangler 4.162.0 real somente local: 25 chamadas**, 14 migrations, catalogo 5/5, uma admissao, tres perfis, um evento, repeticao sem duplicar e segunda aplicacao recusada pela guarda no D1. Identidade Cloudflare e bookmark sao simulados; nenhuma operacao remota. A validacao do invólucro PowerShell e por inspecao; nao ha PowerShell 5.1 nesta maquina Linux. Resultados em VALIDACAO_ADMISSAO.json e controles_admissao.jsonl.

## Executar

Usar o mesmo PC/pacote das rodadas anteriores. O bloco publicado no chat e fixado no commit desta entrega; baixa quatro arquivos da branch de auditoria para o preparo privado e executa o invólucro. Nao faz pull, checkout ou merge no repositorio de trabalho.

Enviar apenas o JSON final. Esperado: `admissao_inicial_p3: OK`, `admissao: APLICADA` (ou `JA_CONFIRMADA` na retomada), tres perfis, auditoria REGISTRADA, catalogo 5/5, FK zero e login_real PENDENTE.

Proximo: preparar pagina/credenciais locais do ensaio e testar login Google real pela origem autorizada. Depois cadastrar o cliente do adaptador pela API, ensaiar o ciclo institucional e concluir H/E, incluindo H-51 a H-56. P3 integral continua sem aceite; P4 vem depois.
