// Regras curriculares (B6): validação dos conjuntos e a contagem de
// créditos do aluno. Funções puras, usadas pelo Worker (validação antes
// de gravar e lista de erros da ativação), pelo gerenciador da equipe e
// pelo simulador do aluno, que faz a conta só no navegador (RC-R07).
// A conta é a do legado (sistemas/painel-solicitacoes/src/
// PainelContagemMotor.html), com as decisões de 14/10/2026: branco vale
// zero (RC-R02), obrigatórias são exatas e a sobra de eletivas cobre
// livres só quando o conjunto diz SIM (RC-R03).

export const ESTADOS={RASCUNHO:'Rascunho',ATIVO:'Ativo',INATIVO:'Inativo'};
export const OPERADORES={'>=':'maior ou igual a','>':'maior que','=':'igual a','<=':'menor ou igual a','<':'menor que'};
export const TIPOS_GRUPO={ONE_OF:'Cumprir pelo menos uma',MIN_COUNT:'Quantidade mínima de disciplinas',MIN_CREDITS:'Créditos mínimos'};
export const TIPOS_DISCIPLINA={OBRIGATORIA:'Obrigatória',GRUPO:'Parte de um grupo'};
export const CAMPOS_SOMA={AULA:'Créditos-aula',TRABALHO:'Créditos-trabalho'};
export const LIMITES={requisitos:40,grupos:40,disciplinas:400,motivo:[3,1000]};
export const ID=/^[A-Za-z0-9_.:-]{1,80}$/;
export const CODIGO=/^[A-Z0-9]{3,12}$/;
export const CRITERIO=/^[A-Z0-9_]{1,60}$/;
export const CURRICULO=/^[0-9]{12}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const DATA=/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

const texto=(v,max,min=0)=>typeof v==='string'&&v.length>=min&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
const opcional=(v,max)=>v===null||v===undefined||texto(v,max);
const inteiroOuNulo=(v,min=1,max=99)=>v===null||(Number.isInteger(v)&&v>=min&&v<=max);
const numero=v=>typeof v==='number'&&Number.isFinite(v);
const bit=v=>v===0||v===1;
export const normalizarCodigo=v=>String(v??'').toUpperCase().replace(/\s+/g,'');

// Confere a forma dos dados que o gerenciador envia para gravar. Devolve
// null ou {motivo, campo}. A lista de pendências da ativação é outra
// função (errosDoConjunto): um rascunho pode ser salvo incompleto.
export function validarConjunto(d){
 const erro=(campo,motivo='CAMPO_INVALIDO')=>({motivo,campo});
 const permitidos=new Set(['id','versao','habilitacao_id','curriculo_codigo','versao_regras','vigencia_inicio','vigencia_fim','selecao_automatica','criterio_selecao','semestres_minimos','semestres_maximos','excedente_eletivas_compensa_livres','observacao','motivo','requisitos','grupos','disciplinas']);
 if(!d||typeof d!=='object'||Array.isArray(d))return erro('dados');
 const extra=Object.keys(d).find(k=>!permitidos.has(k));if(extra)return erro(extra);
 if(typeof d.id!=='string'||!ID.test(d.id))return erro('id');
 if(!Number.isInteger(d.versao)||d.versao<0)return erro('versao');
 if(typeof d.habilitacao_id!=='string'||!UUID.test(d.habilitacao_id))return erro('habilitacao_id');
 if(d.curriculo_codigo!==null&&(typeof d.curriculo_codigo!=='string'||!CURRICULO.test(d.curriculo_codigo)))return erro('curriculo_codigo');
 if(!opcional(d.versao_regras,40))return erro('versao_regras');
 for(const c of ['vigencia_inicio','vigencia_fim'])if(d[c]!==null&&(typeof d[c]!=='string'||!DATA.test(d[c])))return erro(c);
 if(d.vigencia_inicio&&d.vigencia_fim&&d.vigencia_inicio>d.vigencia_fim)return erro('vigencia_fim');
 if(!bit(d.selecao_automatica))return erro('selecao_automatica');
 if(!opcional(d.criterio_selecao,500))return erro('criterio_selecao');
 if(!inteiroOuNulo(d.semestres_minimos))return erro('semestres_minimos');
 if(!inteiroOuNulo(d.semestres_maximos))return erro('semestres_maximos');
 if(d.semestres_minimos&&d.semestres_maximos&&d.semestres_minimos>d.semestres_maximos)return erro('semestres_maximos','SEMESTRES_INVERTIDOS');
 if(d.excedente_eletivas_compensa_livres!==null&&!bit(d.excedente_eletivas_compensa_livres))return erro('excedente_eletivas_compensa_livres');
 if(!opcional(d.observacao,2000))return erro('observacao');
 if(d.motivo!==undefined&&d.motivo!==null&&!texto(d.motivo?.trim?.()??null,LIMITES.motivo[1],LIMITES.motivo[0]))return erro('motivo');
 for(const lista of ['requisitos','grupos','disciplinas'])if(!Array.isArray(d[lista])||d[lista].length>LIMITES[lista])return erro(lista);
 const ids=new Set();
 const idNovo=(id,campo)=>{if(typeof id!=='string'||!ID.test(id)||ids.has(id))return erro(campo,'ID_REPETIDO_OU_INVALIDO');ids.add(id);return null;};
 for(const r of d.requisitos){
  if(!r||typeof r!=='object')return erro('requisitos');
  const e=idNovo(r.id,'requisitos');if(e)return e;
  if(typeof r.criterio!=='string'||!CRITERIO.test(r.criterio))return erro('requisitos.criterio');
  if(!texto(r.rotulo,120,2))return erro('requisitos.rotulo');
  if(!texto(r.campo,60,2))return erro('requisitos.campo');
  if(!Object.hasOwn(OPERADORES,r.operador))return erro('requisitos.operador');
  if(!numero(r.valor)||r.valor<0||r.valor>100000)return erro('requisitos.valor');
  if(!opcional(r.unidade,30)||!opcional(r.descricao,500))return erro('requisitos.descricao');
  if(!bit(r.obrigatorio))return erro('requisitos.obrigatorio');
 }
 const criterios=new Set();for(const r of d.requisitos){if(criterios.has(r.criterio))return erro('requisitos.criterio','CRITERIO_REPETIDO');criterios.add(r.criterio);}
 const grupos=new Set();
 for(const g of d.grupos){
  if(!g||typeof g!=='object')return erro('grupos');
  const e=idNovo(g.id,'grupos');if(e)return e;grupos.add(g.id);
  if(!texto(g.nome,200,1)||!g.nome.trim())return erro('grupos.nome');
  if(!Object.hasOwn(TIPOS_GRUPO,g.tipo))return erro('grupos.tipo');
  if(g.valor_minimo!==null&&(!numero(g.valor_minimo)||g.valor_minimo<=0||g.valor_minimo>10000))return erro('grupos.valor_minimo');
  if(g.tipo!=='ONE_OF'&&g.valor_minimo===null)return erro('grupos.valor_minimo');
  if(g.campo_soma!==null&&!Object.hasOwn(CAMPOS_SOMA,g.campo_soma))return erro('grupos.campo_soma');
  if(!opcional(g.unidade,30)||!opcional(g.observacao,1000))return erro('grupos.observacao');
 }
 const codigos=new Set();
 for(const x of d.disciplinas){
  if(!x||typeof x!=='object')return erro('disciplinas');
  const e=idNovo(x.id,'disciplinas');if(e)return e;
  if(typeof x.codigo!=='string'||!CODIGO.test(x.codigo))return erro('disciplinas.codigo','CODIGO_INVALIDO');
  if(codigos.has(x.codigo))return erro('disciplinas.codigo','DISCIPLINA_REPETIDA');codigos.add(x.codigo);
  if(!Object.hasOwn(TIPOS_DISCIPLINA,x.tipo))return erro('disciplinas.tipo');
  if((x.tipo==='GRUPO')!==(typeof x.grupo_id==='string'))return erro('disciplinas.grupo_id');
  if(x.tipo==='GRUPO'&&!grupos.has(x.grupo_id))return erro('disciplinas.grupo_id','GRUPO_INEXISTENTE');
  if(!opcional(x.nome_informado,300)||!opcional(x.status_aceitos,100)||!opcional(x.observacao,1000))return erro('disciplinas.nome_informado');
  if(!Number.isInteger(x.ordem)||x.ordem<0||x.ordem>100000)return erro('disciplinas.ordem');
 }
 return null;
}

// Pendências que impedem ativar (RC-R08) ou deixar um ATIVO corrigido
// incompleto (RC-R09), na linguagem da equipe. Recebe o conjunto como a
// consulta o devolve: requisitos e grupos ativos, disciplinas ativas com
// o nome do catálogo (nome) ou o informado.
export function errosDoConjunto(c,{campos=null}={}){
 const erros=[];
 if(!c.habilitacao_id)erros.push('Escolha a habilitação.');
 if(!c.curriculo_codigo)erros.push('Informe o currículo (código de 12 dígitos do Júpiter) antes de ativar.');
 if(!c.semestres_minimos)erros.push('Informe os semestres mínimos.');
 if(!c.semestres_maximos)erros.push('Informe os semestres máximos.');
 if(c.semestres_minimos&&c.semestres_maximos&&c.semestres_minimos>c.semestres_maximos)erros.push('Os semestres máximos precisam ser maiores ou iguais aos mínimos.');
 if(c.excedente_eletivas_compensa_livres!==0&&c.excedente_eletivas_compensa_livres!==1)erros.push('Responda se o excedente de eletivas compensa créditos livres (Sim ou Não).');
 const req=c.requisitos??[],grupos=c.grupos??[],disc=c.disciplinas??[];
 if(!req.length&&!grupos.length&&!disc.length)erros.push('O conjunto não tem nenhuma exigência: inclua requisitos, disciplinas ou grupos.');
 const vistos=new Set();
 for(const r of req){
  if(vistos.has(r.criterio))erros.push(`Há mais de um requisito para o critério ${r.criterio}.`);vistos.add(r.criterio);
  if(campos&&!campos.has(r.campo))erros.push(`O requisito "${r.rotulo}" usa um campo do histórico que não existe (${r.campo}).`);
  if(!Object.hasOwn(OPERADORES,r.operador))erros.push(`O requisito "${r.rotulo}" está sem comparação válida.`);
  if(!numero(r.valor))erros.push(`O requisito "${r.rotulo}" está sem valor.`);
 }
 const porGrupo=new Map(grupos.map(g=>[g.id,0]));
 for(const d of disc){
  if(d.tipo==='GRUPO'){if(!porGrupo.has(d.grupo_id))erros.push(`A disciplina ${d.codigo} aponta um grupo que não existe neste conjunto.`);else porGrupo.set(d.grupo_id,porGrupo.get(d.grupo_id)+1);}
  if(!String(d.nome??d.nome_informado??'').trim())erros.push(`A disciplina ${d.codigo} não está no catálogo: informe o nome.`);
 }
 for(const g of grupos){
  if(g.tipo!=='ONE_OF'&&!(g.valor_minimo>0))erros.push(`O grupo "${g.nome}" precisa de um valor mínimo.`);
  if(g.tipo==='MIN_CREDITS'&&!g.campo_soma)erros.push(`O grupo "${g.nome}" (créditos mínimos) precisa dizer se soma créditos-aula ou créditos-trabalho.`);
  if(g.tipo!=='MIN_CREDITS'&&!porGrupo.get(g.id))erros.push(`O grupo "${g.nome}" não tem disciplinas.`);
  if(g.tipo==='MIN_COUNT'&&g.valor_minimo>porGrupo.get(g.id))erros.push(`O grupo "${g.nome}" exige ${g.valor_minimo} disciplina(s), mas tem só ${porGrupo.get(g.id)}.`);
 }
 return erros;
}

// Tipo de crédito do requisito, para a compensação: pelo campo do leitor
// (tipo_credito de rc_campos_parser) e, sem ele, pelo critério e pelo
// rótulo, como o legado (classificarCriterio_): precisa falar de crédito
// e de exatamente um dos três tipos.
export function tipoCredito(r){
 if(r.tipo_credito)return r.tipo_credito;
 const alvo=[r.criterio,r.campo,r.rotulo].join(' ').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[_.\-]/g,' ');
 if(!/credit/.test(alvo))return 'OUTRO';
 const tipos=[/obrigat/.test(alvo)&&'OBRIGATORIA',/eletiv/.test(alvo)&&'ELETIVA',/livre/.test(alvo)&&'LIVRE'].filter(Boolean);
 return tipos.length===1?tipos[0]:'OUTRO';
}

// A conta do simulador. conjunto: como RC.CONTAGEM.CONSULTAR devolve;
// entradas: {requisitos:{id:valor}, disciplinas:{codigo:true}, grupos:{id:valor}}.
export function calcularContagem(conjunto,entradas={},{vazioComoZero=true}={}){
 const valores=entradas.requisitos??{},marcadas=entradas.disciplinas??{},informados=entradas.grupos??{};
 const num=v=>{if(v===null||v===undefined)return null;const t=String(v).trim().replace(',','.');if(t==='')return null;const n=Number(t);return Number.isFinite(n)?n:null;};
 const arred=n=>Math.round(n*100)/100;
 const requisitos=(conjunto.requisitos??[]).map(r=>{
  let informado=num(valores[r.id]);const vazio=informado===null;if(vazio&&vazioComoZero)informado=0;
  const item={id:r.id,rotulo:r.rotulo,descricao:r.descricao??'',unidade:r.unidade??'',tipo:tipoCredito(r),operador:r.operador,exigido:r.valor,informado:vazio&&!vazioComoZero?null:informado,falta:0,sobra:0,compensado:0,recebeuDe:[],situacao:''};
  if(!Object.hasOwn(OPERADORES,r.operador)||!numero(r.valor))item.situacao='SEM_CONTA';
  else if(item.informado===null)item.situacao='NAO_INFORMADO';
  else if(r.operador==='>='){item.falta=arred(Math.max(0,r.valor-informado));item.sobra=arred(Math.max(0,informado-r.valor));item.situacao=item.falta>0?'FALTA':'OK';}
  else{const ok=r.operador==='>'?informado>r.valor:r.operador==='<='?informado<=r.valor:r.operador==='<'?informado<r.valor:informado===r.valor;item.situacao=ok?'OK':'NAO_ATENDE';}
  return item;
 });
 const avisos=[];
 const doTipo=t=>requisitos.find(r=>r.tipo===t&&r.operador==='>='&&(r.situacao==='OK'||r.situacao==='FALTA'))??null;
 const elet=doTipo('ELETIVA'),livre=doTipo('LIVRE');
 if(conjunto.excedente_eletivas_compensa_livres===1&&elet&&livre){
  const q=arred(Math.min(elet.sobra,livre.falta));
  if(q>0){livre.falta=arred(livre.falta-q);livre.compensado=q;livre.recebeuDe.push({de:elet.rotulo,quantidade:q});elet.sobra=arred(elet.sobra-q);if(livre.falta<=0)livre.situacao='OK_COMPENSADO';}
 }else if(conjunto.excedente_eletivas_compensa_livres!==0&&conjunto.excedente_eletivas_compensa_livres!==1&&elet&&livre&&elet.sobra>0&&livre.falta>0){
  avisos.push('O cadastro deste currículo não diz se créditos eletivos a mais completam os livres. A conta foi feita sem aproveitar essa sobra; confirme com o Serviço de Graduação.');
 }
 const disciplinas=(conjunto.disciplinas??[]).map(d=>({codigo:d.codigo,nome:d.nome,cumprida:Boolean(marcadas[d.codigo])}));
 const grupos=(conjunto.grupos??[]).map(g=>{
  const minimo=g.tipo==='ONE_OF'?(g.valor_minimo??1):g.valor_minimo;
  const r={id:g.id,nome:g.nome,tipo:g.tipo,minimo,unidade:g.unidade??'',disciplinas:g.disciplinas??[],informado:null,falta:0,situacao:''};
  if(minimo===null||minimo===undefined)r.situacao='SEM_CONTA';
  else if(g.tipo==='MIN_CREDITS'){let n=num(informados[g.id]);if(n===null&&vazioComoZero)n=0;r.informado=n;if(n===null)r.situacao='NAO_INFORMADO';else{r.falta=arred(Math.max(0,minimo-n));r.situacao=r.falta>0?'FALTA':'OK';}}
  else if(g.tipo==='ONE_OF'||g.tipo==='MIN_COUNT'){const feitas=r.disciplinas.filter(d=>marcadas[d.codigo]).length;r.informado=feitas;r.falta=Math.max(0,minimo-feitas);r.situacao=r.falta>0?'FALTA':'OK';}
  else r.situacao='SEM_CONTA';
  return r;
 });
 const pendentes=requisitos.filter(r=>r.situacao==='FALTA'||r.situacao==='NAO_ATENDE').length+disciplinas.filter(d=>!d.cumprida).length+grupos.filter(g=>g.situacao==='FALTA').length;
 const naoInformados=[...requisitos,...grupos].filter(r=>r.situacao==='NAO_INFORMADO').length;
 const semConta=[...requisitos,...grupos].filter(r=>r.situacao==='SEM_CONTA').length;
 return {situacao:pendentes?'FALTA':naoInformados?'INCOMPLETO':'CUMPRIDO',pendentes,naoInformados,semConta,requisitos,disciplinas,grupos,avisos};
}
