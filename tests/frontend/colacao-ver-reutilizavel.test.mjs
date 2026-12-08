// "Visualizar" ao lado de cada "Reutilizar" na Colação (08/12/2026): o aluno
// confere o arquivo antes de decidir; bilhete de leitura, conteúdo conferido.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {renderColacao,novoRascunhoCol,ligarVerReutilizavel} from '../../src/modules/colacao.js';
const PDF=new TextEncoder().encode('%PDF-1.4\nRG fictício'),SHA=createHash('sha256').update(PDF).digest('hex');
test('cada documento reutilizável ganha "Visualizar" fora do rótulo da caixa',()=>{
 const html=renderColacao({context:{periodo:'20262',aberto:1,pode_enviar:1,reutilizaveis:[{documento_id:'d-rg',tipo_codigo:'RG',nome_arquivo:'RG <a>.pdf'},{documento_id:'d-cert',tipo_codigo:'CERTIDAO',nome_arquivo:'Certidão.pdf'}]},draft:novoRascunhoCol({nome:'Pessoa',numero_usp:'1',ingresso_ano:2020}),preparados:[],reutilizados:[]});
 assert.equal((html.match(/data-col-ver=/g)??[]).length,2);assert.ok(html.includes('data-col-ver="d-rg"'));assert.ok(html.includes('RG &lt;a&gt;.pdf'));
 assert.match(html,/<\/label><button type="button" class="btn btn-outline" data-col-ver="d-rg"/,'o botão não entra no nome acessível da caixa');
 assert.ok(!/drive\.google\.com/.test(html));
});
test('ligarVerReutilizavel: pede o bilhete do documento, confere e abre a janela; erro aparece ao lado',async()=>{
 let ouvinte;const host={addEventListener:(t,f)=>{if(t==='click')ouvinte=f;},contains:()=>true};
 const msg={textContent:''},b={dataset:{colVer:'d-rg',nome:'RG.pdf'},disabled:false,isConnected:true,firstChild:{textContent:'Visualizar'},parentElement:{querySelector:()=>msg}};
 const clique=()=>ouvinte({target:{closest:()=>b},preventDefault(){}});
 const chamadas=[],api={async operacao(codigo,dados){chamadas.push({codigo,dados});return {resultado:{documento_id:'d-rg',formato:'PDF',tamanho_bytes:PDF.length,sha256:SHA,nome_arquivo:'RG.pdf'},devolvido:{leitura:'x'.repeat(43)}};}};
 let conteudo=PDF;const fetchImpl=async url=>({json:async()=>String(url).endsWith('/__demo/contexto')?{anexos:'ATIVO',envio_url:'https://adaptador.exemplo.invalid/exec'}:{ok:true,documento_id:'d-rg',conteudo_base64:Buffer.from(conteudo).toString('base64')}});
 const abertos=[],janela={abrir:async x=>{abertos.push(x);}};
 ligarVerReutilizavel(host,{api,config:{api:'https://portal.exemplo.invalid/api'},fetchImpl,janela});
 await clique();
 assert.deepEqual(chamadas,[{codigo:'DOC.DOCUMENTO.ABRIR',dados:{documento_id:'d-rg'}}]);assert.equal(abertos.length,1);assert.deepEqual([...abertos[0].conteudo],[...PDF]);
 assert.equal(b.disabled,false);assert.equal(b.firstChild.textContent,'Visualizar');assert.equal(msg.textContent,'');
 conteudo=new TextEncoder().encode('%PDF-1.4\nRG trocado!!');await clique();
 assert.equal(abertos.length,1);assert.match(msg.textContent,/não confere/);
});
test('ligarVerReutilizavel: arquivo que não está mais no Drive desmarca e trava o Reutilizar',async()=>{
 let ouvinte;const host={addEventListener:(t,f)=>{if(t==='click')ouvinte=f;},contains:()=>true};
 const caixa={checked:true,disabled:false},msg={textContent:''};
 const b={dataset:{colVer:'d-rg',nome:'RG.pdf'},disabled:false,isConnected:true,firstChild:{textContent:'Visualizar'},parentElement:{querySelector:q=>q==='[name=reuso]'?caixa:msg}};
 const api={async operacao(){return {resultado:{documento_id:'d-rg',formato:'PDF',tamanho_bytes:PDF.length,sha256:SHA,nome_arquivo:'RG.pdf'},devolvido:{leitura:'x'.repeat(43)}};}};
 const fetchImpl=async url=>({json:async()=>String(url).endsWith('/__demo/contexto')?{anexos:'ATIVO',envio_url:'https://adaptador.exemplo.invalid/exec'}:{ok:false,erro:'ARQUIVO_AUSENTE'}});
 const abertos=[];ligarVerReutilizavel(host,{api,config:{api:'https://portal.exemplo.invalid/api'},fetchImpl,janela:{abrir:async x=>{abertos.push(x);}}});
 await ouvinte({target:{closest:()=>b},preventDefault(){}});
 assert.equal(abertos.length,0);assert.equal(caixa.checked,false);assert.equal(caixa.disabled,true);assert.equal(b.disabled,true);assert.match(msg.textContent,/não está mais guardado/);
});
