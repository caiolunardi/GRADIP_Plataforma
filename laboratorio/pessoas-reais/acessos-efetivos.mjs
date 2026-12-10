// Acessos efetivos de cada conta do portal dos servidores, calculados fora do
// banco, para conferir a migration 0078 (menu reorganizado em 10/12/2026).
// Até a 0077 o nível de um menu era min(regra do menu, regra da seção); da
// 0078 em diante vale só a regra do menu. Nos dois casos a regra pessoal vale
// sobre a do setor (o maior nível entre os setores da pessoa) e a caixa
// institucional de um setor só consulta (nível 1). O administrador mestre
// sempre tem 2 e fica fora da conferência.
import {MENUS_PORTAL} from '../../shared/portal-acessos.mjs';

// Catálogo do portal até a 0077: seção de cada menu.
export const SECOES_ATE_0077={
 'painel-controle':['painel-servidores','auditoria'],
 'atendimento':['pessoas','gerenciador-trancamento','gerenciador-exclusao','gerenciador-trancamento-parcial','gerenciador-busp','gerenciador-intercambio'],
 'formacao':['gerenciador-habilitacoes','diplomas'],
 'planejamento':['disciplinas','regras-curriculares','estrutura','grade'],
 'grade-colaborativa':['fluxo-grade','fluxo-grade-docente','fluxo-grade-revisao','fluxo-grade-consolidacao'],
 'contabilidade':['painel-financeiro'],
 'outros-servicos':['aproveitamento','financeiro'],
 'configuracoes':['formularios','setores'],
};
const SECAO_ANTIGA=Object.fromEntries(Object.entries(SECOES_ATE_0077).flatMap(([s,ms])=>ms.map(m=>[m,s])));

const lerRegras=t=>{try{const r=JSON.parse(t);return r&&typeof r==='object'&&!Array.isArray(r)?r:{};}catch{return {};}};

// Lê o que o cálculo precisa. consulta(sql) devolve as linhas como objetos.
export function lerBase(consulta){
 const acessos=consulta('SELECT pessoa_id,unidade_id,regras_json FROM ace_portal_acessos ORDER BY id');
 return {
  contas:consulta('SELECT i.id,i.pessoa_id,i.unidade_id FROM ace_identidades AS i WHERE NOT EXISTS (SELECT 1 FROM ace_mestres AS m WHERE m.identidade_id=i.id) ORDER BY i.id'),
  pessoais:new Map(acessos.filter(a=>a.pessoa_id).map(a=>[a.pessoa_id,lerRegras(a.regras_json)])),
  setores:new Map(acessos.filter(a=>a.unidade_id).map(a=>[a.unidade_id,lerRegras(a.regras_json)])),
  vinculos:consulta("SELECT v.pessoa_id,v.unidade_id FROM pes_vinculos AS v JOIN ins_unidades AS u ON u.id=v.unidade_id WHERE v.tipo_codigo IN ('SERVIDOR','DOCENTE') AND v.encerrado_em IS NULL AND u.encerrada_em IS NULL ORDER BY 1,2"),
 };
}

function valorDa(base,conta){
 const unidades=new Set(base.vinculos.filter(v=>v.pessoa_id&&v.pessoa_id===conta.pessoa_id).map(v=>v.unidade_id));
 if(conta.unidade_id)unidades.add(conta.unidade_id);
 const pessoal=conta.pessoa_id?base.pessoais.get(conta.pessoa_id):undefined;
 return (k,padrao)=>{
  if(pessoal&&Number.isInteger(pessoal[k]))return pessoal[k];
  const doSetor=[...unidades].map(u=>base.setores.get(u)?.[k]).filter(Number.isInteger);
  return doSetor.length?Math.max(...doSetor):padrao;
 };
}

// modo 'antigo' (até a 0077) ou 'novo' (0078 em diante). Devolve, por conta,
// o nível de cada menu do catálogo daquele momento.
export function acessosEfetivos(base,modo){
 const menus=modo==='antigo'?Object.keys(SECAO_ANTIGA):MENUS_PORTAL.map(m=>m.id);
 const saida={};
 for(const conta of base.contas){
  const valor=valorDa(base,conta),teto=conta.unidade_id?1:2,niveis={};
  for(const m of menus){
   const secao=modo==='antigo'?valor('secao:'+SECAO_ANTIGA[m],2):2;
   niveis[m]=Math.min(valor(m,0),secao,teto);
  }
  saida[conta.id]=niveis;
 }
 return saida;
}

// O que deve valer depois da 0078: cada menu que continua tem o nível de
// antes; a Estrutura curricular fica com o maior entre ela e o Catálogo de
// disciplinas, que controlava as operações da estrutura.
export function esperadoDepois(antes){
 const ids=MENUS_PORTAL.map(m=>m.id);
 return Object.fromEntries(Object.entries(antes).map(([conta,n])=>[conta,Object.fromEntries(ids.map(m=>[m,m==='estrutura'?Math.max(n.estrutura??0,n.disciplinas??0):(n[m]??0)]))]));
}

// Diferenças entre o esperado e o que o banco dá depois da migration.
export function diferencasDeAcesso(antes,depois){
 const esperado=esperadoDepois(antes),dif=[];
 for(const conta of new Set([...Object.keys(esperado),...Object.keys(depois)]))
  for(const m of MENUS_PORTAL.map(x=>x.id)){
   const e=esperado[conta]?.[m]??0,d=depois[conta]?.[m]??0;
   if(e!==d)dif.push({conta,menu:m,esperado:e,depois:d});
  }
 return dif;
}

// Quem passou a abrir a Estrutura curricular por causa da fusão com o
// Catálogo (via de regra ninguém: só quem tinha o menu da Estrutura sem o do
// Catálogo, caso em que a tela abria mas o serviço recusava).
export function ganhosNaEstrutura(antes){
 return Object.entries(antes).filter(([,n])=>(n.disciplinas??0)>(n.estrutura??0)).map(([conta,n])=>({conta,estrutura:n.estrutura??0,catalogo:n.disciplinas??0}));
}
