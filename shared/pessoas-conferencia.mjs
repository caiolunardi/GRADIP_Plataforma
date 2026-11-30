// Códigos compartilhados pela consulta e pela interface. Não concedem acesso.
export const CONFERENCIAS_PESSOAS = Object.freeze([
 {codigo:'EMAIL_USP_AUSENTE',titulo:'E-mail USP não informado',descricao:'Completar o contato institucional na ficha.'},
 {codigo:'EMAIL_USP_ESCOLHER',titulo:'E-mail USP a escolher',descricao:'Conferir os endereços preservados e escolher o contato institucional.'},
 {codigo:'INGRESSO_AUSENTE',titulo:'Ingresso não informado',descricao:'Completar o ano de ingresso de quem tem vínculo de aluno ativo.'},
 {codigo:'CARGO_SETOR_AUSENTE',titulo:'Cargo ou setor a completar',descricao:'Conferir o vínculo ativo de servidor ou docente.'},
 {codigo:'PASTA_ESCOLHER',titulo:'Pasta principal a escolher',descricao:'Conferir as pastas preservadas e escolher a principal.'},
 {codigo:'CONTA_CONFIRMAR',titulo:'Conta Google a confirmar',descricao:'Conferir a conta do colaborador na área de acessos da ficha.',mestre:true},
 {codigo:'EMAIL_ALTERNATIVO_AUSENTE',titulo:'Sem e-mail alternativo',descricao:'Contato opcional para completar quando necessário.',complementar:true},
 {codigo:'PASTA_AUSENTE',titulo:'Sem pasta principal no Drive',descricao:'Referência opcional; o cadastro não cria pastas.',complementar:true},
].map(Object.freeze));
export const FILTROS_CONFERENCIA = Object.freeze(['','A_CONFERIR',...CONFERENCIAS_PESSOAS.map(x=>x.codigo)]);
