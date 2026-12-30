// Ponto de partida dos chamados (etapa 2): o cenário das filas com a chave de
// entrada aberta e um relógio que o teste adianta. Tudo sintético.
import {cenario1B,ENV_1B,ok,recusa,um,sql,uuid,AGORA,SETOR,PESSOA,CONTA,em} from './ate_filas.mjs';
import {relogio} from './cenario.mjs';
import {criarServico} from '../../../worker/banco/servico.mjs';

export const PORTAIS={PORTAL_ALUNO_URL:'https://aluno.exemplo.invalid',PAINEL_EQUIPE_URL:'https://equipe.exemplo.invalid'};
export const ENV_CHA=Object.freeze({...ENV_1B,...PORTAIS});
export async function cenarioCha(t,{env=ENV_CHA,posicao='ABERTA',servidores=[],...resto}={}){
 const c=await cenario1B(t,{env,...resto});
 await c.db.prepare("UPDATE ace_sessoes SET expira_em='2029-01-01T00:00:00.000Z' WHERE encerrada_em IS NULL").run();
 let agora=AGORA,n=970000;
 c.agora=()=>agora;
 c.ir=async instante=>{agora=instante;await relogio(c.db,instante);};
 c.andar=(dias,minutos=0)=>c.ir(new Date(new Date(agora).getTime()+dias*86400000+minutos*60000).toISOString());
 const novoUuid=()=>uuid(++n);
 c.equipe=criarServico({env,db:c.db,agora:()=>agora,novoUuid});
 // O Worker do aluno não conhece as chaves: só o que está gravado no banco.
 c.portal=criarServico({env:{...env,CHAMADOS_1A:undefined,CHAMADOS_1B:undefined,PAINEL_EQUIPE_URL:undefined},db:c.db,agora:()=>agora,novoUuid});
 c.op=(codigo,quem,dados,exec=c.novo())=>c.equipe.alterar(codigo,{identidade:typeof quem==='string'?c.conta[quem]:quem,execucao_id:exec,dados});
 c.aluno=(codigo,dados,exec=c.novo())=>c.portal.alterar(codigo,{identidade:c.quem.aluno,execucao_id:exec,dados});
 c.chave=async(p,quem='MESTRE')=>c.op('CHA.ENTRADA.GRAVAR',quem,{posicao:p,versao:(await um(c.db,'SELECT coalesce(max(versao),0) AS v FROM cha_entradas')).v});
 if(posicao!=='DESLIGADA')ok(await c.chave(posicao),'chave dos chamados');
 c.abrir=async(extra={},exec)=>{const id=c.novo(),r=await c.aluno('CHA.PEDIDO.ENVIAR',{id,chave_envio:c.novo(),assunto:'CHA.OUTRO',resumo:'Dúvida fictícia',mensagem:'Texto fictício do pedido.',anexos:[],...extra},exec);return {id,r};};
 c.novoChamado=async extra=>{const {id,r}=await c.abrir(extra);ok(r,'abrir');return id;};
 c.cha=id=>um(c.db,'SELECT * FROM cha_chamados WHERE id=?1',id);
 // A tela manda sempre a versão e a última mensagem que mostrou.
 c.visto=async id=>{const x=await c.cha(id);return {versao:x.versao,vista:x.ultima_mensagem};};
 c.responder=async(id,depois='NADA',quem='TITULAR',extra={},exec)=>c.op('CHA.CHAMADO.RESPONDER',quem,{id,...(await c.visto(id)),texto:'Resposta fictícia.',depois,...extra},exec);
 c.ver=async(id,quem='TITULAR')=>c.op('CHA.CHAMADO.CONSULTAR',quem,{id});
 c.meu=async id=>ok(await c.aluno('CHA.PEDIDO.CONSULTAR',id?{id}:{}));
 c.eventos=id=>sql(c.db,'SELECT tipo_codigo AS tipo,situacao_nova AS nova,ciclo,versao,autoridade FROM cha_eventos WHERE chamado_id=?1 ORDER BY id',id);
 c.ciclo=(id,numero=1)=>um(c.db,"SELECT * FROM ate_ciclos WHERE origem='CHA' AND origem_id=?1 AND numero=?2",id,numero);
 c.avisos=id=>sql(c.db,'SELECT n.finalidade,m.estado,m.assunto,m.corpo_texto AS texto,m.id FROM cha_notificacoes AS n JOIN int_mensagens AS m ON m.id=n.mensagem_id WHERE n.chamado_id=?1 ORDER BY m.criada_em,m.rowid',id);
 return c;
}
export {ok,recusa,um,sql,uuid,AGORA,SETOR,PESSOA,CONTA,em};
