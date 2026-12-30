# Mandato 11 - Encerramento dos res�duos do P3 e fixture Windows

Continue o PR #22 em rascunho, sem merge, na branch `claude/p3-acesso-adaptador`, a partir de **`1e9b1ff7ef40e99f4f2a37baa774204f301f8af2`**. O c�digo testado da entrega anterior � `28ba8ca9b5a6eb30a7d1711d4623d96a72be3489`. Confira o HEAD e registre eventual avan�o antes de come�ar.

Leia a reauditoria e as provas na branch independente `audit/chatgpt-p0-banco-claude-20261115`, em `docs/auditorias/banco-p3-20261117/REAUDITORIA_MANDATO_10.md`, `provas_residuos.mjs` e `provas_residuos.jsonl`; o contexto est� na rodada 059. Esses arquivos n�o est�o automaticamente na sua branch.

**Escopo curto:** a reauditoria encerra P3-B-02, P3-B-03 e P3-B-04 no recorte local e considera respondidas P3-NB-01 e P3-NB-03 nessa prepara��o. Preserve essas corre��es. Restam o preenchimento integral antes de PRONTO (res�duo de P3-B-01) e a recusa de entradas inv�lidas no preflight (res�duo de P3-NB-02). N�o refa�a arquitetura, sess�o, transfer�ncia, rod�zio ou pap�is do Gmail.

## 1. Documento pronto sem marcador obrigat�rio pendente

O n�cleo e a fachada reais hoje retornam SUCESSO e marcam PRONTO neste caso, usando o pr�prio simulador entregue:

```text
Modelo: Declaramos que {{NOME}} cursa {{CURSO}} desde {{ANO}}.
campos: { NOME: "Pessoa ficticia" }
Corpo ap�s SUCESSO: Declaramos que Pessoa ficticia cursa {{CURSO}} desde {{ANO}}.
```

`docs.preencher` confere somente `Object.keys(campos)`; os marcadores que o modelo exige e o payload n�o informa ficam fora da valida��o. A regra documentada � que o documento s� fique PRONTO depois de preenchido e conferido.

Corrija a confer�ncia para abranger todos os marcadores suportados do corpo do modelo, inclusive os ausentes em `campos`. Falte qualquer valor obrigat�rio, devolva falha expl�cita e mantenha a c�pia incompleta, sem PRONTO nem SUCESSO. N�o remova marcadores nem invente valores para satisfazer a confer�ncia. Se o contrato admitir literais/escapes ou campos opcionais, torne a distin��o expl�cita e testada; n�o use isso para aceitar sobra silenciosa de marcador obrigat�rio.

Cubra payload parcial, payload vazio, preenchimento completo, campo omitido que aparece depois de um campo preenchido e retomada ap�s falha. Preserve a �nica c�pia, a marca COPIA/PRONTO, o salvamento/reabertura e a repeti��o ap�s conclus�o �ntegra. Use n�cleo e fachada reais com Google simulado. N�o ampliar esta rodada a cabe�alhos, m�ltiplas abas de Docs ou formata��o al�m do contrato de corpo j� implementado.

## 2. Preflight s� libera com leitura v�lida e coerente

`linhaDoResultado` n�o exige `success: true`, e `avaliar` pode interpretar campo ausente ou string como libera��o. Foram reproduzidas sa�da OK/0 para envelope de erro e para linha `{vigentes: 0}`, e JA_APLICADA/0 para `tem_0042: "0"` mesmo com reserva vigente.

Implemente leitura estrita da resposta: sucesso expl�cito, um �nico envelope e uma �nica linha com os campos obrigat�rios. Confira tipos, inteiros n�o negativos, o indicador de 0042 e a coer�ncia entre total, vigentes, vencidas e e-mails. Confira os instantes exigidos pelo contrato; n�o invente zero ou nulo para substituir dado ausente. Pode reutilizar o leitor estrito de `migracoes.mjs` que j� protege o R-05.

Entrada vazia, envelope sem sucesso/com erro, m�ltiplos envelopes/linhas, campo ausente, tipo incorreto ou contagens incoerentes deve resultar em recusa/c�digo n�o zero, sem orientar aplicar a 0042 nem dispensar a confer�ncia. Preserve o comportamento leg�timo OK/0, JA_APLICADA/0, PARADA/3 e TRATAR/4 e o tratamento das reservas antigas sem apagar tentativas nem reenviar e-mail.

Acrescente testes para as tr�s reprodu��es da reauditoria, aus�ncia de `success`, m�ltiplas linhas/envelopes e contagens incoerentes, al�m dos quatro estados leg�timos. Exercite tamb�m a entrada CLI `--resultado`, para comprovar o c�digo de sa�da e a orienta��o realmente mostrada ao respons�vel.

## 3. Serializa��o da fixture I-3 no Windows (P3-NB-04)

Na reexecu��o Windows do HEAD auditado, `tests/banco/migracoes.test.mjs`, caso I-3, falha porque a configura��o tempor�ria interpola um caminho com `\` sem escapar em JSON. O Wrangler responde `InvalidEscapeCharacter`, antes do controle de checksum. Corrija a constru��o da string da fixture usando `JSON.stringify(pasta)` ou equivalente, sem enfraquecer as asser��es e sem alterar o c�digo de produ��o para acomodar o teste. Preserve o funcionamento em Linux.

O programa externo `controle_i3_windows.mjs` do auditor mostra a altera��o direcionada e o comando para conferir o caso. A c�pia tempor�ria e seu resultado n�o foram apresentados como altera��o do seu PR. Acrescente a corre��o � sua branch e execute novamente os testes.

## 4. Evid�ncias e entrega

- Acrescente regress�es que falhem no HEAD auditado `1e9b1ff` e passem na corre��o pelos motivos corretos. O programa do auditor sai 0 ao constatar os defeitos; n�o � teste de conformidade da corre��o.
- Rode o roteiro local completo e os testes de regress�o, mantendo todos os testes existentes, C12/C13, conta de setor, protocolos de reserva/transfer�ncia, selo/�ncora, DP-10 e DP-21. Refa�a aplica��o vazia, reaplica��o e expans�o do P2 povoado, com cat�logo/FK. N�o acrescente CI.
- N�o alterar migrations j� entregues para resolver esses dois res�duos em c�digo. Se aparecer necessidade real de esquema, justifique antes no PR e preserve a imutabilidade das migrations compartilhadas; a reauditoria n�o solicita nenhuma mudan�a de esquema.
- Atualize P3.md, o roteiro de homologa��o se a mensagem do preflight mudar, ATUAL/PENDENCIAS e a pr�xima rodada dispon�vel depois da 059. Registre SHA inicial, SHA do c�digo testado, SHA final, �rvore limpa, vers�es, comandos e sa�das, com a resposta individual aos dois res�duos.
- Somente D1 local, dados fict�cios, Google simulado e prepara��o local. Nenhuma Cloudflare remota, deploy, Google real, gatilho ou envio real nesta rodada. Preserve D-040 e D-042.
- Os prazos de sess�o, bilhete e transfer�ncia seguem propostos, sem aprova��o nova nesta rodada. N�o reabrir o P2 aceito nem DP-02/09/10/21 aprovadas na D-045.

Entregue o PR #22 em rascunho para a reauditoria final desses pontos. Depois do parecer, o respons�vel decide o aceite/prazos e conduz a homologa��o segundo D-040.
