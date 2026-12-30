// t49u: painel temporario no portal dos servidores (homologacao). Derivado de
// login_console_p3.js. MODO e CLIENTE substituidos pelo preparo local.
// Nao grava token, cookie ou e-mail em arquivo/storage/clipboard/console.
// PESSOAL: guarda SOMENTE a 1a credencial Google em memoria (closure) para H-06.
(() => {
  'use strict';
  const CLIENTE = __CLIENTE_JSON__, MODO = __MODO_JSON__;
  const ORIGEM = 'https://gradip-servidores-beta.gradip-usp.workers.dev';
  const BASE = 'https://gradip-banco-homologacao.gradip-usp.workers.dev';
  const fim = (m) => console.log(JSON.stringify({ t49u: 'INTERROMPIDO', motivo: m }));
  if (location.origin !== ORIGEM) return fim('ABRA_O_PORTAL_DOS_SERVIDORES');
  if (!/^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(CLIENTE)) return fim('CLIENTE_WEB_INVALIDO');
  if (MODO !== 'PESSOAL' && MODO !== 'ADMIN') return fim('MODO_INVALIDO');
  const ID = 'gradip-ensaio-t49u';
  if (document.getElementById(ID)) return console.log('Painel t49u ja aberto.');
  const painel = document.createElement('section'); painel.id = ID;
  Object.assign(painel.style, { position: 'fixed', inset: '16px 16px auto', margin: 'auto', maxWidth: '640px', maxHeight: '90vh', overflow: 'auto', zIndex: '2147483647', background: '#fff', color: '#172b4d', padding: '16px', border: '3px solid ' + (MODO === 'ADMIN' ? '#8a1c1c' : '#025395'), borderRadius: '12px', font: '15px/1.4 sans-serif' });
  const criar = (tag, texto) => { const e = document.createElement(tag); if (texto) e.textContent = texto; painel.appendChild(e); return e; };
  criar('h2', 'GRADIP t49u — ' + (MODO === 'ADMIN' ? 'ADMINISTRADOR' : 'CONTA INSTITUCIONAL PESSOAL'));
  const estado = criar('p', 'Carregando o botao Google...');
  const botao = criar('div');
  const op = criar('textarea'); op.placeholder = '{"codigo":"PES.PESSOA.ABRIR","dados":{"id":"..."}}'; Object.assign(op.style, { width: '100%', height: '70px', font: '12px monospace', boxSizing: 'border-box' });
  const bOp = criar('button', 'Executar operacao'); const bNav = criar('button', 'Registrar 1 navegacao'); const bSair = criar('button', 'Sair (encerrar sessao)');
  const bRe = MODO === 'PESSOAL' ? criar('button', 'H-06: reapresentar credencial') : null; if (bRe) bRe.disabled = true;
  const relogio = criar('p', '');
  const saida = criar('textarea'); saida.readOnly = true; Object.assign(saida.style, { width: '100%', height: '200px', font: '12px monospace', boxSizing: 'border-box', background: '#f4f7fa' });
  const bCop = criar('button', 'Copiar registro'); const bFechar = criar('button', 'Fechar');
  document.body.appendChild(painel);
  const codigo = (v) => (typeof v === 'string' && /^[A-Z0-9_:.-]{1,100}$/.test(v) ? v : null);
  const iso = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v) ? v : null);
  const uuid = (v) => (typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v) ? v : null);
  const registro = [];
  const reg = (etapa, o) => { const e = { etapa, modo: MODO, em: new Date().toISOString(), ...o }; registro.push(e); saida.value = JSON.stringify(registro, null, 1); console.log(JSON.stringify(e)); };
  const pedir = async (method, caminho, corpo) => {
    const r = await fetch(BASE + caminho, { method, credentials: 'include', redirect: 'error', cache: 'no-store', headers: { 'x-gradip-requisicao': '1', ...(corpo !== undefined ? { 'content-type': 'application/json' } : {}) }, ...(corpo !== undefined ? { body: JSON.stringify(corpo) } : {}), signal: AbortSignal.timeout(30000) });
    let c = null; try { c = await r.json(); } catch { c = null; } return { status: r.status, c };
  };
  // Resumo: so codigos, instantes, booleanos, ids e versao. Nunca nomes/e-mails.
  const resumo = (r) => { const x = r.c?.resultado; return { http: r.status, resposta: codigo(r.c?.resposta), motivo: codigo(r.c?.erro ?? r.c?.motivo), campo: codigo(r.c?.campo), portal: codigo(r.c?.portal), vinculacao: codigo(r.c?.vinculacao ?? x?.vinculacao), vinculada: typeof r.c?.vinculada === 'boolean' ? r.c.vinculada : null, expira_em: iso(r.c?.expira_em), resultado_id: uuid(x?.id), resultado_versao: Number.isInteger(x?.versao) ? x.versao : null }; };
  const prazoDe = (t) => { try { const p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); return { exp: Number(p.exp), iat: Number(p.iat) }; } catch { return { exp: null, iat: null }; } };
  let guardada = null, liberaEm = null, ocupado = false, timer = null;
  const proteger = (f) => async () => { if (ocupado) return; ocupado = true; try { await f(); } catch (e) { reg('erro', { motivo: 'FALHA_DE_REDE_CORS_OU_RESPOSTA' }); } finally { ocupado = false; } };
  const receber = async (entrada) => {
    let cred = typeof entrada?.credential === 'string' ? entrada.credential : null; entrada = null;
    if (!cred) return reg('google', { motivo: 'GOOGLE_SEM_CREDENCIAL' });
    const { exp, iat } = prazoDe(cred);
    const guardar = MODO === 'PESSOAL' && guardada === null;
    if (guardar) {
      guardada = cred; liberaEm = Number.isFinite(exp) ? (exp + 90) * 1000 : null;
      if (bRe && liberaEm) timer = setInterval(() => { const s = Math.ceil((liberaEm - Date.now()) / 1000); relogio.textContent = s > 0 ? `H-06: reapresentacao liberada em ${s} s (exp+90 s)` : 'H-06: liberada (agora >= exp+90 s)'; bRe.disabled = s > 0 || guardada === null; }, 1000);
    }
    reg('google', { credencial_guardada_para_h06: guardar, exp_iso: Number.isFinite(exp) ? new Date(exp * 1000).toISOString() : null, vida_s: Number.isFinite(exp) && Number.isFinite(iat) ? exp - iat : null });
    estado.textContent = 'Conferindo o login no servidor...';
    await proteger(async () => { const r = await pedir('POST', '/api/sessao', { credencial: cred }); reg('login', resumo(r)); })();
    cred = null; estado.textContent = 'Pronto. Use os botoes abaixo.';
  };
  bOp.onclick = proteger(async () => {
    let p; try { p = JSON.parse(op.value); } catch { return reg('operacao', { motivo: 'JSON_DA_OPERACAO_INVALIDO' }); }
    if (!/^[A-Z]{3}\.[A-Z0-9_]+\.[A-Z0-9_]+$/.test(p?.codigo ?? '')) return reg('operacao', { motivo: 'CODIGO_INVALIDO' });
    const r = await pedir('POST', '/api/operacoes/' + p.codigo, { execucao_id: crypto.randomUUID(), dados: p.dados ?? {} });
    reg('operacao', { codigo: p.codigo, ...resumo(r) });
  });
  bNav.onclick = proteger(async () => { const r = await pedir('POST', '/api/navegacao', { eventos: [{ modulo: 'pes', codigo: 'TELA.ABRIR', tela: 'ensaio-t49u' }] }); reg('navegacao', { http: r.status, aceitos: Number.isInteger(r.c?.aceitos) ? r.c.aceitos : null, descartados: Number.isInteger(r.c?.descartados) ? r.c.descartados : null, motivo: codigo(r.c?.erro) }); });
  bSair.onclick = proteger(async () => { const r = await pedir('DELETE', '/api/sessao'); reg('saida', resumo(r)); });
  if (bRe) bRe.onclick = proteger(async () => {
    if (!guardada || !liberaEm || Date.now() < liberaEm) return reg('h06', { motivo: 'AINDA_NAO_LIBERADA' });
    let cred = guardada; guardada = null; bRe.disabled = true; if (timer) clearInterval(timer);
    const r = await pedir('POST', '/api/sessao', { credencial: cred }); cred = null;
    reg('h06', { atraso_apos_exp_s: Math.round((Date.now() - (liberaEm - 90000)) / 1000), ...resumo(r) });
  });
  bCop.onclick = async () => { try { await navigator.clipboard.writeText(saida.value); estado.textContent = 'Registro copiado.'; } catch { saida.select(); } };
  bFechar.onclick = () => { guardada = null; if (timer) clearInterval(timer); painel.remove(); };
  const iniciar = () => { try { google.accounts.id.initialize({ client_id: CLIENTE, ux_mode: 'popup', auto_select: false, callback: receber }); google.accounts.id.renderButton(botao, { type: 'standard', text: 'signin_with', locale: 'pt-BR', size: 'large' }); estado.textContent = 'Clique no botao Google.'; } catch { reg('google', { motivo: 'BOTAO_GOOGLE_NAO_INICIALIZOU' }); } };
  if (window.google?.accounts?.id) iniciar(); else { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = iniciar; s.onerror = () => reg('google', { motivo: 'BIBLIOTECA_GOOGLE_NAO_CARREGOU' }); document.head.appendChild(s); }
})();
