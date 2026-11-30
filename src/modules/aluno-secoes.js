// Organização visual do Painel legado; não define autorização nem prazos.
export const secoesAluno=[
 {view:'painel-solicitacoes',titulo:'Matrícula e disciplinas',icon:'book-open',descricao:'Trancamentos e alterações nas disciplinas da sua matrícula.',ids:['trancamento-total','trancamento-parcial','exclusao-form','grade-aluno']},
 {view:'formacao-conclusao',titulo:'Formação e conclusão',icon:'graduation-cap',descricao:'Habilitações do curso, colação de grau e contagem de créditos.',ids:['abertura-form','colacao-form','contagem-creditos']},
 {view:'beneficios-servicos',titulo:'Benefícios e serviços',icon:'ticket',descricao:'Serviços e benefícios estudantis.',ids:['busp-form']},
 {view:'intercambistas',titulo:'Intercambistas / Exchange Students',icon:'globe',descricao:'Solicitações de disciplinas para estudantes intercambistas. Course requests for exchange students.',ids:['intercambio-form']},
 {view:'atendimento-online',titulo:'Atendimento online',icon:'message-circle-more',descricao:'Orientações e contato com o Serviço de Graduação.',ids:[]}
];
export const secaoDoAluno=id=>secoesAluno.find(s=>s.view===id||s.ids.includes(id))??null;
export const itemAtivoAluno=view=>view==='grade-aluno'?view:(secaoDoAluno(view)?.view??view);
