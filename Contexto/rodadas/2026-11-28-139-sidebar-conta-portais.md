# Rodada 139 — Sidebar e conta nos dois portais

O responsável autorizou retirar o modo de navegação global em abas nos portais Aluno e Servidores e centralizar a conta no cabeçalho. Explicitamente preservou as abas de fluxos internos, como as quatro etapas de Diplomas.

## Implementação

Sidebar única, preferência antiga descartada e botão Abas removido. Em tela estreita, um menu vertical usa o diálogo acessível existente. As rotas, as categorias e o componente de abas de etapas permanecem. O cabeçalho ganha o menu da conta, e Aparência sai da faixa principal para dentro dele.

Identificação e acessos são somente para consulta; cadastro e configuração continuam nas fichas autorizadas. A leitura usa o cookie da própria sessão e as guardas do núcleo. Não aceita outro alvo no corpo, não expõe credenciais e não atribui direitos. A saída central usa a API existente e invalida os dados de Pessoas e TRT em memória, com bloqueio de saída durante operação inconclusiva e confirmação de descarte de rascunho.

O menu anônimo encaminha ao login Google já presente no serviço, sem criar um segundo dispatcher do SDK. Builds sem API oferecem somente aparência. Notificações não foram implementadas nesta rodada.

## Verificação e operação

Ver [resumo verificável](../../docs/portal/validacao/RESUMO.json) e [contrato de interface](../../docs/portal/CONTA_E_NAVEGACAO.md). Cenários cobrem a preferência antiga, identificação escapada, negações de sessão/portal/origem, leitura somente própria, expiração/revogação/bloqueio, menu móvel, teclado de Diplomas e saída/troca de conta. Regressão real local de cadastro/edição de Pessoas e envio/atendimento de TRT, incluindo acessibilidade em temas claro/escuro e telas de 320/1280 px.

Foram corrigidos durante a verificação: fechamento indevido ao trocar a seção do menu, retorno ao menu principal ao reabrir e limpeza do TRT na saída central em portal Aluno. A navegação móvel ganhou um grupo de expansão independente para não disputar o estado da sidebar oculta. A medição de contraste aguarda a transição do tema terminar. Resultados finais estão separados de tentativas intermediárias e são autochecagens locais; nenhuma prova OAuth remota foi produzida aqui.

Não há migration nova: as 16 existentes continuam iguais. O bootstrap atualiza somente os dois Workers beta e reutiliza os dados/provas privados da operação nominal. Nenhum efeito no Google, no banco/Worker do B5 ou no saldo da auditoria. O candidato está em branch própria sobre Pessoas (PR #39), sem merge. Próximo passo: publicar a revisão fixada pelo PC autenticado e conferir a interface nos dois URLs.
