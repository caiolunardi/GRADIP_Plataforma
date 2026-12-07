import {cenario,ENV_TESTE,AGORA,P,S,uuid,um,sql} from '../banco/apoio/cenario.mjs';
export {um,sql,P,AGORA};
let n=970000;export const id=()=>uuid(++n);
export function pacote(extra={}){
 return {versaoPacote:1,origem:{formato:'csv',leitura:'csv',arquivo:'grade-ficticia.csv',tamanhoBytes:500},curso:{codigo:'47012',nome:'Psicologia'},
  curriculos:[{codigo:'470120100262',habilitacao:'100',habilitacaoNome:'Psicologia - Bacharelado',ano:2026,semestre:2,aacHoras:60}],
  disciplinas:[{codigo:'PSA9001',nome:'Disciplina fictícia',creditosAula:4,creditosTrabalho:0,ch:60,ce:0,cp:0,atpa:0,naoConfirmados:[]}],
  vinculos:[{curriculo:'470120100262',disciplina:'PSA9001',tipo:'OBRIGATORIA',periodoIdeal:1,periodoConfirmado:true}],requisitos:[],avisos:[],...extra};
}
export async function contexto(t,{real=false}={}){
 const c=await cenario({env:{...ENV_TESTE,PORTAL_REAL:real?'1':'0',MODULOS_HABILITADOS:ENV_TESTE.MODULOS_HABILITADOS+',ec'}});t.after(()=>c.fechar());
 await c.db.prepare("UPDATE ace_sessoes SET portal=CASE WHEN id=?1 THEN 'ALUNO' ELSE 'EQUIPE' END").bind(S.ALUNO).run();
 for(const [pessoa,perfil] of [[P.EQUIPE,'ADMINISTRADOR'],[P.LEITOR,'LEITOR']])await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'ec',?3,?4,?4,?5)").bind(id(),pessoa,perfil,AGORA,P.EQUIPE).run();
 if(real)for(const [pessoa,regras] of [[P.EQUIPE,'{"estrutura":2}'],[P.LEITOR,'{"estrutura":1}']])await c.db.prepare('INSERT INTO ace_portal_acessos(id,pessoa_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES(?1,?2,?3,?4,?5)').bind(id(),pessoa,regras,AGORA,P.EQUIPE).run();
 c.op=(codigo,dados={},quem=c.quem.equipe,exec=id())=>c.servico.alterar(codigo,{identidade:quem,execucao_id:exec,dados});return c;
}
