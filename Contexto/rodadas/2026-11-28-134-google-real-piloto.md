# Rodada 134 — Google real e preenchimento pelo cadastro do piloto

Data: 28/11/2026. Base: PR #38 em e10957b5766b6b9ce2de98ee862623b2ae67508e, sobre PR #37. Sem merge e sem publicação remota nesta rodada.

## Pedido e recorte

O responsável quer demonstrar no dia 30/11 os dois links beta existentes, entrar com Google ao acessar o formulário e mostrar os dados do aluno já preenchidos. Confirmou a conta institucional e a mesma conta para aluno e equipe. Os valores nominais ficam só na configuração privada do operador.

Não é necessário esperar os critérios residuais de auditoria para preparar este piloto separado. Não se fecha nenhum deles por esta implementação. N2-C2 na interface; N3-C2 localizado na identidade, autorização e escrita. Reutiliza verificador, sessão, guardas e transações do núcleo.

## Implementação

- Remove a substituição do Google na interface publicada e o token/código de persona. Botão GIS original; verificador original com chaves públicas Google, origem restrita e allowlist nominal.
- Home pública; o formulário TRT e o gerenciador pedem login. Outros módulos continuam prévias.
- D1 exclusivo `gradip-demo-congregacao-20261130`; a prova privada vincula conta/UUID e separa esse alvo da homologação. Nenhuma leitura do cadastro P3 é necessária.
- Pessoa de teste, e-mail, vínculo ALUNO e atribuição TRT são preparados sem identidade Google. O primeiro login validado cria a identidade verdadeira. O perfil de equipe continua recusado enquanto o vínculo for AUTOMATICA.
- O helper exige confirmação explícita com dois flags, confere alvo/cadastro e um login ALUNO bem-sucedido do núcleo e confirma uma única identidade como MANUAL. Registra a preparação em `demo_cadastros`, não inventa auditoria do produto.
- Ano de ingresso do vínculo ativo incluído no bootstrap do módulo e no preenchimento inicial. Nome/número USP/e-mail continuam vindo do cadastro, não do perfil Google.
- Personas fictícias antigas conhecidas são bloqueadas com motivo e suas sessões encerradas; histórico é preservado.
- Publicador guarda as versões anteriores dos dois Workers beta, recusa concorrência/rollout dividido e preserva assets por sete dias. Em 02/12 às 00h BRT, o build público de prévia substitui a janela operacional; registros não são apagados.
- Sem e-mail real, Apps Script, acionador, efeito no Júpiter ou alteração no banco/Worker B5.

## Evidência e limites

A primeira execução local desta mudança passou 21 dos 22 casos então existentes (9 banco TRT, 6 frontend e 6 recusas do publicador). O caso de navegador falhou no preparo de uma assinatura RSA fictícia porque o helper recebeu a chave privada em vez do par esperado. A chamada foi corrigida, mas o resultado da segunda execução não pôde ser recuperado: o executor ficou indisponível.

Depois disso, os arquivos foram revisados a partir da base fixada no GitHub. O fluxo de identidade foi simplificado para criação pelo primeiro login, com confirmação explícita de vínculo. Foram incluídos a recusa de confirmação sem execução e o cenário de transição das personas antigas. O gate direcionado atual contém **24 casos previstos** em quatro arquivos; sua execução final permanece pendente. A conferência de sintaxe no isolado JavaScript passou; não executa módulos, SQL, PowerShell ou navegador.

O bootstrap no PC do Grok precisa aprovar os 24 casos, quatro builds e dois dry-runs antes de publicar. O ensaio real precisa comprovar login nos dois portais, preenchimento pelo cadastro, envio, atendimento, consulta da situação e saída. A conferência D1 exige essas operações auditadas, cadastro conferente, FK zero e sessões encerradas.

As chaves/JWKS e o Google injetado no Playwright são fixtures locais de teste, não prova Google real. O PASS anterior do piloto por código e a gravação anterior continuam históricos e não validam esta atualização.

## Encaminhamento

[README operacional](../../laboratorio/trt-demo/README.md), [roteiro dos 15 minutos](../../apresentação/ROTEIRO_30NOV_PILOTO.md) e PR #38 atualizados. Grok executa no PC autorizado, publica somente após gate, prepara/ensaia a conta escolhida e retorna resultado sanitizado. Não voltar a pedir ao responsável que copie tokens no Console. A interação pessoal só é necessária se o Google pedir seu login/consentimento.
