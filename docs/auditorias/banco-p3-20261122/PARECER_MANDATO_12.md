# Reauditoria independente — mandato 12 do P3

22/11/2026, São Paulo. Objeto: PR #22 em `5a21edc48f6466786d4473184ea81d8c04a4d5dd`; código do autor `803dc8b0e3cc8ba654b46f162f34fa9ba6a03d14`. Base `2a904de`.

**Parecer favorável ao núcleo local de login Gmail e à migration 0046, com ressalvas de verificação. O P3 completo permanece sem aceite.** Não encontrei bloqueante na admissão, no vínculo ou na revogação examinados. Há uma incompatibilidade do envio direto de arquivos com os usuários Gmail, que impede homologar esse fluxo com a configuração atual.

A recomendação é o mandato 13, delimitado à integração de envio, ao teste de relógio e ao roteiro Google. Não é necessário redesenhar o banco ou refazer o mandato 12.

## Resultados independentes

| Conferência | Resultado |
|---|---|
| Fonte | árvore integral de 582 arquivos; 73 deltas; árvore e commit original conferidos; checkout limpo antes/depois |
| Testes | 171/171 **consolidados**; execução integral inicial 169/171, seguida de retestes locais das duas suítes afetadas pelo ambiente |
| Casos da matriz | 134 consolidados; originais e retestes preservados separadamente |
| Provas adicionais do auditor | 6/6 |
| Pasta de migrations | 77/77 verificações; são 14 arquivos de migration |
| Catálogos | 5/5 no D1 vazio e 5/5 na expansão local; FK e checksums conferidos |
| Expansão de P3 povoado | única pendência 0046; dados existentes preservados; reaplicação sem pendências |
| 13 migrations anteriores | iguais byte a byte à base aplicada em homologação |
| Verificador geral DDL no Windows | **saída 1 por C13g**; a falha não foi omitida nem convertida em sucesso |

Não afirmo que o roteiro integral original terminou com saída 0 neste Windows. A suíte consolidada e as conferências de schema passaram; o C13g do verificador geral precisa de correção de método. O 0 declarado pelo autor em Linux/Node 22 é evidência separada.

Versões do auditor: Windows x64, Node 24.18.0, npm 11.16.0, Wrangler 4.162.0, Miniflare 5.20261113.0-beta, workerd 1.20261113.1 e SQLite do Node 3.53.1. A reprodução usou a transcrição externa do Bash para Windows, sem alterar o checkout. [Detalhes](REEXECUCAO_MANDATO_12.md) · [Resumo](RESUMO_MANDATO_12.json) · [TAPs completos](SUITE_MANDATO_12.txt).

## O que ficou comprovado no recorte local

A assinatura e os demais controles do token continuam antes da admissão. A rota Gmail não usa `pes_emails` para assumir uma pessoa: a equipe indica previamente o destino em `ace_admissoes`, e o primeiro login fixa a identidade pelo sujeito Google no mesmo batch.

O novo requisito MANUAL para operações de PERFIL impede que uma edição de contato entregue as atribuições da pessoa a outra conta. Contas de setor continuam sem escrita, mesmo com uma atribuição de escrita indevida. A conta dona do projeto OAuth não recebe privilégio especial.

A revogação da admissão usada bloqueia a identidade e encerra suas sessões na mesma transação. A guarda recusa uma escrita quando o bloqueio/revogação ocorre depois da preparação. Readmissão de conta já criada pelo desbloqueio explícito foi examinada; ela não reabre o cookie encerrado.

As seis provas independentes acrescentaram: dois primeiros logins simultâneos do mesmo sujeito; disputa sintética de dois sujeitos por um e-mail; rollback entre consumo da admissão e evento de login; revogação e desbloqueio sem reviver sessão antiga; perda da confirmação MANUAL antes da escrita; e revogação do perfil do gestor antes de conceder uma admissão. Todas passaram. A disputa de sujeitos é um controle com Google fictício, não uma alegação sobre o Google real. [Programa](provas_independentes_m12.mjs) · [Saídas](provas_independentes.jsonl).

## Achados e encaminhamentos

### P3-M12-B-01 — Envio direto ainda restrito ao domínio do implantador

**Impede o aceite do envio direto com Gmail; não reprova o login nem a 0046.**

O manifesto `adaptador/apps-script/appsscript.json:24–27` mantém `executeAs: USER_DEPLOYING` e `access: DOMAIN`. A fachada `Codigo.js:157–169` recebe o arquivo por `doPost`, diretamente da página. O roteiro `P3_HOMOLOGACAO.md` também manda publicar o Web App para pessoas do domínio.

A [documentação oficial](https://developers.google.com/apps-script/manifest/web-app-api-executable) define DOMAIN como acesso limitado ao domínio de quem implantou. **Inferência de integração:** se publicado dessa forma pela conta institucional, o Gmail externo do portal não consegue executar o Web App; a restrição Google ocorre antes de a lógica de bilhete resolver a autorização. Os simuladores locais não reproduzem essa barreira.

Não houve chamada ao Google real para comprovar uma recusa; o achado é de configuração/contrato, apoiado pelo manifesto e pela especificação do provedor. O Worker ainda não foi publicado neste fluxo.

**Providência:** definir e preparar localmente uma publicação/caminho de envio compatível com Gmail. Manter os arquivos e a execução institucionais, o bilhete conferido pelo Worker, hash/tamanho, exclusividade e limites de transferência. Não expor tokens ou credenciais de execução ao navegador. A escolha deve vir com testes locais e receita real de homologação para Gmail. [Mandato 13](MANDATO_13.md).

### P3-M12-N-01 — C13g compara dois relógios e oscila no Windows

**Ressalva de verificação, preexistente. Corrigir para voltar a exigir saída integral 0.**

Em `ddl.mjs:917–922`, o instante SQLite é limitado pelas horas JavaScript antes/depois. Nesta máquina, o SQLite ficou 1–2 ms atrás do JavaScript, com decisão SUCESSO, datas gravadas iguais e marca limpa.

Um observador externo preservou a asserção original e acrescentou leituras SQLite antes/depois. Nas quatro observações — duas em `2a904de` e duas no HEAD — a comparação JavaScript falhou, mas o instante permaneceu entre as leituras do banco, com todas as datas iguais. Houve também uma execução inicial não instrumentada em que C13g passou. A falha é intermitente e já existe na base.

O C13g do D1 em `tests/banco/unidade.test.mjs:328–338` usa comparação semelhante e passou nesta rodada; revisar os dois lugares. Não há evidência de que o Worker autorize com a hora errada por causa disso.

**Providência:** medir a origem do instante usando o relógio do próprio banco, sem enfraquecer C12/C13, aceitar hora do cliente ou usar tentativas até ficar verde. [Observador](observar_c13g.mjs) · [Medições](DIAGNOSTICO_C13G.json).

### P3-M12-N-02 — Motivo persistido da recusa Gmail é genérico

**Não bloqueante; limitação documentada pelo autor.**

`api.mjs:95–98` responde CONTA_NAO_ADMITIDA, mas grava DOMINIO_NAO_PERMITIDO com domínio NULL em `ace_entradas_recusadas`. Isso mantém o CHECK antigo, porém mistura causas em consultas e métricas. A imutabilidade da 0041 impede editar o arquivo aplicado; ela não impede uma evolução futura por migration nova.

Não há concessão indevida de acesso nem vazamento demonstrado. Registrar a normalização enquanto existir e evitar interpretá-la como contagem exata de erros de domínio. Eventual mudança deve preservar histórico e arquivos já aplicados.

### P3-M12-N-03 — Roteiro Google ainda mistura os projetos

**Ressalva operacional.**

G-2 aceita o projeto pessoal Externo da D-047, mas G-1/G-3/G-4 ainda vinculam o cliente Web e o adaptador ao projeto padrão institucional como se fosse obrigatório. O responsável já encontrou bloqueio IAM nesse caminho. A orientação atualizada da auditoria separa o cliente pessoal do login e o adaptador institucional, admitindo avaliar o projeto automático do Apps Script.

Corrigir essa tabela e as referências no mesmo mandato 13, sem trocar a titularidade dos arquivos ou presumir que o adaptador já foi homologado.

## Próxima etapa e limites

A 0046 está tecnicamente apta no recorte local examinado. As 13 migrations aplicadas continuam válidas. A preparação remota precisa apontar o próximo SHA reauditado; não usar `2a904de` para testar Gmail.

Antes da homologação do envio, resolver B-01 e revisar o roteiro. Para recuperar um roteiro local integralmente verde nesta máquina, corrigir N-01. Nenhum desses pontos exige descartar o modelo ou a admissão implementada.

Depois da reauditoria dos ajustes, o responsável aplica somente a pendência aprovada, provisiona a configuração privada e executa os ensaios Google/Worker conforme D-040. O aceite integral do P3 permanece com ele após evidências reais; P2 e D-045/D-046/D-048 preservadas.

Sem merge, deploy, CI, banco remoto, conta Google, envio de mensagem, alteração da branch do Claude ou cadastro de usuário real pelo auditor. As provas foram locais, com dados fictícios.
