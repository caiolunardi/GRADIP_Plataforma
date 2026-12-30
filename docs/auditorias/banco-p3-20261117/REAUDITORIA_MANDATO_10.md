# Reauditoria independente do P3 - mandato 10

17/11/2026, S�o Paulo. PR [#22](https://github.com/caiolunardi/GRADIP_Plataforma/pull/22), branch `claude/p3-acesso-adaptador`, HEAD **`1e9b1ff7ef40e99f4f2a37baa774204f301f8af2`**. C�digo declarado como testado pelo autor: `28ba8ca9b5a6eb30a7d1711d4623d96a72be3489`. Base da corre��o: `61707c90f80066e8ff658eb9d600057336ba9508`.

**Veredito: ainda falta um ajuste no contrato de documento pronto para o aceite local do P3.** As falhas de retomada originalmente demonstradas foram corrigidas. A confer�ncia de preenchimento continua permitindo marcar PRONTO com marcadores do modelo sem valor. H� tamb�m um res�duo da P3-NB-02 no preflight: entradas de erro ou incompletas podem liberar a pr�xima etapa. S�o corre��es delimitadas em c�digo e testes, sem nova decis�o de arquitetura ou nova migration requerida por esta revis�o.

## 1. Resultado por achado

| Achado da rodada 057 | Situa��o nesta revis�o | Evid�ncia e limite |
|---|---|---|
| P3-B-01 - c�pia incompleta aprovada na retomada | Corre��o da retomada conferida; **res�duo bloqueante de preenchimento** | COPIA/PRONTO, salvamento/reabertura e retomada da mesma c�pia cobrem a falha antiga. Por�m a confer�ncia procura somente as chaves de `payload.campos`. O modelo pode conservar outros marcadores e receber PRONTO/SUCESSO. |
| P3-B-02 - bilhete sem recupera��o | **Encerrado no recorte local examinado** | 0045, transfer�ncia por tentativa, prazo no banco, exclus�o de tentativa concorrente, hash do arquivo no Drive, confirma��o repetida e destino expl�cito do vencido. A integra��o Google e a adequa��o dos prazos ficam para homologa��o. |
| P3-B-03 - sempre a primeira p�gina | **Encerrado no recorte local examinado** | Rod�zio em `payload.cobertura`, desempate `(quando,tabela,id)`, avan�o ap�s conclus�o, fim/rein�cio e inser��es no meio do ciclo. Mantido o limite por p�gina. |
| P3-B-04 - CCO em Para | **Encerrado no recorte local examinado** | Pap�is separados at� `createDraft`; CCO em `bcc`, valida��o da lista de teste nos tr�s pap�is, recusa sem Para e envio incerto sem repeti��o autom�tica. |
| P3-NB-01 - bytes com sinal | **Respondido localmente** | Normaliza��o `& 0xff` e assinaturas completas. A representa��o no Google real continua pendente em H-46; n�o se inventa sua execu��o. |
| P3-NB-02 - expans�o com reserva P2 | Tratamento entregue; **leitura do preflight ainda precisa recusar falhas** | Migration antiga preservada, preflight com estados e tratamento com trilha/sem reenvio. `linhaDoResultado` n�o exige `success: true`, e `avaliar` aceita campos ausentes ou tipos inadequados como libera��o. |
| P3-NB-03 - roteiro operacional | **Respondido na prepara��o local** | Gerador externo de configura��o, endpoint, cliente/receitas, p�gina de login e separa��o de p�blicos OAuth. Credenciais, URL e comportamento reais ainda n�o est�o homologados. |
| P3-NB-04 - fixture I-3 no Windows | **Ajuste de portabilidade do teste** | `migracoes.test.mjs` interpola caminho Windows com barras invertidas sem serializar em JSON. O Wrangler recusa a configura��o tempor�ria com `InvalidEscapeCharacter`; o controle de checksum n�o chega � etapa pretendida. � falha da fixture, n�o evid�ncia de migration corrompida ou de falha do controle de produ��o. |

Os tr�s bloqueantes encerrados n�o precisam ser reabertos nem reimplementados no mandato seguinte. O P2 permanece aceito. As quatro decis�es DP aprovadas na D-045 permanecem v�lidas.

## 2. Res�duo bloqueante da P3-B-01

**Local:** `adaptador/apps-script/Codigo.js`, `docs.preencher`, e `Nucleo.js`, executor `DOCS.DOCUMENTO.GERAR`, no HEAD auditado.

Depois de preencher e reabrir, a fun��o usa `Object.keys(campos).filter(...)`. Ela procura novamente s� os marcadores fornecidos no payload. Um marcador que existe no modelo, mas est� ausente no payload, n�o participa da confer�ncia.

A prova adicional usa o pr�prio modelo fict�cio do novo simulador do Claude:

```text
Modelo: Declaramos que {{NOME}} cursa {{CURSO}} desde {{ANO}}.
campos: { NOME: "Pessoa ficticia" }
Obtido: SUCESSO; gradipEstado = PRONTO
Corpo: Declaramos que Pessoa ficticia cursa {{CURSO}} desde {{ANO}}.
```

Foi executado o n�cleo e a fachada reais do PR, carregados pelo apoio `google_apps.mjs`. Nenhum Google real foi chamado. A mensagem de integra��o documenta que nenhum marcador `{{campo}}` deve sobrar antes de PRONTO; o comportamento observado n�o cumpre essa regra. A prova n�o refuta os novos testes de retomada: exercita a aus�ncia de um valor exigido pelo modelo, caso que eles n�o cobrem.

**Crit�rio de encerramento:** conferir todos os marcadores suportados do corpo do modelo, inclusive os n�o fornecidos em `campos`, antes de marcar PRONTO. Modelo com campo sem valor deve falhar explicitamente e conservar a c�pia incompleta sem sucesso. N�o remover o marcador nem preencher valor inventado para passar na confer�ncia. Exercitar payload parcial, payload vazio, preenchimento completo e retomada. A decis�o de como suportar literais/escapes, se necess�ria, deve ficar expressa no contrato e nos testes, sem permitir sobra silenciosa de marcador obrigat�rio.

## 3. Res�duo do preflight da P3-NB-02

**Local:** `docs/banco/homologacao/p3_preflight.mjs`, `linhaDoResultado` e `avaliar`.

Tr�s entradas fict�cias foram aceitas com sa�da 0:

| Entrada | Obtido |
|---|---|
| Envelope `success: false` com linha num�rica de contagens | `OK`: pode aplicar migrations |
| Envelope `success: true`, linha apenas `{vigentes: 0}` | `OK`, apesar de faltarem registro, contagem total e vencidas |
| `tem_0042: "0"` como string, com uma reserva vigente | `JA_APLICADA`, dispensando o tratamento e a parada |

O controle com os mesmos dados num�ricos corretos e uma reserva vigente retorna PARADA/3. As provas mostram valida��o incompleta do resultado, n�o uma falha j� ocorrida no Wrangler ou no banco institucional. A migration mant�m seu pr�prio CHECK e pode recusar dados incompat�veis; esta revis�o n�o afirma que essas entradas fict�cias a contornem.

**Crit�rio de encerramento:** exigir sucesso expl�cito, um �nico envelope e uma �nica linha v�lidos, campos obrigat�rios com tipos e contagens coerentes. Entrada ausente, de erro, amb�gua ou inv�lida deve terminar com recusa/c�digo n�o zero, sem instruir aplicar ou dispensar a confer�ncia. Conservar os c�digos normais de OK, JA_APLICADA, PARADA e TRATAR para as entradas leg�timas. O projeto j� tem leitura estrita de envelope em `migracoes.mjs` (R-05), que pode ser reutilizada.

� res�duo operacional n�o bloqueante do n�cleo relacional, mas deve ser resolvido antes de usar o preflight como autoriza��o para os passos remotos. Nenhuma aplica��o remota foi realizada nesta reauditoria.

## 4. Portabilidade do teste I-3

Na reexecu��o nativa Windows, `tests/banco/migracoes.test.mjs`, caso I-3, gera `"migrations_dir": "C:\Users\..."` por interpola��o. As barras n�o foram escapadas como string JSON; o Wrangler retorna `InvalidEscapeCharacter`. A fixture deve usar serializa��o JSON (ou tratamento equivalente), mantendo a asser��o do checksum e sem suprimir o teste. Isso � uma ressalva de portabilidade da verifica��o existente, separada do res�duo funcional do documento.

O controle direcionado acompanha esta auditoria em `controle_i3_windows.mjs`. Ele gera uma c�pia externa do teste mudando apenas a serializa��o do caminho e resolve os imports para o c�digo original. Seu resultado est� descrito na reexecu��o. Essa c�pia n�o substitui o resultado bruto do HEAD auditado.

## 5. Verifica��o independente e proveni�ncia

O checkout foi reconstitu�do pelo conector GitHub: **562 blobs conferidos**, modos execut�veis restaurados e objeto do commit original conferido. A �rvore Git � `7160d93c647ddf7d6acf8e0d68d515bd95c99f94`, com HEAD `1e9b1ff` e �rvore limpa. A compara��o `28ba8ca..1e9b1ff` cont�m apenas arquivos sob `docs/` e `Contexto/`; n�o muda o c�digo execut�vel nem as migrations.

O ambiente desta rodada � Windows. A reexecu��o usa uma transcri��o em Node dos passos de `reproduzir.sh`, fora do checkout, com os mesmos comandos de DDL, migrations, cat�logo, expans�o, 14 arquivos de teste e matriz. O roteiro Bash original n�o foi executado neste ambiente. Vers�es, resultados efetivos e limites est�o em [REEXECUCAO_MANDATO_10.md](REEXECUCAO_MANDATO_10.md). N�o apresentar a transcri��o como uma execu��o literal do Bash, nem o resultado do autor em Node 22 como se fosse o desta m�quina.

**Resultado efetivo:** 149 testes executados, **148 passam e 1 falha** no Windows, 70 casos; os 21 testes novos do mandato 10 passam. A �nica falha da su�te � a fixture I-3 descrita na se��o 4. O controle externo corrigindo somente sua serializa��o passou 1/1. Migrations **72/72**; cat�logos do D1 local vazio e da expans�o do P2 povoado **5/5** cada; segunda aplica��o sem pend�ncias e verifica��es de FK aprovadas. O programa completo retornou 1, respeitando a falha; n�o se registra 149/149 nesta reauditoria. O resultado 149/149 Linux do autor n�o foi refutado por essa diferen�a de plataforma.

As reprodu��es adicionais est�o em [provas_residuos.mjs](provas_residuos.mjs) e [provas_residuos.jsonl](provas_residuos.jsonl). O programa retorna 0 quando confirma os res�duos descritos; isso n�o aprova o c�digo.

## 6. Pr�xima rodada e decis�es preservadas

O [mandato 11](MANDATO_11.md) limita o trabalho � confer�ncia do documento pronto, � valida��o do preflight, � serializa��o da fixture I-3 e aos testes/documenta��o associados. N�o exige nova migration, mudan�a no protocolo de transfer�ncia ou reconstru��o da arquitetura.

Prazos ainda propostos: equipe 480 min, aluno 720 min, �ltimo uso 5 min, bilhete 10 min e transfer�ncia 120 s. Recomendo os quatro primeiros como ponto inicial e a transfer�ncia de 120 s como par�metro inicial de homologa��o, com medi��o dos tamanhos previstos. Nenhum desses prazos foi aprovado pelo usu�rio nesta rodada. As aprova��es de DP-02/09/10/21 n�o foram reabertas.

D-040 preservada: os passos remotos cabem ao respons�vel. D-042 preservada: testes locais com evid�ncia, sem CI. N�o houve merge, deploy, opera��o em D1 remoto, gatilho ou envio Google real, ou altera��o na branch do Claude.
