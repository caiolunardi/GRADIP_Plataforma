// Contrato B10. Os dados originais e os ajustes têm responsabilidades distintas.
export const TIPOS={OBRIGATORIA:'Obrigatória',ELETIVA:'Optativa eletiva',LIVRE:'Optativa livre'};
export const DISC={nome:'nome',creditosAula:'creditos_aula',creditosTrabalho:'creditos_trabalho',ch:'ch_total',ce:'ce_estagio',cp:'cp_praticas',ext:'ext_extensao',atpa:'atpa',versao:'versao_jupiter'};
export const INFO={aacHoras:'aac_horas',aacPercentual:'aac_percentual',dataAtivacao:'ativacao',dataDesativacao:'desativacao',duracaoIdeal:'duracao_ideal',duracaoMinima:'duracao_minima',duracaoMaxima:'duracao_maxima',chAulaObrigatoria:'ch_aula_obrigatoria',chTrabalhoObrigatoria:'ch_trabalho_obrigatoria',chObrigatoria:'ch_obrigatoria',chAulaEletiva:'ch_aula_eletiva',chTrabalhoEletiva:'ch_trabalho_eletiva',chEletiva:'ch_eletiva',chAulaLivre:'ch_aula_livre',chTrabalhoLivre:'ch_trabalho_livre',chLivre:'ch_livre',chDisciplinas:'ch_disciplinas',estagio:'estagio_horas',aac:'aac_horas',aexApolo:'aex_apolo_horas',extensaoOptativas:'extensao_optativas_horas',chDisciplinasMaisAac:'ch_disciplinas_mais_aac',extensaoTotal:'extensao_total_horas',extensaoPercentual:'extensao_percentual',totalGeral:'total_geral_horas',informacoesEspecificas:'informacoes_especificas'};
export const TIPO_LEGADO={OBRIGATORIA:'OBRIGATORIA',ELETIVA:'OPTATIVA_ELETIVA',LIVRE:'OPTATIVA_LIVRE'};
export const tipoBanco=t=>t.replace('OPTATIVA_','');
export const CODIGO=/^(?:[A-Z]{3}\d{4}|\d{7})$/;
export const normalizar=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export const semestreDasOfertas=ofertas=>{const p=new Set(ofertas.map(o=>o.periodo_ideal).filter(Boolean).map(n=>n%2));return p.size===2?'AMBOS':p.has(1)?'PRIMEIRO':p.has(0)?'SEGUNDO':null;};
export const departamento=c=>/^(PSA|PSC|PSE|PST)/.test(c)?c.slice(0,3):/^470\d{4}$/.test(c)?'Interdepartamental':'Outra unidade';

// Resolve a oferta sem reescrever os vínculos guardados. [] é retirada explícita.
export function ofertaEfetiva(d,ajuste,ajustadas,oficiais,curriculos){
 const mapa=new Map(curriculos.map(c=>[c.codigo,c]));
 if(!ajuste?.oferta_ajustada){const ofertas=oficiais.filter(o=>o.disciplina_id===d.id&&mapa.get(o.curriculo_codigo)?.vigente);return {ofertas,pendentes:[],ajustada:false};}
 const candidatas=[],pendentes=[];
 for(const o of ajustadas.filter(o=>o.disciplina_id===d.id)){
  const original=mapa.get(o.curriculo_codigo),vistos=new Set();let atual=original,motivo='';
  while(atual&&!atual.vigente){
   if(vistos.has(atual.codigo)){motivo='Cadeia circular';break;}vistos.add(atual.codigo);
   if(!atual.substituido_por_codigo){motivo='Currículo sem sucessor';break;}
   const prox=mapa.get(atual.substituido_por_codigo);
   if(!prox||prox.curso_id!==original.curso_id||prox.habilitacao_id!==original.habilitacao_id){motivo='Sucessor incompatível';break;}atual=prox;
  }
  if(!atual||motivo){pendentes.push({...o,motivo:motivo||'Currículo ausente'});continue;}
  candidatas.push({...o,curriculo_codigo:atual.codigo,original:o.curriculo_codigo});
 }
 const grupos=new Map();
 for(const o of candidatas){const g=grupos.get(o.curriculo_codigo)??[];g.push(o);grupos.set(o.curriculo_codigo,g);}
 const ofertas=[];
 for(const g of grupos.values()){
  const direto=g.find(o=>o.original===o.curriculo_codigo),tipos=new Set(g.map(o=>o.tipo+'|'+o.periodo_ideal));
  if(tipos.size>1){if(direto)ofertas.push(direto);for(const o of g)if(o!==direto)pendentes.push({...o,motivo:'Conflito de vínculos no currículo atual'});}
  else ofertas.push(direto??g[0]);
 }
 return {ofertas,pendentes,ajustada:true};
}
export function disciplinaEfetiva(d,ajuste,ajustadas,oficiais,curriculos,habilitacoes=[]){
 const e={...d};
 for(const k of [...Object.values(DISC),'departamento','departamento_tipo','departamento_id'])if(ajuste?.[k]!=null)e[k]=ajuste[k];
 if(ajuste?.departamento_tipo!=null)e.departamento_id=ajuste.departamento_id??null;
 e.creditos_total=e.creditos_aula==null||e.creditos_trabalho==null?null:e.creditos_aula+e.creditos_trabalho;
 const oferta=ofertaEfetiva(d,ajuste,ajustadas,oficiais,curriculos),hab=new Map(habilitacoes.map(h=>[h.id,h])),cur=new Map(curriculos.map(c=>[c.codigo,c]));
 oferta.ofertas.sort((a,b)=>(hab.get(cur.get(a.curriculo_codigo)?.habilitacao_id)?.ordem_principal??99)-(hab.get(cur.get(b.curriculo_codigo)?.habilitacao_id)?.ordem_principal??99)||a.curriculo_codigo.localeCompare(b.curriculo_codigo));
 e.oferta=oferta;e.tipo_principal=oferta.ofertas[0]?.tipo??null;e.periodo_ideal=oferta.ofertas[0]?.periodo_ideal??null;
 e.semestre_efetivo=ajuste?.semestre_oferecimento??d.semestre_oferecimento??semestreDasOfertas(oferta.ofertas);
 return e;
}
