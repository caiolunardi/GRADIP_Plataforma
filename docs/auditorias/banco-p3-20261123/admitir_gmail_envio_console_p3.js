// Ensaio temporario no navegador. ID publico substituido pelo PowerShell.
// Nao imprime token, cookie ou email. Destino fixo: Worker de homologacao.
(() => {
  'use strict';
  const CLIENTE = __CLIENTE_JSON__;
  const PLANO = __PLANO_JSON__;
  const ORIGEM = 'https://gradip-servidores-beta.gradip-usp.workers.dev';
  const API = 'https://gradip-banco-homologacao.gradip-usp.workers.dev/api/sessao';
  if (location.origin !== ORIGEM) {
    console.log(JSON.stringify({login_p3:'INTERROMPIDO',motivo:'ABRA_O_PORTAL_DOS_SERVIDORES'}));return;
  }
  if (!/^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(CLIENTE)) {
    console.log(JSON.stringify({login_p3:'INTERROMPIDO',motivo:'CLIENTE_WEB_INVALIDO'}));return;
  }
  const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
  if(!PLANO||typeof PLANO.email!=='string'||!/^[^\s@]{1,64}@gmail\.com$/.test(PLANO.email)||PLANO.email!==PLANO.email.toLowerCase()||!['pessoa','admissao','exec_pessoa','exec_admissao'].every(k=>uuid(PLANO[k]))) {
    console.log(JSON.stringify({admissao_gmail_envio_p3:'INTERROMPIDO',motivo:'PLANO_DE_TESTE_INVALIDO'}));return;
  }
  const ID='gradip-ensaio-admissao-gmail-p3';
  if(document.getElementById(ID)){console.log('O painel do ensaio ja esta aberto.');return;}
  const painel=document.createElement('section');painel.id=ID;
  painel.setAttribute('role','dialog');painel.setAttribute('aria-label','Admissao do Gmail de teste na homologacao');
  Object.assign(painel.style,{position:'fixed',inset:'24px 16px auto',margin:'auto',maxWidth:'620px',maxHeight:'85vh',overflow:'auto',zIndex:'2147483647',background:'#fff',color:'#172b4d',padding:'24px',border:'3px solid #025395',borderRadius:'12px',boxShadow:'0 8px 40px #0006',font:'16px/1.5 sans-serif'});
  const criar=(tag,texto)=>{const e=document.createElement(tag);if(texto)e.textContent=texto;painel.appendChild(e);return e;};
  criar('h2','GRADIP: admitir Gmail de teste');
  criar('p','Entre com seu Gmail administrador. Este passo cria uma pessoa ficticia e admite o outro Gmail para o ensaio de envio. Nenhum perfil administrativo e concedido.');
  const estado=criar('p','Carregando o botao Google...');estado.setAttribute('aria-live','polite');
  const botao=criar('div');
  const saida=criar('textarea');saida.readOnly=true;saida.setAttribute('aria-label','Resultado resumido do teste');
  Object.assign(saida.style,{width:'100%',height:'180px',font:'13px monospace',boxSizing:'border-box',color:'#172b4d',background:'#f4f7fa'});
  const copiar=criar('button','Copiar resultado');copiar.disabled=true;
  copiar.onclick=async()=>{try{await navigator.clipboard.writeText(saida.value);estado.textContent='Resultado copiado. Cole somente esse JSON no chat.';}catch{saida.focus();saida.select();estado.textContent='Pressione Ctrl+C para copiar o resultado selecionado.';}};
  const fechar=criar('button','Fechar');fechar.style.marginLeft='12px';
  fechar.onclick=()=>painel.remove();
  document.body.appendChild(painel);
  const codigo=v=>typeof v==='string'&&/^[A-Z0-9_:-]{1,100}$/.test(v)?v:null;
  const mostrar=r=>{saida.value=JSON.stringify(r);copiar.disabled=false;estado.textContent=r.admissao_gmail_envio_p3==='OK'&&r.sessao_encerrada?'Gmail de teste admitido; sessao administrativa encerrada.':'Teste interrompido. Copie o resultado para diagnostico.';console.log(saida.value);};
  let ocupado=false,finalizado=false;
  const receber=async entrada=>{
    if(ocupado||finalizado)return;ocupado=true;fechar.disabled=true;
    let credencial=typeof entrada?.credential==='string'?entrada.credential:null;
    entrada=null;
    let resumo={admissao_gmail_envio_p3:'INTERROMPIDO',pessoa_http:null,pessoa_resposta:null,admissao_http:null,admissao_resposta:null,perfis_concedidos_neste_passo:0,login_p3:'INTERROMPIDO',portal:'EQUIPE',login_http:null,vinculacao:null,vinculada:false,saida_http:null,sessao_encerrada:false};
    let tentarSair=false;
    const requisitar=async(method,credencial)=>{
      const r=await fetch(API,{method,credentials:'include',redirect:'error',cache:'no-store',headers:{'x-gradip-requisicao':'1',...(method==='POST'?{'content-type':'application/json'}:{})},...(method==='POST'?{body:JSON.stringify({credencial})}:{}),signal:AbortSignal.timeout(30000)});
      let corpo;try{corpo=await r.json();}catch{throw new Error('RESPOSTA_NAO_JSON');}
      return {status:r.status,corpo};
    };
    try{
      if(!credencial)throw new Error('GOOGLE_SEM_CREDENCIAL');
      estado.textContent='Conferindo o login no servidor...';
      tentarSair=true;
      const r=await requisitar('POST',credencial);
      credencial=null;
      Object.assign(resumo,{login_http:r.status,vinculacao:codigo(r.corpo?.vinculacao),vinculada:r.corpo?.vinculada===true,erro:codigo(r.corpo?.erro??r.corpo?.motivo)});
      if(r.status!==200||r.corpo?.resposta!=='SUCESSO')throw new Error('LOGIN_RECUSADO');
      if(r.corpo.portal!=='EQUIPE'||r.corpo.vinculacao!=='MANUAL'||r.corpo.vinculada!==true)throw new Error('VINCULO_OU_PORTAL_DIVERGENTE');
      resumo.identidade_google='VALIDADA_PELO_WORKER';
      resumo.expira_em=typeof r.corpo.expira_em==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(r.corpo.expira_em)?r.corpo.expira_em:null;
      resumo.login_p3='LOGIN_CONFIRMADO_SAIDA_PENDENTE';
      const operar=async(cod,exec,dados)=>{
        const r=await fetch(API.replace('/api/sessao','/api/operacoes/'+cod),{method:'POST',credentials:'include',redirect:'error',cache:'no-store',headers:{'x-gradip-requisicao':'1','content-type':'application/json'},body:JSON.stringify({execucao_id:exec,dados}),signal:AbortSignal.timeout(30000)});
        let corpo;try{corpo=await r.json();}catch{throw new Error('RESPOSTA_OPERACAO_NAO_JSON');}return {status:r.status,corpo};
      };
      estado.textContent='Registrando pessoa ficticia do ensaio...';
      const p=await operar('PES.PESSOA.SALVAR',PLANO.exec_pessoa,{id:PLANO.pessoa,nome:'Pessoa Ficticia do Envio por Gmail'});
      Object.assign(resumo,{pessoa_http:p.status,pessoa_resposta:codigo(p.corpo?.resposta),pessoa_erro:codigo(p.corpo?.erro??p.corpo?.motivo)});
      if(p.status!==200||!['SUCESSO','REPETICAO'].includes(p.corpo?.resposta)||p.corpo.resultado?.id!==PLANO.pessoa)throw new Error('PESSOA_NAO_CONFIRMADA');
      estado.textContent='Admitindo o Gmail de teste...';
      const a=await operar('ACE.ADMISSAO.CONCEDER',PLANO.exec_admissao,{id:PLANO.admissao,email:PLANO.email,pessoa_id:PLANO.pessoa});
      Object.assign(resumo,{admissao_http:a.status,admissao_resposta:codigo(a.corpo?.resposta),admissao_erro:codigo(a.corpo?.erro??a.corpo?.motivo)});
      if(a.status!==200||!['SUCESSO','REPETICAO'].includes(a.corpo?.resposta)||a.corpo.resultado?.id!==PLANO.admissao||a.corpo.resultado?.pessoa_id!==PLANO.pessoa||a.corpo.resultado?.unidade_id!==null||a.corpo.resultado?.revogada_em!==null)throw new Error('ADMISSAO_NAO_CONFIRMADA');
      resumo.admissao_gmail_envio_p3='OK';resumo.pessoa_ficticia_registrada=true;resumo.admissao_ativa=true;
      resumo.admissao_versao=Number.isSafeInteger(a.corpo.resultado.versao)?a.corpo.resultado.versao:null;

    }catch(e){resumo.motivo=['GOOGLE_SEM_CREDENCIAL','RESPOSTA_NAO_JSON','LOGIN_RECUSADO','VINCULO_OU_PORTAL_DIVERGENTE','RESPOSTA_OPERACAO_NAO_JSON','PESSOA_NAO_CONFIRMADA','ADMISSAO_NAO_CONFIRMADA'].includes(e.message)?e.message:'FALHA_DE_REDE_CORS_OU_RESPOSTA';}
    finally{
      credencial=null;
      if(tentarSair){
        estado.textContent='Encerrando a sessao de teste...';
        try{
          const s=await requisitar('DELETE');resumo.saida_http=s.status;
          resumo.sessao_encerrada=s.status===200&&s.corpo?.resposta==='SUCESSO';
          resumo.saida_erro=codigo(s.corpo?.erro??s.corpo?.motivo);
          if(resumo.login_p3==='LOGIN_CONFIRMADO_SAIDA_PENDENTE'){
            if(resumo.sessao_encerrada){resumo.login_p3='OK';resumo.cookie_de_sessao='FUNCIONOU_NO_NAVEGADOR';}
            else resumo.motivo='LOGIN_OK_MAS_COOKIE_OU_SAIDA_NAO_CONFIRMADO';
          }
        }catch{resumo.saida_erro='FALHA_DE_REDE_CORS_OU_RESPOSTA';}
      }
      ocupado=false;finalizado=true;fechar.disabled=false;mostrar(resumo);
    }
  };
  const iniciar=()=>{
    try{
      google.accounts.id.initialize({client_id:CLIENTE,ux_mode:'popup',auto_select:false,callback:receber});
      google.accounts.id.renderButton(botao,{type:'standard',text:'signin_with',locale:'pt-BR',size:'large'});
      estado.textContent='Clique no botao Google e escolha seu Gmail ADMINISTRADOR.';
    }catch{mostrar({login_p3:'INTERROMPIDO',motivo:'BOTAO_GOOGLE_NAO_INICIALIZOU'});}
  };
  if(window.google?.accounts?.id)iniciar();
  else{
    const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;
    script.onload=iniciar;script.onerror=()=>mostrar({login_p3:'INTERROMPIDO',motivo:'BIBLIOTECA_GOOGLE_NAO_CARREGOU'});
    document.head.appendChild(script);
  }
})();
