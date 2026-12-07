// SQL de leitura reutilizado pela pré-checagem e pela guarda do batch.
import {MENUS_PORTAL} from '../../shared/portal-acessos.mjs';
export const DONO_DA_ATRIBUICAO="(a.pessoa_id=i.pessoa_id OR a.unidade_id=i.unidade_id OR (a.perfil_codigo='PORTAL_GERENCIADO' AND a.unidade_id IS NOT NULL AND EXISTS(SELECT 1 FROM pes_vinculos AS v WHERE v.pessoa_id=i.pessoa_id AND v.unidade_id=a.unidade_id AND v.tipo_codigo IN ('SERVIDOR','DOCENTE') AND v.encerrado_em IS NULL AND EXISTS(SELECT 1 FROM ins_unidades AS u WHERE u.id=v.unidade_id AND u.encerrada_em IS NULL))))";
const q=s=>"'"+s.replaceAll("'","''")+"'";
export const mestreDaConta="EXISTS(SELECT 1 FROM ace_mestres AS m JOIN ace_identidades AS i ON i.id=$conta WHERE m.pessoa_id=i.pessoa_id AND m.identidade_id=i.id AND i.vinculacao='MANUAL')";
function valor(k,padrao){const path=q('$."'+k+'"');
 const pessoal=`(SELECT json_extract(a.regras_json,${path}) FROM ace_portal_acessos AS a JOIN ace_identidades AS i ON i.id=$conta WHERE a.pessoa_id=i.pessoa_id)`;
 const temPessoal=`EXISTS(SELECT 1 FROM ace_portal_acessos AS a JOIN ace_identidades AS i ON i.id=$conta WHERE a.pessoa_id=i.pessoa_id)`;
 const setor=`(SELECT max(json_extract(a.regras_json,${path})) FROM ace_portal_acessos AS a JOIN ace_identidades AS i ON i.id=$conta WHERE a.unidade_id=i.unidade_id OR EXISTS(SELECT 1 FROM pes_vinculos AS v WHERE v.pessoa_id=i.pessoa_id AND v.unidade_id=a.unidade_id AND v.tipo_codigo IN ('SERVIDOR','DOCENTE') AND v.encerrado_em IS NULL AND EXISTS(SELECT 1 FROM ins_unidades AS u WHERE u.id=v.unidade_id AND u.encerrada_em IS NULL)))`;
 // A regra pessoal, quando existe, substitui a do setor por inteiro (não há coalesce por chave). TODO-CAIO confirmar.
 return `(CASE WHEN ${temPessoal} THEN coalesce(${pessoal},${padrao}) ELSE coalesce(${setor},${padrao}) END)`;}
export function nivelMenuSql(id){const m=MENUS_PORTAL.find(m=>m.id===id);if(!m)throw new Error('MENU_DESCONHECIDO');return `(CASE WHEN ${mestreDaConta} THEN 2 ELSE min(${valor(id,0)},${valor('secao:'+m.secao,2)},CASE WHEN EXISTS(SELECT 1 FROM ace_identidades WHERE id=$conta AND unidade_id IS NOT NULL) THEN 1 ELSE 2 END) END)`;}
export const menusDaContaSql=()=>`json_object(${MENUS_PORTAL.map(m=>q(m.id)+','+nivelMenuSql(m.id)).join(',')})`;
export function guardaPortal(def){
 const menu=def.menu??(def.modulo==='pes'||def.codigo.startsWith('SOL.IDENTIFICACAO.')?'pessoas':def.modulo==='aud'?'auditoria':['col','dip'].includes(def.modulo)?'diplomas':def.modulo==='trt'?'gerenciador-trancamento':def.modulo==='hab'?'gerenciador-habilitacoes':def.modulo==='exc'?'gerenciador-exclusao':def.modulo==='trp'?'gerenciador-trancamento-parcial':def.modulo==='busp'?(def.codigo.startsWith('BUSP.FINANCEIRO.')?'painel-financeiro':'gerenciador-busp'):def.modulo==='mix'?'gerenciador-intercambio':def.modulo==='ec'?'disciplinas':def.modulo==='rc'?'regras-curriculares':['INS.CADASTROS.CONSULTAR','INS.SERVICO.SALVAR'].includes(def.codigo)?'formularios':null);
 // Administração do catálogo/contas/setores continua exclusiva do mestre.
 const sql=menu?`${nivelMenuSql(menu)}>=${def.nivelMenu??(def.codigo.startsWith('SOL.IDENTIFICACAO.')?2:def.natureza==='LEITURA'?1:2)}`:mestreDaConta;
 return ['menu_portal','ACESSO_NAO_LIBERADO',()=>sql];
}
