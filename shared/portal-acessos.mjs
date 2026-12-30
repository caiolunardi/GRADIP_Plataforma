// Catálogo público: rótulos e rotas, sem concessões ou identidade do usuário.
// Reorganização do menu (pedido do responsável em 10/12/2026): a seção só
// agrupa. A permissão é dada subsistema por subsistema (0, 1 ou 2) e a seção
// aparece quando a pessoa tem pelo menos um subsistema liberado nela.
// Os ids dos menus continuam os mesmos para preservar as regras gravadas.
export const SECOES_PORTAL=[
 {id:'atendimento',nome:'Atendimento e solicitações',menus:[['gerenciador-trancamento','Trancamento total','trt'],['gerenciador-trancamento-parcial','Trancamento parcial','trp'],['gerenciador-exclusao','Exclusão de disciplinas','exc'],['gerenciador-intercambio','Matrícula de intercambistas','mix'],['gerenciador-habilitacoes','Habilitações','hab'],['diplomas','Colação e diplomas','dip'],['gerenciador-busp','2ª via do BUSP','busp'],['gerenciador-chamados','Outros assuntos','cha'],['aproveitamento','Aproveitamento de estudos (em preparação)','apr']]},
 {id:'financeiro',nome:'Financeiro',menus:[['painel-financeiro','Painel BUSP','busp'],['financeiro','Rotinas financeiras (em preparação)','fin']]},
 {id:'planejamento',nome:'Planejamento acadêmico',menus:[['estrutura','Estrutura curricular','ec'],['regras-curriculares','Regras curriculares','rc'],['fluxo-grade-docente','Grade horária · Docentes','gh'],['fluxo-grade','Grade horária · Departamento','gh'],['fluxo-grade-consolidacao','Grade horária · Serviço de Graduação','gh'],['grade','Grade horária · Alunos','gh']]},
 {id:'configuracoes',nome:'Configurações',menus:[['pessoas','Comunidade IPUSP','pes'],['formularios','Formulários e períodos','ins'],['setores','Setores','ins'],['auditoria','Auditoria','aud']]},
];
// Subsistemas da Grade horária: um card cada, na ordem da página.
export const SUBSISTEMAS_GRADE=['fluxo-grade-docente','fluxo-grade','fluxo-grade-consolidacao','grade'];
export const MENUS_PORTAL=SECOES_PORTAL.flatMap(s=>s.menus.map(([id,nome,modulo])=>({id,nome,modulo,secao:s.id})));
// Menu que só existe com a chave dele ligada (Chamados, etapa 2). Desligada, o
// servidor responde 0 para todos, inclusive para o administrador, e o menu não
// aparece em tela nenhuma, nem na de permissões.
export const MENUS_COM_CHAVE=new Set(['gerenciador-chamados']);
export const menuDesligado=(permissoes,id)=>MENUS_COM_CHAVE.has(id)&&!(Number(permissoes?.menus?.[id])>=1);
export const RECURSOS_PORTAL=new Set(MENUS_PORTAL.map(m=>m.id));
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
 return MENUS_PORTAL.filter(m=>!menuDesligado(permissoes,m.id)&&(mestre||Number(menus[m.id])>=1)).map(m=>({id:m.id,nome:m.nome,modulo:m.modulo,secao:m.secao,nivel:mestre?2:Number(menus[m.id])}));
}
// Menus que ainda não têm tela: entram na ficha, mas não decidem a entrada.
export const MENUS_EM_PREPARACAO=new Set(['aproveitamento','financeiro']);
// Entrada no portal (decisão de 10/12/2026): sem cadastro confirmado, a página
// de acesso; com um só subsistema, ele mesmo; só subsistemas da grade, a página
// da Grade horária; nos demais casos, a Central de notificações.
export function destinoDoPortal(permissoes={}){
 if(!permissoes?.confirmada)return 'painel-servidores';
 if(!permissoes.portal_acl||permissoes.mestre)return 'central-notificacoes';
 const funcs=funcionalidadesDe(permissoes).filter(f=>!MENUS_EM_PREPARACAO.has(f.id));
 if(funcs.length===1)return funcs[0].id;
 if(funcs.length>1&&funcs.every(f=>SUBSISTEMAS_GRADE.includes(f.id)))return 'grade-horaria';
 return 'central-notificacoes';
}
export function regrasDasFuncionalidades(ids){
 const regras={};
 for(const id of ids){
  const m=MENUS_PORTAL.find(x=>x.id===id);
  if(!m)continue;
  regras[id]=2;
 }
 return regras;
}
