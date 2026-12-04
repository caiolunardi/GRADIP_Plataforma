// Contrato do pedido de colação, compartilhado para mensagens da página e
// conferido novamente no servidor. Identidade nunca vem destes campos.
export const HABILITACOES_COLACAO=[['0000','Formação de Psicólogo(a)'],['0100','Bacharelado'],['0200','Licenciatura']];
// No pedido do aluno entram somente os documentos de identificação do legado.
export const CAMPOS_COLACAO={RG:{obrigatorio:false,maximo:2},CERTIDAO:{obrigatorio:false,maximo:2}};
export const CAMPOS_DOCUMENTOS_DIPLOMAS={...CAMPOS_COLACAO,HISTORICO_PSI:{obrigatorio:false,maximo:1},HISTORICO_BACH:{obrigatorio:false,maximo:1},HISTORICO_LIC:{obrigatorio:false,maximo:1}};
export const ETAPAS_DIPLOMAS=[['DADOS_PESSOAIS','Dados pessoais'],['HISTORICO_ESCOLAR','Histórico escolar'],['COLACAO_ENCERRAMENTO','Colação'],['DIPLOMA','Diploma']];
export function avisoCorrecaoRetida(motivo){
 const causa=motivo==='DIVERGENCIA_APONTADA'?'Você marcou uma divergência que precisa ser conferida.':motivo==='CONFERENCIA_INICIADA'?'A equipe já iniciou a conferência.':'A equipe precisa conferir esta versão.';
 return 'A nova versão foi recebida, mas não foi aplicada à ficha. '+causa+' Procure o Serviço de Graduação para acompanhar o ajuste.';
}
const email=/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;
const texto=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v);
export function validarDadosColacao(d,anoAtual) {
  if(!d||typeof d!=='object'||Array.isArray(d))return {motivo:'CAMPO_INVALIDO'};
  const campos=['nome_informado','numero_usp_informado','ingresso_ano_informado','rg_numero','telefone_celular','email_alternativo','por_procuracao','procurador_nome','procurador_documento','colacao_antecipada','permanecera_matriculado','habilitacoes','observacoes','divergencia','divergencia_apontada'];
  if(d.divergencia_apontada!==undefined&&(!texto(d.divergencia_apontada,0,1000)))return {motivo:'CAMPO_INVALIDO',campo:'divergencia_apontada'};
  const extra=Object.keys(d).find(k=>!campos.includes(k));if(extra)return {motivo:'CAMPO_INVALIDO',campo:extra};
  for(const [k,min,max] of [['nome_informado',3,500],['rg_numero',1,30],['telefone_celular',8,30],['email_alternativo',6,254]])if(!texto(d[k],min,max))return {motivo:'CAMPO_INVALIDO',campo:k};
  if(!/^[0-9]{1,15}$/.test(d.numero_usp_informado??''))return {motivo:'CAMPO_INVALIDO',campo:'numero_usp_informado'};
  if(!Number.isInteger(d.ingresso_ano_informado)||d.ingresso_ano_informado<1950||d.ingresso_ano_informado>(anoAtual??2199)+1)return {motivo:'CAMPO_INVALIDO',campo:'ingresso_ano_informado'};
  if(!email.test(d.email_alternativo))return {motivo:'CAMPO_INVALIDO',campo:'email_alternativo'};
  const telefone=d.telefone_celular.replace(/\D/g,'');
  if(telefone.length<10||telefone.length>13)return {motivo:'CAMPO_INVALIDO',campo:'telefone_celular'};
  for(const k of ['por_procuracao','colacao_antecipada','permanecera_matriculado','divergencia'])if(typeof d[k]!=='boolean')return {motivo:'CAMPO_INVALIDO',campo:k};
  if(d.por_procuracao&&(!texto(d.procurador_nome,3,500)||!texto(d.procurador_documento,1,30)))return {motivo:'PROCURADOR_INCOMPLETO',campo:'procurador_nome'};
  if(!Array.isArray(d.habilitacoes)||!d.habilitacoes.length||d.habilitacoes.length>3)return {motivo:'HABILITACAO_OBRIGATORIA',campo:'habilitacoes'};
  const vistos=new Set();let concluidas=0;
  for(const h of d.habilitacoes){
    if(!h||typeof h!=='object'||Object.keys(h).some(k=>!['codigo','situacao','ano'].includes(k))||!HABILITACOES_COLACAO.some(([c])=>c===h.codigo)||vistos.has(h.codigo)||!['CONCLUIDA','PENDENTE'].includes(h.situacao))return {motivo:'HABILITACAO_INVALIDA',campo:'habilitacoes'};
    vistos.add(h.codigo);if(h.situacao==='CONCLUIDA'){concluidas++;if(!Number.isInteger(h.ano)||h.ano<1950||h.ano>(anoAtual??2199)+1)return {motivo:'ANO_CONCLUSAO_INVALIDO',campo:'habilitacoes'};}else if(h.ano!==null)return {motivo:'HABILITACAO_INVALIDA',campo:'habilitacoes'};
  }
  if(!concluidas)return {motivo:'HABILITACAO_OBRIGATORIA',campo:'habilitacoes'};
  if(typeof d.observacoes!=='string'||d.observacoes.length>4000)return {motivo:'TEXTO_LONGO_DEMAIS',campo:'observacoes'};
  return null;
}
export function dadosNormalizados(d){const {divergencia_apontada,...dados}=d,descricao=(divergencia_apontada??'').trim();return {...dados,...(descricao?{divergencia_apontada:descricao}:{}),divergencia:d.divergencia||Boolean(descricao),nome_informado:d.nome_informado.trim(),rg_numero:d.rg_numero.trim(),telefone_celular:d.telefone_celular.trim(),email_alternativo:d.email_alternativo.trim().toLowerCase(),procurador_nome:d.por_procuracao?d.procurador_nome.trim():null,procurador_documento:d.por_procuracao?d.procurador_documento.trim():null,observacoes:d.observacoes.trim(),habilitacoes:[...d.habilitacoes].sort((a,b)=>a.codigo.localeCompare(b.codigo))};}
