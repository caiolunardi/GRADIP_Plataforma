// P-02 (chamados, etapa 1A): repete as suítes dos formulários com a conta da
// equipe em exercício de chefia e a chave em observação, sem mudar os testes.
// Quem liga é tests/banco/ate_p02_chefia.test.mjs, por variável de ambiente.
//
// A pessoa EQUIPE recebe vínculo num setor fictício com a sigla do setor
// inicial dos serviços e a chefia dele. Ao fechar cada banco, o que a guarda
// observou com o papel de titular vai para um arquivo: é a prova de que o
// perfil foi mesmo exercitado, e não só cadastrado.
import {appendFileSync} from 'node:fs';
import {P,INICIO,uuid} from './cenario.mjs';
export async function comPerfilDeChefia(b,env){
 const setor=uuid(777001),chefia=uuid(777002);
 await b.db.batch([
  b.db.prepare("INSERT INTO ins_unidades(id,sigla,nome,ambito,tipo_codigo,criada_em,atualizada_em) VALUES(?1,'GRADIP','Setor Fictício da Chefia','IPUSP','DEPARTAMENTO',?2,?2)").bind(setor,INICIO),
  b.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,'DOCENTE',?3,'EQUIPE',?4)").bind(uuid(777003),P.EQUIPE,setor,INICIO),
  b.db.prepare("INSERT INTO ate_chefias(id,unidade_id,papel,pessoa_id,nome_exibido,inicio_em,fim_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'TITULAR',?3,'Chefia fictícia',?4,NULL,?4,?5)").bind(chefia,setor,P.EQUIPE,INICIO,P.GESTOR),
 ]);
 const fechar=b.fechar;
 b.fechar=async()=>{
  try{
   const {results}=await b.db.prepare("SELECT operacao_codigo,servico_codigo,decisao,motivo,resposta_atual,sum(quantidade) AS n FROM ate_observacoes WHERE papel='TITULAR' GROUP BY 1,2,3,4,5").all();
   if(process.env.GRADIP_PERFIL_CHEFIA_PROVA&&results.length)appendFileSync(process.env.GRADIP_PERFIL_CHEFIA_PROVA,results.map(r=>JSON.stringify(r)).join('\n')+'\n');
  }finally{await fechar();}
 };
 return {...env,MODULOS_HABILITADOS:env.MODULOS_HABILITADOS+',ate',CHAMADOS_1A:'observacao'};
}
