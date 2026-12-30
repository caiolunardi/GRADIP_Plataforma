// Observação do alcance (chamados, etapa 1A; ESC-R01 a ESC-R10, AT-08 e a
// seção "Observação" do mandato). As mesmas jornadas com a chave desligada e
// em observação: respostas iguais, banco igual, destinatários iguais. A
// observação só soma linhas em ate_observacoes.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1A,ENV_1A,SETOR,PESSOA,CONTA,EDITA_TUDO,em,sql,um,uuid,AGORA,S,P} from './apoio/ate.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
import {ALCANCE} from '../../worker/banco/alcance-declaracoes.mjs';
import {decidirAlcance,observarAlcance} from '../../worker/banco/alcance.mjs';
import {DECLARACAO} from '../../worker/banco/modulos/trt.mjs';
const ok=(r,m)=>{assert.equal(r.resposta,'SUCESSO',(m??'')+' '+JSON.stringify(r));return r.resultado;};
const sha='a'.repeat(64),anexo=(id,tipo)=>({id,tipo_codigo:tipo,formato:'PDF',tamanho_bytes:100,sha256:sha});

// Ponto de partida igual nos dois casos: cargos e destinos configurados com a
// chave ligada, e só depois o serviço que atende a jornada.
async function preparar(t,valor){
 const c=await cenario1A(t);const {r}=await c.chefia();ok(r);
 ok(await c.op('ATE.DESTINO.GRAVAR','TITULAR',{unidade_id:SETOR.GRAD,itens:[{id:c.novo(),versao:0,servico:'TRT',modo:'PESSOA',pessoa_id:PESSOA.SERVIDORA}]}));
 ok(await c.regras({pessoa:PESSOA.SERVIDOR},Object.fromEntries(Object.keys(EDITA_TUDO).map(k=>[k,1]))),'leitor');
 // Na 2ª via do BUSP, só a regra pessoal dá o perfil que as operações conferem.
 ok(await c.regras({pessoa:PESSOA.SERVIDORA},{'gerenciador-busp':2}),'BUSP');
 const aluno=c.novo();await c.db.batch([
  c.db.prepare("UPDATE ace_sessoes SET portal=CASE WHEN id IN (?1,?2,?3) THEN 'ALUNO' ELSE 'EQUIPE' END").bind(S.ALUNO,S.SEM,S.DUP),
  c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,origem,registrado_em) VALUES(?1,?2,'ALUNO','EQUIPE',?3)").bind(aluno,P.ALUNO,AGORA),
  c.db.prepare('INSERT INTO pes_vinculos_aluno(vinculo_id,ingresso_ano,ingresso_semestre) VALUES(?1,2021,1)').bind(aluno),
  c.db.prepare("UPDATE ins_servicos SET ativo=1,regime='CONTINUO' WHERE codigo IN ('COL','BUSP','TRT')"),
  c.db.prepare("INSERT INTO ins_servicos(codigo,nome,regime,modulo_codigo,ativo,criado_em) SELECT 'TRT_SERVICO','Trancamento total','CONTINUO','trt',1,?1 WHERE NOT EXISTS(SELECT 1 FROM ins_servicos WHERE modulo_codigo='trt')").bind(AGORA),
  c.db.prepare("UPDATE col_configuracao SET periodo_letivo_id='20271' WHERE id=1"),
  c.db.prepare("UPDATE busp_configuracao SET email_financeiro='contabilidade@exemplo.invalid' WHERE id=1"),
  c.db.prepare('DELETE FROM ate_observacoes'),
 ]);
 let n=950000;const env={...ENV_1A,TRT_LIBERADO:'1',COL_LIBERADO:'1',BUSP_LIBERADO:'1',CHAMADOS_1A:valor};
 c.porta=criarServico({env,db:c.db,agora:()=>AGORA,novoUuid:()=>uuid(++n)});
 c.fazer=(codigo,quem,dados)=>c.porta.alterar(codigo,{identidade:quem==='ALUNO'?c.quem.aluno:c.conta[quem],execucao_id:c.novo(),dados});
 return c;
}
const id=k=>uuid(960000+k);
const TRT={id:id(1),chave_envio:id(2),nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',ingresso_ano:2021,divergencia:false,email_contato:'um@exemplo.invalid',justificativa:'TEXTO_RESTRITO_FICTICIO',confirmou:true,ciente_pendente:false,declaracao_versao:DECLARACAO};
const BUSP={id:id(3),chave_envio:id(4),nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',cpf:'529.982.247-25',observacoes:'Pedido fictício.',caso:'PERDA_EXTRAVIO',anexos:[]};
const COL={id:id(5),chave_envio:'col-chave-ficticia',periodo:'20271',dados:{nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',ingresso_ano_informado:2021,rg_numero:'RG-FICTICIO',telefone_celular:'11999999999',email_alternativo:'um@exemplo.invalid',por_procuracao:false,procurador_nome:'',procurador_documento:'',colacao_antecipada:false,permanecera_matriculado:false,divergencia:false,observacoes:'Observação fictícia',habilitacoes:[{codigo:'0100',situacao:'CONCLUIDA',ano:2027}]},anexos:[anexo(id(6),'RG'),anexo(id(7),'CERTIDAO')],reutilizados:[]};
const EQUIPE=['MESTRE','TITULAR','SUBST','SERVIDORA','SERVIDOR','CONTADORA','DOCENTE','SETOR'];
// A jornada inteira: o que o aluno envia e o que cada conta da equipe tenta.
// Os passos com versao:'atual' leem a versão do pedido na hora.
function jornada(){
 const passos=[['TRT.PEDIDO.ENVIAR','ALUNO',TRT],['BUSP.PEDIDO.ENVIAR','ALUNO',BUSP],['COL.PEDIDO.ENVIAR','ALUNO',COL],['TRT.FORMULARIO.CONSULTAR','ALUNO',{}]];
 for(const q of EQUIPE)passos.push(['TRT.PEDIDOS.LISTAR',q,{}],['TRT.PEDIDO.ABRIR',q,{id:TRT.id}],['BUSP.PEDIDOS.LISTAR',q,{resumo:true}],['BUSP.FINANCEIRO.LISTAR',q,{}],['BUSP.PEDIDO.ABRIR',q,{id:BUSP.id}],['COL.PEDIDOS.LISTAR',q,{}],['COL.PEDIDO.ABRIR',q,{id:COL.id}],['DIP.RESUMO.CONSULTAR',q,{}],['DIP.CONFIGURACAO.CONSULTAR',q,{}]);
 passos.push(['TRT.PEDIDO.CONCLUIR','DOCENTE',{id:TRT.id,versao:'atual'}],['TRT.PEDIDO.CONCLUIR','SERVIDOR',{id:TRT.id,versao:'atual'}],
  ['TRT.PEDIDO.CONCLUIR','SERVIDORA',{id:TRT.id,versao:'atual'}],['TRT.PEDIDO.CONCLUIR','SERVIDORA',{id:TRT.id,versao:1}],
  // SUBST não é o destino configurado: a regra futura recusaria, hoje pode.
  ['TRT.PEDIDO.REABRIR','SUBST',{id:TRT.id,versao:'atual'}],['TRT.PEDIDO.CONCLUIR','SETOR',{id:TRT.id,versao:'atual'}],['TRT.PEDIDO.CONCLUIR','TITULAR',{id:TRT.id,versao:'atual'}],
  ['TRT.PEDIDO.ABRIR','SERVIDORA',{id:id(99)}]);
 return passos;
}
async function percorrer(c){
 const saida=[];
 for(const [codigo,quem,dados] of jornada()){
  const d={...dados};if(d.versao==='atual')d.versao=(await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',d.id)).versao;
  const {custo:_,...r}=await c.fazer(codigo,quem,d);saida.push({codigo,quem,r:JSON.parse(JSON.stringify(r).replace(SORTEADO,'<sorteado>'))});
 }
 return saida;
}
const NAO_E_NEGOCIO=new Set(['ate_observacoes']);
// Alguns ids nascem no próprio banco (randomblob) e diferem entre duas bases
// por construção; os do teste começam por zeros e os das migrations são fixos.
const SORTEADO=/(?<![0-9a-f])(?!00000000-)[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}(?![0-9a-f-])/g;
async function fotografia(db){
 const foto={};
 for(const {name} of await sql(db,"SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name"))if(!NAO_E_NEGOCIO.has(name))foto[name]=(await sql(db,`SELECT * FROM "${name}"`)).map(l=>JSON.stringify(l).replace(SORTEADO,'<sorteado>')).sort();
 return foto;
}

test('As mesmas jornadas com a chave desligada e em observação: respostas, banco inteiro e destinatários iguais; só ate_observacoes muda',async t=>{
 const [a,b]=await Promise.all([preparar(t,undefined),preparar(t,'observacao')]);
 const antes=[await fotografia(a.db),await fotografia(b.db)];assert.deepEqual(antes[0],antes[1],'os dois casos partem do mesmo ponto');
 const [ra,rb]=await Promise.all([percorrer(a),percorrer(b)]);
 assert.equal(ra.length,jornada().length);for(let i=0;i<ra.length;i++)assert.deepEqual(rb[i],ra[i],ra[i].codigo+' '+ra[i].quem);
 const [fa,fb]=[await fotografia(a.db),await fotografia(b.db)];
 assert.deepEqual(Object.keys(fa),Object.keys(fb));for(const tabela of Object.keys(fa))assert.deepEqual(fb[tabela],fa[tabela],tabela);
 // A comparação só vale se a jornada fez alguma coisa.
 for(const tabela of ['sol_solicitacoes','int_mensagens','int_mensagem_destinatarios','aud_eventos','sol_eventos','dip_processos'])assert.ok(fa[tabela].length>antes[0][tabela].length,'a jornada não mexeu em '+tabela);
 const respostas=new Set(ra.map(x=>x.r.resposta));for(const x of ['SUCESSO','NEGADO','CONFLITO'])assert.ok(respostas.has(x),x);
 assert.equal((await um(a.db,'SELECT count(*) AS n FROM ate_observacoes')).n,0,'desligada não observa');
 assert.ok((await um(b.db,'SELECT count(*) AS n FROM ate_observacoes')).n>20);
 assert.deepEqual(await sql(b.db,'PRAGMA foreign_key_check'),[]);

 // Recusa prevista sem bloquear: a operação deu certo e a contagem diz o que a regra faria.
 const ver=async(op,servico)=>(await sql(b.db,'SELECT decisao,motivo,papel,resposta_atual AS resposta,sum(quantidade) AS n FROM ate_observacoes WHERE operacao_codigo=?1 AND servico_codigo=?2 GROUP BY 1,2,3,4 ORDER BY 1,2,3,4',op,servico)).map(x=>[x.decisao,x.motivo,x.papel,x.resposta,x.n].join(' '));
 const passo=(op,quem)=>ra.filter(x=>x.codigo===op&&x.quem===quem).map(x=>x.r.resposta);
 assert.deepEqual(passo('TRT.PEDIDO.REABRIR','SUBST'),['SUCESSO']);
 assert.deepEqual(await ver('TRT.PEDIDO.REABRIR','TRT'),['RECUSARIA DESTINO_DE_OUTRA_PESSOA SERVIDOR SUCESSO 1']);
 assert.deepEqual(passo('TRT.PEDIDO.CONCLUIR','TITULAR'),['SUCESSO']);assert.deepEqual(passo('TRT.PEDIDO.CONCLUIR','SERVIDORA'),['SUCESSO','CONFLITO']);
 // Recusa de hoje que continua recusa: quem não tem o menu, quem só consulta e a conta de setor.
 assert.deepEqual(['DOCENTE','SERVIDOR','SETOR'].map(q=>passo('TRT.PEDIDO.CONCLUIR',q)),[['NEGADO'],['NEGADO'],['NEGADO']]);
 assert.deepEqual(await ver('TRT.PEDIDO.CONCLUIR','TRT'),['JA_NEGADO ACESSO_NAO_LIBERADO SERVIDOR NEGADO 1','JA_NEGADO CONTA_DE_SETOR CONTA_DE_SETOR NEGADO 1','JA_NEGADO PERFIL_SEM_OPERACAO SERVIDOR NEGADO 1','PERMITIRIA CHEFIA TITULAR SUCESSO 1','PERMITIRIA DESTINO_PREVISTO SERVIDOR CONFLITO 1','PERMITIRIA DESTINO_PREVISTO SERVIDOR SUCESSO 1']);
 // Leitura: só consulta seria recusada; lista passaria a mostrar a própria fila.
 assert.deepEqual(await ver('TRT.PEDIDOS.LISTAR','TRT'),['FILTRARIA SO_A_PROPRIA_FILA SERVIDOR SUCESSO 2','JA_NEGADO PERFIL_SEM_OPERACAO SERVIDOR NEGADO 2','PERMITIRIA CHEFIA TITULAR SUCESSO 1','PERMITIRIA MESTRE MESTRE SUCESSO 1','RECUSARIA CONTA_DE_SETOR CONTA_DE_SETOR SUCESSO 1','RECUSARIA SOMENTE_LEITURA SERVIDOR SUCESSO 1']);
 // Falta de dado é uma terceira coisa: sem destino configurado (BUSP) e sem chefia no setor (Contabilidade).
 assert.ok((await ver('BUSP.PEDIDO.ABRIR','BUSP')).some(x=>x.startsWith('SEM_DADOS RESPONSAVEL_NAO_REGISTRADO SERVIDOR')));
 assert.ok((await ver('TRT.PEDIDO.ABRIR','TRT')).some(x=>x.startsWith('SEM_DADOS PEDIDO_NAO_LOCALIZADO SERVIDOR')),'pedido que não existe');
 assert.ok((await ver('DIP.CONFIGURACAO.CONSULTAR','DIP')).some(x=>x.startsWith('RECUSARIA EXIGE_CHEFIA SERVIDOR SUCESSO')));
 // O mesmo resumo é medido nos dois serviços de que ele depende.
 for(const s of ['DIP','COL'])assert.ok((await ver('DIP.RESUMO.CONSULTAR',s)).length,s);
 // Operação do próprio aluno e da 1A não entram na contagem.
 assert.deepEqual(await sql(b.db,"SELECT operacao_codigo FROM ate_observacoes WHERE operacao_codigo LIKE 'ATE.%' OR operacao_codigo LIKE '%.ENVIAR' OR operacao_codigo LIKE '%FORMULARIO%'"),[]);

 // Sem conteúdo de pedido nem de pessoa: colunas fechadas e nenhum valor da jornada.
 const linhas=await sql(b.db,'SELECT * FROM ate_observacoes'),texto=JSON.stringify(linhas);
 const proibidos=[TRT.id,BUSP.id,COL.id,TRT.justificativa,BUSP.cpf,'52998224725','1000001','Pessoa Ficticia','Observação fictícia','exemplo.invalid',...Object.values(PESSOA),...Object.values(CONTA),P.ALUNO];
 for(const x of proibidos)assert.ok(!texto.includes(x),'dado do pedido na observação: '+x);
 // Volta à chave desligada: o que foi observado e configurado fica, e nada mais é somado.
 const n=linhas.reduce((s,l)=>s+l.quantidade,0);const {CHAMADOS_1A:_,...semChave}=ENV_1A;
 const volta=criarServico({env:semChave,db:b.db,agora:()=>AGORA});
 ok(await volta.alterar('TRT.PEDIDOS.LISTAR',{identidade:b.conta.SERVIDORA,execucao_id:b.novo(),dados:{}}));
 assert.equal((await um(b.db,'SELECT sum(quantidade) AS n FROM ate_observacoes')).n,n);assert.equal((await um(b.db,'SELECT count(*) AS n FROM ate_chefias')).n,1);assert.equal((await um(b.db,'SELECT count(*) AS n FROM ate_destinos')).n,1);
});

test('Falha ou demora no registro da observação não muda a resposta: não libera o que foi negado nem derruba o que é legítimo',async t=>{
 const c=await preparar(t,'observacao');ok(await c.fazer('TRT.PEDIDO.ENVIAR','ALUNO',TRT));
 const logs=[],original=console.error;console.error=x=>logs.push(String(x));t.after(()=>{console.error=original;});
 // O registro passa a falhar no banco, de verdade: um gatilho recusa a escrita.
 await c.db.prepare("CREATE TRIGGER quebra_observacao BEFORE INSERT ON ate_observacoes BEGIN SELECT RAISE(ABORT,'VALOR_SECRETO_DA_COLUNA'); END").run();
 const eventos=async()=>(await um(c.db,"SELECT count(*) AS n FROM aud_eventos WHERE operacao_codigo IN ('TRT.PEDIDO.ABRIR','ACE.ACESSO.NEGAR')")).n;const antes=await eventos();
 ok(await c.fazer('TRT.PEDIDO.ABRIR','SERVIDORA',{id:TRT.id}),'legítima');
 const negada=await c.fazer('TRT.PEDIDO.ABRIR','DOCENTE',{id:TRT.id});assert.equal(negada.resposta,'NEGADO');
 assert.equal(await eventos(),antes+2,'a auditoria obrigatória continua, na leitura e na recusa');
 assert.deepEqual(logs.map(l=>JSON.parse(l)),Array(2).fill({falha:'OBSERVACAO_NAO_REGISTRADA',operacao:'TRT.PEDIDO.ABRIR',erro:'BANCO'}),'o log diz a operação e mais nada');
 logs.length=0;
 // Registro que não termina: a resposta sai pelo limite.
 const def={codigo:'TRT.PEDIDO.ABRIR',exige:'PERFIL'},base={def,dados:{id:TRT.id},identidade:c.conta.SERVIDORA,resposta:{resposta:'SUCESSO'},execucao:c.novo(),agora:AGORA};
 const inicio=Date.now();assert.equal(await observarAlcance(c.db,base,{limite:40,medidor:()=>new Promise(()=>{})}),false);assert.ok(Date.now()-inicio<1000);
 assert.equal(await observarAlcance(c.db,base,{medidor:()=>{throw new Error('síncrona');}}),false);
 assert.deepEqual(logs.map(l=>JSON.parse(l).erro),['LIMITE','BANCO']);
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_observacoes')).n,0);
});

// Tabela de decisão, com o resultado esperado escrito à mão a partir das
// regras ESC-R01 a ESC-R10 e do que existe de dado na 1A.
const SETOR_X='setor',EU='eu',OUTRA='outra';
const destino=(pessoa,x={})=>({setor:SETOR_X,modo:pessoa?'PESSOA':'CHEFIA_DISTRIBUI',pessoa,pessoa_no_setor:1,pessoa_edita:1,afastada:0,cobertura:null,cobertura_no_setor:0,cobertura_edita:0,cobertura_afastada:0,...x});
const ABERTO=destino(null,{modo:'EQUIPE_DO_SETOR',alguem_edita:1});
const fatos=x=>({mestre:0,conta_de_setor:0,pessoa:EU,setor:SETOR_X,nivel:2,cargo:null,setor_com_chefia:1,pedido_desde:AGORA,destino:destino(null),...x});
const decide=(tipo,f,x={})=>{const d=decidirAlcance({declaracao:{tipo,servicos:['TRT'],...x.d},servico:'TRT',resposta:x.resposta??'SUCESSO',motivo:x.motivo},fatos(f));return d.decisao+' '+d.motivo+' '+d.papel;};
test('AT-08: a decisão prevista, caso a caso, para chefia, substituta, servidor, conta de setor e mestre',()=>{
 for(const [esperado,tipo,f,x] of [
  // O que já é recusado continua recusado, com o motivo de hoje.
  ['JA_NEGADO SOMENTE_CONSULTA SERVIDOR','PEDIDO',{nivel:1},{resposta:'NEGADO',motivo:'SOMENTE_CONSULTA'}],
  ['JA_NEGADO ACESSO_NAO_LIBERADO SERVIDOR','PEDIDO',{nivel:0},{resposta:'NEGADO',motivo:'ACESSO_NAO_LIBERADO'}],
  // A chefia sem o menu: a 1B abriria. Sai separado, para conferir.
  ['JA_NEGADO CHEFIA_SEM_MENU TITULAR','PEDIDO',{nivel:0,cargo:'TITULAR'},{resposta:'NEGADO',motivo:'ACESSO_NAO_LIBERADO'}],
  ['JA_NEGADO SESSAO_INVALIDA TITULAR','PEDIDO',{cargo:'TITULAR'},{resposta:'NEGADO',motivo:'SESSAO_INVALIDA'}],
  // Chefia e substituta alcançam o setor todo; o mestre, tudo.
  ['PERMITIRIA CHEFIA TITULAR','PEDIDO',{cargo:'TITULAR'}],['PERMITIRIA CHEFIA SUBSTITUTA','PEDIDO',{cargo:'SUBSTITUTA'}],['PERMITIRIA CHEFIA TITULAR','CONJUNTO',{cargo:'TITULAR'},{d:{relatorio:true}}],['PERMITIRIA CHEFIA SUBSTITUTA','CONFIGURACAO',{cargo:'SUBSTITUTA'}],
  ['PERMITIRIA MESTRE MESTRE','PEDIDO',{mestre:1}],['PERMITIRIA MESTRE MESTRE','CONFIGURACAO',{mestre:1,setor:null}],['PERMITIRIA CHEFIA TITULAR','PEDIDO',{mestre:1,cargo:'TITULAR'}],
  // A conta de setor não é ninguém: nem lista, nem abre.
  ['RECUSARIA CONTA_DE_SETOR CONTA_DE_SETOR','PEDIDO',{conta_de_setor:1,pessoa:null}],['RECUSARIA CONTA_DE_SETOR CONTA_DE_SETOR','CONJUNTO',{conta_de_setor:1,pessoa:null}],
  // Exclusiva do mestre, relatório e configuração.
  ['RECUSARIA EXCLUSIVA_DO_MESTRE SERVIDOR','MESTRE',{}],['RECUSARIA EXIGE_CHEFIA SERVIDOR','CONJUNTO',{},{d:{relatorio:true}}],['RECUSARIA EXIGE_CHEFIA SERVIDOR','CONFIGURACAO',{}],['SEM_DADOS SETOR_SEM_CHEFIA SERVIDOR','CONFIGURACAO',{setor_com_chefia:0}],
  // Servidor: lista filtrada; pedido, só com o destino apontando para ele.
  ['FILTRARIA SO_A_PROPRIA_FILA SERVIDOR','CONJUNTO',{}],['PERMITIRIA DESTINO_PREVISTO SERVIDOR','PEDIDO',{destino:destino(EU)}],['RECUSARIA DESTINO_DE_OUTRA_PESSOA SERVIDOR','PEDIDO',{destino:destino(OUTRA)}],
  // Afastada com cobertura: o pedido seria de quem cobre. Sem cobertura válida, de ninguém ainda.
  ['PERMITIRIA DESTINO_PREVISTO SERVIDOR','PEDIDO',{destino:destino(OUTRA,{afastada:1,cobertura:EU,cobertura_no_setor:1,cobertura_edita:1})}],['RECUSARIA DESTINO_DE_OUTRA_PESSOA SERVIDOR','PEDIDO',{destino:destino(EU,{afastada:1,cobertura:OUTRA,cobertura_no_setor:1,cobertura_edita:1})}],['SEM_DADOS RESPONSAVEL_NAO_REGISTRADO SERVIDOR','PEDIDO',{destino:destino(EU,{afastada:1})}],['SEM_DADOS RESPONSAVEL_NAO_REGISTRADO SERVIDOR','PEDIDO',{destino:destino(EU,{pessoa_edita:0})}],
  ['PERMITIRIA PROCESSO_NOVO SERVIDOR','PEDIDO',{pedido_desde:null},{d:{cria:'TRT'}}],['RECUSARIA SOMENTE_LEITURA SERVIDOR','PEDIDO',{nivel:1,destino:destino(EU)}],
  // Aberto a qualquer pessoa do setor (DIS-R11): vale o vínculo com o setor. Relatório, configuração e leitura não mudam.
  ['PERMITIRIA FILA_DO_SETOR SERVIDOR','PEDIDO',{no_setor:1,destino:ABERTO}],['PERMITIRIA FILA_DO_SETOR SERVIDOR','CONJUNTO',{no_setor:1,destino:ABERTO,setor_com_chefia:0}],['RECUSARIA FORA_DO_SETOR SERVIDOR','PEDIDO',{no_setor:0,destino:ABERTO}],['FILTRARIA SO_A_PROPRIA_FILA SERVIDOR','CONJUNTO',{no_setor:0,destino:ABERTO}],
  ['RECUSARIA SOMENTE_LEITURA SERVIDOR','PEDIDO',{nivel:1,no_setor:1,destino:ABERTO}],['RECUSARIA EXIGE_CHEFIA SERVIDOR','CONJUNTO',{no_setor:1,destino:ABERTO},{d:{relatorio:true}}],['RECUSARIA CONTA_DE_SETOR CONTA_DE_SETOR','PEDIDO',{conta_de_setor:1,pessoa:null,no_setor:0,destino:ABERTO}],
  ['SEM_DADOS PEDIDO_NAO_LOCALIZADO SERVIDOR','PEDIDO',{no_setor:1,pedido_desde:null,destino:ABERTO}],['JA_NEGADO ACESSO_NAO_LIBERADO SERVIDOR','PEDIDO',{no_setor:1,nivel:0,destino:ABERTO},{resposta:'NEGADO',motivo:'ACESSO_NAO_LIBERADO'}],
  // Falta de dado nunca vira recusa prevista.
  ['SEM_DADOS RESPONSAVEL_NAO_REGISTRADO SERVIDOR','PEDIDO',{}],['SEM_DADOS PEDIDO_NAO_LOCALIZADO SERVIDOR','PEDIDO',{pedido_desde:null}],['SEM_DADOS SERVICO_SEM_SETOR SERVIDOR','PEDIDO',{setor:null}],['SEM_DADOS SERVICO_SEM_SETOR SERVIDOR','CONJUNTO',{setor:null}],
 ])assert.equal(decide(tipo,f,x),esperado,JSON.stringify({tipo,f,x}));
 // Os fatores saem um por um; o que a 1A não tem aparece como SEM_DADO.
 const d=decidirAlcance({declaracao:{tipo:'PEDIDO',servicos:['TRT']},servico:'TRT',resposta:'SUCESSO'},fatos({destino:destino(OUTRA)}));
 assert.deepEqual(d.fatores,{pessoa:'SIM',setor:'SIM',mestre:'NAO',cargo:'NAO',responsavel:'NAO',equipe:'NAO_SE_APLICA',parecer:'SEM_DADO',consulta:'SEM_DADO'});
});

test('G-02, G-03 e G-04: cada operação declarada é decidida para leitor, conta de setor, pessoa de outro setor e servidor sem destino, sem nenhuma aparência de cobertura',()=>{
 const contagem={};
 for(const [codigo,d] of ALCANCE)if(['PEDIDO','CONJUNTO','CONFIGURACAO','MESTRE'].includes(d.tipo))for(const servico of d.servicos.length?d.servicos:[null]){
  const dizer=(f,resposta='SUCESSO',motivo)=>decidirAlcance({declaracao:d,servico,resposta,motivo},fatos(f));
  assert.equal(dizer({conta_de_setor:1,pessoa:null}).decisao,'RECUSARIA',codigo+' conta de setor');
  assert.equal(dizer({nivel:1}).decisao,'RECUSARIA',codigo+' leitor');
  assert.equal(dizer({nivel:0},'NEGADO','ACESSO_NAO_LIBERADO').decisao,'JA_NEGADO',codigo+' sem menu');
  const servidor=dizer({});assert.ok(!(servidor.decisao==='PERMITIRIA'&&servidor.motivo!=='PROCESSO_NOVO'),codigo+': sem destino configurado, ninguém é dono');
  const outra=dizer({destino:destino(OUTRA)});if(d.tipo==='PEDIDO'&&d.cria!==servico)assert.equal(outra.decisao,'RECUSARIA',codigo+' pedido previsto para outra pessoa');
  contagem[servidor.decisao]=(contagem[servidor.decisao]??0)+1;
 }
 for(const k of ['SEM_DADOS','FILTRARIA','RECUSARIA','PERMITIRIA'])assert.ok(contagem[k],k);
});

test('O pedido antigo é lido com o destino que valia quando ele entrou, e o afastamento manda o destino para quem cobre',async t=>{
 const c=await preparar(t,'observacao');ok(await c.fazer('TRT.PEDIDO.ENVIAR','ALUNO',TRT));
 const ultima=async()=>(await um(c.db,"SELECT group_concat(decisao||' '||motivo,'|') AS x FROM ate_observacoes WHERE operacao_codigo='TRT.PEDIDO.ABRIR'")).x;const limpar=()=>c.db.prepare('DELETE FROM ate_observacoes').run();
 ok(await c.fazer('TRT.PEDIDO.ABRIR','SERVIDORA',{id:TRT.id}));assert.equal(await ultima(),'PERMITIRIA DESTINO_PREVISTO');await limpar();
 // O pedido entrou antes de existir destino: não é da SERVIDORA, nem de ninguém ainda.
 await c.db.prepare('UPDATE sol_solicitacoes SET recebido_em=?1 WHERE id=?2').bind(em(-30),TRT.id).run().catch(()=>null);
 const mudou=(await um(c.db,'SELECT recebido_em FROM sol_solicitacoes WHERE id=?1',TRT.id)).recebido_em===em(-30);
 if(mudou){ok(await c.fazer('TRT.PEDIDO.ABRIR','SERVIDORA',{id:TRT.id}));assert.equal(await ultima(),'SEM_DADOS RESPONSAVEL_NAO_REGISTRADO');}
 assert.ok(mudou,'o cenário precisa conseguir datar o pedido antes do destino');
});

test('DIS-R11: na etapa financeira do BUSP aberta ao setor, qualquer pessoa de lá lista, abre e confirma, sem chefia, e a segunda a confirmar é avisada',async t=>{
 const c=await preparar(t,'observacao'),C=SETOR.CONT;ok(await c.fazer('BUSP.PEDIDO.ENVIAR','ALUNO',BUSP));
 for(const p of ['CONTADORA','FINANCEIRO'])ok(await c.regras({pessoa:PESSOA[p]},{'painel-financeiro':2}));
 const de=async operacao=>(await sql(c.db,'SELECT decisao,motivo,sum(quantidade) AS n FROM ate_observacoes WHERE operacao_codigo=?1 GROUP BY 1,2 ORDER BY 1,2',operacao)).map(x=>Object.values(x).join(' '));const limpar=()=>c.db.prepare('DELETE FROM ate_observacoes').run();
 const ler=async()=>{const r=[];for(const p of ['CONTADORA','FINANCEIRO']){r.push((await c.fazer('BUSP.FINANCEIRO.LISTAR',p,{})).resposta,(await c.fazer('BUSP.FINANCEIRO.ABRIR',p,{id:BUSP.id})).resposta);}return r;};
 // Do jeito inicial, sem setor e depois com a chefia distribuindo, a regra nova não saberia o que fazer.
 ok(await c.op('ATE.SERVICO.SETOR','MESTRE',{id:c.novo(),servico:'BUSP.FINANCEIRO',unidade_id:C,versao:0}));await limpar();
 const antes=await ler();assert.deepEqual(antes,Array(4).fill('SUCESSO'));assert.deepEqual([await de('BUSP.FINANCEIRO.LISTAR'),await de('BUSP.FINANCEIRO.ABRIR')],[['FILTRARIA SO_A_PROPRIA_FILA 2'],['SEM_DADOS RESPONSAVEL_NAO_REGISTRADO 2']]);
 // Aberto ao setor: as duas continuariam fazendo o que fazem hoje, sem ninguém na chefia.
 ok(await c.op('ATE.DESTINO.GRAVAR','MESTRE',{unidade_id:C,itens:[{id:c.novo(),versao:0,servico:'BUSP.FINANCEIRO',modo:'EQUIPE_DO_SETOR'}]}));await limpar();
 assert.deepEqual(await ler(),antes,'a resposta de hoje não muda');assert.deepEqual([await de('BUSP.FINANCEIRO.LISTAR'),await de('BUSP.FINANCEIRO.ABRIR')],[['PERMITIRIA FILA_DO_SETOR 2'],['PERMITIRIA FILA_DO_SETOR 2']]);
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_chefias WHERE unidade_id=?1',C)).n,0);
 // As duas confirmam o mesmo pedido: vale a primeira, e a segunda fica sabendo.
 const confirmar=(p,k)=>c.fazer('BUSP.FINANCEIRO.CONFIRMAR',p,{id:BUSP.id,versao:1,recibo:anexo(id(k),'BUSP_RECIBO'),recolhimento:anexo(id(k+1),'BUSP_RECOLHIMENTO')});
 ok(await confirmar('FINANCEIRO',20));const segunda=await confirmar('CONTADORA',30);assert.deepEqual([segunda.resposta,segunda.motivo],['CONFLITO','VERSAO_SUPERADA'],JSON.stringify(segunda));
 assert.deepEqual(await de('BUSP.FINANCEIRO.CONFIRMAR'),['PERMITIRIA FILA_DO_SETOR 2']);
 // Quem tem a permissão mas não é do setor: hoje entra, e a regra nova recusaria.
 await c.regras({pessoa:PESSOA.DOCENTE},{'painel-financeiro':2});await limpar();ok(await c.fazer('BUSP.FINANCEIRO.ABRIR','DOCENTE',{id:BUSP.id}));assert.deepEqual(await de('BUSP.FINANCEIRO.ABRIR'),['RECUSARIA FORA_DO_SETOR 1']);
});
