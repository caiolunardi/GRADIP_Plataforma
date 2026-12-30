// Texto dos e-mails da Central (Chamados, etapa 2; arquitetura, 7.3 e 7.4).
// O e-mail diz que há novidade e leva ao portal por um botão. Não leva texto da
// conversa, CPF, número USP, nome de servidor nem anexo (AVI-R08, CHA-R16).
// Aqui não há SQL de escrita: os módulos montam a mensagem com int.mensagensDe.
const ENDERECO=/^https:\/\/[A-Za-z0-9.-]+(?::[0-9]+)?$/;
// O endereço de cada portal vem de uma variável do Worker (portais.mjs) ou, no
// Worker que serve o próprio portal, da lista de origens dele.
export function enderecoDoPortal(env,portal){
 const fixo=String((portal==='ALUNO'?env?.PORTAL_ALUNO_URL:env?.PAINEL_EQUIPE_URL)??'').trim();
 if(ENDERECO.test(fixo))return fixo;
 for(const item of String(env?.ORIGENS??'').split(',')){const [origem,p]=item.split('=').map(s=>s?.trim());if(p===portal&&ENDERECO.test(origem??''))return origem;}
 return '';
}
// Enquanto o envio como noreply não está provado (AVI-R01), a frase manda usar
// o portal, e não o e-mail. Nenhum texto pede resposta por e-mail (AVI-R03).
export const FIM_AUTOMATICO='Mensagem automática. Para falar conosco, use o portal, e não este e-mail.';
export const FIM_DE_QUEM_PEDIU='Para falar com o Serviço, abra o seu pedido.';
const escapar=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
// aviso: {assunto, linhas, botao, caminho, portal, titular}. Os trechos entre
// chaves são trocados no banco, na mesma gravação (o protocolo e a data só
// existem ali).
export function montarAviso(aviso,env){
 const origem=enderecoDoPortal(env,aviso.portal),link=origem?origem+'/#'+aviso.caminho:'';
 const fim=[FIM_AUTOMATICO,...(aviso.titular?[FIM_DE_QUEM_PEDIU]:[])];
 const semLink=aviso.portal==='ALUNO'?'Abra o portal, em Pedidos.':'Abra o portal da equipe.';
 return {assunto:aviso.assunto,
  corpo:[...aviso.linhas,'',link?`${aviso.botao}: ${link}`:semLink,'',...fim].join('\n'),
  html:`<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1f2933;max-width:560px">${aviso.linhas.map(l=>`<p style="margin:0 0 12px">${escapar(l)}</p>`).join('')}${link?`<p style="margin:20px 0"><a href="${escapar(link)}" style="display:inline-block;background:#0b5394;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:6px;font-weight:bold">${escapar(aviso.botao)}</a></p>`:`<p style="margin:0 0 12px">${escapar(semLink)}</p>`}<p style="margin:20px 0 0;font-size:13px;color:#52606d">${fim.map(escapar).join('<br>')}</p></div>`};
}
// Os três textos como parâmetros, e o SQL que preenche os trechos. trocas:
// {protocolo: SQL,...}. O valor entra no HTML com os sinais trocados.
export function avisoNoBanco(nome,aviso,env,trocas={}){
 const m=montarAviso(aviso,env),params={[nome+'_assunto']:m.assunto,[nome+'_corpo']:m.corpo,[nome+'_html']:m.html};
 const preencher=(campo,html)=>Object.entries(trocas).filter(([k])=>m[campo].includes(`{${k}}`)).reduce((s,[k,v])=>`replace(${s},'{${k}}',${html?`replace(replace(replace(coalesce(${v},''),'&','&amp;'),'<','&lt;'),'>','&gt;')`:`coalesce(${v},'')`})`,`$${nome}_${campo}`);
 return {params,colunas:`${preencher('assunto')} AS assunto,${preencher('corpo')} AS corpo,${preencher('html',true)} AS html`};
}
export const dataPorExtenso=d=>`strftime('%d/%m/%Y',${d})`;
