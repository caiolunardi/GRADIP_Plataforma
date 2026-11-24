// Somente homologacao; plano privado estavel e SELECTs pequenos, sem UNION.
import {randomUUID} from 'node:crypto';
export const SHA='5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
export const EXEC=['sem_leitura','sem_escrita','conceder','com_leitura','com_escrita','revogar','revogada_leitura','novo_login_leitura'];
export function novoPlano(adm,admin){return validarPlano({revisao:SHA,email:adm.email,pessoa:adm.pessoa,admissao:adm.admissao,admin_email:admin.email,admin_pessoa:admin.ids.pessoa,atribuicao:randomUUID(),alvos:[randomUUID(),randomUUID()],exec:Object.fromEntries(EXEC.map(k=>[k,randomUUID()]))});}
export function validarPlano(p){
 const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
 const email=v=>typeof v==='string'&&/^[^\s@]{1,64}@gmail\.com$/.test(v)&&v===v.toLowerCase();
 if(!p||p.revisao!==SHA||!email(p.email)||!email(p.admin_email)||p.email===p.admin_email||p.pessoa===p.admin_pessoa||!Array.isArray(p.alvos)||p.alvos.length!==2||!p.exec)throw Error('PLANO_INVALIDO');
 const ids=[p.pessoa,p.admissao,p.admin_pessoa,p.atribuicao,...p.alvos,...EXEC.map(k=>p.exec[k])];
 if(!ids.every(uuid)||new Set(ids).size!==ids.length)throw Error('IDS_INVALIDOS');return p;
}
const q=v=>"'"+v.replace(/'/g,"''")+"'";
const count=(sql,n)=>`(SELECT count(*) FROM ${sql}) ${n}`;
const ident=p=>`SELECT identidade_id FROM ace_admissoes WHERE id=${q(p.admissao)}`;
const evento=(p,k)=>`aud_eventos WHERE execucao_id=${q(p.exec[k])}`;
export function consultaBase(p){validarPlano(p);return 'SELECT '+[
 count(`ace_admissoes a JOIN ace_identidades i ON i.id=a.identidade_id WHERE a.id=${q(p.admissao)} AND a.email=${q(p.email)} AND a.pessoa_id=${q(p.pessoa)} AND a.revogada_em IS NULL AND a.consumida_em IS NOT NULL AND i.pessoa_id=a.pessoa_id AND i.email_login=a.email AND i.vinculacao='MANUAL' AND i.dominio_hospedado IS NULL AND i.bloqueada_em IS NULL`,'admissao_vinculada'),
 count(`ace_atribuicoes WHERE pessoa_id=${q(p.pessoa)} AND revogada_em IS NULL`,'perfis_ativos_teste'),
 count(`ace_sessoes WHERE identidade_id IN (${ident(p)}) AND encerrada_em IS NULL AND expira_em>strftime('%Y-%m-%dT%H:%M:%fZ','now')`,'sessoes_ativas_teste'),
 count(`ace_atribuicoes WHERE pessoa_id=${q(p.admin_pessoa)} AND modulo_codigo IN ('ace','pes','int') AND perfil_codigo='ADMINISTRADOR' AND revogada_em IS NULL AND inicio_em<=strftime('%Y-%m-%dT%H:%M:%fZ','now') AND (fim_em IS NULL OR fim_em>strftime('%Y-%m-%dT%H:%M:%fZ','now'))`,'perfis_admin'),
 count(`ace_identidades WHERE pessoa_id=${q(p.admin_pessoa)} AND email_login=${q(p.admin_email)} AND vinculacao='MANUAL' AND bloqueada_em IS NULL`,'admin_vinculado'),
 count(`ace_atribuicoes WHERE id=${q(p.atribuicao)}`,'atribuicao_existente'),
 count(`pes_pessoas WHERE id IN (${p.alvos.map(q).join(',')})`,'alvos_existentes'),
 count(`aud_eventos WHERE execucao_id IN (${EXEC.map(k=>q(p.exec[k])).join(',')})`,'execucoes_existentes'),
 '(SELECT coalesce(max(seq),0) FROM aud_eventos) marco_seq'
].join(',');}
export function baseValida(r){return r?.admissao_vinculada===1&&r.perfis_ativos_teste===0&&r.sessoes_ativas_teste===0&&r.perfis_admin===3&&r.admin_vinculado===1&&r.atribuicao_existente===0&&r.alvos_existentes===0&&r.execucoes_existentes===0&&Number.isSafeInteger(r.marco_seq);}
export function consultasFecho(p,marco){validarPlano(p);if(!Number.isSafeInteger(marco)||marco<0)throw Error('MARCO_INVALIDO');
 const velho=`SELECT sessao_id FROM ${evento(p,'sem_leitura')}`;
 const novo=`SELECT sessao_id FROM ${evento(p,'novo_login_leitura')}`;
 const rev=`SELECT ocorrido_em FROM ${evento(p,'revogar')} AND resultado='SUCESSO'`;
 const ex=(sql,n)=>`EXISTS (SELECT 1 FROM ${sql}) ${n}`;
 const queries=[`SELECT ${[
 count(`ace_atribuicoes WHERE id=${q(p.atribuicao)} AND pessoa_id=${q(p.pessoa)} AND modulo_codigo='pes' AND perfil_codigo='LEITOR' AND revogada_em IS NOT NULL AND versao=2 AND concedida_por_pessoa_id=${q(p.admin_pessoa)} AND revogada_por_pessoa_id=${q(p.admin_pessoa)}`,'atribuicao_revogada'),
 count(`ace_atribuicoes WHERE pessoa_id=${q(p.pessoa)} AND revogada_em IS NULL`,'perfis_ativos_teste'),
 count(`pes_pessoas WHERE id IN (${p.alvos.map(q).join(',')})`,'pessoas_negadas_criadas'),
 count(`ace_admissoes a JOIN ace_identidades i ON i.id=a.identidade_id WHERE a.id=${q(p.admissao)} AND a.pessoa_id=${q(p.pessoa)} AND i.pessoa_id=a.pessoa_id AND i.email_login=${q(p.email)} AND i.vinculacao='MANUAL' AND i.bloqueada_em IS NULL AND a.revogada_em IS NULL`,'admissao_preservada'),
 count(`ace_sessoes WHERE identidade_id IN (${ident(p)}) AND encerrada_em IS NULL AND expira_em>strftime('%Y-%m-%dT%H:%M:%fZ','now')`,'sessoes_ativas_teste'),
 count(`ace_atribuicoes WHERE pessoa_id=${q(p.admin_pessoa)} AND perfil_codigo='ADMINISTRADOR' AND modulo_codigo IN ('ace','pes','int') AND revogada_em IS NULL`,'perfis_admin_preservados'),
 ex(`ace_sessoes WHERE id IN (${velho}) AND identidade_id IN (${ident(p)}) AND encerrada_em=(${rev}) AND motivo_encerramento='REVOGACAO'`,'sessao_antiga_revogada_no_mesmo_instante'),
 ex(`ace_sessoes WHERE id IN (${novo}) AND id NOT IN (${velho}) AND identidade_id IN (${ident(p)}) AND criada_em>=(${rev}) AND encerrada_em IS NOT NULL AND motivo_encerramento='SAIDA'`,'nova_sessao_encerrada'),
 ex(`${evento(p,'com_leitura')} AND sessao_id IN (${velho})`,'leitura_na_sessao_original'),
 ex(`${evento(p,'revogada_leitura')} AND sessao_id IN (${velho}) AND ocorrido_em>=(${rev})`,'recusa_na_sessao_revogada'),
 `(SELECT count(*) FROM aud_eventos WHERE execucao_id IN (${['sem_escrita','com_leitura','com_escrita'].map(k=>q(p.exec[k])).join(',')}) AND sessao_id IN (${velho})) provas_na_mesma_sessao,
 (${EXEC.slice(0,-1).map((k,i)=>`(SELECT seq FROM ${evento(p,k)}) < (SELECT seq FROM ${evento(p,EXEC[i+1])})`).join(' AND ')}) ordem_das_provas` 
 ].join(',')}`];
 const defs={sem_leitura:['PES.PESSOA.ABRIR','NEGADO',p.pessoa],sem_escrita:['PES.PESSOA.SALVAR','NEGADO',p.alvos[0]],conceder:['ACE.ATRIBUICAO.CONCEDER','SUCESSO',p.atribuicao],com_leitura:['PES.PESSOA.ABRIR','SUCESSO',p.pessoa],com_escrita:['PES.PESSOA.SALVAR','NEGADO',p.alvos[1]],revogar:['ACE.ATRIBUICAO.REVOGAR','SUCESSO',p.atribuicao],revogada_leitura:['PES.PESSOA.ABRIR','NEGADO',p.pessoa],novo_login_leitura:['PES.PESSOA.ABRIR','NEGADO',p.pessoa]};
 for(const k of EXEC){const [op,res,id]=defs[k],neg=res==='NEGADO';queries.push(`SELECT '${k}' etapa, ${count(`${evento(p,k)} AND seq>${marco} AND operacao_codigo=${q(neg?'ACE.ACESSO.NEGAR':op)} AND resultado=${q(res)} AND entidade_id=${q(id)} AND ator_pessoa_id=${q(['conceder','revogar'].includes(k)?p.admin_pessoa:p.pessoa)} AND canal='API' AND sessao_id IS NOT NULL${neg?` AND motivo_codigo='PERFIL_SEM_OPERACAO' AND json_extract(detalhe_json,'$.operacao')=${q(op)} AND json_extract(detalhe_json,'$.execucao_pedida')=${q(p.exec[k])}`:''}`,'eventos_conformes')}`);}
 return queries;
}
export function fechoValido(rows){const a=rows[0];if(!a||rows.length!==9)return false;const esperados={atribuicao_revogada:1,perfis_ativos_teste:0,pessoas_negadas_criadas:0,admissao_preservada:1,sessoes_ativas_teste:0,perfis_admin_preservados:3,sessao_antiga_revogada_no_mesmo_instante:1,nova_sessao_encerrada:1,leitura_na_sessao_original:1,recusa_na_sessao_revogada:1,provas_na_mesma_sessao:3,ordem_das_provas:1};return Object.entries(esperados).every(([k,v])=>a[k]===v)&&EXEC.every((k,i)=>rows[i+1]?.etapa===k&&rows[i+1].eventos_conformes===1);}

export function consultaOrdemAnterior(p){validarPlano(p);
 const l=evento(p,'com_leitura'),g=evento(p,'conceder'),r=evento(p,'revogar');
 return `SELECT ${count(g+" AND resultado='SUCESSO'",'concessoes')}, ${count(r+" AND resultado='SUCESSO'",'revogacoes')}, ${count(l+" AND resultado='NEGADO' AND motivo_codigo='PERFIL_SEM_OPERACAO'",'leitura_negada')}, ${count(l+` AND (seq<(SELECT seq FROM ${g} AND resultado='SUCESSO') OR seq>(SELECT seq FROM ${r} AND resultado='SUCESSO'))`,'leitura_fora_da_janela')}`;
}

// Diagnostico: inclui recusas que recebem outro UUID e apontam execucao_pedida.
// Nao decide aceite nem autoriza nova tentativa. Nenhum ID/e-mail e projetado.
export function consultaDiagnostico(p,marco){
 validarPlano(p);if(!Number.isSafeInteger(marco)||marco<0)throw Error('MARCO_INVALIDO');
 const etapas=EXEC.map(k=>`WHEN e.execucao_id=${q(p.exec[k])} OR json_extract(e.detalhe_json,'$.execucao_pedida')=${q(p.exec[k])} THEN '${k}'`).join(' ');
 const original=EXEC.map(k=>q(p.exec[k])).join(',');
 const primeira=`SELECT sessao_id FROM aud_eventos WHERE execucao_id=${q(p.exec.sem_leitura)}`;
 return `SELECT e.seq, e.ocorrido_em, CASE ${etapas} ELSE 'NAO_MAPEADA' END etapa,
 e.operacao_codigo, e.resultado, e.motivo_codigo,
 CASE WHEN e.execucao_id IN (${original}) THEN 'ORIGINAL' WHEN json_extract(e.detalhe_json,'$.execucao_pedida') IN (${original}) THEN 'REFERENCIA_A_ORIGINAL' ELSE 'OUTRA_EXECUCAO' END correlacao,
 CASE WHEN e.ator_pessoa_id=${q(p.pessoa)} THEN 'TESTE' WHEN e.ator_pessoa_id=${q(p.admin_pessoa)} THEN 'ADMINISTRADOR' ELSE 'OUTRO' END ator,
 e.sessao_id IN (${primeira}) mesma_sessao_inicial, e.perfil_codigo,
 s.portal, s.criada_em sessao_criada_em, s.encerrada_em sessao_encerrada_em, s.motivo_encerramento
 FROM aud_eventos e LEFT JOIN ace_sessoes s ON s.id=e.sessao_id
 WHERE e.seq>${marco} AND (e.ator_pessoa_id=${q(p.pessoa)} OR (e.entidade_tabela='ace_atribuicoes' AND e.entidade_id=${q(p.atribuicao)}))
 AND e.operacao_codigo IN ('ACE.SESSAO.INICIAR','ACE.SESSAO.ENCERRAR','ACE.ATRIBUICAO.CONCEDER','ACE.ATRIBUICAO.REVOGAR','ACE.ACESSO.NEGAR','PES.PESSOA.ABRIR','PES.PESSOA.SALVAR')
 ORDER BY e.seq LIMIT 51`;
}
