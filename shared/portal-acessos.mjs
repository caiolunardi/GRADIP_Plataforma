// Catálogo público: rótulos e rotas, sem concessões ou identidade do usuário.
export const SECOES_PORTAL=[
 {id:'painel-controle',nome:'Painel e auditoria',menus:[['painel-servidores','Painel dos servidores','pes'],['auditoria','Auditoria','aud']]},
 {id:'atendimento',nome:'Atendimento e solicitações',menus:[['pessoas','Pessoas','pes'],['gerenciador-trancamento','Trancamento total','trt'],['gerenciador-exclusao','Exclusão de disciplinas','exc'],['gerenciador-trancamento-parcial','Trancamento parcial','trp'],['gerenciador-busp','2ª via do BUSP','busp'],['gerenciador-intercambio','Matrícula dos intercambistas','mix']]},
 {id:'formacao',nome:'Formação e conclusão',menus:[['gerenciador-habilitacoes','Habilitações','hab'],['diplomas','Diplomas','dip']]},
 {id:'planejamento',nome:'Planejamento acadêmico',menus:[['disciplinas','Catálogo de disciplinas','ec'],['regras-curriculares','Regras curriculares','rc'],['estrutura','Estrutura curricular','ec'],['grade','Grade horária','gh']]},
 {id:'grade-colaborativa',nome:'Grade colaborativa',menus:[['fluxo-grade','Secretaria de departamento','gh'],['fluxo-grade-docente','Visão docente','gh'],['fluxo-grade-revisao','Conferência e ratificação','gh'],['fluxo-grade-consolidacao','Consolidação','gh']]},
 {id:'contabilidade',nome:'Contabilidade',menus:[['painel-financeiro','Painel do BUSP (Contabilidade)','busp']]},
 {id:'outros-servicos',nome:'Serviços em preparação',menus:[['aproveitamento','Aproveitamento de estudos','apr'],['financeiro','Rotinas financeiras','fin']]},
 {id:'configuracoes',nome:'Configurações',menus:[['formularios','Formulários e períodos','ins'],['setores','Setores','ins']]},
];
export const MENUS_PORTAL=SECOES_PORTAL.flatMap(s=>s.menus.map(([id,nome,modulo])=>({id,nome,modulo,secao:s.id})));
export const RECURSOS_PORTAL=new Set([...SECOES_PORTAL.map(s=>'secao:'+s.id),...MENUS_PORTAL.map(m=>m.id)]);
export function validarRegrasPortal(regras){return regras&&typeof regras==='object'&&!Array.isArray(regras)&&Object.entries(regras).every(([k,v])=>RECURSOS_PORTAL.has(k)&&Number.isInteger(v)&&v>=0&&v<=2);}
// Funcionalidades previstas da Contabilidade. Não são menus nem permissões:
// entram no catálogo quando forem implementadas, sem mudar o esquema.
export const ENCAIXES_CONTABILIDADE=[
 {id:'comprovante-diploma',nome:'Comprovante de pagamento da 2ª via de diploma'},
 {id:'bolsa-monitoria',nome:'Controle de bolsa de monitoria'},
];
// Resolve o que o portal mostra a partir de um conjunto de permissões já
// calculado (menus por id e, se for o administrador, mestre). Não lê o banco
// e não sabe quem está "vendo como" ninguém: o "ver como" futuro passa aqui
// as permissões do usuário alvo. permissoes.menus usa 0, 1 ou 2.
export function funcionalidadesDe(permissoes={}){
 const mestre=Boolean(permissoes.mestre);
 const menus=permissoes.menus??{};
 return MENUS_PORTAL.filter(m=>m.id!=='painel-servidores'&&(mestre||Number(menus[m.id])>=1)).map(m=>({id:m.id,nome:m.nome,modulo:m.modulo,secao:m.secao,nivel:mestre?2:Number(menus[m.id])}));
}
// Quando só há uma funcionalidade, o frame abre esse módulo. Várias da mesma
// Contabilidade abrem a área do setor. O administrador e os demais caem no
// painel geral, que já esconde o que a conta não tem.
export function destinoDoPortal(permissoes={}){
 if(!permissoes?.portal_acl||permissoes.mestre||!permissoes.confirmada)return 'painel-servidores';
 const funcs=funcionalidadesDe(permissoes);
 if(funcs.length===1)return funcs[0].id;
 if(funcs.length>1&&funcs.every(f=>f.secao==='contabilidade'))return 'area-contabilidade';
 return 'painel-servidores';
}
export function regrasDasFuncionalidades(ids){
 const regras={};
 for(const id of ids){
  const m=MENUS_PORTAL.find(x=>x.id===id);
  if(!m||m.id==='painel-servidores')continue;
  regras[id]=2;
  regras['secao:'+m.secao]=2;
 }
 return regras;
}
