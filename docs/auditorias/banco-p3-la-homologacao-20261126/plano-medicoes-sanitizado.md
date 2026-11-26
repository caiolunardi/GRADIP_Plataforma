# Plano de medições — campos e janelas (sem disparar coletas)

Preparo de 26/11/2026. Nenhuma duração, cota, `hd`, intervalo, data de primeira recepção ou CPU foi inventada. Templates apenas. Logs brutos permanecem privados. Não foram instalados gatilhos nem esgotadas cotas. B5 não correu nesta rodada; aproveitar a janela já autorizada (27–29/11) e a futura sessão Google.

## E-1 — intervalo do adaptador

- **Campos:** intervalo efetivo, início/fim, duração por ciclo/tarefa, limite de reserva, quantidade e falhas, dias/amostra.
- **Janelas planejadas:** 1, 5 e 10 minutos ao longo de um dia, conforme o roteiro original, lendo o painel de execuções.
- **Estado atual comprovado:** acionadores = 0 no Apps Script de homologação (leitura de 25/11). Achados de 26/11 (somente SELECT): nenhum `cicloDoAdaptador` desde 23/11; a fila continua a ser criada pela rotina do Worker (06:15 America/Sao_Paulo, `AUD.ANCORA.CRIAR` e `INT.RECONCILIACAO.EXECUTAR`).
- **Limite:** ciclos manuais não provam esses intervalos; não instalar um novo gatilho por este preparo.

## E-2 — cotas

- **Campos:** serviço, conta de execução como alias, janela, contador/limite demonstrado, erro real quando houver, tarefa e tratamento.
- **Método:** ler contadores reais e classificar erros naturais já existentes; conservar a prova local de mapeamento `COTA_EXCEDIDA` em separado.
- **Limite:** não provocar esgotamento de e-mail, URL ou tempo, nem gerar envio extra. Se faltar erro real, declarar a parcela sem prova.

## E-7 — CPU do Worker

- **Campos:** versão publicada, trigger/rota classificado, instante, CPU quando disponível, wall time **separado**, resultado, tamanho da amostra.
- **Janelas planejadas:** `wrangler tail` na janela da diária/B5 (27–29/11) e no futuro login Google. Usar a configuração de homologação já comprovada; não abrir tail no Worker errado.
- **Pontos históricos já existentes (25/11, tail privado, dois eventos em janela de 5 min):** `cpuTime` 1 ms e 2 ms; `wallTime` 208 ms e 346 ms. Não tratar wall time como CPU. Diária e RS256 ainda faltam; não atribuir todo login apenas ao RS256.

## H-38 — minimização em `aud_navegacao`

- **Campos:** campos efetivamente persistidos em `aud_navegacao`, forma e contagem da busca, sessão como alias, evento de abertura da ficha.
- **Janela:** consulta D1 anterior e posterior à futura sessão Google de equipe (a mesma sessão já prevista no agrupamento de login).
- **Limite:** conferir o conteúdo real; abrir uma URL isolada ou obter HTTP 200 não basta.

## H-39 — retenção de 30 dias

- **Campos:** instante de recepção, referência privada/alias, limiar de 30 dias, janela de conferência no 31.º dia, prova do expurgo.
- **Método:** localizar a primeira recepção válida e registrar uma linha de base somente leitura; não retroagir datas, não modificar o relógio remoto, não declarar o dia 31 por simulação.
- **Estado:** permanece pendente enquanto não demonstrado. Nesta rodada não foi localizada, nas provas revistas, uma linha de base publicável da primeira recepção.

## Fora desta rodada

- **E-5** (`noReply`): pendente; depende da comparação de caminhos de envio; o teto de dois e-mails está esgotado; sem novos envios.
- **E-6:** só entra se a condição original for acionada; não presumir que já entrou.
- **B5:** critérios H-35/H-36/H-40/H-45/E-3, janela a partir de 27/11, tratado em separado; não executado agora. Sem repetir H31/S1/t3, sem tarefa dirigida para H-41, sem alargar o alvo a H-30, sem repetir H-32.
- **H-37:** continua fora (restauração exige encaminhamento próprio).
