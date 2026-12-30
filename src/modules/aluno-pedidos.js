// Entrada única do aluno (24/12/2026): a página Pedidos reúne o que a pessoa já
// pediu e o caminho até cada formulário. Os formulários não mudam. Aqui não se
// define autorização nem prazo: o período vem do catálogo público.
export const VIEW_PEDIDOS='pedidos';
export const tiposDePedido=[
 {id:'trancamento-total',titulo:'Trancamento total de matrícula',descricao:'Interrompe as atividades em todas as disciplinas.'},
 {id:'trancamento-parcial',titulo:'Trancamento parcial de matrícula',descricao:'Tranca uma ou mais disciplinas e mantém as outras.'},
 {id:'exclusao-form',titulo:'Exclusão de disciplinas',descricao:'Retira disciplinas da matrícula, depois da retificação no Júpiter.'},
 {id:'abertura-form',titulo:'Abertura de habilitação',descricao:'Para cursar o Bacharelado ou a Licenciatura em Psicologia.'},
 {id:'colacao-form',titulo:'Colação de grau',descricao:'Para quem está concluindo o curso.'},
 {id:'busp-form',titulo:'2ª via do BUSP',descricao:'Por roubo, furto, perda ou extravio. Cartão com defeito é no balcão.'},
 {id:'intercambio-form',titulo:'Inclusão e exclusão de disciplinas',tituloEn:'Course Add & Drop',descricao:'Para estudantes intercambistas.',descricaoEn:'For exchange students.',intercambio:true}
];
export const ehTipoDePedido=id=>tiposDePedido.some(t=>t.id===id);
// Endereços de antes da entrada única. Continuam valendo: estão nos botões dos
// formulários, nos e-mails, no site da Graduação e nos favoritos de quem já usa.
const ENDERECOS_ANTIGOS=['painel-solicitacoes','meus-pedidos','formacao-conclusao','beneficios-servicos','intercambistas'];
export const viewAtualDoAluno=view=>ENDERECOS_ANTIGOS.includes(view)?VIEW_PEDIDOS:view;
// Um formulário aberto mantém "Pedidos" aceso no menu.
export const itemAtivoAluno=view=>ehTipoDePedido(view)?VIEW_PEDIDOS:view;
// As telas dentro de Pedidos (Chamados, etapa 2). O título da página nunca leva
// o que a pessoa escreveu (CHA-R16).
export const tituloDoSub=sub=>sub?{pedido:'O meu pedido',outros:'Outros assuntos'}[sub.tela]:null;
export const SUBTITULO_DO_SUB={pedido:'A situação, a conversa e o que você pode fazer agora.',outros:'Escreva para o Serviço de Graduação e acompanhe a resposta por aqui.'};
