// Módulo ate (Atendimento), etapa 1A dos chamados (mandato
// CHAMADOS-IMP-1A01): cargos, setor de cada serviço, destinos, prazos,
// afastamentos e a contagem da observação do alcance.
//
// O que esta etapa NÃO faz: não dá responsável a pedido, não move fila, não
// filtra lista, não recusa operação existente e não abre serviço pelo cargo.
// Tudo depende da chave CHAMADOS_1A (chamados1aLigada): desligada, as
// operações recusam com FUNCAO_DESLIGADA antes de ler qualquer tabela.
//
// Autoridade: em vez de perfil, cada operação declara MESTRE, CHEFIA, TITULAR
// ou EQUIPE (autorizacaoCargo, em unidade.mjs), conferida no instante do
// banco. Instantes chegam em UTC; a tela converte do horário de Brasília.
// inicio ausente quer dizer "a partir de agora", pelo relógio do banco.
import {INSTANTE,MARCA,ATOR} from '../unidade.mjs';
import {alteracao} from './aud.mjs';
import {ehUuid} from '../uuid.mjs';
import {preparar,primeira} from '../d1.mjs';
import {mestreDaConta} from '../portal-politica.mjs';
import {chamados1aLigada,PESSOA_DA_CONTA,pessoaVigente,setorAtivo,vinculoNoSetor,temEdicao,editaServico,caminhoDaColuna,emVigor,aindaVale,sobrepoe,setorNoLado,SERVICOS_DO_SETOR,bloqueadaNoSetor,incompativel,impedimentoDoCargo,papelNoSetor,papelQueIndica,fatosDoDestinoSql,destinoPrevisto,MODOS_DE_DESTINO} from '../ate-regras.mjs';
import {mover,moverSemAviso,mudarDeSetor,filaDe,recebeSql,FILAS_LIGADAS} from './ate/movimentos.mjs';
import {chamados1bLigada,CHAMADOS_LIGADOS} from './ate/alcance.mjs';
import {recalcularPrazos} from './ate/ciclos.mjs';
import {DIAS_ALTERADOS} from './ins/dias.mjs';
import {MODULO,invalido,exige,primeiro,lista,nomeDe,siglaDe,parse,juntar,semDados} from './ate/pecas.mjs';
export {MODULO};

export const operacoes=[];

// ---- Validação da entrada ----
const FORMA_INSTANTE=/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const ehInstante=v=>{if(typeof v!=='string'||!FORMA_INSTANTE.test(v))return false;const d=new Date(v);return !Number.isNaN(d.getTime())&&d.toISOString()===v;};
const instanteOuNada=v=>v===undefined||v===null||ehInstante(v);
const nomeDoCargo=v=>typeof v==='string'&&v===v.trim()&&v.length>=2&&v.length<=80&&!/[\u0000-\u001f\u007f<>]/.test(v);
const ehVersao=v=>Number.isInteger(v)&&v>=0&&v<=1_000_000;
// Só as chaves previstas para a ação; id e versão sempre. Versão 0 é registro novo.
function forma(d,porAcao,nova){
 const chaves=porAcao[d?.acao];
 if(!chaves)return invalido('acao');
 const sobra=Object.keys(d).find(k=>!['acao','id','versao',...chaves].includes(k));
 if(sobra)return invalido(sobra);
 if(!ehUuid(d.id))return invalido('id');
 if(!ehVersao(d.versao)||(d.acao===nova)!==(d.versao===0))return invalido('versao');
 return null;
}

// ---- Peças de SQL ----
const DO_BANCO='(SELECT json_extract(detalhe_json,\'$.papel\') FROM aud_eventos WHERE execucao_id=$exec)';
const maior=(...xs)=>`max(${xs.join(',')})`;
// O papel vem do evento de sucesso desta execução, o mesmo que a guarda usou.
const historico=({registro,id='$entidade',acao,setor='NULL',servico='NULL',pessoa='NULL',anterior='NULL',novo,desde=INSTANTE,de='',condicao=''})=>`INSERT INTO ate_historico(execucao_id,registrado_em,autor_pessoa_id,papel,registro,registro_id,acao,unidade_id,servico_codigo,pessoa_id,anterior_json,novo_json,vale_desde) SELECT $exec,${INSTANTE},${ATOR},${DO_BANCO},'${registro}',${id},'${acao}',${setor},${servico},${pessoa},${anterior},${novo},${desde}${de?` FROM ${de}`:''} WHERE ${MARCA}${condicao?` AND ${condicao}`:''}`;
// A trilha (aud_alteracoes) de uma linha nova e de uma linha que muda.
const trilhaNova=(tabela,registro,valores)=>Object.entries(valores).map(([campo,novo])=>alteracao({tabela,registro,campo,operacao:'INCLUSAO',novo,condicao:`${novo} IS NOT NULL`}));
const mudar=(tabela,valores,onde='id=$entidade')=>[
 ...Object.entries(valores).map(([campo,novo])=>alteracao({tabela,registro:'id',campo,anterior:campo,novo,de:tabela,condicao:`${onde} AND ${campo} IS NOT ${novo}`})),
 `UPDATE ${tabela} SET ${Object.entries(valores).map(([c,v])=>`${c}=${v}`).join(',')},versao=versao+1 WHERE ${onde} AND ${MARCA}`,
];
const gravado=tabela=>`SELECT json_object('id',id,'versao',versao) AS dados FROM ${tabela} WHERE id=$entidade AND ${MARCA}`;
// Repetição (mesmo execucao_id e mesmo conteúdo, conferidos na impressão do
// evento da primeira vez): devolve o resultado que a primeira teve, e não o que
// está gravado agora (§13.5). Num registro só, ele é a versão recebida mais um,
// porque a guarda só deixou gravar com a versão recebida ainda em vigor.
const deUmRegistro=(db,id,l,{repetida,p}={})=>repetida?{id,versao:p.versao+1}:parse(db,id,l);
const versaoLida=tabela=>['versao','VERSAO_SUPERADA',`EXISTS(SELECT 1 FROM ${tabela} WHERE id=$entidade AND versao=$versao)`];
const idLivre=tabela=>['id_livre','VERSAO_SUPERADA',`NOT EXISTS(SELECT 1 FROM ${tabela} WHERE id=$entidade)`];
const detalhe=(papel,extra='')=>`json_object('papel',${papel},'acao',$acao${extra})`;
const base=(d,extra={})=>({acao:d.acao,versao:d.versao,inicio:d.inicio??null,fim:d.fim??null,...extra});
// Encerrar agora: fim no instante do banco, ou no início se ainda não começou.
const FIM_AGORA=a=>maior(`${a}.inicio_em`,INSTANTE);

const registrar=(codigo,def)=>operacoes.push({codigo,exige:'PERFIL',natureza:'ALTERACAO',ligada:chamados1aLigada,resultado:def.natureza==='LEITURA'?parse:deUmRegistro,...def});

// ---------------------------------------------------------------------
// Chefias (CAR-R01, R03, R08 a R11): só o mestre
// ---------------------------------------------------------------------
const chefiaJson=(a,troca={})=>`json_object('setor',${a}.unidade_id,'pessoa',${a}.pessoa_id,'nome',${troca.nome??`${a}.nome_exibido`},'inicio',${troca.inicio??`${a}.inicio_em`},'fim',${troca.fim??`${a}.fim_em`})`;
const afastamentoJson=(a,t={})=>`json_object('pessoa',${a}.pessoa_id,'inicio',${t.inicio??`${a}.inicio_em`},'fim',${t.fim??`${a}.fim_em`},'cobertura',${t.cobertura??`${a}.cobertura_pessoa_id`},'substituicao',${t.substituicao??`${a}.substituicao_id`})`;
const LINHA='(SELECT %c FROM ate_chefias WHERE id=$entidade)';
const daLinha=c=>LINHA.replace('%c',c);
// As substituições seguem o fim da titular: as que passariam dele são
// cortadas e as que nem começaram são encerradas, na mesma gravação.
function cortarSubstituicoes(novoFim){
 const fim=maior('x.inicio_em',`min(x.fim_em,${novoFim})`);
 const alvo=`x.titular_chefia_id=$entidade AND x.papel='SUBSTITUTA' AND x.fim_em>x.inicio_em AND x.fim_em>${novoFim}`;
 return [
  historico({registro:'SUBSTITUICAO',id:'x.id',acao:'ENCERROU',setor:'x.unidade_id',pessoa:'x.pessoa_id',anterior:chefiaJson('x'),novo:chefiaJson('x',{fim}),de:'ate_chefias AS x',condicao:`${novoFim} IS NOT NULL AND ${alvo}`}),
  alteracao({tabela:'ate_chefias',registro:'x.id',campo:'fim_em',anterior:'x.fim_em',novo:fim,de:'ate_chefias AS x',condicao:`${novoFim} IS NOT NULL AND ${alvo}`}),
  `UPDATE ate_chefias AS x SET fim_em=${fim},encerrada_em=${INSTANTE},encerrada_por_pessoa_id=${ATOR},versao=versao+1 WHERE ${novoFim} IS NOT NULL AND ${alvo} AND ${MARCA}`,
 ];
}
registrar('ATE.CHEFIA.GRAVAR',{entidade:'ate_chefias',uuids:['id','unidade_id','pessoa_id'],entidadeId:d=>d.id,autoridade:'MESTRE',
 validar(d){
  const f=forma(d,{CONCEDER:['unidade_id','pessoa_id','nome_exibido','inicio','fim'],ALTERAR:['nome_exibido','inicio','fim'],ENCERRAR:[]},'CONCEDER');
  if(f||d.acao==='ENCERRAR')return f;
  return primeiro(d.acao==='CONCEDER'?exige(ehUuid(d.unidade_id),'unidade_id')??exige(ehUuid(d.pessoa_id),'pessoa_id'):null,
   exige(nomeDoCargo(d.nome_exibido),'nome_exibido'),exige(instanteOuNada(d.inicio),'inicio'),exige(instanteOuNada(d.fim),'fim'));
 },
 montar({dados:d}){
  const params=base(d,{setor:d.unidade_id??null,pessoa:d.pessoa_id??null,nome:d.nome_exibido??null});
  const leituras=[gravado('ate_chefias')];const detalheSucesso=detalhe("'MESTRE'");
  if(d.acao==='ENCERRAR')return {params,detalheSucesso,leituras,precondicao:[versaoLida('ate_chefias'),['titular','CARGO_INEXISTENTE',`${daLinha('papel')}='TITULAR'`],
    ['em_aberto','CARGO_ENCERRADO',`EXISTS(SELECT 1 FROM ate_chefias AS c WHERE c.id=$entidade AND ${aindaVale('c',INSTANTE)})`]],
   escritas:[
    historico({registro:'CHEFIA',acao:'ENCERROU',setor:'c.unidade_id',pessoa:'c.pessoa_id',anterior:chefiaJson('c'),novo:chefiaJson('c',{fim:FIM_AGORA('c')}),de:'ate_chefias AS c',condicao:'c.id=$entidade'}),
    ...cortarSubstituicoes(INSTANTE),
    ...mudar('ate_chefias',{fim_em:maior('inicio_em',INSTANTE),encerrada_em:INSTANTE,encerrada_por_pessoa_id:ATOR}),
   ]};
  const nova=d.acao==='CONCEDER';
  const p=nova?'$pessoa':daLinha('pessoa_id');const u=nova?'$setor':daLinha('unidade_id');
  const ini=nova?`coalesce($inicio,${INSTANTE})`:`coalesce($inicio,${daLinha('inicio_em')})`;
  const precondicao=[
   ...(nova?[idLivre('ate_chefias'),['inicio_futuro','INICIO_RETROATIVO',`${ini}>=${INSTANTE}`]]:[versaoLida('ate_chefias'),['titular','CARGO_INEXISTENTE',`${daLinha('papel')}='TITULAR'`],
    ['em_aberto','CARGO_ENCERRADO',`EXISTS(SELECT 1 FROM ate_chefias AS c WHERE c.id=$entidade AND ${aindaVale('c',INSTANTE)})`],
    ['inicio_preservado','INICIO_JA_PASSOU',`(${ini}=${daLinha('inicio_em')} OR (${daLinha('inicio_em')}>${INSTANTE} AND ${ini}>${INSTANTE}))`],
    // Adiar não deixa substituição para antes da chefia: o mestre muda ou
    // encerra a substituição primeiro. O fim é outro caso (cortarSubstituicoes).
    ['substituicoes_no_periodo','SUBSTITUICAO_ANTES_DA_CHEFIA',`(${ini}<=${daLinha('inicio_em')} OR NOT EXISTS(SELECT 1 FROM ate_chefias AS x WHERE x.titular_chefia_id=$entidade AND x.papel='SUBSTITUTA' AND ${aindaVale('x',INSTANTE)} AND x.inicio_em<${ini}))`]]),
   ['setor','SETOR_INEXISTENTE',setorAtivo(u)],
   ['pessoa','PESSOA_INEXISTENTE',pessoaVigente(p)],
   ['vinculo','PESSOA_FORA_DO_SETOR',vinculoNoSetor(p,u)],
   ['periodo','PERIODO_INVALIDO',`($fim IS NULL OR ($fim>${ini} AND $fim>${INSTANTE}))`],
   ['chefia_livre','CHEFIA_JA_OCUPADA',`NOT EXISTS(SELECT 1 FROM ate_chefias AS c WHERE c.unidade_id=${u} AND c.papel='TITULAR' AND c.id<>$entidade AND ${sobrepoe('c',ini,'$fim')})`],
   ['segregacao','FUNCOES_INCOMPATIVEIS',`NOT ${incompativel(p,u,a=>`${a}.id<>$entidade AND ${sobrepoe(a,ini,'$fim')}`)}`],
   // Chefia afastada sem substituição não nasce por aqui: o afastamento que
   // já existe no período precisa estar coberto por substituição desta chefia.
   ['presente','PESSOA_AFASTADA',`NOT EXISTS(SELECT 1 FROM ate_afastamentos AS a WHERE a.pessoa_id=${p} AND ${aindaVale('a',INSTANTE)} AND ${sobrepoe('a',ini,'$fim')} AND NOT EXISTS(SELECT 1 FROM ate_chefias AS s WHERE s.titular_chefia_id=$entidade AND s.papel='SUBSTITUTA' AND s.inicio_em<=${maior('a.inicio_em',ini,INSTANTE)} AND s.fim_em>=min(a.fim_em,coalesce($fim,a.fim_em))))`],
  ];
  const escritas=nova?[
   `INSERT INTO ate_chefias(id,unidade_id,papel,pessoa_id,nome_exibido,inicio_em,fim_em,concedida_em,concedida_por_pessoa_id) SELECT $entidade,$setor,'TITULAR',$pessoa,$nome,${ini},$fim,${INSTANTE},${ATOR} WHERE ${MARCA}`,
   ...trilhaNova('ate_chefias','$entidade',{unidade_id:'$setor',pessoa_id:'$pessoa',nome_exibido:'$nome',inicio_em:ini,fim_em:'$fim'}),
   historico({registro:'CHEFIA',acao:'INCLUIU',setor:'$setor',pessoa:'$pessoa',novo:`json_object('setor',$setor,'pessoa',$pessoa,'nome',$nome,'inicio',${ini},'fim',$fim)`,desde:ini}),
  ]:[
   historico({registro:'CHEFIA',acao:'ALTEROU',setor:'c.unidade_id',pessoa:'c.pessoa_id',anterior:chefiaJson('c'),novo:chefiaJson('c',{nome:'$nome',inicio:'coalesce($inicio,c.inicio_em)',fim:'$fim'}),de:'ate_chefias AS c',condicao:'c.id=$entidade'}),
   ...cortarSubstituicoes('$fim'),
   ...mudar('ate_chefias',{nome_exibido:'$nome',inicio_em:'coalesce($inicio,inicio_em)',fim_em:'$fim'}),
  ];
  return {params,precondicao,escritas,detalheSucesso,leituras};
 }});

// ---------------------------------------------------------------------
// Substituição da chefia (CAR-R04 a R07 e R11): titular em exercício ou mestre
// ---------------------------------------------------------------------
// Quem pode substituir no setor: vínculo ativo nele, nenhum bloqueio pessoal
// (0) em serviço dele, edição em ao menos um serviço, presente no período e
// sem cargo ou menu do outro lado do BUSP. proprio: a substituição que muda ou
// que dá lugar à nova; só ela fica fora da conferência de sobreposição.
const podeSubstituir=(p,titular,ini,fim,{proprio='$entidade'}={})=>[
 ['pessoa','PESSOA_INEXISTENTE',pessoaVigente(p)],
 ['vinculo','PESSOA_FORA_DO_SETOR',vinculoNoSetor(p,'$setor')],
 ['outra_pessoa','SUBSTITUTA_E_A_TITULAR',`${p}<>${titular}`],
 ['sem_bloqueio','BLOQUEIO_PESSOAL',`NOT ${bloqueadaNoSetor(p,'$setor')}`],
 ['permissao','PESSOA_SEM_ACESSO',`(NOT EXISTS(SELECT 1 FROM ${SERVICOS_DO_SETOR('$setor')}) OR EXISTS(SELECT 1 FROM ${SERVICOS_DO_SETOR('$setor')} AND ${temEdicao(p,caminhoDaColuna('s.menu_id'))}))`],
 ['presente','PESSOA_AFASTADA',`NOT EXISTS(SELECT 1 FROM ate_afastamentos AS a WHERE a.pessoa_id=${p} AND ${sobrepoe('a',ini,fim)})`],
 ['substituicao_livre','SUBSTITUICAO_JA_EXISTE',`NOT EXISTS(SELECT 1 FROM ate_chefias AS c WHERE c.unidade_id=$setor AND c.papel='SUBSTITUTA' AND c.id<>${proprio} AND ${sobrepoe('c',ini,fim)})`],
 ['segregacao','FUNCOES_INCOMPATIVEIS',`NOT ${incompativel(p,'$setor',a=>`${a}.id<>${proprio} AND ${sobrepoe(a,ini,fim)}`)}`],
];
// Cada titular indica quem a substitui (CAR-R04), não quem substituirá outra
// chefia do mesmo setor, como a que já está programada para depois.
// Só para o evento de sucesso. A guarda já exigiu mestre quando a
// nomeação é de outra pessoa. Na renovação da própria chefia continua
// valendo o papel de titular em exercício. O histórico lê o mesmo evento.
const papelDaIndicacao=chefia=>`(CASE WHEN (SELECT pessoa_id FROM ate_chefias WHERE id=${chefia})<>${PESSOA_DA_CONTA} THEN 'MESTRE' ELSE ${papelQueIndica(INSTANTE)} END)`;
const daPropriaChefia=titular=>['chefia_propria','CHEFIA_DE_OUTRA_PESSOA',`(${mestreDaConta} OR ${titular}=${PESSOA_DA_CONTA})`];
// O afastamento da titular que depende desta substituição continua coberto, em
// qualquer setor em que tenha sido registrado: conta a parte dele, de agora em
// diante, que cai no período desta substituição.
const cobreAfastamento=(ini,fim)=>`NOT EXISTS(SELECT 1 FROM ate_chefias AS sa JOIN ate_chefias AS ta ON ta.id=sa.titular_chefia_id JOIN ate_afastamentos AS a ON a.pessoa_id=ta.pessoa_id WHERE sa.id=$entidade AND ${aindaVale('a',INSTANTE)} AND ${sobrepoe('a',maior('sa.inicio_em',INSTANTE),'sa.fim_em')}${ini?` AND NOT (${ini}<=${maior('a.inicio_em','sa.inicio_em',INSTANTE)} AND ${fim}>=min(a.fim_em,sa.fim_em))`:''})`;
// Uma substituição que nasce dentro de outra gravação: a do afastamento ou a
// que toma o lugar de outra.
const incluirSubstituicao=(id,pessoa,titular,ini,fim)=>[
 `INSERT INTO ate_chefias(id,unidade_id,papel,pessoa_id,titular_chefia_id,inicio_em,fim_em,concedida_em,concedida_por_pessoa_id) SELECT ${id},$setor,'SUBSTITUTA',${pessoa},${titular},${ini},${fim},${INSTANTE},${ATOR} WHERE ${MARCA}`,
 ...['pessoa_id','titular_chefia_id','inicio_em','fim_em'].map(campo=>alteracao({tabela:'ate_chefias',registro:id,campo,operacao:'INCLUSAO',novo:campo,de:'ate_chefias',condicao:`id=${id}`})),
 historico({registro:'SUBSTITUICAO',id:'c.id',acao:'INCLUIU',setor:'c.unidade_id',pessoa:'c.pessoa_id',novo:chefiaJson('c'),desde:'c.inicio_em',de:'ate_chefias AS c',condicao:`c.id=${id}`}),
];
const encerrarSubstituicao=()=>[
 historico({registro:'SUBSTITUICAO',acao:'ENCERROU',setor:'c.unidade_id',pessoa:'c.pessoa_id',anterior:chefiaJson('c'),novo:chefiaJson('c',{fim:FIM_AGORA('c')}),de:'ate_chefias AS c',condicao:'c.id=$entidade'}),
 ...mudar('ate_chefias',{fim_em:maior('inicio_em',INSTANTE),encerrada_em:INSTANTE,encerrada_por_pessoa_id:ATOR}),
];
// Troca da pessoa (CAR-R12): $entidade é a substituição que sai e $nova, a que
// entra. Numa gravação só, a que sai termina agora (ou nem começa), a nova
// assume daqui para a frente e os afastamentos em aberto passam para ela, com
// as mesmas datas e a mesma autoria. O que já passou não muda. A tela manda os
// afastamentos que mostrou: se algum mudou desde então, nada é gravado.
const AFASTAMENTO_LIGADO=`a.substituicao_id=$entidade AND ${aindaVale('a',INSTANTE)}`;
const ligadosVistos=['afastamentos_vistos','VERSAO_SUPERADA',`((SELECT count(*) FROM ate_afastamentos AS a WHERE ${AFASTAMENTO_LIGADO})=json_array_length($afastamentos) AND NOT EXISTS(SELECT 1 FROM json_each($afastamentos) AS j WHERE NOT EXISTS(SELECT 1 FROM ate_afastamentos AS a WHERE a.id=json_extract(j.value,'$.id') AND a.versao=json_extract(j.value,'$.versao') AND ${AFASTAMENTO_LIGADO})))`];
const passarAfastamentos=desde=>[
 historico({registro:'AFASTAMENTO',id:'a.id',acao:'ALTEROU',setor:'a.unidade_id',pessoa:'a.pessoa_id',anterior:afastamentoJson('a'),novo:afastamentoJson('a',{substituicao:'$nova'}),desde,de:'ate_afastamentos AS a',condicao:AFASTAMENTO_LIGADO}),
 alteracao({tabela:'ate_afastamentos',registro:'a.id',campo:'substituicao_id',anterior:'a.substituicao_id',novo:'$nova',de:'ate_afastamentos AS a',condicao:AFASTAMENTO_LIGADO}),
 `UPDATE ate_afastamentos AS a SET substituicao_id=$nova,versao=versao+1 WHERE ${AFASTAMENTO_LIGADO} AND ${MARCA}`,
];
const afastamentosVistos=l=>Array.isArray(l)&&l.length<=100&&l.every(a=>a&&typeof a==='object'&&Object.keys(a).every(k=>['id','versao'].includes(k))&&ehUuid(a.id)&&ehVersao(a.versao)&&a.versao>0)&&new Set(l.map(a=>a.id)).size===l.length;
registrar('ATE.CHEFIA.SUBSTITUIR',{entidade:'ate_chefias',uuids:['id','nova_id','unidade_id','titular_chefia_id','pessoa_id'],entidadeId:d=>d.id,autoridade:'TITULAR',
 validar(d){
  const f=forma(d,{INDICAR:['unidade_id','titular_chefia_id','pessoa_id','inicio','fim'],ALTERAR:['unidade_id','inicio','fim'],TROCAR:['unidade_id','nova_id','pessoa_id','inicio','fim','afastamentos'],ENCERRAR:['unidade_id']},'INDICAR')??exige(ehUuid(d.unidade_id),'unidade_id');
  if(f||d.acao==='ENCERRAR')return f;
  return primeiro(d.acao==='INDICAR'?exige(ehUuid(d.titular_chefia_id),'titular_chefia_id'):null,d.acao==='ALTERAR'?null:exige(ehUuid(d.pessoa_id),'pessoa_id'),
   d.acao==='TROCAR'?exige(ehUuid(d.nova_id)&&d.nova_id!==d.id,'nova_id')??exige(afastamentosVistos(d.afastamentos),'afastamentos'):null,
   exige(instanteOuNada(d.inicio),'inicio'),exige(ehInstante(d.fim),'fim'));
 },
 montar({dados:d}){
  const params=base(d,{setor:d.unidade_id,titular:d.titular_chefia_id??null,substituta:d.pessoa_id??null});
  const nova=d.acao==='INDICAR',troca=d.acao==='TROCAR';
  const chefia=nova?'$titular':daLinha('titular_chefia_id');
  const leituras=[gravado('ate_chefias')];const detalheSucesso=detalhe(papelDaIndicacao(chefia),",'setor',$setor");
  const daSubstituicao=[versaoLida('ate_chefias'),
   ['substituicao','CARGO_INEXISTENTE',"EXISTS(SELECT 1 FROM ate_chefias WHERE id=$entidade AND papel='SUBSTITUTA' AND unidade_id=$setor)"],
   ['em_aberto','CARGO_ENCERRADO',`EXISTS(SELECT 1 FROM ate_chefias AS c WHERE c.id=$entidade AND ${aindaVale('c',INSTANTE)})`]];
  if(d.acao==='ENCERRAR')return {params,detalheSucesso,leituras,precondicao:[...daSubstituicao,daPropriaChefia(`(SELECT pessoa_id FROM ate_chefias WHERE id=${chefia})`),['afastamento_coberto','AFASTAMENTO_DEPENDE',cobreAfastamento()]],
   escritas:encerrarSubstituicao()};
  if(troca)Object.assign(params,{nova:d.nova_id,afastamentos:JSON.stringify(d.afastamentos.map(a=>({id:a.id,versao:a.versao})))});
  const p=nova||troca?'$substituta':daLinha('pessoa_id');
  const ini=nova?`coalesce($inicio,${INSTANTE})`:troca?`coalesce($inicio,${maior(daLinha('inicio_em'),INSTANTE)})`:`coalesce($inicio,${daLinha('inicio_em')})`;
  const precondicao=[
   ...(nova?[idLivre('ate_chefias')]:daSubstituicao),
   ...(troca?[['nova_livre','VERSAO_SUPERADA','NOT EXISTS(SELECT 1 FROM ate_chefias WHERE id=$nova)'],ligadosVistos,['outra_substituta','SUBSTITUTA_NAO_MUDOU',`$substituta<>${daLinha('pessoa_id')}`]]:[]),
   nova||troca?['inicio_futuro','INICIO_RETROATIVO',`${ini}>=${INSTANTE}`]:['inicio_preservado','INICIO_JA_PASSOU',`(${ini}=${daLinha('inicio_em')} OR (${daLinha('inicio_em')}>${INSTANTE} AND ${ini}>${INSTANTE}))`],
   ...(nova?[]:[['afastamento_coberto','AFASTAMENTO_DEPENDE',cobreAfastamento(ini,'$fim')]]),
   // Em curso, a troca é contínua: quem sai termina no instante em que quem
   // entra começa. Escolher um início só vale enquanto ela não começou.
   ...(troca?[['troca_continua','INICIO_JA_PASSOU',`(${daLinha('inicio_em')}>${INSTANTE} OR ${ini}=${INSTANTE})`]]:[]),
   ['titular_vigente','CHEFIA_INEXISTENTE',`EXISTS(SELECT 1 FROM ate_chefias AS c WHERE c.id=${chefia} AND c.papel='TITULAR' AND c.unidade_id=$setor AND ${aindaVale('c',INSTANTE)})`],
   daPropriaChefia(`(SELECT pessoa_id FROM ate_chefias WHERE id=${chefia})`),
   ['periodo','PERIODO_INVALIDO',`($fim>${ini} AND $fim>${INSTANTE})`],
   ['dentro_da_chefia','FORA_DO_PERIODO_DA_CHEFIA',`EXISTS(SELECT 1 FROM ate_chefias AS c WHERE c.id=${chefia} AND c.inicio_em<=${ini} AND (c.fim_em IS NULL OR $fim<=c.fim_em))`],
   ...podeSubstituir(p,`(SELECT pessoa_id FROM ate_chefias WHERE id=${chefia})`,ini,'$fim'),
  ];
  // A que sai termina antes de a nova entrar: as duas nunca se sobrepõem.
  const escritas=troca?[...encerrarSubstituicao(),...incluirSubstituicao('$nova','$substituta',chefia,ini,'$fim'),...passarAfastamentos(ini)]:nova?[
   `INSERT INTO ate_chefias(id,unidade_id,papel,pessoa_id,titular_chefia_id,inicio_em,fim_em,concedida_em,concedida_por_pessoa_id) SELECT $entidade,$setor,'SUBSTITUTA',$substituta,$titular,${ini},$fim,${INSTANTE},${ATOR} WHERE ${MARCA}`,
   ...trilhaNova('ate_chefias','$entidade',{unidade_id:'$setor',pessoa_id:'$substituta',titular_chefia_id:'$titular',inicio_em:ini,fim_em:'$fim'}),
   historico({registro:'SUBSTITUICAO',acao:'INCLUIU',setor:'$setor',pessoa:'$substituta',novo:`json_object('setor',$setor,'pessoa',$substituta,'inicio',${ini},'fim',$fim)`,desde:ini}),
  ]:[
   historico({registro:'SUBSTITUICAO',acao:'ALTEROU',setor:'c.unidade_id',pessoa:'c.pessoa_id',anterior:chefiaJson('c'),novo:chefiaJson('c',{inicio:'coalesce($inicio,c.inicio_em)',fim:'$fim'}),de:'ate_chefias AS c',condicao:'c.id=$entidade'}),
   ...mudar('ate_chefias',{inicio_em:'coalesce($inicio,inicio_em)',fim_em:'$fim'}),
  ];
  return {params,precondicao,escritas,detalheSucesso,leituras};
 }});

// ---------------------------------------------------------------------
// Setor de cada serviço (seção 12.1): só o mestre
// ---------------------------------------------------------------------
registrar('ATE.SERVICO.SETOR',{entidade:'ate_servico_setores',uuids:['id','unidade_id'],entidadeId:d=>d.id,autoridade:'MESTRE',
 validar:d=>primeiro(Object.keys(d).some(k=>!['id','servico','unidade_id','versao'].includes(k))?invalido():null,exige(ehUuid(d.id),'id'),exige(typeof d.servico==='string'&&/^[A-Z_.]{3,40}$/.test(d.servico),'servico'),exige(ehUuid(d.unidade_id),'unidade_id'),exige(ehVersao(d.versao),'versao')),
 montar({dados:d}){
  const atual='(SELECT v.unidade_id FROM ate_vw_servico_setor AS v WHERE v.servico_codigo=$servico)';
  const troca={troca:true};
  return {params:{acao:'DEFINIR',servico:d.servico,setor:d.unidade_id,versao:d.versao},detalheSucesso:detalhe("'MESTRE'",",'servico',$servico,'setor',$setor"),leituras:[gravado('ate_servico_setores')],
   precondicao:[idLivre('ate_servico_setores'),
    ['servico','SERVICO_INEXISTENTE','EXISTS(SELECT 1 FROM ate_servicos WHERE codigo=$servico AND ativo=1)'],
    ['versao','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM ate_vw_servico_setor WHERE servico_codigo=$servico AND versao=$versao)'],
    ['setor','SETOR_INEXISTENTE',setorAtivo('$setor')],
    ['mudou','SEM_MUDANCA',`${atual} IS NOT $setor`],
    ['um_lado','FUNCOES_INCOMPATIVEIS',`NOT (${setorNoLado('$setor','GRADUACAO',troca)} AND ${setorNoLado('$setor','CONTABILIDADE',troca)})`],
    ['segregacao','CHEFIA_INCOMPATIVEL',`NOT EXISTS(SELECT 1 FROM ate_chefias AS cs WHERE cs.unidade_id=$setor AND ${aindaVale('cs',INSTANTE)} AND ${incompativel('cs.pessoa_id','cs.unidade_id',a=>`${a}.id<>cs.id AND ${sobrepoe(a,'cs.inicio_em','cs.fim_em')}`,troca)})`],
   ],
   escritas:[
    historico({registro:'SERVICO_SETOR',acao:'ALTEROU',setor:'$setor',servico:'$servico',anterior:`json_object('setor',${atual})`,novo:"json_object('setor',$setor)"}),
    alteracao({tabela:'ate_servico_setores',registro:'$servico',campo:'unidade_id',anterior:atual,novo:'$setor'}),
    `UPDATE ate_servico_setores SET fim_em=${INSTANTE} WHERE servico_codigo=$servico AND fim_em IS NULL AND ${MARCA}`,
    `INSERT INTO ate_servico_setores(id,servico_codigo,unidade_id,versao,inicio_em,definido_por_pessoa_id) SELECT $entidade,$servico,$setor,$versao+1,${INSTANTE},${ATOR} WHERE ${MARCA}`,
    // Etapa 1B: os pedidos abertos que já têm registro acompanham o serviço.
    ...mudarDeSetor(),
   ]};
 }});

// ---------------------------------------------------------------------
// Autorizações pontuais (seção 2.5): só o mestre
// ---------------------------------------------------------------------
const autorizacaoJson=(a,troca={})=>`json_object('tipo',${a}.tipo,'pessoa',${a}.pessoa_id,'inicio',${troca.inicio??`${a}.inicio_em`},'fim',${troca.fim??`${a}.fim_em`})`;
registrar('ATE.AUTORIZACAO.GRAVAR',{entidade:'ate_autorizacoes',uuids:['id','pessoa_id'],entidadeId:d=>d.id,autoridade:'MESTRE',
 validar(d){
  const f=forma(d,{CONCEDER:['pessoa_id','tipo','inicio','fim'],ALTERAR:['fim'],ENCERRAR:[]},'CONCEDER');
  if(f||d.acao==='ENCERRAR')return f;
  return primeiro(d.acao==='CONCEDER'?exige(ehUuid(d.pessoa_id),'pessoa_id')??exige(d.tipo==='CONFERIR_IDENTIDADE','tipo'):null,exige(instanteOuNada(d.inicio),'inicio'),exige(instanteOuNada(d.fim),'fim'));
 },
 montar({dados:d}){
  const params=base(d,{pessoa:d.pessoa_id??null,tipo:d.tipo??null});
  const leituras=[gravado('ate_autorizacoes')];const detalheSucesso=detalhe("'MESTRE'");
  const aberta=[versaoLida('ate_autorizacoes'),['em_aberto','AUTORIZACAO_ENCERRADA',`EXISTS(SELECT 1 FROM ate_autorizacoes AS a WHERE a.id=$entidade AND ${aindaVale('a',INSTANTE)})`]];
  const outra=(p,tipo,ini)=>['sem_repeticao','AUTORIZACAO_JA_EXISTE',`NOT EXISTS(SELECT 1 FROM ate_autorizacoes AS a WHERE a.pessoa_id=${p} AND a.tipo=${tipo} AND a.id<>$entidade AND ${sobrepoe('a',ini,'$fim')})`];
  const linha=c=>`(SELECT ${c} FROM ate_autorizacoes WHERE id=$entidade)`;
  if(d.acao==='ENCERRAR')return {params,leituras,detalheSucesso,precondicao:aberta,escritas:[
   historico({registro:'AUTORIZACAO',acao:'ENCERROU',pessoa:'a.pessoa_id',anterior:autorizacaoJson('a'),novo:autorizacaoJson('a',{fim:FIM_AGORA('a')}),de:'ate_autorizacoes AS a',condicao:'a.id=$entidade'}),
   ...mudar('ate_autorizacoes',{fim_em:maior('inicio_em',INSTANTE),encerrada_em:INSTANTE,encerrada_por_pessoa_id:ATOR})]};
  if(d.acao==='ALTERAR')return {params,leituras,detalheSucesso,precondicao:[...aberta,['periodo','PERIODO_INVALIDO',`($fim IS NULL OR ($fim>${INSTANTE} AND $fim>${linha('inicio_em')}))`],outra(linha('pessoa_id'),linha('tipo'),linha('inicio_em'))],escritas:[
   historico({registro:'AUTORIZACAO',acao:'ALTEROU',pessoa:'a.pessoa_id',anterior:autorizacaoJson('a'),novo:autorizacaoJson('a',{fim:'$fim'}),de:'ate_autorizacoes AS a',condicao:'a.id=$entidade'}),
   ...mudar('ate_autorizacoes',{fim_em:'$fim'})]};
  const ini=`coalesce($inicio,${INSTANTE})`;
  return {params,leituras,detalheSucesso,precondicao:[idLivre('ate_autorizacoes'),['pessoa','PESSOA_INEXISTENTE',pessoaVigente('$pessoa')],['vinculo','PESSOA_SEM_VINCULO',vinculoNoSetor('$pessoa')],
    ['inicio_futuro','INICIO_RETROATIVO',`${ini}>=${INSTANTE}`],['periodo','PERIODO_INVALIDO',`($fim IS NULL OR $fim>${ini})`],outra('$pessoa','$tipo',ini)],
   escritas:[
    `INSERT INTO ate_autorizacoes(id,pessoa_id,tipo,inicio_em,fim_em,concedida_em,concedida_por_pessoa_id) SELECT $entidade,$pessoa,$tipo,${ini},$fim,${INSTANTE},${ATOR} WHERE ${MARCA}`,
    ...trilhaNova('ate_autorizacoes','$entidade',{pessoa_id:'$pessoa',tipo:'$tipo',inicio_em:ini,fim_em:'$fim'}),
    historico({registro:'AUTORIZACAO',acao:'INCLUIU',pessoa:'$pessoa',novo:`json_object('tipo',$tipo,'pessoa',$pessoa,'inicio',${ini},'fim',$fim)`,desde:ini}),
   ]};
 }});

// ---------------------------------------------------------------------
// Pareceristas (seção 6.4): só o cadastro, só o mestre. O parecer vai para a
// equipe, que responde ao solicitante (decisão do responsável em 28/12/2026).
// ---------------------------------------------------------------------
const pareceristaJson=(a,t={})=>`json_object('orgao',${a}.orgao_codigo,'pessoa',${a}.pessoa_id,'condicao',${a}.condicao,'titular',${a}.titular_id,'inicio',${t.inicio??`${a}.inicio_em`},'fim',${t.fim??`${a}.fim_em`},'afastada_inicio',${t.af_inicio??`${a}.afastada_inicio_em`},'afastada_fim',${t.af_fim??`${a}.afastada_fim_em`})`;
registrar('ATE.PARECERISTA.GRAVAR',{entidade:'ate_pareceristas',uuids:['id','pessoa_id','titular_id'],entidadeId:d=>d.id,autoridade:'MESTRE',
 validar(d){
  const f=forma(d,{CADASTRAR:['orgao','pessoa_id','condicao','titular_id','inicio','fim'],ALTERAR:['inicio','fim','afastada_inicio','afastada_fim'],ENCERRAR:[]},'CADASTRAR');
  if(f||d.acao==='ENCERRAR')return f;
  return primeiro(d.acao==='CADASTRAR'?exige(typeof d.orgao==='string'&&/^[A-Z_]{2,40}$/.test(d.orgao),'orgao')??exige(ehUuid(d.pessoa_id),'pessoa_id')??exige(['TITULAR','SUBSTITUTA'].includes(d.condicao),'condicao')??exige((d.condicao==='SUBSTITUTA')===ehUuid(d.titular_id),'titular_id'):null,
   exige(instanteOuNada(d.inicio),'inicio'),exige(ehInstante(d.fim),'fim'),
   exige(instanteOuNada(d.afastada_inicio)&&instanteOuNada(d.afastada_fim)&&(d.afastada_inicio==null)===(d.afastada_fim==null)&&(d.afastada_inicio==null||d.afastada_fim>d.afastada_inicio),'afastada_inicio'));
 },
 montar({dados:d}){
  const params=base(d,{orgao:d.orgao??null,pessoa:d.pessoa_id??null,condicao:d.condicao??null,titular:d.titular_id??null,af_inicio:d.afastada_inicio??null,af_fim:d.afastada_fim??null});
  const leituras=[gravado('ate_pareceristas')];const detalheSucesso=detalhe("'MESTRE'");
  const linha=c=>`(SELECT ${c} FROM ate_pareceristas WHERE id=$entidade)`;
  const aberta=[versaoLida('ate_pareceristas'),['em_aberto','PARECERISTA_ENCERRADA',`EXISTS(SELECT 1 FROM ate_pareceristas AS a WHERE a.id=$entidade AND ${aindaVale('a',INSTANTE)})`]];
  if(d.acao==='ENCERRAR')return {params,leituras,detalheSucesso,precondicao:aberta,escritas:[
   historico({registro:'PARECERISTA',acao:'ENCERROU',pessoa:'a.pessoa_id',anterior:pareceristaJson('a'),novo:pareceristaJson('a',{fim:FIM_AGORA('a')}),de:'ate_pareceristas AS a',condicao:'a.id=$entidade'}),
   ...mudar('ate_pareceristas',{fim_em:maior('inicio_em',INSTANTE),encerrada_em:INSTANTE,encerrada_por_pessoa_id:ATOR})]};
  const nova=d.acao==='CADASTRAR';
  const p=nova?'$pessoa':linha('pessoa_id');const orgao=nova?'$orgao':linha('orgao_codigo');
  const ini=nova?`coalesce($inicio,${INSTANTE})`:`coalesce($inicio,${linha('inicio_em')})`;
  const precondicao=[...(nova?[idLivre('ate_pareceristas'),['inicio_futuro','INICIO_RETROATIVO',`${ini}>=${INSTANTE}`],
    ['orgao','ORGAO_INEXISTENTE','EXISTS(SELECT 1 FROM ate_orgaos WHERE codigo=$orgao AND ativo=1)'],
    ['titular','TITULAR_INEXISTENTE',`($condicao='TITULAR' OR EXISTS(SELECT 1 FROM ate_pareceristas AS t WHERE t.id=$titular AND t.condicao='TITULAR' AND t.orgao_codigo=$orgao AND t.pessoa_id<>$pessoa AND ${aindaVale('t',INSTANTE)}))`]]:[...aberta,
    ['afastamento_da_titular','SO_TITULAR_SE_AFASTA',`($af_inicio IS NULL OR ${linha('condicao')}='TITULAR')`]]),
   ['pessoa','PESSOA_INEXISTENTE',pessoaVigente(p)],['vinculo','PESSOA_SEM_VINCULO',vinculoNoSetor(p)],
   ['periodo','PERIODO_INVALIDO',`($fim>${ini} AND $fim>${INSTANTE})`],
   ['sem_repeticao','PARECERISTA_JA_CADASTRADA',`NOT EXISTS(SELECT 1 FROM ate_pareceristas AS a WHERE a.pessoa_id=${p} AND a.orgao_codigo=${orgao} AND a.id<>$entidade AND ${sobrepoe('a',ini,'$fim')})`]];
  const escritas=nova?[
   `INSERT INTO ate_pareceristas(id,orgao_codigo,pessoa_id,condicao,titular_id,inicio_em,fim_em,cadastrada_em,cadastrada_por_pessoa_id) SELECT $entidade,$orgao,$pessoa,$condicao,$titular,${ini},$fim,${INSTANTE},${ATOR} WHERE ${MARCA}`,
   ...trilhaNova('ate_pareceristas','$entidade',{orgao_codigo:'$orgao',pessoa_id:'$pessoa',condicao:'$condicao',titular_id:'$titular',inicio_em:ini,fim_em:'$fim'}),
   historico({registro:'PARECERISTA',acao:'INCLUIU',pessoa:'a.pessoa_id',novo:pareceristaJson('a'),desde:'a.inicio_em',de:'ate_pareceristas AS a',condicao:'a.id=$entidade'}),
  ]:[
   historico({registro:'PARECERISTA',acao:'ALTEROU',pessoa:'a.pessoa_id',anterior:pareceristaJson('a'),novo:pareceristaJson('a',{inicio:'coalesce($inicio,a.inicio_em)',fim:'$fim',af_inicio:'$af_inicio',af_fim:'$af_fim'}),de:'ate_pareceristas AS a',condicao:'a.id=$entidade'}),
   ...mudar('ate_pareceristas',{inicio_em:'coalesce($inicio,inicio_em)',fim_em:'$fim',afastada_inicio_em:'$af_inicio',afastada_fim_em:'$af_fim'}),
  ];
  return {params,precondicao,escritas,detalheSucesso,leituras};
 }});

// ---------------------------------------------------------------------
// Configuração do setor em lista: tudo ou nada (CFG-R04, CFG-R05)
// ---------------------------------------------------------------------
const LIMITE_ITENS=20;
function validarLista(d,campos,chave,conferir){
 if(Object.keys(d).some(k=>!['unidade_id','itens'].includes(k)))return invalido();
 if(!ehUuid(d.unidade_id))return invalido('unidade_id');
 if(!Array.isArray(d.itens)||!d.itens.length||d.itens.length>LIMITE_ITENS)return invalido('itens');
 for(const i of d.itens){
  if(!i||typeof i!=='object'||Array.isArray(i)||Object.keys(i).some(k=>!campos.includes(k))||!ehUuid(i.id)||!ehVersao(i.versao)||typeof i[chave]!=='string'||!/^[A-Z_.]{3,40}$/.test(i[chave]))return invalido('itens');
  const e=conferir(i);if(e)return e;
 }
 if(new Set(d.itens.map(i=>i[chave])).size!==d.itens.length||new Set(d.itens.map(i=>i.id)).size!==d.itens.length)return invalido('itens');
 return null;
}
const J=c=>`json_extract(j.value,'$.${c}')`;
const ITENS='json_each($itens) AS j';
const cadaItem=cond=>`NOT EXISTS(SELECT 1 FROM ${ITENS} WHERE NOT coalesce((${cond}),0))`;
// Uma linha por versão: fecha a aberta, inclui a nova e registra o antes e o
// depois. coluna: servico_codigo ou parametro_codigo; valores: as colunas
// próprias da tabela; json(alias): o que vai para o histórico.
function configuracao({codigo,tabela,registro,chave,coluna,campos,valores,campoDaTrilha,padraoJson,jsonDe,novoJson,precondicoes,conferir}){
 const atual=`(SELECT x.versao FROM ${tabela} AS x WHERE x.unidade_id=$setor AND x.${coluna}=${J(chave)} AND x.fim_em IS NULL)`;
 // Como o setor ficou logo depois desta execução: de cada item, a maior versão
 // no histórico (que só recebe inclusões) até a última linha dela. A primeira
 // resposta e a repetição usam a mesma consulta, e o que veio depois não entra.
 const depoisDaExecucao=`SELECT json_object('unidade_id',$setor,'itens',(SELECT json_group_array(json_object('${chave}',r.chave,'versao',r.versao)) FROM (SELECT x.${coluna} AS chave,max(x.versao) AS versao FROM ate_historico AS h JOIN ${tabela} AS x ON x.id=h.registro_id WHERE h.unidade_id=$setor AND h.registro='${registro}' AND h.id<=(SELECT max(e.id) FROM ate_historico AS e WHERE e.unidade_id=$setor AND e.execucao_id=$exec) GROUP BY x.${coluna} ORDER BY x.${coluna}) AS r)) AS dados`;
 registrar(codigo,{entidade:'ins_unidades',uuids:['unidade_id'],entidadeId:d=>d.unidade_id,autoridade:'CHEFIA',
  validar:d=>validarLista(d,['id',chave,'versao',...campos],chave,conferir),
  montar:({dados:d})=>({params:{acao:'DEFINIR',setor:d.unidade_id,itens:JSON.stringify(d.itens)},detalheSucesso:detalhe(papelNoSetor(INSTANTE),",'itens',json_array_length($itens)"),
   precondicao:[['setor','SETOR_INEXISTENTE',setorAtivo('$setor')],...precondicoes,
    ['versao','VERSAO_SUPERADA',cadaItem(`coalesce(${atual},0)=${J('versao')} AND NOT EXISTS(SELECT 1 FROM ${tabela} WHERE id=${J('id')})`)]],
   escritas:[
    historico({registro,id:J('id'),acao:'ALTEROU',setor:'$setor',servico:coluna==='servico_codigo'?J(chave):'NULL',pessoa:campos.includes('pessoa_id')?J('pessoa_id'):'NULL',
     anterior:`coalesce((SELECT ${jsonDe('x')} FROM ${tabela} AS x WHERE x.unidade_id=$setor AND x.${coluna}=${J(chave)} AND x.fim_em IS NULL),${padraoJson})`,novo:novoJson,de:ITENS}),
    alteracao({tabela,registro:J('id'),campo:campoDaTrilha[0],operacao:'INCLUSAO',novo:campoDaTrilha[1],de:ITENS,condicao:`${campoDaTrilha[1]} IS NOT NULL`}),
    `UPDATE ${tabela} SET fim_em=${INSTANTE} WHERE unidade_id=$setor AND fim_em IS NULL AND ${coluna} IN (SELECT ${J(chave)} FROM ${ITENS}) AND ${MARCA}`,
    `INSERT INTO ${tabela}(id,unidade_id,${coluna},${Object.keys(valores).join(',')},versao,inicio_em,definido_por_pessoa_id) SELECT ${J('id')},$setor,${J(chave)},${Object.values(valores).join(',')},${J('versao')}+1,${INSTANTE},${ATOR} FROM ${ITENS} WHERE ${MARCA}`,
   ],
   leituras:[`${depoisDaExecucao} WHERE ${MARCA}`]}),
  resultado:async(db,_id,l,{repetida,p}={})=>repetida?JSON.parse((await primeira(db,depoisDaExecucao,p)).linha.dados):parse(db,_id,l)});
}
const servicosDoSetor=['servicos_do_setor','SERVICO_DE_OUTRO_SETOR',cadaItem(`EXISTS(SELECT 1 FROM ate_vw_servico_setor AS v WHERE v.servico_codigo=${J('servico')} AND v.unidade_id=$setor)`)];
configuracao({codigo:'ATE.DESTINO.GRAVAR',tabela:'ate_destinos',registro:'DESTINO',chave:'servico',coluna:'servico_codigo',campos:['modo','pessoa_id'],
 valores:{modo_codigo:J('modo'),pessoa_id:J('pessoa_id')},campoDaTrilha:['pessoa_id',J('pessoa_id')],
 padraoJson:"json_object('modo','CHEFIA_DISTRIBUI','pessoa',NULL)",jsonDe:a=>`json_object('modo',${a}.modo_codigo,'pessoa',${a}.pessoa_id)`,novoJson:`json_object('modo',${J('modo')},'pessoa',${J('pessoa_id')})`,
 conferir:i=>!MODOS_DE_DESTINO.includes(i.modo)||(i.modo==='PESSOA'?!ehUuid(i.pessoa_id):i.pessoa_id!=null)?invalido('itens'):null,
 precondicoes:[servicosDoSetor,
  ['pessoa_do_setor','PESSOA_FORA_DO_SETOR',cadaItem(`${J('modo')}<>'PESSOA' OR ${vinculoNoSetor(J('pessoa_id'),'$setor')}`)],
  ['pessoa_edita','PESSOA_SEM_ACESSO',cadaItem(`${J('modo')}<>'PESSOA' OR EXISTS(SELECT 1 FROM ate_servicos AS s WHERE s.codigo=${J('servico')} AND ${editaServico(J('pessoa_id'),'s.menu_id','s.codigo')})`)]]});
configuracao({codigo:'ATE.PRAZO.GRAVAR',tabela:'ate_prazos',registro:'PRAZO',chave:'servico',coluna:'servico_codigo',campos:['modo','dias'],
 valores:{modo:J('modo'),dias_uteis:J('dias')},campoDaTrilha:['modo',J('modo')],
 padraoJson:`(SELECT json_object('modo',CASE s.segue_calendario WHEN 1 THEN 'CALENDARIO' ELSE 'SETOR' END,'dias',NULL) FROM ate_servicos AS s WHERE s.codigo=${J('servico')})`,jsonDe:a=>`json_object('modo',${a}.modo,'dias',${a}.dias_uteis)`,novoJson:`json_object('modo',${J('modo')},'dias',${J('dias')})`,
 conferir:i=>!['SETOR','PROPRIO','CALENDARIO'].includes(i.modo)?invalido('itens'):i.modo==='PROPRIO'?(Number.isInteger(i.dias)&&i.dias>=1&&i.dias<=365?null:{motivo:'PRAZO_INVALIDO',campo:'dias'}):i.dias==null?null:invalido('itens'),
 precondicoes:[servicosDoSetor,['calendario','CALENDARIO_NAO_SE_APLICA',cadaItem(`${J('modo')}<>'CALENDARIO' OR EXISTS(SELECT 1 FROM ate_servicos AS s WHERE s.codigo=${J('servico')} AND s.segue_calendario=1)`)]]});
// Os prazos de cobrança, de reabertura e do lembrete só existem com os chamados
// ligados (etapa 2): antes disso, a tela é a da 1A.
const PARAMETRO_EM_USO=`(t.codigo='PRAZO_SETOR' OR ${CHAMADOS_LIGADOS})`;
configuracao({codigo:'ATE.PARAMETRO.GRAVAR',tabela:'ate_parametros',registro:'PARAMETRO',chave:'parametro',coluna:'parametro_codigo',campos:['valor'],
 valores:{valor:J('valor')},campoDaTrilha:['valor',J('valor')],
 padraoJson:`(SELECT json_object('parametro',codigo,'valor',padrao) FROM ate_parametros_tipos WHERE codigo=${J('parametro')})`,jsonDe:a=>`json_object('parametro',${a}.parametro_codigo,'valor',${a}.valor)`,novoJson:`json_object('parametro',${J('parametro')},'valor',${J('valor')})`,
 conferir:i=>Number.isInteger(i.valor)&&i.valor>=1?null:{motivo:'PRAZO_INVALIDO',campo:'valor'},
 precondicoes:[['parametro','VALOR_FORA_DO_LIMITE',cadaItem(`EXISTS(SELECT 1 FROM ate_parametros_tipos AS t WHERE t.codigo=${J('parametro')} AND ${PARAMETRO_EM_USO} AND ${J('valor')} BETWEEN t.minimo AND t.maximo)`)]]});

// ---------------------------------------------------------------------
// Afastamentos (DIS-R04, CAR-R07): chefia em exercício ou mestre
// ---------------------------------------------------------------------
// substituicao: quem fica na chefia, indicado no mesmo envio. Diz exatamente o
// que a pessoa confirmou: quem, em qual nomeação da titular, de quando (null é
// "a partir de agora") até quando. O servidor confere e nunca escolhe por ela.
const CONFIRMADO=['titular_chefia_id','inicio','fim'];
function substituicaoJunta(s,idDoAfastamento){
 if(s==null)return null;
 if(typeof s!=='object'||Array.isArray(s)||Object.keys(s).some(k=>!['id','pessoa_id',...CONFIRMADO].includes(k))||!ehUuid(s.id)||!ehUuid(s.pessoa_id)||s.id===idDoAfastamento)return invalido('substituicao');
 // Tela aberta antes desta regra: sem o período confirmado, nada a adivinhar.
 if(CONFIRMADO.some(k=>s[k]===undefined))return {motivo:'TELA_DESATUALIZADA',campo:'substituicao'};
 return exige(ehUuid(s.titular_chefia_id)&&instanteOuNada(s.inicio)&&ehInstante(s.fim)&&(s.inicio===null||s.inicio<s.fim),'substituicao');
}
// Etapa 1B (DIS-R05): a chefia pode passar a fila atual para quem cobre, na
// mesma gravação do afastamento e a partir de agora. levar_fila é a quantidade
// que a tela mostrou; se a fila mudou, nada é gravado. Acima de cem, a fila vai
// em lotes, pelo painel. Na volta, nada retorna sozinho.
const LIMITE_DA_FILA=100;
const NA_FILA=p=>filaDe(p,'$setor');
const levarFila=(p,env)=>[
 ['fila_ligada','FUNCAO_DESLIGADA',chamados1bLigada(env)?'1':'0'],FILAS_LIGADAS,
 ['fila_vista','FILA_MUDOU',`(SELECT count(*) FROM ${NA_FILA(p)})=$levar`],
 ['cobertura_atende','PESSOA_SEM_ACESSO',`NOT EXISTS(SELECT 1 FROM (SELECT DISTINCT servico_codigo FROM ${NA_FILA(p)}) AS x JOIN ate_vw_servico_setor AS v ON v.servico_codigo=x.servico_codigo JOIN ate_servicos AS sv ON sv.codigo=x.servico_codigo WHERE NOT ${recebeSql('$cobertura')})`],
];
const passarFila=p=>[
 `INSERT INTO ate_lotes(id,unidade_id,finalidade,quantidade,autor_pessoa_id,registrado_em,execucao_id) SELECT $exec,$setor,'MOVER',$levar,${ATOR},${INSTANTE},$exec WHERE ${MARCA}`,
 ...mover({de:filaDe(p,'$setor'),tipo:"'REDISTRIBUICAO'",para:'$cobertura',lote:'$exec',cargo:`CASE WHEN ${DO_BANCO} IN ('TITULAR','SUBSTITUTA') THEN ${DO_BANCO} END`,autoridade:`CASE WHEN ${DO_BANCO}='MESTRE' THEN 'MESTRE' ELSE 'CHEFIA' END`}),
];
registrar('ATE.AFASTAMENTO.GRAVAR',{entidade:'ate_afastamentos',uuids:['id','unidade_id','pessoa_id','cobertura_pessoa_id'],entidadeId:d=>d.id,
 // Criar a substituição junto é indicar substituta: quem substitui não pode.
 autoridade:d=>d.substituicao?'TITULAR':'CHEFIA',
 validar(d){
  const f=forma(d,{REGISTRAR:['unidade_id','pessoa_id','inicio','fim','cobertura_pessoa_id','substituicao','levar_fila'],ALTERAR:['unidade_id','inicio','fim','cobertura_pessoa_id','substituicao','levar_fila'],ENCERRAR:['unidade_id']},'REGISTRAR')??exige(ehUuid(d.unidade_id),'unidade_id');
  if(f||d.acao==='ENCERRAR')return f;
  return primeiro(d.acao==='REGISTRAR'?exige(ehUuid(d.pessoa_id),'pessoa_id'):null,exige(instanteOuNada(d.inicio),'inicio'),exige(ehInstante(d.fim),'fim'),
   exige(d.cobertura_pessoa_id==null||ehUuid(d.cobertura_pessoa_id),'cobertura_pessoa_id'),substituicaoJunta(d.substituicao,d.id),
   exige(d.levar_fila===undefined||(Number.isInteger(d.levar_fila)&&d.levar_fila>=1&&d.levar_fila<=LIMITE_DA_FILA&&!!d.cobertura_pessoa_id),'levar_fila'));
 },
 montar({dados:d,env}){
  const s=d.substituicao,com=!!s;
  const params=base(d,{setor:d.unidade_id,pessoa:d.pessoa_id??null,cobertura:d.cobertura_pessoa_id??null,substituicao:s?.id??null,substituta:s?.pessoa_id??null,sub_titular:s?.titular_chefia_id??null,sub_inicio:s?.inicio??null,sub_fim:s?.fim??null});
  const leituras=[gravado('ate_afastamentos')];const detalheSucesso=detalhe(com?papelDaIndicacao('$sub_titular'):papelNoSetor(INSTANTE),",'setor',$setor");
  const linha=c=>`(SELECT ${c} FROM ate_afastamentos WHERE id=$entidade)`;
  const aberto=[versaoLida('ate_afastamentos'),['afastamento','AFASTAMENTO_INEXISTENTE','EXISTS(SELECT 1 FROM ate_afastamentos WHERE id=$entidade AND unidade_id=$setor)'],['em_aberto','AFASTAMENTO_ENCERRADO',`EXISTS(SELECT 1 FROM ate_afastamentos AS a WHERE a.id=$entidade AND ${aindaVale('a',INSTANTE)})`]];
  if(d.acao==='ENCERRAR')return {params,leituras,detalheSucesso,precondicao:aberto,escritas:[
   historico({registro:'AFASTAMENTO',acao:'ENCERROU',setor:'a.unidade_id',pessoa:'a.pessoa_id',anterior:afastamentoJson('a'),novo:afastamentoJson('a',{fim:FIM_AGORA('a')}),de:'ate_afastamentos AS a',condicao:'a.id=$entidade'}),
   ...mudar('ate_afastamentos',{fim_em:maior('inicio_em',INSTANTE),encerrado_em:INSTANTE,encerrado_por_pessoa_id:ATOR})]};
  const novo=d.acao==='REGISTRAR';
  const p=novo?'$pessoa':linha('pessoa_id');
  const ini=novo?`coalesce($inicio,${INSTANTE})`:`coalesce($inicio,${linha('inicio_em')})`;
  // As chefias que a pessoa ocupa no período, e a parte delas que falta cobrir.
  const chefiaNoPeriodo=a=>`${a}.pessoa_id=${p} AND ${a}.papel='TITULAR' AND ${aindaVale(a,INSTANTE)} AND ${sobrepoe(a,ini,'$fim')}`;
  const de=a=>maior(ini,`${a}.inicio_em`,INSTANTE);const ate=a=>`min($fim,coalesce(${a}.fim_em,$fim))`;
  const cobre=(cb,a)=>`${cb}.titular_chefia_id=${a}.id AND ${cb}.papel='SUBSTITUTA' AND ${cb}.inicio_em<=${de(a)} AND ${cb}.fim_em>=${ate(a)}`;
  const cobertaPor=a=>`(SELECT cb.id FROM ate_chefias AS cb WHERE ${cobre('cb',a)} ORDER BY cb.inicio_em LIMIT 1)`;
  // Ter substituição nas datas não basta: ela precisa valer de fato no período
  // (impedimentoDoCargo). Quem ficou impedida depois não derruba o afastamento
  // que já estava gravado: dentro das datas dele, dá para reduzir ou mudar quem
  // cobre a fila. Passar dessas datas, para antes ou para depois, é como registrar.
  const noGravado=novo?'':`(${ini}>=${linha('inicio_em')} AND $fim<=${linha('fim_em')}) OR `;
  const doSetor=coluna=>`(SELECT ${coluna} FROM ate_chefias AS c WHERE c.unidade_id=$setor AND ${chefiaNoPeriodo('c')} ORDER BY c.inicio_em LIMIT 1)`;
  // A mesma pessoa pode ter mais de uma nomeação no período, até no mesmo setor
  // (a renovação). A substituição criada junto é a que a pessoa confirmou: uma
  // nomeação e um trecho dela. O que se grava é o confirmado, e só se ainda for
  // o que o afastamento pede dessa nomeação, com os dados e o relógio desta
  // gravação. "A partir de agora" e um começo que já chegou são o mesmo instante.
  // As outras nomeações são conferidas como sempre.
  const subInicio=maior(`coalesce($sub_inicio,${INSTANTE})`,INSTANTE);
  const trechoConfirmado=`EXISTS(SELECT 1 FROM ate_chefias AS c WHERE c.id=$sub_titular AND c.unidade_id=$setor AND ${chefiaNoPeriodo('c')} AND ${de('c')}=${subInicio} AND ${ate('c')}=$sub_fim)`;
  const asOutras=com?' AND c.id<>$sub_titular':'';
  const precondicao=[
   ...(novo?[idLivre('ate_afastamentos')]:[...aberto,['inicio_preservado','INICIO_JA_PASSOU',`(${ini}=${linha('inicio_em')} OR ${linha('inicio_em')}>${INSTANTE})`]]),
   ['setor','SETOR_INEXISTENTE',setorAtivo('$setor')],
   ['pessoa','PESSOA_INEXISTENTE',pessoaVigente(p)],
   ['vinculo','PESSOA_FORA_DO_SETOR',vinculoNoSetor(p,'$setor')],
   ['periodo','PERIODO_INVALIDO',`($fim>${ini} AND $fim>${INSTANTE})`],
   ['sem_repeticao','AFASTAMENTO_JA_EXISTE',`NOT EXISTS(SELECT 1 FROM ate_afastamentos AS a WHERE a.pessoa_id=${p} AND a.id<>$entidade AND ${sobrepoe('a',ini,'$fim')})`],
   ['nao_substitui','PESSOA_EM_SUBSTITUICAO',`NOT EXISTS(SELECT 1 FROM ate_chefias AS c WHERE c.pessoa_id=${p} AND c.papel='SUBSTITUTA' AND ${aindaVale('c',INSTANTE)} AND ${sobrepoe('c',ini,'$fim')})`],
   ...(com?[['substitui_chefia','SUBSTITUICAO_SEM_CHEFIA',`${doSetor('c.id')} IS NOT NULL`],['trecho_confirmado','COBERTURA_MUDOU',trechoConfirmado]]:[]),
   ['chefia_coberta','AFASTAMENTO_EXIGE_SUBSTITUICAO',`NOT EXISTS(SELECT 1 FROM ate_chefias AS c WHERE ${chefiaNoPeriodo('c')} AND ${cobertaPor('c')} IS NULL${asOutras})`],
   ['cobertura_do_setor','COBERTURA_FORA_DO_SETOR',`($cobertura IS NULL OR ($cobertura<>${p} AND ${vinculoNoSetor('$cobertura','$setor')}))`],
   ['cobertura_presente','COBERTURA_AFASTADA',`($cobertura IS NULL OR NOT EXISTS(SELECT 1 FROM ate_afastamentos AS a WHERE a.pessoa_id=$cobertura AND ${sobrepoe('a',ini,'$fim')}))`],
   ...(com?[daPropriaChefia(p),['substituicao_nova','VERSAO_SUPERADA','NOT EXISTS(SELECT 1 FROM ate_chefias WHERE id=$substituicao)'],
     ...podeSubstituir('$substituta',p,subInicio,'$sub_fim',{proprio:'$substituicao'}).map(([n,m,s])=>['sub_'+n,m,s])]:[]),
   // Por último, porque a profundidade da expressão tem limite no D1 (100).
   ['cobertura_vale','AFASTAMENTO_EXIGE_SUBSTITUICAO',`(${noGravado}NOT EXISTS(SELECT 1 FROM ate_chefias AS c JOIN ate_chefias AS cb ON ${cobre('cb','c')} WHERE ${chefiaNoPeriodo('c')}${asOutras} AND ${impedimentoDoCargo('cb',de('c'))} IS NOT NULL))`],
  ];
  if(d.levar_fila){params.levar=d.levar_fila;precondicao.push(...levarFila(p,env));}
  const ligada=com?'$substituicao':doSetor(cobertaPor('c'));
  const escritas=[
   ...(com?incluirSubstituicao('$substituicao','$substituta','$sub_titular',subInicio,'$sub_fim'):[]),
   ...(novo?[
    `INSERT INTO ate_afastamentos(id,unidade_id,pessoa_id,cobertura_pessoa_id,substituicao_id,inicio_em,fim_em,registrado_em,registrado_por_pessoa_id) SELECT $entidade,$setor,$pessoa,$cobertura,${ligada},${ini},$fim,${INSTANTE},${ATOR} WHERE ${MARCA}`,
    ...trilhaNova('ate_afastamentos','$entidade',{pessoa_id:'$pessoa',cobertura_pessoa_id:'$cobertura',inicio_em:ini,fim_em:'$fim'}),
    historico({registro:'AFASTAMENTO',acao:'INCLUIU',setor:'$setor',pessoa:'$pessoa',novo:afastamentoJson('a'),desde:ini,de:'ate_afastamentos AS a',condicao:'a.id=$entidade'}),
   ]:[
    historico({registro:'AFASTAMENTO',acao:'ALTEROU',setor:'$setor',pessoa:'a.pessoa_id',anterior:afastamentoJson('a'),novo:afastamentoJson('a',{inicio:'coalesce($inicio,a.inicio_em)',fim:'$fim',cobertura:'$cobertura',substituicao:ligada}),de:'ate_afastamentos AS a',condicao:'a.id=$entidade'}),
    ...mudar('ate_afastamentos',{substituicao_id:ligada,inicio_em:'coalesce($inicio,inicio_em)',fim_em:'$fim',cobertura_pessoa_id:'$cobertura'}),
   ]),
   ...(d.levar_fila?passarFila(p):[]),
  ];
  return {params,precondicao,escritas,detalheSucesso,leituras};
 }});

// ---------------------------------------------------------------------
// Leituras
// ---------------------------------------------------------------------
const situacao=(a,t)=>`CASE WHEN ${emVigor(a,t)} THEN 'EM_EXERCICIO' WHEN ${a}.inicio_em>${t} AND ${aindaVale(a,t)} THEN 'PROGRAMADA' ELSE 'ENCERRADA' END`;
// impedimento: por que o cargo não vale agora (ou no começo dele, se ainda não
// começou), sem dizer qual serviço nem qual regra. incompativel e no_setor
// continuam como eram: olham o período inteiro.
const impedimentoNaTela=a=>`CASE WHEN ${aindaVale(a,INSTANTE)} THEN ${impedimentoDoCargo(a,maior(`${a}.inicio_em`,INSTANTE))} END`;
const chefiaLinha=a=>`json_object('id',${a}.id,'versao',${a}.versao,'unidade_id',${a}.unidade_id,'papel',${a}.papel,'pessoa_id',${a}.pessoa_id,'pessoa',${nomeDe(`${a}.pessoa_id`)},'titular_chefia_id',${a}.titular_chefia_id,'nome',${a}.nome_exibido,'inicio',${a}.inicio_em,'fim',${a}.fim_em,'situacao',${situacao(a,INSTANTE)},'concedida_em',${a}.concedida_em,'concedida_por',${nomeDe(`${a}.concedida_por_pessoa_id`)},'no_setor',${vinculoNoSetor(`${a}.pessoa_id`,`${a}.unidade_id`)},'incompativel',${incompativel(`${a}.pessoa_id`,`${a}.unidade_id`,x=>`${x}.id<>${a}.id AND ${aindaVale(x,INSTANTE)} AND ${sobrepoe(x,`${a}.inicio_em`,`${a}.fim_em`)}`)},'impedimento',${impedimentoNaTela(a)})`;
const historicoLinha="json_object('id',h.id,'quando',h.registrado_em,'autor',"+nomeDe('h.autor_pessoa_id')+",'papel',h.papel,'registro',h.registro,'acao',h.acao,'setor',"+siglaDe('h.unidade_id')+",'servico',h.servico_codigo,'pessoa',"+nomeDe('h.pessoa_id')+",'anterior',json(h.anterior_json),'novo',json(h.novo_json),'pessoa_anterior',"+nomeDe("json_extract(h.anterior_json,'$.pessoa')")+",'pessoa_nova',"+nomeDe("json_extract(h.novo_json,'$.pessoa')")+",'cobertura',"+nomeDe("json_extract(h.novo_json,'$.cobertura')")+",'setor_anterior',"+siglaDe("json_extract(h.anterior_json,'$.setor')")+",'vale_desde',h.vale_desde)";

registrar('ATE.CARGOS.CONSULTAR',{natureza:'LEITURA',entidade:'ate_chefias',entidadeId:()=>null,autoridade:'MESTRE',validar:semDados,
 montar:()=>({params:{},escritas:[],leituras:[
  `SELECT json_object('agora',${INSTANTE},'setores',${lista(`json_object('id',u.id,'sigla',u.sigla,'nome',u.nome,'servicos',(SELECT count(*) FROM ate_vw_servico_setor AS v WHERE v.unidade_id=u.id),'precisa_chefia',EXISTS(SELECT 1 FROM ate_vw_servico_setor AS v LEFT JOIN ate_destinos AS dd ON dd.unidade_id=u.id AND dd.servico_codigo=v.servico_codigo AND dd.fim_em IS NULL WHERE v.unidade_id=u.id AND coalesce(dd.modo_codigo,'CHEFIA_DISTRIBUI')<>'EQUIPE_DO_SETOR'),'com_chefia',EXISTS(SELECT 1 FROM ate_chefias AS c WHERE c.unidade_id=u.id AND c.papel='TITULAR' AND ${emVigor('c',INSTANTE)} AND ${impedimentoDoCargo('c',INSTANTE,'TITULAR')} IS NULL))`,"FROM ins_unidades AS u WHERE u.encerrada_em IS NULL AND u.ambito='IPUSP' ORDER BY u.sigla")}) AS dados WHERE ${MARCA}`,
  `SELECT json_object('chefias',${lista(chefiaLinha('c'),'FROM ate_chefias AS c ORDER BY c.inicio_em DESC,c.id LIMIT 200')}) AS dados WHERE ${MARCA}`,
  `SELECT json_object('servicos',${lista("json_object('codigo',s.codigo,'nome',s.nome,'unidade_id',v.unidade_id,'versao',v.versao,'inicio',v.inicio_em,'inicial',v.inicial)",'FROM ate_servicos AS s JOIN ate_vw_servico_setor AS v ON v.servico_codigo=s.codigo ORDER BY s.ordem')}) AS dados WHERE ${MARCA}`,
  `SELECT json_object('orgaos',${lista("json_object('codigo',o.codigo,'nome',o.nome)",'FROM ate_orgaos AS o WHERE o.ativo=1 ORDER BY o.nome')},'pareceristas',${lista(`json_object('id',a.id,'versao',a.versao,'orgao',a.orgao_codigo,'pessoa_id',a.pessoa_id,'pessoa',${nomeDe('a.pessoa_id')},'condicao',a.condicao,'titular_id',a.titular_id,'titular',(SELECT ${nomeDe('t.pessoa_id')} FROM ate_pareceristas AS t WHERE t.id=a.titular_id),'afastada_inicio',a.afastada_inicio_em,'afastada_fim',a.afastada_fim_em,'inicio',a.inicio_em,'fim',a.fim_em,'situacao',${situacao('a',INSTANTE)})`,'FROM ate_pareceristas AS a ORDER BY a.inicio_em DESC,a.id LIMIT 200')}) AS dados WHERE ${MARCA}`,
  `SELECT json_object('autorizacoes',${lista(`json_object('id',a.id,'versao',a.versao,'tipo',a.tipo,'pessoa_id',a.pessoa_id,'pessoa',${nomeDe('a.pessoa_id')},'inicio',a.inicio_em,'fim',a.fim_em,'situacao',${situacao('a',INSTANTE)},'concedida_em',a.concedida_em,'concedida_por',${nomeDe('a.concedida_por_pessoa_id')})`,'FROM ate_autorizacoes AS a ORDER BY a.inicio_em DESC,a.id LIMIT 200')}) AS dados WHERE ${MARCA}`,
  `SELECT json_object('pessoas',${lista("json_object('id',p.id,'nome',p.nome,'setores',(SELECT json_group_array(DISTINCT vp.unidade_id) FROM pes_vinculos AS vp WHERE vp.pessoa_id=p.id AND vp.tipo_codigo IN ('SERVIDOR','DOCENTE') AND vp.encerrado_em IS NULL AND vp.unidade_id IS NOT NULL))",`FROM pes_pessoas AS p WHERE ${vinculoNoSetor('p.id')} ORDER BY p.nome_normalizado,p.id LIMIT 1000`)}) AS dados WHERE ${MARCA}`,
  `SELECT json_object('historico',${lista(historicoLinha,'FROM ate_historico AS h ORDER BY h.id DESC LIMIT 100')}) AS dados WHERE ${MARCA}`,
 ]}),resultado:juntar});

// Os cargos da própria conta e, para o mestre, os setores que ele pode abrir.
// Encerrada há até 30 dias ainda aparece, para a tela explicar o fim.
registrar('ATE.CARGOS.MEUS',{natureza:'LEITURA',entidade:'ate_chefias',entidadeId:()=>null,autoridade:'EQUIPE',validar:semDados,
 montar:()=>({params:{},escritas:[],leituras:[
  `SELECT json_object('agora',${INSTANTE},'mestre',${mestreDaConta},'cargos',${lista(`json_object('id',c.id,'unidade_id',c.unidade_id,'sigla',${siglaDe('c.unidade_id')},'setor',(SELECT nome FROM ins_unidades WHERE id=c.unidade_id),'papel',c.papel,'nome',(SELECT coalesce(c.nome_exibido,t.nome_exibido) FROM (SELECT 1) LEFT JOIN ate_chefias AS t ON t.id=c.titular_chefia_id),'inicio',c.inicio_em,'fim',c.fim_em,'situacao',${situacao('c',INSTANTE)},'exerce',(${emVigor('c',INSTANTE)} AND ${impedimentoDoCargo('c',INSTANTE)} IS NULL),'impedimento',${impedimentoNaTela('c')})`,`FROM ate_chefias AS c WHERE c.pessoa_id=${PESSOA_DA_CONTA} AND (c.fim_em IS NULL OR c.fim_em>strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'-30 days')) ORDER BY c.inicio_em DESC,c.id LIMIT 20`)},'setores',CASE WHEN ${mestreDaConta} THEN ${lista("json_object('id',u.id,'sigla',u.sigla,'nome',u.nome)","FROM ins_unidades AS u WHERE u.encerrada_em IS NULL AND (EXISTS(SELECT 1 FROM ate_vw_servico_setor AS v WHERE v.unidade_id=u.id) OR EXISTS(SELECT 1 FROM ate_chefias AS c WHERE c.unidade_id=u.id)) ORDER BY u.sigla")} ELSE json('[]') END) AS dados WHERE ${MARCA}`,
 ]})});

registrar('ATE.CONFIG.CONSULTAR',{natureza:'LEITURA',entidade:'ins_unidades',uuids:['unidade_id'],entidadeId:d=>d.unidade_id,autoridade:'CHEFIA',
 validar:d=>Object.keys(d).some(k=>k!=='unidade_id')||!ehUuid(d.unidade_id)?invalido('unidade_id'):null,
 montar:({dados:d})=>({params:{setor:d.unidade_id},escritas:[],precondicao:[['setor','SETOR_INEXISTENTE',setorAtivo('$setor')]],leituras:[
  `SELECT json_object('agora',${INSTANTE},'papel',${papelNoSetor(INSTANTE)},'setor',(SELECT json_object('id',id,'sigla',sigla,'nome',nome) FROM ins_unidades WHERE id=$setor),'chefias',${lista(chefiaLinha('c'),`FROM ate_chefias AS c WHERE c.unidade_id=$setor AND ${aindaVale('c',INSTANTE)} ORDER BY c.papel DESC,c.inicio_em,c.id`)}) AS dados WHERE ${MARCA}`,
  `SELECT json_object('servicos',${lista(`json_object('codigo',s.codigo,'nome',s.nome,'menu',s.menu_id,'segue_calendario',s.segue_calendario,'destino',(SELECT json_object('modo',dd.modo_codigo,'pessoa_id',dd.pessoa_id,'pessoa',${nomeDe('dd.pessoa_id')},'versao',dd.versao,'inicio',dd.inicio_em) FROM ate_destinos AS dd WHERE dd.unidade_id=$setor AND dd.servico_codigo=s.codigo AND dd.fim_em IS NULL),'prazo',(SELECT json_object('modo',pz.modo,'dias',pz.dias_uteis,'versao',pz.versao,'inicio',pz.inicio_em) FROM ate_prazos AS pz WHERE pz.unidade_id=$setor AND pz.servico_codigo=s.codigo AND pz.fim_em IS NULL),'fatos',${fatosDoDestinoSql({t:INSTANTE})})`,`FROM ${SERVICOS_DO_SETOR('$setor')} ORDER BY s.ordem`)}) AS dados WHERE ${MARCA}`,
  `SELECT json_object('parametros',${lista("json_object('codigo',t.codigo,'nome',t.nome,'medida',t.unidade_medida,'padrao',t.padrao,'minimo',t.minimo,'maximo',t.maximo,'valor',coalesce(pr.valor,t.padrao),'versao',coalesce(pr.versao,0),'inicio',pr.inicio_em)",'FROM ate_parametros_tipos AS t LEFT JOIN ate_parametros AS pr ON pr.parametro_codigo=t.codigo AND pr.unidade_id=$setor AND pr.fim_em IS NULL WHERE '+PARAMETRO_EM_USO+' ORDER BY t.codigo')},'afastamentos',${lista(`json_object('id',a.id,'versao',a.versao,'pessoa_id',a.pessoa_id,'pessoa',${nomeDe('a.pessoa_id')},'cobertura_pessoa_id',a.cobertura_pessoa_id,'cobertura',${nomeDe('a.cobertura_pessoa_id')},'substituicao_id',a.substituicao_id,'inicio',a.inicio_em,'fim',a.fim_em,'situacao',${situacao('a',INSTANTE)})`,`FROM ate_afastamentos AS a WHERE a.unidade_id=$setor AND ${aindaVale('a',INSTANTE)} ORDER BY a.inicio_em,a.id`)}) AS dados WHERE ${MARCA}`,
  `SELECT json_object('pessoas',${lista(`json_object('id',p.id,'nome',p.nome,'edita',(SELECT json_group_array(s.codigo) FROM ${SERVICOS_DO_SETOR('$setor')} AND ${editaServico('p.id','s.menu_id','s.codigo')}),'bloqueio',${bloqueadaNoSetor('p.id','$setor')},'afastada_ate',(SELECT af.fim_em FROM ate_afastamentos AS af WHERE af.pessoa_id=p.id AND ${emVigor('af',INSTANTE)} LIMIT 1))`,`FROM pes_pessoas AS p WHERE ${vinculoNoSetor('p.id','$setor')} ORDER BY p.nome_normalizado,p.id LIMIT 300`)}) AS dados WHERE ${MARCA}`,
  `SELECT json_object('historico',${lista(historicoLinha,'FROM ate_historico AS h WHERE h.unidade_id=$setor ORDER BY h.id DESC LIMIT 100')}) AS dados WHERE ${MARCA}`,
 ]}),
 resultado(db,id,l){
  const r=juntar(db,id,l);if(!r)return null;
  const nomes=new Map(r.pessoas.map(p=>[p.id,p.nome]));
  r.servicos=r.servicos.map(({fatos,...s})=>{const x=destinoPrevisto(fatos);return {...s,destino:s.destino??{modo:'CHEFIA_DISTRIBUI',pessoa_id:null,pessoa:null,versao:0,inicio:null},prazo:s.prazo??{modo:s.segue_calendario?'CALENDARIO':'SETOR',dias:null,versao:0,inicio:null},previsto:{...x,nome:x.responsavel?nomes.get(x.responsavel)??null:null}};});
  return r;
 }});

// ---------------------------------------------------------------------
// Observação do alcance (contagem; sem pedido, pessoa ou texto)
// ---------------------------------------------------------------------
// Soma uma observação. Roda depois da resposta da operação observada, fora do
// batch dela; quem chama (servico.mjs) trata a falha sem mudar a resposta.
export async function somarObservacao(db,{operacao,servico,decisao,motivo,papel,resposta,instante,execucao}){
 await preparar(db,`INSERT INTO ate_observacoes(dia,operacao_codigo,servico_codigo,decisao,motivo,papel,resposta_atual,quantidade,primeira_em,ultima_em,ultima_execucao_id) VALUES(strftime('%Y-%m-%d',$instante,'-3 hours'),$operacao,$servico,$decisao,$motivo,$papel,$resposta,1,$instante,$instante,$execucao)
  ON CONFLICT(dia,operacao_codigo,servico_codigo,decisao,motivo,papel,resposta_atual) DO UPDATE SET quantidade=quantidade+1,ultima_em=max(ultima_em,excluded.ultima_em),ultima_execucao_id=excluded.ultima_execucao_id`,{operacao,servico,decisao,motivo,papel,resposta,instante,execucao}).run();
}
// Leitura: os totais somam o período inteiro, no banco, e as linhas vêm em
// páginas. Primeiro o que muda para alguém, depois o que continuaria igual, e
// dentro de cada decisão pela identidade da linha, que não muda: a contagem que
// sobe durante a leitura não faz linha sumir nem se repetir. depois é o ponto
// em que a página anterior parou, com o último dia da janela dela, para a
// leitura que atravessa a meia-noite continuar no mesmo período.
const PAGINA_OBS=100;
const ORDEM_OBS=['RECUSARIA','SEM_DADOS','FILTRARIA','JA_NEGADO','PERMITIRIA'];
const CHAVE_OBS={operacao:['operacao_codigo',/^[A-Z0-9_.]{3,80}$/],servico:['servico_codigo',/^[A-Z_.-]{1,40}$/],motivo:['motivo',/^[A-Z0-9_]{3,60}$/],papel:['papel',/^[A-Z_]{3,20}$/],resposta:['resposta_atual',/^[A-Z_]{3,20}$/]};
const COLUNAS_OBS=Object.values(CHAVE_OBS).map(([c])=>'o.'+c).join(',');
const POSICAO_OBS=`CASE o.decisao ${ORDEM_OBS.map((d,i)=>`WHEN '${d}' THEN ${i}`).join(' ')} END`;
function continuacaoValida(c){
 if(c==null)return true;
 if(typeof c!=='object'||Array.isArray(c)||Object.keys(c).sort().join()!==['ate','decisao',...Object.keys(CHAVE_OBS)].sort().join())return false;
 return ehInstante(`${c.ate}T00:00:00.000Z`)&&ORDEM_OBS.includes(c.decisao)&&Object.entries(CHAVE_OBS).every(([k,[,forma]])=>typeof c[k]==='string'&&forma.test(c[k]));
}
const HOJE_OBS=`strftime('%Y-%m-%d',${INSTANTE},'-3 hours')`;
const JANELA_OBS=`(SELECT w.ate AS ate,strftime('%Y-%m-%d',w.ate,$recuo) AS desde FROM (SELECT coalesce(min($ate,${HOJE_OBS}),${HOJE_OBS}) AS ate) AS w) AS j`;
const DA_JANELA='FROM ate_observacoes AS o WHERE o.dia BETWEEN j.desde AND j.ate';
registrar('ATE.OBSERVACAO.CONSULTAR',{natureza:'LEITURA',entidade:'ate_observacoes',entidadeId:()=>null,autoridade:'MESTRE',
 validar:d=>primeiro(exige(Object.keys(d).every(k=>['dias','depois'].includes(k))&&[1,7,30].includes(d.dias),'dias'),exige(continuacaoValida(d.depois),'depois')),
 montar:({dados:{dias,depois:c}})=>({params:{recuo:`-${dias-1} days`,ate:c?.ate??null,posicao:c?ORDEM_OBS.indexOf(c.decisao):null,...Object.fromEntries(Object.keys(CHAVE_OBS).map(k=>['depois_'+k,c?.[k]??null]))},escritas:[],leituras:[
  `SELECT json_object('desde',j.desde,'ate',j.ate,'resumo',${lista("json_object('decisao',g.decisao,'vezes',sum(g.vezes),'grupos',count(*))",`FROM (SELECT o.decisao AS decisao,sum(o.quantidade) AS vezes ${DA_JANELA} GROUP BY o.decisao,${COLUNAS_OBS}) AS g GROUP BY g.decisao`)}) AS dados FROM ${JANELA_OBS} WHERE ${MARCA}`,
  `SELECT json_object('linhas',${lista("json_object('operacao',o.operacao_codigo,'servico',o.servico_codigo,'decisao',o.decisao,'motivo',o.motivo,'papel',o.papel,'resposta',o.resposta_atual,'quantidade',sum(o.quantidade),'ultima_em',max(o.ultima_em),'execucao',o.ultima_execucao_id)",`${DA_JANELA} AND ($posicao IS NULL OR (${POSICAO_OBS},${COLUNAS_OBS})>($posicao,${Object.keys(CHAVE_OBS).map(k=>'$depois_'+k).join(',')})) GROUP BY o.decisao,${COLUNAS_OBS} ORDER BY ${POSICAO_OBS},${COLUNAS_OBS} LIMIT ${PAGINA_OBS+1}`)}) AS dados FROM ${JANELA_OBS} WHERE ${MARCA}`,
 ]}),
 // Uma linha a mais que a página diz se há continuação.
 resultado(db,id,l){
  const r=juntar(db,id,l);if(!r)return null;
  const de=(k,campo)=>r.resumo.find(x=>x.decisao===k)?.[campo]??0,porDecisao=campo=>Object.fromEntries(ORDEM_OBS.map(k=>[k,de(k,campo)]));
  const linhas=r.linhas.slice(0,PAGINA_OBS),ultima=linhas.at(-1);
  return {desde:r.desde,ate:r.ate,totais:porDecisao('vezes'),grupos:porDecisao('grupos'),ocorrencias:r.resumo.reduce((n,x)=>n+x.vezes,0),linhas,
   proxima:r.linhas.length>PAGINA_OBS?{ate:r.ate,decisao:ultima.decisao,...Object.fromEntries(Object.keys(CHAVE_OBS).map(k=>[k,ultima[k]]))}:null};
 }});

// ---------------------------------------------------------------------
// Reações
// ---------------------------------------------------------------------
// ACE.PORTAL.CONFIGURAR (CAR-R11): o menu exclusivo de um lado não vai para
// quem ocupa, ou vai ocupar, cargo do outro. Só com a chave ligada.
// $regras são as regras propostas para $pessoa ou $unidade.
const CARGO_AFETADO=`(cs.pessoa_id=$pessoa OR cs.unidade_id=$unidade OR ${vinculoNoSetor('cs.pessoa_id','$unidade')})`;
// Incorporação (dois cadastros da mesma pessoa): $entidade sai, $fica fica.
// O que ainda vale passa para quem fica; o passado não muda. Vale mesmo com a
// chave desligada, para os registros guardados não apontarem para o cadastro
// que saiu.
const VALE=(a)=>`(${a}.fim_em IS NULL OR ${a}.fim_em>${INSTANTE})`;
const PAR=(a,b)=>`((${a}=$entidade AND ${b}=$fica) OR (${a}=$fica AND ${b}=$entidade))`;
export const reacoes=[
 // O calendário mudou (PRZ-R04): os prazos abertos são recalculados na mesma
 // gravação, com o antes e o depois de cada um.
 {fato:'ins.CALENDARIO_ALTERADO',conflitos:[],instrucoes:()=>recalcularPrazos(DIAS_ALTERADOS)},
 {fato:'ace.PORTAL_CONFIGURANDO',ligada:chamados1aLigada,instrucoes:()=>[],conflitos:[
  ['cargo_do_outro_lado','CARGO_DO_OUTRO_LADO',`NOT EXISTS(SELECT 1 FROM ate_chefias AS cs WHERE ${CARGO_AFETADO} AND ${aindaVale('cs',INSTANTE)} AND ${incompativel('cs.pessoa_id','cs.unidade_id',a=>`${a}.id<>cs.id AND ${aindaVale(a,INSTANTE)} AND ${sobrepoe(a,'cs.inicio_em','cs.fim_em')}`,{proposta:true})})`]]},
 {fato:'pes.PESSOA_INCORPORADA',conflitos:[
  ['cargos_sem_colisao','CARGO_DUPLICADO',`(NOT EXISTS(SELECT 1 FROM ate_chefias AS s JOIN ate_chefias AS t ON t.id=s.titular_chefia_id WHERE ${VALE('s')} AND ${PAR('s.pessoa_id','t.pessoa_id')})
   AND NOT EXISTS(SELECT 1 FROM ate_afastamentos AS a WHERE ${VALE('a')} AND a.cobertura_pessoa_id IS NOT NULL AND ${PAR('a.pessoa_id','a.cobertura_pessoa_id')})
   AND NOT EXISTS(SELECT 1 FROM ate_afastamentos AS a JOIN ate_afastamentos AS b ON b.pessoa_id=$fica WHERE a.pessoa_id=$entidade AND ${VALE('a')} AND ${VALE('b')} AND ${sobrepoe('b','a.inicio_em','a.fim_em')})
   AND NOT EXISTS(SELECT 1 FROM ate_autorizacoes AS a JOIN ate_autorizacoes AS b ON b.pessoa_id=$fica AND b.tipo=a.tipo WHERE a.pessoa_id=$entidade AND ${VALE('a')} AND ${VALE('b')} AND ${sobrepoe('b','a.inicio_em','a.fim_em')})
   AND NOT EXISTS(SELECT 1 FROM ate_pareceristas AS a JOIN ate_pareceristas AS b ON b.pessoa_id=$fica AND b.orgao_codigo=a.orgao_codigo WHERE a.pessoa_id=$entidade AND ${VALE('a')} AND ${VALE('b')} AND ${sobrepoe('b','a.inicio_em','a.fim_em')}))`],
  ['funcoes_compativeis','FUNCOES_INCOMPATIVEIS',`NOT EXISTS(SELECT 1 FROM ate_chefias AS cs WHERE cs.pessoa_id IN ($entidade,$fica) AND ${VALE('cs')} AND (${incompativel('$fica','cs.unidade_id',a=>`${a}.id<>cs.id AND ${sobrepoe(a,'cs.inicio_em','cs.fim_em')}`)} OR ${incompativel('$entidade','cs.unidade_id',a=>`${a}.id<>cs.id AND ${sobrepoe(a,'cs.inicio_em','cs.fim_em')}`)}))`]],
  instrucoes:()=>[
   historico({registro:'CHEFIA',id:'c.id',acao:'INCORPOROU',setor:'c.unidade_id',pessoa:'$fica',anterior:chefiaJson('c'),novo:"json_set("+chefiaJson('c')+",'$.pessoa',$fica)",de:'ate_chefias AS c',condicao:`c.pessoa_id=$entidade AND ${VALE('c')}`}).replace(DO_BANCO,"'MESTRE'"),
   ...[['ate_chefias','pessoa_id'],['ate_autorizacoes','pessoa_id'],['ate_pareceristas','pessoa_id'],['ate_afastamentos','pessoa_id'],['ate_afastamentos','cobertura_pessoa_id'],['ate_destinos','pessoa_id']].flatMap(([t,c])=>[
    alteracao({tabela:t,registro:'x.id',campo:c,anterior:'$entidade',novo:'$fica',de:`${t} AS x`,condicao:`x.${c}=$entidade AND ${VALE('x')}`}),
    `UPDATE ${t} AS x SET ${c}=$fica WHERE x.${c}=$entidade AND ${VALE('x')} AND ${MARCA}`,
   ]),
   // Etapa 1B: os pedidos e as consultas liberadas seguem para quem fica, com a
   // movimentação registrada. Quem une cadastros é o mestre.
   alteracao({tabela:'ate_consultas',registro:'x.id',campo:'pessoa_id',anterior:'$entidade',novo:'$fica',de:'ate_consultas AS x',condicao:`x.pessoa_id=$entidade AND x.fim_em>${INSTANTE}`}),
   `UPDATE ate_consultas SET pessoa_id=$fica,versao=versao+1 WHERE pessoa_id=$entidade AND fim_em>${INSTANTE} AND ${MARCA}`,
   ...moverSemAviso({de:'(SELECT origem,origem_id,servico_codigo FROM ate_itens WHERE responsavel_pessoa_id=$entidade)',tipo:"'INCORPORACAO'",para:'$fica',setor:'i.unidade_id',cargo:'NULL',autoridade:"'MESTRE'"}),
  ]},
];
