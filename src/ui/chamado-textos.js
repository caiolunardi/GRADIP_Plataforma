// Textos dos chamados que as duas pontas usam (etapa 2): datas, recusas e a
// lista de formulários. Nenhuma tela mostra código de regra nem de decisão.
const DIA=/^\d{4}-\d{2}-\d{2}$/;
// O prazo é um dia do calendário; os fatos são instantes, lidos em Brasília.
export const dia=v=>!v?'':DIA.test(v)?v.split('-').reverse().join('/'):new Date(v).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'});
export const quando=v=>v?new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
export const tamanho=n=>n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round((n??0)/1024))+' KB';
export const plural=(n,um,varios)=>`${n} ${n===1?um:varios}`;
export const FORMULARIOS={TRT:{nome:'Trancamento total',view:'trancamento-total'},TRP:{nome:'Trancamento parcial',view:'trancamento-parcial'},EXC:{nome:'Exclusão de disciplinas',view:'exclusao-form'},HAB:{nome:'Abertura de habilitação',view:'abertura-form'},COL:{nome:'Colação de grau',view:'colacao-form'},BUSP:{nome:'2ª via do BUSP',view:'busp-form'},MIX_INC:{nome:'Intercambistas: inclusão',view:'intercambio-form'},MIX_EXC:{nome:'Intercambistas: exclusão',view:'intercambio-form'}};
export const LIMITE_DA_MENSAGEM=4000,LIMITE_DO_RESUMO=120,LIMITE_DE_ARQUIVOS=5,LIMITE_DO_COMENTARIO=1000;
const RECUSAS={
 CHAMADOS_FECHADOS:'“Outros assuntos” está fechado no momento. Seus pedidos continuam aqui.',CHAMADOS_DESLIGADOS:'“Outros assuntos” está fechado no momento.',
 CADASTRO_NECESSARIO:'Esta conta ainda não está ligada a um cadastro do Instituto. Procure o Serviço de Graduação.',
 ASSUNTO_INDISPONIVEL:'Este assunto não está mais disponível. Escolha outro; o que você escreveu continua aqui.',
 PEDIDO_RELACIONADO_INVALIDO:'Não foi possível ligar ao pedido anterior. Volte aos pedidos e tente de novo.',PEDIDO_EXISTENTE:'Este pedido já foi enviado. Veja a sua lista de pedidos.',
 MENSAGEM_NOVA:'Chegou uma mensagem nova. Leia antes de continuar.',VERSAO_SUPERADA:'O pedido mudou enquanto a tela estava aberta. Confira e tente de novo.',
 CHAMADO_ENCERRADO:'Este pedido já foi encerrado.',PERGUNTA_JA_RESPONDIDA:'Esta pergunta já foi respondida.',REABERTURA_ENCERRADA:'O prazo para reabrir este pedido terminou. Faça um novo pedido sobre este.',
 HA_PERGUNTA:'Há uma pergunta aberta neste pedido. Escreva a resposta no campo dela.',COBRANCA_INDISPONIVEL:'Ainda não dá para cobrar este pedido.',
 VERIFICACAO_NECESSARIA:'Foram muitos envios seguidos neste pedido. Espere até dez minutos e envie de novo. O texto e os arquivos ficam aqui.',
 AVALIACAO_INDISPONIVEL:'O prazo para avaliar este atendimento terminou.',PEDIDO_REABERTO:'O pedido voltou a abrir. Avalie quando ele terminar.',
 PEDIDO_NAO_ENCONTRADO:'Este pedido não foi encontrado.',
};
export const textoDaRecusa=(e,extras={})=>extras[e?.codigo]??RECUSAS[e?.codigo]??e?.message??'Não foi possível concluir. Tente de novo.';
export const SEM_SESSAO=['SESSAO_AUSENTE','SESSAO_INVALIDA'];
export const SEM_ACESSO=[...SEM_SESSAO,'PORTAL_DIVERGENTE','CONTA_BLOQUEADA','CONTA_NAO_ADMITIDA'];
