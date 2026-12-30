// SQL de leitura reutilizado pela pré-checagem e pela guarda do batch.
import {MENUS_PORTAL,MENUS_COM_CHAVE} from '../../shared/portal-acessos.mjs';
// A chave dos chamados (etapa 2): vale a última linha gravada pelo mestre.
export const POSICAO_DOS_CHAMADOS="coalesce((SELECT posicao FROM cha_entradas ORDER BY versao DESC LIMIT 1),'DESLIGADA')";
export const DONO_DA_ATRIBUICAO="(a.pessoa_id=i.pessoa_id OR a.unidade_id=i.unidade_id OR (a.perfil_codigo='PORTAL_GERENCIADO' AND a.unidade_id IS NOT NULL AND EXISTS(SELECT 1 FROM pes_vinculos AS v WHERE v.pessoa_id=i.pessoa_id AND v.unidade_id=a.unidade_id AND v.tipo_codigo IN ('SERVIDOR','DOCENTE') AND v.encerrado_em IS NULL AND EXISTS(SELECT 1 FROM ins_unidades AS u WHERE u.id=v.unidade_id AND u.encerrada_em IS NULL))))";
const q=s=>"'"+s.replaceAll("'","''")+"'";
export const mestreDaConta="EXISTS(SELECT 1 FROM ace_mestres AS m JOIN ace_identidades AS i ON i.id=$conta WHERE m.pessoa_id=i.pessoa_id AND m.identidade_id=i.id AND i.vinculacao='MANUAL')";
function valor(k,padrao){const path=q('$."'+k+'"');
 const pessoal=`(SELECT json_extract(a.regras_json,${path}) FROM ace_portal_acessos AS a JOIN ace_identidades AS i ON i.id=$conta WHERE a.pessoa_id=i.pessoa_id)`;
 const setor=`(SELECT max(json_extract(a.regras_json,${path})) FROM ace_portal_acessos AS a JOIN ace_identidades AS i ON i.id=$conta WHERE a.unidade_id=i.unidade_id OR EXISTS(SELECT 1 FROM pes_vinculos AS v WHERE v.pessoa_id=i.pessoa_id AND v.unidade_id=a.unidade_id AND v.tipo_codigo IN ('SERVIDOR','DOCENTE') AND v.encerrado_em IS NULL AND EXISTS(SELECT 1 FROM ins_unidades AS u WHERE u.id=v.unidade_id AND u.encerrada_em IS NULL)))`;
 // Decisão do Caio (07/12/2026): as regras do setor são a predefinição das
 // pessoais. Cada funcionalidade com regra pessoal (inclusive 0, que nega)
 // usa a pessoal; as demais seguem o setor. Só o mestre grava as regras.
 return `coalesce(${pessoal},${setor},${padrao})`;}
// Desde 10/12/2026 a seção só agrupa: o nível vem só da regra do subsistema.
export function nivelMenuSql(id){const m=MENUS_PORTAL.find(m=>m.id===id);if(!m)throw new Error('MENU_DESCONHECIDO');return `(CASE WHEN ${mestreDaConta} THEN 2 ELSE min(${valor(id,0)},CASE WHEN EXISTS(SELECT 1 FROM ace_identidades WHERE id=$conta AND unidade_id IS NOT NULL) THEN 1 ELSE 2 END) END)`;}
// O que a tela recebe. Menu com chave desligada responde 0, para todos.
export const menusDaContaSql=()=>`json_object(${MENUS_PORTAL.map(m=>q(m.id)+','+(MENUS_COM_CHAVE.has(m.id)?`(CASE WHEN ${POSICAO_DOS_CHAMADOS}='DESLIGADA' THEN 0 ELSE ${nivelMenuSql(m.id)} END)`:nivelMenuSql(m.id))).join(',')})`;
export function guardaPortal(def){
 const menu=def.menu??(def.modulo==='pes'||def.codigo.startsWith('SOL.IDENTIFICACAO.')?'pessoas':def.modulo==='aud'?'auditoria':['col','dip'].includes(def.modulo)?'diplomas':def.modulo==='trt'?'gerenciador-trancamento':def.modulo==='hab'?'gerenciador-habilitacoes':def.modulo==='exc'?'gerenciador-exclusao':def.modulo==='trp'?'gerenciador-trancamento-parcial':def.modulo==='busp'?(def.codigo.startsWith('BUSP.FINANCEIRO.')?'painel-financeiro':'gerenciador-busp'):def.modulo==='mix'?'gerenciador-intercambio':def.modulo==='ec'?'estrutura':def.modulo==='rc'?'regras-curriculares':['INS.CADASTROS.CONSULTAR','INS.SERVICO.SALVAR'].includes(def.codigo)?'formularios':null);
 // Administração do catálogo/contas/setores continua exclusiva do mestre.
 const sql=menu?`${nivelMenuSql(menu)}>=${def.nivelMenu??(def.codigo.startsWith('SOL.IDENTIFICACAO.')?2:def.natureza==='LEITURA'?1:2)}`:mestreDaConta;
 return ['menu_portal','ACESSO_NAO_LIBERADO',()=>sql];
}
