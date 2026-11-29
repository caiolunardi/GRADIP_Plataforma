// Importação privada: somente dados locais, sem rede e sem credenciais.
// O operador confere alvo/backup e fecha o acesso antes de aplicar este plano.
import {createHash} from 'node:crypto';
export const MARCA_REAL='GRADIP-PESSOAS-REAIS-20261129';
export const MARCA_MANUTENCAO='GRADIP-IMPORTACAO-EM-ANDAMENTO';
export const MESTRE='00000000-0000-4000-8000-000000090003';
export const sqlValor=v=>v===null||v===undefined?'NULL':typeof v==='number'?String(v):"'"+String(v).replaceAll("'","''")+"'";
export const hash=b=>createHash('sha256').update(b).digest('hex');
export function idEstavel(s){const h=hash('gradip-pessoas-reais:'+s);return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-8'+h.slice(17,20)+'-'+h.slice(20,32);}
const normal=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const erro=m=>{throw new Error(m);};
const email=e=>typeof e==='string'&&e===e.trim().toLowerCase()&&/^[^\s@<>\u0000-\u001f]+@[^\s@<>]+\.[^\s@<>]+$/.test(e)&&e.length<=254;
export function validarLote(lote){
 if(lote?.schema!==1||!Array.isArray(lote.pessoas)||!lote.pessoas.length||!Array.isArray(lote.setores))erro('LOTE_INVALIDO');
 const nums=new Set(),emails=new Set(),folders=new Set(),siglas=new Set();
 for(const u of lote.setores){if(typeof u.sigla!=='string'||u.sigla.length<1||u.sigla.length>40||siglas.has(u.sigla)||typeof u.nome!=='string'||u.nome.length>200||!['SETOR','SERVICO','DEPARTAMENTO'].includes(u.tipo)||!Array.isArray(u.emails))erro('SETOR_INVALIDO');siglas.add(u.sigla);for(const e of u.emails){if(!email(e)||!e.endsWith('@usp.br')||emails.has(e))erro('CAIXA_SETOR_INVALIDA');emails.add(e);}}
 for(const p of lote.pessoas){
  if(typeof p.numero_usp!=='string'||!/^\d{1,15}$/.test(p.numero_usp)||nums.has(p.numero_usp)||typeof p.nome!=='string'||!p.nome.trim()||p.nome.length>500||/[\u0000-\u001f]/.test(p.nome))erro('PESSOA_INVALIDA');nums.add(p.numero_usp);
  for(const k of ['emails_usp','emails_outros','pastas','vinculos','fontes'])if(!Array.isArray(p[k]))erro('PESSOA_INVALIDA');
  for(const e of [...p.emails_usp,...p.emails_outros]){if(!email(e)||emails.has(e))erro('EMAIL_DUPLICADO_OU_INVALIDO');emails.add(e);}if(p.emails_usp.some(e=>!e.endsWith('@usp.br')))erro('EMAIL_USP_INVALIDO');
  for(const f of p.pastas){if(!/^[a-zA-Z0-9_-]{10,200}$/.test(f)||folders.has(f))erro('PASTA_DUPLICADA_OU_INVALIDA');folders.add(f);}
  const tipos=new Set();for(const v of p.vinculos){if(!['ALUNO','DOCENTE','SERVIDOR'].includes(v.tipo_codigo)||tipos.has(v.tipo_codigo)||(v.unidade_sigla&&!siglas.has(v.unidade_sigla)))erro('VINCULO_INVALIDO');tipos.add(v.tipo_codigo);if(v.tipo_codigo==='ALUNO'&&(!Number.isInteger(v.ingresso_ano)||v.ingresso_ano<1900||v.ingresso_ano>2200||![null,1,2].includes(v.ingresso_semestre)))erro('INGRESSO_INVALIDO');}if(!tipos.size)erro('VINCULO_INVALIDO');
 }
 return {pessoas:nums.size,vinculos:lote.pessoas.reduce((n,p)=>n+p.vinculos.length,0),setores:siglas.size,caixas:lote.setores.reduce((n,u)=>n+u.emails.length,0),pastas:folders.size};
}
// Todas as tabelas do retrato são lidas antes de gravar o plano privado.
export const TABELAS_RETRATO=['pes_pessoas','pes_emails','pes_contatos','pes_vinculos','pes_vinculos_aluno','doc_pastas','ins_unidades','ace_mestres','ace_identidades'];
export function planejar(lote,retrato,{emailMestre,loteHash}){
 const contagem=validarLote(lote);if(!/^[0-9a-f]{64}$/.test(loteHash??''))erro('HASH_INVALIDO');
 const root=lote.pessoas.filter(p=>p.emails_usp.includes(emailMestre));if(root.length!==1||!root[0].vinculos.some(v=>['SERVIDOR','DOCENTE'].includes(v.tipo_codigo)))erro('MESTRE_FORA_DA_FONTE');
 const ancora=retrato.ace_mestres;if(ancora.length!==1||ancora[0].pessoa_id!==MESTRE)erro('MESTRE_NAO_CONFIRMADO');
 const conta=retrato.ace_identidades.find(i=>i.id===ancora[0].identidade_id);if(!conta||conta.pessoa_id!==MESTRE||conta.email_login!==emailMestre||conta.vinculacao!=='MANUAL'||conta.bloqueada_em||!conta.sujeito)erro('IDENTIDADE_MESTRE_DIVERGENTE');
 const existentes=retrato.pes_pessoas,usados=new Set([MESTRE]);
 const pessoas=lote.pessoas.map(p=>{const achadas=existentes.filter(e=>e.numero_usp===p.numero_usp);if(achadas.length>1||achadas.some(e=>e.incorporada_por_id||e.arquivada_em))erro('NUMERO_USP_EM_CONFLITO');const id=p===root[0]?MESTRE:achadas[0]?.id??idEstavel('pessoa:'+p.numero_usp);if(p!==root[0]&&id===MESTRE)erro('NUMERO_USP_MESTRE_EM_CONFLITO');usados.add(id);return {...p,id};});
 const excluidas=existentes.filter(p=>!usados.has(p.id)).map(p=>{const es=retrato.pes_emails.filter(e=>e.pessoa_id===p.id);if(!['00000000-0000-4000-8000-000000090001','00000000-0000-4000-8000-000000090002'].includes(p.id)&&!(es.length&&es.every(e=>e.endereco.endsWith('.invalid'))))erro('CADASTRO_FORA_DA_FONTE_NAO_CLASSIFICADO');return p.id;});
 const setores=lote.setores.map(u=>{const e=retrato.ins_unidades.filter(x=>x.sigla===u.sigla&&x.ambito==='IPUSP');if(e.length>1||e[0]?.encerrada_em)erro('SETOR_EM_CONFLITO');return {...u,id:e[0]?.id??idEstavel('setor:'+u.sigla)};});
 for(const p of pessoas){for(const e of [...p.emails_usp,...p.emails_outros]){const antigo=retrato.pes_emails.find(x=>x.endereco===e);if(antigo&&antigo.pessoa_id!==p.id&&!excluidas.includes(antigo.pessoa_id))erro('EMAIL_DE_OUTRA_PESSOA');}for(const f of p.pastas){const antigo=retrato.doc_pastas.find(x=>x.drive_pasta_id===f);if(antigo&&antigo.pessoa_id!==p.id)erro('PASTA_DE_OUTRA_PESSOA');}}
 return {schema:1,loteHash,contagem,pessoas,setores,excluidas,mestre:{pessoa:MESTRE,identidade:conta.id,sujeito:conta.sujeito,email:emailMestre},retrato};
}
export function montarCarga(plano){
 const {loteHash:h,pessoas,setores,mestre,retrato}=plano,q=sqlValor,now="strftime('%Y-%m-%dT%H:%M:%fZ','now')";
 const guard=`EXISTS(SELECT 1 FROM pes_importacoes WHERE id=${q(h)} AND estado='IMPORTANDO')`;
 const out=[...new Set(setores.map(u=>u.tipo))].map(t=>`INSERT INTO ins_tipos_unidade(codigo,nome) SELECT ${q(t)},${q(t==='DEPARTAMENTO'?'Departamento':t==='SERVICO'?'Serviço':'Setor')} WHERE ${guard} AND NOT EXISTS(SELECT 1 FROM ins_tipos_unidade WHERE codigo=${q(t)})`);
 for(const u of setores){out.push(`INSERT INTO ins_unidades(id,sigla,nome,ambito,tipo_codigo,criada_em,atualizada_em) SELECT ${q(u.id)},${q(u.sigla)},${q(u.nome)},'IPUSP',${q(u.tipo)},${now},${now} WHERE ${guard} ON CONFLICT(id) DO UPDATE SET nome=excluded.nome,tipo_codigo=excluded.tipo_codigo,atualizada_em=excluded.atualizada_em`);for(const e of u.emails)out.push(`INSERT INTO ins_contatos_setor(email,unidade_id,registrado_em) SELECT ${q(e)},${q(u.id)},${now} WHERE ${guard} ON CONFLICT(email) DO UPDATE SET unidade_id=excluded.unidade_id`);}
 for(const p of pessoas){const id=q(p.id),cad=`${guard} AND id=${id}`;out.push(`INSERT INTO pes_pessoas(id,nome,nome_normalizado,numero_usp,origem,criada_em,atualizada_em) SELECT ${id},${q(p.nome)},${q(normal(p.nome))},${q(p.numero_usp)},'MIGRACAO',${now},${now} WHERE ${guard} ON CONFLICT(id) DO UPDATE SET nome=excluded.nome,nome_normalizado=excluded.nome_normalizado,numero_usp=excluded.numero_usp,atualizada_em=excluded.atualizada_em`);
  const es=[...p.emails_usp,...p.emails_outros],canonical=p.emails_usp.length===1?p.emails_usp[0]:null;
  // E-mails antigos desta pessoa ficam no retrato/backup; a fonte canônica vale após o corte.
  out.push(`DELETE FROM pes_contatos WHERE pessoa_id=${id} AND ${guard}`,`DELETE FROM pes_emails WHERE pessoa_id=${id} AND ${guard}`);
  for(const e of es)out.push(`INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) SELECT ${q(e)},${id},${q(e===canonical?'INSTITUCIONAL':'OUTRO')},${e===canonical?1:0},'MIGRACAO',${now} WHERE ${guard}`);
  if(canonical)out.push(`INSERT INTO pes_contatos(pessoa_id,email_usp,email_alternativo) SELECT ${id},${q(canonical)},${q(p.emails_outros[0]??null)} WHERE ${guard}`);
  const tipos=p.vinculos.map(v=>q(v.tipo_codigo)).join(',');out.push(`DELETE FROM pes_vinculos_aluno WHERE vinculo_id IN(SELECT id FROM pes_vinculos WHERE pessoa_id=${id} AND tipo_codigo NOT IN(${tipos})) AND ${guard}`,`DELETE FROM pes_vinculos WHERE pessoa_id=${id} AND tipo_codigo NOT IN(${tipos}) AND ${guard}`);
  for(const v of p.vinculos){const antes=retrato.pes_vinculos.find(x=>x.pessoa_id===p.id&&x.tipo_codigo===v.tipo_codigo&&x.encerrado_em===null),vId=q(antes?.id??idEstavel('vinculo:'+p.numero_usp+':'+v.tipo_codigo)),u=setores.find(u=>u.sigla===v.unidade_sigla);out.push(`INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,cargo,origem,registrado_em) SELECT ${vId},${id},${q(v.tipo_codigo)},${q(u?.id)},${q(v.cargo)},'MIGRACAO',${now} WHERE ${guard} ON CONFLICT(id) DO UPDATE SET unidade_id=excluded.unidade_id,cargo=excluded.cargo`);if(v.tipo_codigo==='ALUNO')out.push(`INSERT INTO pes_vinculos_aluno(vinculo_id,ingresso_ano,ingresso_semestre,ingresso_semestre_confirmado) SELECT ${vId},${q(v.ingresso_ano)},${q(v.ingresso_semestre)},${v.ingresso_semestre===null?0:1} WHERE ${guard} ON CONFLICT(vinculo_id) DO UPDATE SET ingresso_ano=excluded.ingresso_ano,ingresso_semestre=excluded.ingresso_semestre,ingresso_semestre_confirmado=excluded.ingresso_semestre_confirmado`);}
  for(const f of p.pastas)out.push(`INSERT INTO doc_pastas_importadas(pessoa_id,drive_pasta_id,fonte_json,registrada_em) SELECT ${id},${q(f)},${q(JSON.stringify(p.fontes))},${now} WHERE ${guard} ON CONFLICT(pessoa_id,drive_pasta_id) DO NOTHING`);
  if(p.pastas.length===1){const a=retrato.doc_pastas.find(x=>x.pessoa_id===p.id&&x.finalidade==='PESSOA'),pasta=q(a?.id??idEstavel('pasta:'+p.numero_usp));out.push(`INSERT INTO doc_pastas(id,finalidade,pessoa_id,nome,drive_pasta_id,estado,criada_em) SELECT ${pasta},'PESSOA',${id},'Pasta do cadastro',${q(p.pastas[0])},'NO_DRIVE',${now} WHERE ${guard} ON CONFLICT(id) DO UPDATE SET drive_pasta_id=excluded.drive_pasta_id,estado='NO_DRIVE'`);}else if(p.pastas.length>1)out.push(`DELETE FROM doc_pastas WHERE pessoa_id=${id} AND finalidade='PESSOA' AND ${guard}`);
 }
 // Nenhum acesso entra com a planilha: só o mestre conserva as atribuições.
 out.push(`UPDATE ace_atribuicoes SET revogada_em=${now},motivo_revogacao='Conversão do piloto: liberar acessos pela matriz.',revogada_por_pessoa_id=${q(MESTRE)},versao=versao+1 WHERE revogada_em IS NULL AND (pessoa_id IS NULL OR pessoa_id<>${q(MESTRE)}) AND ${guard}`,
 `UPDATE ace_sessoes SET encerrada_em=${now},motivo_encerramento='REVOGACAO' WHERE encerrada_em IS NULL AND ${guard}`);
 return out;
}
export function sqlInicio(plano){const q=sqlValor,now="strftime('%Y-%m-%dT%H:%M:%fZ','now')",h=q(plano.loteHash);return [
 `UPDATE demo_congregacao SET marca=${q(MARCA_MANUTENCAO)} WHERE id=1`,
 `INSERT INTO pes_importacoes(id,estado,pessoas,registrada_em,responsavel_pessoa_id) VALUES(${h},'IMPORTANDO',${plano.contagem.pessoas},${now},${q(MESTRE)}) ON CONFLICT(id) DO NOTHING`,
 `INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,ator_identidade_id,ator_pessoa_id,canal,entidade_tabela,entidade_id,detalhe_json) SELECT ${q(idEstavel('inicio:'+plano.loteHash))},${now},'PES.IMPORTACAO.INICIAR','SUCESSO',${q(plano.mestre.identidade)},${q(MESTRE)},'MIGRACAO','pes_importacoes',${h},${q(JSON.stringify(plano.contagem))} WHERE NOT EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${q(idEstavel('inicio:'+plano.loteHash))})`
];}
export function sqlFecho(plano){const q=sqlValor,now="strftime('%Y-%m-%dT%H:%M:%fZ','now')",h=q(plano.loteHash);return [
 `INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,ator_identidade_id,ator_pessoa_id,canal,entidade_tabela,entidade_id,detalhe_json) SELECT ${q(idEstavel('fecho:'+plano.loteHash))},${now},'PES.IMPORTACAO.CONCLUIR','SUCESSO',${q(plano.mestre.identidade)},${q(MESTRE)},'MIGRACAO','pes_importacoes',${h},${q(JSON.stringify({...plano.contagem,credenciais_alteradas:false}))} WHERE NOT EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${q(idEstavel('fecho:'+plano.loteHash))})`,
 `UPDATE pes_importacoes SET estado='CONCLUIDA',concluida_em=${now} WHERE id=${h} AND estado='IMPORTANDO'`,
 `UPDATE demo_congregacao SET marca=${q(MARCA_REAL)} WHERE id=1 AND EXISTS(SELECT 1 FROM pes_importacoes WHERE id=${h} AND estado='CONCLUIDA')`
];}
// Só elimina dados ligados ao piloto classificado. Audit trail e seus atores ficam.
// A persona fictícia com eventos permanece como registro técnico arquivado.
export function sqlLimpeza(plano){const q=sqlValor,now="strftime('%Y-%m-%dT%H:%M:%fZ','now')",g=`EXISTS(SELECT 1 FROM pes_importacoes WHERE id=${q(plano.loteHash)} AND estado='IMPORTANDO')`,f=plano.excluidas.map(q).join(',')||'NULL',alvos=[q(MESTRE),...plano.excluidas.map(q)].join(',');return [
 `DELETE FROM sol_notificacoes WHERE solicitacao_id IN(SELECT id FROM sol_solicitacoes WHERE tipo_codigo='TRT' AND (solicitante_pessoa_id IN(${alvos}) OR pessoa_provavel_id IN(${alvos}))) AND ${g}`,
 ...['sol_textos_restritos','sol_decisoes_identificacao','sol_notas','sol_eventos','trt_pedidos'].map(t=>`DELETE FROM ${t} WHERE solicitacao_id IN(SELECT id FROM sol_solicitacoes WHERE tipo_codigo='TRT' AND (solicitante_pessoa_id IN(${alvos}) OR pessoa_provavel_id IN(${alvos}))) AND ${g}`),
 `DELETE FROM sol_solicitacoes WHERE tipo_codigo='TRT' AND (solicitante_pessoa_id IN(${alvos}) OR pessoa_provavel_id IN(${alvos})) AND ${g}`,
 // Mensagens antigas do piloto não poderão ser consumidas por outro adaptador.
 `UPDATE int_tarefas SET estado='CANCELADA',concluida_em=${now},reservada_por=NULL,reservada_ate=NULL,versao=versao+1 WHERE id IN(SELECT m.tarefa_id FROM int_mensagens AS m JOIN int_mensagem_destinatarios AS d ON d.mensagem_id=m.id WHERE d.pessoa_id IN(${alvos})) AND estado IN ('PENDENTE','EM_EXECUCAO','FALHA_REPROCESSAVEL') AND ${g}`,
 `UPDATE int_mensagens SET estado='CANCELADA',versao=versao+1 WHERE id IN(SELECT mensagem_id FROM int_mensagem_destinatarios WHERE pessoa_id IN(${alvos})) AND estado IN ('RASCUNHO','PRONTA','FALHOU') AND ${g}`,
 `DELETE FROM pes_contatos WHERE pessoa_id IN(${f}) AND ${g}`,
 `DELETE FROM pes_emails WHERE pessoa_id IN(${f}) AND ${g}`,
 `UPDATE ace_identidades SET bloqueada_em=coalesce(bloqueada_em,${now}),bloqueio_motivo='Persona fictícia encerrada na importação real.' WHERE pessoa_id IN(${f}) AND ${g}`,
 `UPDATE pes_vinculos SET encerrado_em=coalesce(encerrado_em,substr(${now},1,10)),motivo_encerramento='Persona fictícia encerrada.' WHERE pessoa_id IN(${f}) AND ${g}`,
 `UPDATE pes_pessoas SET nome='Registro técnico do piloto encerrado',nome_normalizado='registro tecnico do piloto encerrado',numero_usp=NULL,arquivada_em=${now},atualizada_em=${now} WHERE id IN(${f}) AND ${g}`
];}
export function conferirCarga(plano,r){
 const falhar=()=>erro('CARGA_NAO_CONFERE');
 if(r.pes_pessoas.filter(p=>!p.arquivada_em&&!p.incorporada_por_id).length!==plano.contagem.pessoas)falhar();
 for(const p of plano.pessoas){const a=r.pes_pessoas.find(x=>x.id===p.id);if(!a||a.nome!==p.nome||a.numero_usp!==p.numero_usp||a.arquivada_em||a.incorporada_por_id)falhar();
  const es=r.pes_emails.filter(x=>x.pessoa_id===p.id).map(x=>x.endereco).sort(),expect=[...p.emails_usp,...p.emails_outros].sort();if(JSON.stringify(es)!==JSON.stringify(expect))falhar();
  const canonical=p.emails_usp.length===1?p.emails_usp[0]:null,c=r.pes_contatos.find(x=>x.pessoa_id===p.id);if((c?.email_usp??null)!==canonical)falhar();
  const vs=r.pes_vinculos.filter(x=>x.pessoa_id===p.id&&x.encerrado_em===null);if(vs.length!==p.vinculos.length)falhar();for(const v of p.vinculos){const x=vs.find(x=>x.tipo_codigo===v.tipo_codigo),u=plano.setores.find(u=>u.sigla===v.unidade_sigla);if(!x||(x.unidade_id??null)!==(u?.id??null)||(x.cargo??null)!==(v.cargo??null))falhar();if(v.tipo_codigo==='ALUNO'){const aa=r.pes_vinculos_aluno.find(y=>y.vinculo_id===x.id);if(!aa||aa.ingresso_ano!==v.ingresso_ano||aa.ingresso_semestre!==v.ingresso_semestre)falhar();}}
  const fs=r.doc_pastas_importadas.filter(x=>x.pessoa_id===p.id).map(x=>x.drive_pasta_id).sort();if(JSON.stringify(fs)!==JSON.stringify([...p.pastas].sort()))falhar();const pasta=r.doc_pastas.find(x=>x.pessoa_id===p.id&&x.finalidade==='PESSOA');if(p.pastas.length===1&&pasta?.drive_pasta_id!==p.pastas[0])falhar();if(p.pastas.length>1&&pasta)falhar();
 }
 for(const u of plano.setores){const a=r.ins_unidades.find(x=>x.id===u.id);if(!a||a.sigla!==u.sigla||a.encerrada_em)falhar();for(const e of u.emails)if(!r.ins_contatos_setor.some(x=>x.email===e&&x.unidade_id===u.id))falhar();}
 const m=r.ace_mestres.find(x=>x.pessoa_id===MESTRE),i=r.ace_identidades.find(x=>x.id===plano.mestre.identidade);if(!m||m.identidade_id!==i?.id||i.sujeito!==plano.mestre.sujeito||i.email_login!==plano.mestre.email||i.pessoa_id!==MESTRE||i.vinculacao!=='MANUAL'||i.bloqueada_em)erro('MESTRE_NAO_PRESERVADO');return plano.contagem;
}
