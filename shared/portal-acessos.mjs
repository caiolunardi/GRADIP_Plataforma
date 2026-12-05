// Catálogo público: rótulos e rotas, sem concessões ou identidade do usuário.
export const SECOES_PORTAL=[
 {id:'painel-controle',nome:'Painel e auditoria',menus:[['painel-servidores','Painel dos servidores','pes'],['auditoria','Auditoria','aud']]},
 {id:'atendimento',nome:'Atendimento e solicitações',menus:[['pessoas','Pessoas','pes'],['gerenciador-trancamento','Trancamento total','trt'],['gerenciador-exclusao','Exclusão de disciplinas','exc'],['gerenciador-trancamento-parcial','Trancamento parcial','trp'],['gerenciador-intercambio','Matrícula dos intercambistas','mix']]},
 {id:'formacao',nome:'Formação e conclusão',menus:[['gerenciador-habilitacoes','Habilitações','hab'],['diplomas','Diplomas','dip']]},
 {id:'planejamento',nome:'Planejamento acadêmico',menus:[['disciplinas','Catálogo de disciplinas','ec'],['regras-curriculares','Regras curriculares','rc'],['estrutura','Estrutura curricular','ec'],['grade','Grade horária','gh']]},
 {id:'grade-colaborativa',nome:'Grade colaborativa',menus:[['fluxo-grade','Secretaria de departamento','gh'],['fluxo-grade-docente','Visão docente','gh'],['fluxo-grade-revisao','Conferência e ratificação','gh'],['fluxo-grade-consolidacao','Consolidação','gh']]},
 {id:'outros-servicos',nome:'Serviços em preparação',menus:[['aproveitamento','Aproveitamento de estudos','apr'],['financeiro','Rotinas financeiras','fin']]},
 {id:'configuracoes',nome:'Configurações',menus:[['formularios','Formulários e períodos','ins']]},
];
export const MENUS_PORTAL=SECOES_PORTAL.flatMap(s=>s.menus.map(([id,nome,modulo])=>({id,nome,modulo,secao:s.id})));
export const RECURSOS_PORTAL=new Set([...SECOES_PORTAL.map(s=>'secao:'+s.id),...MENUS_PORTAL.map(m=>m.id)]);
export function validarRegrasPortal(regras){return regras&&typeof regras==='object'&&!Array.isArray(regras)&&Object.entries(regras).every(([k,v])=>RECURSOS_PORTAL.has(k)&&Number.isInteger(v)&&v>=0&&v<=2);}
