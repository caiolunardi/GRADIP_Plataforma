// Dias sem expediente (Chamados, etapa 2; PRZ-R04, N-05): um calendário para
// todos os setores. Só o mestre o altera; quem tem cargo de chefia consulta. O
// módulo institucional não sabe de prazos: publica o fato, e quem conta prazo
// recalcula os seus na mesma gravação.
import {MARCA,INSTANTE} from '../../unidade.mjs';
import {alteracao} from '../aud.mjs';
import {ehUuid} from '../../uuid.mjs';
import {reacoesDe} from '../../catalogo.mjs';
import {mestreDaConta} from '../../portal-politica.mjs';
import {PESSOA_DA_CONTA,emVigor} from '../../ate-regras.mjs';
import {chamados1bLigada} from '../ate/alcance.mjs';

export const operacoesDias=[];
const EM_VIGOR="SELECT json_object('dias',json((SELECT json_group_array(json(x.o)) FROM (SELECT json_object('id',d.id,'dia',d.dia,'descricao',d.descricao,'cadastrado_em',d.cadastrado_em) AS o FROM ins_dias_sem_expediente AS d WHERE d.retirado_em IS NULL AND d.dia>=date("+INSTANTE+",'-3 hours','-1 year') ORDER BY d.dia) AS x))) AS dados WHERE "+MARCA;
const parse=(_db,_id,l)=>l?.[0]?JSON.parse(l[0].dados):null;
operacoesDias.push({codigo:'INS.DIAS.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',autoridade:'EQUIPE',ligada:chamados1bLigada,entidade:'ins_dias_sem_expediente',entidadeId:()=>null,validar:d=>Object.keys(d??{}).length?{motivo:'CAMPO_INVALIDO',campo:Object.keys(d)[0]}:null,
 montar:()=>({escritas:[],precondicao:[['cargo','SEM_CARGO_NO_SETOR',`(${mestreDaConta} OR EXISTS(SELECT 1 FROM ate_chefias AS c WHERE c.pessoa_id=${PESSOA_DA_CONTA} AND ${emVigor('c',INSTANTE)}))`]],leituras:[EM_VIGOR]}),resultado:parse});

const DIA=/^\d{4}-\d{2}-\d{2}$/;
const diaReal=v=>typeof v==='string'&&DIA.test(v)&&!Number.isNaN(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
export const LIMITE_DE_DIAS=60;
function validar(d){
 const errado=campo=>({motivo:'CAMPO_INVALIDO',campo});
 if(Object.keys(d).some(k=>!['incluir','retirar'].includes(k))||!Array.isArray(d.incluir)||!Array.isArray(d.retirar))return errado('incluir');
 if(d.incluir.length+d.retirar.length<1||d.incluir.length+d.retirar.length>LIMITE_DE_DIAS)return errado('incluir');
 for(const x of d.incluir)if(!x||Object.keys(x).some(k=>!['id','dia','descricao'].includes(k))||!ehUuid(x.id)||!diaReal(x.dia)||typeof x.descricao!=='string'||x.descricao.trim().length<2||x.descricao.length>120||/[\u0000-\u001f\u007f]/.test(x.descricao))return errado('incluir');
 if(new Set(d.incluir.map(x=>x.dia)).size!==d.incluir.length||new Set(d.incluir.map(x=>x.id)).size!==d.incluir.length)return {motivo:'DIA_REPETIDO',campo:'incluir'};
 return d.retirar.every(ehUuid)&&new Set(d.retirar).size===d.retirar.length?null:errado('retirar');
}
const NOVO=c=>`json_extract(j.value,'$.${c}')`;
operacoesDias.push({codigo:'INS.DIAS.GRAVAR',natureza:'ALTERACAO',exige:'PERFIL',autoridade:'MESTRE',ligada:chamados1bLigada,entidade:'ins_dias_sem_expediente',entidadeId:()=>null,validar,
 montar:({dados:d,extras})=>({params:{incluir:JSON.stringify(d.incluir.map(x=>({...x,descricao:x.descricao.trim()}))),retirar:JSON.stringify(d.retirar)},
  detalheSucesso:"json_object('papel','MESTRE','incluidos',json_array_length($incluir),'retirados',json_array_length($retirar))",
  precondicao:[
   // O dia retirado no mesmo envio pode voltar com outra descrição.
   ['dia_novo','DIA_REPETIDO',`NOT EXISTS(SELECT 1 FROM json_each($incluir) AS j JOIN ins_dias_sem_expediente AS d ON d.dia=${NOVO('dia')} AND d.retirado_em IS NULL AND d.id NOT IN (SELECT value FROM json_each($retirar)))`],
   ['id_livre','VERSAO_SUPERADA',`NOT EXISTS(SELECT 1 FROM json_each($incluir) AS j JOIN ins_dias_sem_expediente AS d ON d.id=${NOVO('id')})`],
   ['dia_em_vigor','VERSAO_SUPERADA','NOT EXISTS(SELECT 1 FROM json_each($retirar) AS r WHERE NOT EXISTS(SELECT 1 FROM ins_dias_sem_expediente AS d WHERE d.id=r.value AND d.retirado_em IS NULL))'],
  ],
  escritas:[
   alteracao({tabela:'ins_dias_sem_expediente',registro:'d.id',campo:'dia',operacao:'EXCLUSAO',anterior:'d.dia',de:'ins_dias_sem_expediente AS d',condicao:'d.id IN (SELECT value FROM json_each($retirar)) AND d.retirado_em IS NULL'}),
   `UPDATE ins_dias_sem_expediente SET retirado_em=${INSTANTE},retirada_execucao_id=$exec WHERE id IN (SELECT value FROM json_each($retirar)) AND retirado_em IS NULL AND ${MARCA}`,
   `INSERT INTO ins_dias_sem_expediente(id,dia,descricao,cadastrado_em,cadastro_execucao_id) SELECT ${NOVO('id')},${NOVO('dia')},${NOVO('descricao')},${INSTANTE},$exec FROM json_each($incluir) AS j WHERE ${MARCA}`,
   alteracao({tabela:'ins_dias_sem_expediente',registro:NOVO('id'),campo:'dia',operacao:'INCLUSAO',novo:NOVO('dia'),de:'json_each($incluir) AS j'}),
   ...reacoesDe('ins.CALENDARIO_ALTERADO',extras).flatMap(r=>r.instrucoes()),
  ],
  leituras:[EM_VIGOR]}),
 async resultado(db,_id,l){return parse(db,_id,l)??JSON.parse((await db.prepare("SELECT json_object('dias',json((SELECT json_group_array(json_object('id',d.id,'dia',d.dia,'descricao',d.descricao,'cadastrado_em',d.cadastrado_em)) FROM ins_dias_sem_expediente AS d WHERE d.retirado_em IS NULL))) AS dados").first()).dados);}});
// Os dias que mudaram nesta execução, para quem recalcula.
export const DIAS_ALTERADOS='(SELECT da.dia AS dia FROM ins_dias_sem_expediente AS da WHERE da.cadastro_execucao_id=$exec OR da.retirada_execucao_id=$exec)';
