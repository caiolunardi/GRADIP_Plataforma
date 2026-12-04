import {fixture,loteFicticio,cadastroFicticio} from '../../laboratorio/pessoas-reais/fixture-local.mjs';
import {planejar,hash,sqlInicio,sqlLimpeza,montarCarga,sqlFecho,MESTRE,idEstavel} from '../../laboratorio/pessoas-reais/importacao.mjs';
export {cadastroFicticio,MESTRE,idEstavel};
export const WEBAPP_B7='https://script.google.com/macros/s/ficcao_local_b7_sem_acesso_real_00001/exec';
export const VARS_B7={COL_LIBERADO:'1',ENVIO_DIRETO:'1',ENVIO_DIRETO_URL:WEBAPP_B7,ADAPTADOR_AUDIENCIAS:'adaptador-local-b7.apps.googleusercontent.com'};
export async function prepararBaseRealB7(db,{configurarColacao=true}={}){
 const z=await fixture({db}),plano=planejar(loteFicticio,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(loteFicticio))});for(const linhas of [sqlInicio(plano),sqlLimpeza(plano),montarCarga(plano),sqlFecho(plano)])await z.run(linhas);
 for(const m of (await db.prepare("SELECT modulo_codigo FROM ace_perfis WHERE codigo='ADMINISTRADOR'").all()).results)await db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) SELECT ?1,?2,?3,'ADMINISTRADOR',?4,?4,?2 WHERE NOT EXISTS(SELECT 1 FROM ace_atribuicoes WHERE pessoa_id=?2 AND modulo_codigo=?3 AND revogada_em IS NULL)").bind(idEstavel('admin:'+m.modulo_codigo),MESTRE,m.modulo_codigo,'2026-01-01T00:00:00.000Z').run();
 if(configurarColacao){
  await db.prepare("UPDATE ins_servicos SET ativo=1,regime='CONTINUO' WHERE codigo='COL'").run();
  await db.prepare("INSERT OR IGNORE INTO ins_periodos_letivos(id,ano,semestre,criado_em) VALUES('20262',2026,2,'2026-12-01T00:00:00.000Z')").run();
  await db.prepare("UPDATE col_configuracao SET periodo_letivo_id='20262' WHERE id=1").run();
 }
 await db.prepare("INSERT INTO doc_pastas(id,finalidade,nome,drive_pasta_id,estado,criada_em) VALUES(?1,'RAIZ_ALUNOS','Alunos fictícios','raiz-ficticia-b7','NO_DRIVE','2026-12-01T00:00:00.000Z')").bind(idEstavel('raiz-b7')).run();
 await db.prepare("UPDATE int_clientes SET conta_execucao='adaptador.fixture@usp.br',ativo=1 WHERE codigo='ADAPTADOR_WORKSPACE'").run();
 return z;
}
