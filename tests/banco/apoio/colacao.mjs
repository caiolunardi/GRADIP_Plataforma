import {cenario,P,I,S,uuid,um,sql,ENV_TESTE,AGORA} from './cenario.mjs';
let n=930000;export const novoIdCol=()=>uuid(++n);const id=novoIdCol;
export async function contextoCol(t){
 const c=await cenario({env:{...ENV_TESTE,MODULOS_HABILITADOS:ENV_TESTE.MODULOS_HABILITADOS+',col,dip,rc,ec'}});t.after(()=>c.fechar());
 await c.db.prepare("UPDATE ace_sessoes SET portal=CASE WHEN id IN (?1,?2,?3) THEN 'ALUNO' ELSE 'EQUIPE' END").bind(S.ALUNO,S.SEM,S.DUP).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'dip','ADMINISTRADOR',?3,?3,?2)").bind(id(),P.EQUIPE,AGORA).run();
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'dip','LEITOR',?3,?3,?4)").bind(id(),P.LEITOR,AGORA,P.EQUIPE).run();
 await c.db.prepare("INSERT OR IGNORE INTO pes_vinculos(id,pessoa_id,tipo_codigo,origem,registrado_em) VALUES(?1,?2,'ALUNO','EQUIPE',?3)").bind(id(),P.ALUNO,AGORA).run();
 await c.db.prepare("UPDATE ins_servicos SET ativo=1,regime='CONTINUO' WHERE codigo='COL'").run();
 await c.db.prepare("UPDATE col_configuracao SET periodo_letivo_id='20271' WHERE id=1").run();
 c.op=(codigo,dados,quem=c.quem.aluno,execucao=id())=>c.servico.alterar(codigo,{identidade:quem,execucao_id:execucao,dados});
 return c;
}
export function envioCol(extra={}){return {id:id(),chave_envio:'col-chave-'+id(),periodo:'20271',dados:{nome_informado:'Pessoa Fictícia Um',numero_usp_informado:'1000001',ingresso_ano_informado:2021,rg_numero:'RG-FICTICIO',telefone_celular:'11999999999',email_alternativo:'contato@exemplo.invalid',por_procuracao:false,procurador_nome:'',procurador_documento:'',colacao_antecipada:false,permanecera_matriculado:false,divergencia:false,observacoes:'Observação fictícia',habilitacoes:[{codigo:'0100',situacao:'CONCLUIDA',ano:2027}]},anexos:['RG','CERTIDAO'].map(tipo_codigo=>({id:id(),tipo_codigo,formato:'PDF',tamanho_bytes:100,sha256:'a'.repeat(64)})),reutilizados:[],...extra};}

