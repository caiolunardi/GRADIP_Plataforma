# Parecer final da parte local do P3 - mandato 11

17/11/2026, S�o Paulo. PR [#22](https://github.com/caiolunardi/GRADIP_Plataforma/pull/22), branch `claude/p3-acesso-adaptador`, HEAD **`2a904de5e6c2fe79e2bd1e6343dda56e241f8c39`**. SHA de c�digo testado pelo autor: **`fdcc0571b2333ebb694854aff79be410527254a5`**. Base da corre��o: `1e9b1ff7ef40e99f4f2a37baa774204f301f8af2`.

**Veredito do auditor: APROVADO TECNICAMENTE NO ESCOPO LOCAL.** Os res�duos de P3-B-01, P3-NB-02 e P3-NB-04 foram corrigidos e conferidos independentemente. N�o h� achado bloqueante local aberto nesta revis�o. O pr�ximo trabalho � a homologa��o do P3 com identidade Google de teste, Apps Script/Drive/Gmail e D1 remoto, conforme o roteiro e a D-040.

O veredito n�o registra uma decis�o do respons�vel sobre prazos nem homologa servi�o remoto n�o executado. O pacote P3 completo depende dessas provas de integra��o; o PR permanece em rascunho, sem merge.

## 1. Resultado independente

| Confer�ncia | Resultado observado |
|---|---|
| Su�te completa, Windows, 15 arquivos | **159/159 testes; sa�da 0; nenhum pulado** |
| Matriz do P3 | **100 casos registrados** |
| Confer�ncias da pasta de migrations | **72/72** |
| Cat�logo do D1 local vazio | **5/5** |
| Expans�o de P2 povoado, D1 local | **5/5**, com reaplica��o sem pend�ncias e FK conferida |
| Provas adicionais do auditor no HEAD | **18/18**; sa�da 0 |
| Controle das mesmas provas no c�digo anterior | 5 passam e 13 divergem do contrato corrigido; sa�da 1 |
| Migrations alteradas nesta entrega | **Nenhuma** |

As 72 confer�ncias n�o representam 72 migrations: os arquivos continuam sendo 0001-0008 e 0041-0045. A expans�o e a massa usada em `homologacao` nesta execu��o s�o **locais**, com dados fict�cios.

O checkout integral tem 567 arquivos com conte�do/modes conferidos pela �rvore Git **`a74b5244109d85e8241226f14d1b4e0d188c7385`**, HEAD original e �rvore limpa. A diferen�a entre `fdcc057` e `2a904de` � de documenta��o e sa�das; os arquivos execut�veis e as migrations testados s�o os mesmos. A compara��o desde `1e9b1ff` n�o altera nenhum arquivo de migration ou DDL anotado.

Vers�es da reexecu��o: Node **24.18.0**, npm **11.16.0**, Wrangler **4.162.0**, Miniflare **5.20261113.0-beta**, workerd **1.20261113.1**, Windows x64. O autor executou Node 22.23.4/npm 10.9.9 em Linux. Nesta m�quina foi usada uma transcri��o Node dos mesmos passos do roteiro Bash, fora do checkout; n�o se reivindica execu��o literal do Bash.

Comandos, TAPs completos, hashes e limites constam em [REEXECUCAO_MANDATO_11.md](REEXECUCAO_MANDATO_11.md).

## 2. Encerramento dos tr�s res�duos

### P3-B-01 - Confer�ncia do documento antes de PRONTO

**Encerrado no contrato local do corpo do documento.** A fachada agora l� os marcadores do corpo antes de substituir. Campo obrigat�rio sem valor no payload retorna `FALHA_DEFINITIVA / CAMPOS_AUSENTES`, preservando uma �nica c�pia em COPIA e o corpo sem troca. A aus�ncia de `campos`, o objeto vazio e o payload parcial n�o produzem documento pronto.

O contrato foi explicitado: marcador obrigat�rio `{{NOME}}`, com nome de 1 a 60 letras, d�gitos ou `_`; sem literal/escape/campo opcional nesse formato. Campos ou valores fora do contrato s�o recusados; a confer�ncia depois de salvar e reabrir encontra sobras antes de PRONTO. As retomadas depois de falha no preenchimento e a repeti��o de documento j� conclu�do continuam cobertas.

As provas adicionais repetiram os casos parcial e vazio da rodada 059: agora retornam CAMPOS_AUSENTES, sem PRONTO, mantendo o corpo intacto e uma c�pia. O controle completo preenche o documento e repete sem nova chamada externa. No `1e9b1ff`, os dois casos incompletos continuam retornando SUCESSO: a diferen�a foi demonstrada pelo comportamento, sem depender de falha de importa��o.

### P3-NB-02 - Preflight recusa leituras inv�lidas

**Encerrado para o contrato de sa�da da consulta.** O preflight reutiliza `lerEnvelope` (R-05), exige sucesso expl�cito e uma �nica linha, e valida os campos, tipos, contagens e instantes esperados. Leituras inv�lidas retornam `RECUSADO`, sa�da 2, e orienta��o para n�o aplicar nem tratar. OK/0, JA_APLICADA/0, PARADA/3 e TRATAR/4 foram preservados.

O auditor exercitou a CLI `--resultado`, incluindo envelope de erro, aus�ncia de sucesso, linha incompleta, string no indicador num�rico, m�ltiplos envelopes/linhas, contagens incompat�veis, entrada vazia e os quatro caminhos leg�timos. As recusas n�o foram inferidas apenas do c�digo de uma fun��o. O ensaio do P2 povoado tamb�m passou pelo preflight estrito com a resposta verdadeira do Wrangler local.

### P3-NB-04 - Fixture de I-3 no Windows

**Encerrado.** A configura��o tempor�ria usa `JSON.stringify` para o caminho. O teste I-3 que havia falhado no Windows agora passa no c�digo original do PR, sem c�pia corrigida pelo auditor e sem afrouxar o teste de checksum. O teste adicional do caminho Windows tamb�m passa.

## 3. Estado dos achados anteriores

P3-B-02 (retomada do bilhete), P3-B-03 (rod�zio da reconcilia��o) e P3-B-04 (CCO) continuam encerrados no recorte local; seus testes passaram novamente na su�te completa. P3-NB-01 (bytes com sinal) e P3-NB-03 (prepara��o operacional) continuam respondidos localmente. N�o se reabrem os itens encerrados nem se solicita um mandato novo de corre��o nesta rodada.

O P2 permanece aceito. DP-02/09/10/21 seguem aprovadas na D-045 pelo respons�vel na chefia do Servi�o de Gradua��o. D-042 preservada: valida��o local com evid�ncia, sem CI.

## 4. O que ainda n�o foi homologado

A su�te usa chaves RSA fict�cias e servi�os Google simulados. Ainda cabe executar os cen�rios e ensaios de `P3_HOMOLOGACAO.md`, inclusive os de identidade real, cookies/origens no navegador, p�blico OAuth do Apps Script, permiss�es revogadas/vencidas na escrita remota, efeitos reais no Drive/Gmail/planilha, resposta perdida, transfer�ncia de arquivos, limites/cotas e CPU. O Google real e o D1 remoto n�o foram usados nesta auditoria.

As depend�ncias concretas s�o: projeto/cliente OAuth interno e origens de teste, projeto Apps Script e conta de execu��o, pastas/modelo/planilha das �ncoras, destinos/contas de teste, configura��o externa do Worker com alvo confirmado e seus cinco segredos. O preflight vem antes de aplicar 0041-0045 no banco de homologa��o j� existente. Os passos remotos continuam com o respons�vel, conforme D-040; este parecer n�o os executou.

Roteiro da entrega examinada: [P3_HOMOLOGACAO.md](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2a904de5e6c2fe79e2bd1e6343dda56e241f8c39/docs/banco/ensaios/P3_HOMOLOGACAO.md).

## 5. Prazos ainda propostos

| Par�metro | Recomenda��o para iniciar a homologa��o | Situa��o |
|---|---|---|
| Sess�o da equipe, absoluta | 480 min (8 h) | aguarda decis�o do respons�vel |
| Sess�o do aluno, absoluta | 720 min (12 h) | aguarda decis�o do respons�vel |
| Atualiza��o de �ltimo uso, sem renovar a sess�o | no m�ximo a cada 5 min | aguarda decis�o do respons�vel |
| Bilhete do envio direto | 10 min, um documento, at� 5 transfer�ncias | aguarda decis�o do respons�vel |
| Transfer�ncia exclusiva | 120 s como ponto inicial; medir arquivos e retomada | aguarda decis�o do respons�vel |

O intervalo do adaptador depende da medi��o da homologa��o. Recomendo manter o token de identidade nesta etapa; a alternativa HMAC s� entra se o ensaio justificar. S�o recomenda��es do auditor, sem aprova��o atribu�da ao usu�rio.

Depois do aceite/homologa��o do P3, o P4 do banco conecta os m�dulos �s telas existentes. A ordem registrada continua Grade p�blica e Trancamento Total como primeiro piloto de escrita; as decis�es espec�ficas desses m�dulos ser�o tratadas em seus mandatos. Esta revis�o n�o modifica essa ordem nem publica funcionalidades.

## 6. Registro e isolamento

Registro na rodada 061, com ATUAL/PENDENCIAS atualizados na branch independente do auditor. C�digo, testes e migrations do Claude foram lidos e executados localmente sem altera��o de sua branch. Nenhum merge, deploy, D1 remoto, gatilho, envio Google real ou dado institucional foi usado. Contas, IDs e segredos reais n�o foram solicitados ou versionados.
