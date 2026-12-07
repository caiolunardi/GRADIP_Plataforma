import assert from 'node:assert/strict';
import {contextoCol,envioCol,novoIdCol as id} from './colacao.mjs';
import {um,sql,P,AGORA} from './cenario.mjs';
const ok=r=>{assert.equal(r.resposta,'SUCESSO',JSON.stringify(r));return r.resultado;};
export async function prepararDip(t,{historico='HISTORICO_BACH',habilitacoes}={}){
 const c=await contextoCol(t),d=envioCol();
 if(habilitacoes)d.dados.habilitacoes=habilitacoes;
 c.historico={id:id(),tipo_codigo:historico,formato:'PDF',tamanho_bytes:100,sha256:'b'.repeat(64)};
 const recebido=ok(await c.op('COL.PEDIDO.ENVIAR',d));c.envio=d;c.recebido=recebido;
 c.processo=(await um(c.db,'SELECT id FROM dip_processos WHERE solicitacao_id=?1',d.id)).id;
 c.ficha=()=>c.op('DIP.PROCESSO.ABRIR',{id:c.processo},c.quem.equipe).then(ok);
 c.mudar=async(op,extra={})=>{const f=await c.ficha();return c.op(op,{id:c.processo,versao:f.processo.versao,...extra},c.quem.equipe);};
 await c.db.prepare("UPDATE pes_pessoas SET genero_gramatical='F' WHERE id=?1").bind(P.ALUNO).run();
 const pasta=id();await c.db.prepare("INSERT INTO doc_pastas(id,finalidade,pessoa_id,nome,drive_pasta_id,estado,criada_em) VALUES(?1,'PESSOA',?2,'Pasta fictícia','PASTA_FICTICIA_B7_ALUNO','NO_DRIVE',?3)").bind(pasta,P.ALUNO,AGORA).run();
 for(const a of d.anexos)await c.db.prepare("UPDATE doc_documentos SET estado='NO_DRIVE',drive_arquivo_id=?1,transferido_em=?2,armazenamento_temporario_ref=NULL,pasta_id=?3,versao=versao+1 WHERE id=?4").bind('ARQUIVO_FICTICIO_'+a.id,AGORA,pasta,a.id).run();
 // O histórico é registrado pela equipe; o pedido do aluno contém só RG e certidão.
 ok(await c.mudar('DIP.DOCUMENTO.ENVIAR',{anexo:c.historico,substitui_documento_id:null}));
 await c.db.prepare("UPDATE doc_documentos SET estado='NO_DRIVE',drive_arquivo_id=?1,transferido_em=?2,armazenamento_temporario_ref=NULL,pasta_id=?3,versao=versao+1 WHERE id=?4").bind('HISTORICO_FICTICIO_'+c.historico.id,AGORA,pasta,c.historico.id).run();
 return c;
}
export async function confirmarDados(c,extra={}){return ok(await c.mudar('DIP.ETAPA.SALVAR',{etapa:'DADOS_PESSOAIS',acao:'AVANCAR',observacao:'Conferido localmente',documentos_conferidos:c.envio.anexos.filter(a=>['RG','CERTIDAO'].includes(a.tipo_codigo)).map(a=>a.id),...extra}));}
export async function regrasDip(c){
 const h=await um(c.db,"SELECT h.id,c.id curso FROM ins_habilitacoes h JOIN ins_cursos c ON c.id=h.curso_id WHERE c.codigo_jupiter='47012' AND h.codigo_jupiter='0100'");
 await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'rc','ADMINISTRADOR',?3,?3,?2)").bind(id(),P.EQUIPE,AGORA).run();
 await c.db.prepare('INSERT INTO ec_curriculos(codigo,curso_id,habilitacao_id,vigente,atualizado_em) VALUES(?1,?2,?3,1,?4)').bind('470120100991',h.curso,h.id,AGORA).run();
 const d={id:id(),versao:0,habilitacao_id:h.id,curriculo_codigo:'470120100991',versao_regras:'1',vigencia_inicio:null,vigencia_fim:null,selecao_automatica:0,criterio_selecao:null,semestres_minimos:8,semestres_maximos:14,excedente_eletivas_compensa_livres:1,observacao:null,
  requisitos:[['OBRIGATORIAS_AULA','obrigatorias',100],['ELETIVAS_AULA','eletivas',20],['LIVRES_AULA','livres',10]].map(([criterio,tipo,valor])=>({id:id(),criterio,rotulo:criterio,campo:'creditosPorTipo.'+tipo+'.aula',operador:'>=',valor,obrigatorio:1,unidade:'créditos',descricao:criterio})),disciplinas:[{id:id(),codigo:'PSA9001',tipo:'OBRIGATORIA',grupo_id:null,nome_informado:'Disciplina Fictícia',status_aceitos:'A,T',ordem:1,observacao:null}],grupos:[]};
 ok(await c.op('RC.CONJUNTO.SALVAR',d,c.quem.equipe));ok(await c.op('RC.CONJUNTO.ATIVAR',{id:d.id,versao:1},c.quem.equipe));c.regras=d;c.hab=h.id;
}
export const extracao=()=>({parserVersion:'HistoricoParser-v1.0.0',nomeArquivo:'Histórico fictício.pdf',documento:{nusp:'1000001',nome:'Pessoa Fictícia Um',cursoCodigoDocumento:'47012',habilitacaoCodigoDocumento:'100',habilitacaoNomeDocumento:'Bacharelado'},
 semestres:Array.from({length:8},(_,i)=>({ano:2021+Math.floor(i/2),semestre:i%2+1,trancamentoTotal:false,estruturaInconsistente:false,disciplinas:[{sigla:'PSA9001',nome:'Disciplina Fictícia',au:4,tr:0,status:'A'}],creditosNoSemestre:{aula:4,trabalho:0}})),semestresValidos:999,
 totais:{creditosObtidos:{aula:132,trabalho:0,total:132},creditosPorTipo:{obrigatorias:{aula:100,trabalho:0},eletivas:{aula:28,trabalho:0},livres:{aula:4,trabalho:0}},cargaHorariaTotal:1500,cargaHorariaEstagio:0,cargaHorariaAAC:10,cargaHorariaEXT:20,cargaHorariaCP:null,mediaPonderadaFinal:8},avisos:[],camposNaoReconhecidos:[]});

