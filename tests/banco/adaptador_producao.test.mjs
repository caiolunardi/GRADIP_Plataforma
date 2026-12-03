// Adaptador de produção (rodada 155; anexos em 01/12/2026): manifesto e nome
// de exibição opcional do remetente, com a fachada real (Codigo.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { servicosGoogle, carregarAdaptador, simples } from './apoio/google_apps.mjs';

const mensagem = (id) => ({ id: 't-' + id, tipo_codigo: 'GMAIL.MENSAGEM.ENVIAR', payload: {}, mensagem: { id: 'm-' + id, assunto: 'Ficticio', corpo_texto: 'Texto', responder_para: 'resposta@exemplo.invalid', destinatarios: [{ endereco: 'aluno@exemplo.invalid', papel: 'PARA' }] } });

test('Produção: NOME_REMETENTE vira o nome de exibição; sem ele, o Gmail usa o nome da conta', () => {
  const com = servicosGoogle({ props: { AMBIENTE: 'producao', NOME_REMETENTE: 'Serviço de Graduação - IPUSP' } });
  const a = carregarAdaptador(com);
  assert.equal(simples(a.N.executar(a.g, mensagem(1))).resultado, 'SUCESSO');
  assert.equal(com.rascunhos[0].opcoes.name, 'Serviço de Graduação - IPUSP');
  assert.equal(com.rascunhos[0].opcoes.replyTo, 'resposta@exemplo.invalid');
  const sem = servicosGoogle({ props: { AMBIENTE: 'producao' } });
  const b = carregarAdaptador(sem);
  assert.equal(simples(b.N.executar(b.g, mensagem(2))).resultado, 'SUCESSO');
  assert.equal('name' in sem.rascunhos[0].opcoes, false);
});

test('Produção: o manifesto pede identidade, chamada externa, Gmail e Drive (anexos na pasta do aluno, DOC-R10), com o Web App do envio direto', () => {
  const m = JSON.parse(readFileSync(new URL('../../adaptador/producao-email/appsscript.json', import.meta.url), 'utf8'));
  assert.deepEqual(m.oauthScopes, ['openid', 'https://www.googleapis.com/auth/userinfo.email', 'https://www.googleapis.com/auth/script.external_request', 'https://www.googleapis.com/auth/gmail.compose', 'https://www.googleapis.com/auth/drive', 'https://www.googleapis.com/auth/documents']);
  // Executa como a conta do GRADIP; a autorização é o bilhete, conferido pelo Worker.
  assert.deepEqual(m.webapp, { executeAs: 'USER_DEPLOYING', access: 'ANYONE_ANONYMOUS' });
  assert.deepEqual(m.dependencies, { enabledAdvancedServices: [{ userSymbol: 'Drive', serviceId: 'drive', version: 'v3' }] });
  // B7 gera PDFs a partir de modelos Docs; não lê planilhas nem cria acionadores.
  assert.ok(!m.oauthScopes.some((x) => /spreadsheets|script\.scriptapp/.test(x)));
});
