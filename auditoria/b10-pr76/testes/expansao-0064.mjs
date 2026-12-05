// Expansão da migration 0064 sobre um banco que já tem as migrations anteriores
// e linhas fictícias. Não usa o banco compartilhado.
import {cpSync,mkdtempSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {RAIZ,CONFIG,wranglerLocal,pastaTemporaria,configComMigrations} from '../../../tests/banco/apoio/d1_local.mjs';

const ate63=mkdtempSync(join(tmpdir(),'gradip-mig-ate63-'));
const todas=mkdtempSync(join(tmpdir(),'gradip-mig-todas-'));
for(const nome of readdirSync(join(RAIZ,'migrations')).filter(n=>n.endsWith('.sql')).sort()){
 if(nome<'0064')cpSync(join(RAIZ,'migrations',nome),join(ate63,nome));
 cpSync(join(RAIZ,'migrations',nome),join(todas,nome));
}
const cfg63=join(ate63,'wrangler.jsonc');
writeFileSync(cfg63,configComMigrations(ate63));
const dir=pastaTemporaria('expansao-0064');
const aplicar=(cfg)=>wranglerLocal(['d1','migrations','apply','BANCO'],{persistir:dir,config:cfg});
const executar=(cfg,sql)=>wranglerLocal(['d1','execute','BANCO','--json','--command',sql],{persistir:dir,config:cfg});
const consultar=(cfg,sql)=>{const r=executar(cfg,sql);if(r.status!==0)throw new Error(r.saida);return JSON.parse(r.stdout)[0].results;};
let r=aplicar(cfg63);
if(r.status!==0)throw new Error(r.saida);
const antes=consultar(cfg63,"SELECT count(*) n FROM sis_migracoes_registro");
const povoar=`
INSERT INTO ec_curriculos (codigo,curso_id,habilitacao_id,vigente,atualizado_em)
SELECT '470120100262',c.id,h.id,1,'2026-01-01T00:00:00.000Z' FROM ins_cursos c
JOIN ins_habilitacoes h ON h.curso_id=c.id WHERE c.codigo_jupiter='47012' AND h.codigo_jupiter='0100';
INSERT INTO ec_disciplinas (id,codigo,nome,universo,situacao,creditos_aula,creditos_trabalho,ch_total,criada_em,atualizada_em,versao,observacao_grade,selecionada_para_grade)
VALUES ('disc_00000000-0000-4000-8000-0000000000b1','PSA9001','Disciplina já existente','IP','ATIVA',4,0,60,'2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z',3,'Nota de grade anterior',1);
INSERT INTO ec_ofertas (curriculo_codigo,disciplina_id,tipo,periodo_ideal) VALUES ('470120100262','disc_00000000-0000-4000-8000-0000000000b1','OBRIGATORIA',1);
INSERT INTO ec_disciplinas (id,codigo,nome,universo,situacao,criada_em,atualizada_em,versao,observacao_interna)
VALUES ('disc_00000000-0000-4000-8000-0000000000b2','PSC9009','Cadastro manual anterior','IP_PARA_OUTRAS','ATIVA','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z',1,'Nota interna anterior');
INSERT INTO ec_codigos_anteriores (disciplina_id,codigo,registrado_em) VALUES ('disc_00000000-0000-4000-8000-0000000000b1','PSA8001','2026-01-01T00:00:00.000Z');
`;
r=executar(cfg63,povoar);
if(r.status!==0)throw new Error(r.saida);
const cfg64=join(todas,'wrangler.jsonc');
writeFileSync(cfg64,configComMigrations(todas));
r=aplicar(cfg64);
if(r.status!==0)throw new Error('0064 não aplicou sobre a base povoada:\n'+r.saida);
const disc=consultar(cfg64,"SELECT codigo,dados_jupiter,observacao_grade,observacao_interna,selecionada_para_grade,versao FROM ec_disciplinas ORDER BY codigo");
const ofertas=consultar(cfg64,"SELECT count(*) n FROM ec_ofertas");
const aliases=consultar(cfg64,"SELECT codigo FROM ec_codigos_anteriores");
const cursos=consultar(cfg64,"SELECT count(*) n FROM ins_cursos");
const estado=consultar(cfg64,"SELECT revisao,config_versao FROM ec_estado");
const ops=consultar(cfg64,"SELECT count(*) n FROM ace_operacoes WHERE codigo LIKE 'EC.%'");
const vista=consultar(cfg64,"SELECT codigo,nome,ch_total FROM ec_vw_disciplinas_efetivas ORDER BY codigo");
r=aplicar(cfg64);
if(r.status!==0)throw new Error('reaplicar 0064 falhou:\n'+r.saida);
const depois=consultar(cfg64,"SELECT count(*) n FROM ec_disciplinas");
const registro=consultar(cfg64,"SELECT count(*) n FROM sis_migracoes_registro WHERE nome='0064_ec_estrutura_curricular.sql'");
const relatorio={migrations_antes:antes[0].n,disciplinas:disc,ofertas:ofertas[0].n,aliases,cursos:cursos[0].n,estado:estado[0],operacoes_ec:ops[0].n,vista,disciplinas_depois:depois[0].n,registro_0064:registro[0].n};
console.log(JSON.stringify(relatorio,null,2));
const jupiter=disc.find(d=>d.codigo==='PSA9001');
const manual=disc.find(d=>d.codigo==='PSC9009');
if(!jupiter||jupiter.dados_jupiter!==1||jupiter.observacao_grade!=='Nota de grade anterior'||jupiter.selecionada_para_grade!==1||jupiter.versao!==3)throw new Error('disciplina com oferta não foi preservada');
if(!manual||manual.dados_jupiter!==0||manual.observacao_interna!=='Nota interna anterior')throw new Error('cadastro manual foi reclassificado ou perdeu a nota');
if(ofertas[0].n!==1||aliases[0].codigo!=='PSA8001'||depois[0].n!==2||registro[0].n!==1)throw new Error('contagens da expansão não fecharam');
rmSync(ate63,{recursive:true,force:true});rmSync(todas,{recursive:true,force:true});rmSync(dir,{recursive:true,force:true});
console.log('EXPANSAO_OK');
