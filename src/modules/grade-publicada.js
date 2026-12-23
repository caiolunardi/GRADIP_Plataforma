// Grade publicada pela Graduação (GH-R15), aberta a qualquer pessoa: o
// portal lê GET /api/catalogo/grade, sem cookie, e a página mostra só isso.
import {trtConfig} from './trancamento-total.js';
import {DIAS,TIPOS,ROTULO_GRUPO,hora} from '../../shared/grade-horaria/regras.mjs';

// Cada encontro semanal vira um card no formato da página da grade.
export const aulasDaGrade=g=>g.turmas.flatMap(t=>t.encontros.map(e=>({
 codigo:t.codigo,nome:t.nome,tipo:TIPOS[t.tipo].replace('Optativa ','').replace(/^./,c=>c.toUpperCase()),semestre:t.semestre,
 dia:DIAS[e.dia],inicio:hora(e.inicio),fim:hora(e.fim),sala:'',aba:ROTULO_GRUPO[t.grupo],docentes:t.docentes.join(', '),creditos:t.creditos??'—',fonte:'publicada'})));

export function criarCargaDaGrade({config=trtConfig,fetchImpl=(...a)=>globalThis.fetch(...a),aoMudar}){
 // Texto, e não URL: ver contagem-creditos.js.
 const endereco=new URL('/api/catalogo/grade',new URL(config.api,globalThis.location?.origin)).href;
 let pedido=false;
 async function carregar(){
  if(pedido)return;pedido=true;aoMudar({carga:'carregando'});
  try{
   const r=await fetchImpl(endereco,{credentials:'omit',cache:'no-store'});if(!r.ok)throw new Error('GRADE_INDISPONIVEL');
   const grades=(await r.json()).grades.map(g=>({ref:g.periodo,publicada_em:g.publicada_em,aulas:aulasDaGrade(g)}));
   aoMudar({carga:'ok',grades});
  }catch{pedido=false;aoMudar({carga:'erro'});}
 }
 return {carregar};
}
