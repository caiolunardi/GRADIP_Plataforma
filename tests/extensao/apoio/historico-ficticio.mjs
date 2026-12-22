// Histórico escolar FICTÍCIO em PDF, na mesma tabela do Júpiter: colunas AU a
// FREQ alinhadas à direita. Pessoas, disciplinas e números são inventados.
const LARGURA={A:.667,U:.722,T:.611,R:.722,C:.722,H:.722,E:.667,P:.667,X:.667,F:.611,Q:.778};
const largura=(t,c)=>[...String(t)].reduce((n,x)=>n+(LARGURA[x]??.556),0)*c;
const COLUNAS=[['AU',330],['TR',355],['CH',382],['CE',410],['CP',436],['EXT',466],['ATPA',500],['FREQ',532]];

export function historicoFicticio({nusp='00000000',nome='Aluna Fictícia da Silva',curso='47012',habilitacao='100',nomeHabilitacao='Psicologia - Bacharelado',semestres,totais}){
 const paginas=[];let ops=[],y=0;
 const texto=(x,yy,t,c=8)=>ops.push(`BT /F1 ${c} Tf 1 0 0 1 ${x.toFixed(2)} ${yy.toFixed(2)} Tm (${String(t).replace(/([()\\])/g,'\\$1')}) Tj ET`);
 const direita=(x,yy,t)=>texto(x-largura(t,8),yy,t);
 const abrir=()=>{ops=[];texto(40,800,'UNIVERSIDADE DE SÃO PAULO',11);texto(40,785,'HISTÓRICO ESCOLAR COMPLETO',10);texto(40,765,`Aluno: ${nusp}/1 - ${nome}`);texto(40,753,`Curso: ${curso}/${habilitacao} - Psicologia`);texto(40,741,nomeHabilitacao);
  texto(40,715,'Sigla');texto(100,715,'Nome da Disciplina');for(const [r,x] of COLUNAS)direita(x,715,r);texto(540,715,'NOTA');y=700;};
 const fechar=()=>paginas.push(ops.join('\n'));
 abrir();
 for(const s of semestres){
  if(y<150){fechar();abrir();}
  texto(250,y,`${s.ano} ${s.semestre}º. Semestre`);y-=14;
  for(const d of s.disciplinas){
   if(y<80){fechar();abrir();}
   texto(40,y,d.sigla);texto(100,y,d.nome);
   [d.au,d.tr,d.ch,d.ce,d.cp,d.ext,null,d.freq].forEach((v,i)=>{if(v!==null&&v!==undefined)direita(COLUNAS[i][1],y,v);});
   const final=[d.nota,d.status].filter(Boolean).join(' ');if(final)texto(545,y,final);y-=12;
  }
  y-=8;
 }
 fechar();abrir();y=690;const t=totais,p=t.tipos,linha=l=>{texto(40,y,l);y-=14;},soma=k=>p.obrigatorias[k]+p.eletivas[k]+p.livres[k];
 linha(`Créditos obtidos: aula: ${t.aula??soma('aula')} trabalho: ${t.trabalho??soma('trabalho')} total: ${(t.aula??soma('aula'))+(t.trabalho??soma('trabalho'))} Média ponderada: 8,5`);
 linha(`Obrigatórias ${p.obrigatorias.aula} ${p.obrigatorias.trabalho}`);linha(`Opt. Eletivas ${p.eletivas.aula} ${p.eletivas.trabalho}`);linha(`Opt. Livres ${p.livres.aula} ${p.livres.trabalho}`);
 linha(`Carga Horária Total: ${t.total??3000} h (Estágio: ${t.estagio} h)`);linha(`Carga Horária em AAC: ${t.aac}`);linha(`Carga horária total de EXT: ${t.ext}`);
 fechar();return paginas;
}

// Um ou mais históricos no mesmo arquivo, como a lista do Júpiter faz.
export function pdfDe(...historicos){
 const paginas=historicos.flat(),objetos=['<</Type/Catalog/Pages 2 0 R>>',`<</Type/Pages/Count ${paginas.length}/Kids[${paginas.map((_,i)=>`${4+i*2} 0 R`).join(' ')}]>>`,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>'];
 paginas.forEach((p,i)=>{objetos.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R>>>>/Contents ${5+i*2} 0 R>>`,`<</Length ${Buffer.byteLength(p,'latin1')}>>\nstream\n${p}\nendstream`);});
 let s='%PDF-1.4\n';const pos=[];objetos.forEach((o,i)=>{pos.push(Buffer.byteLength(s,'latin1'));s+=`${i+1} 0 obj\n${o}\nendobj\n`;});
 const inicio=Buffer.byteLength(s,'latin1');s+=`xref\n0 ${objetos.length+1}\n0000000000 65535 f \n${pos.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${objetos.length+1}/Root 1 0 R>>\nstartxref\n${inicio}\n%%EOF`;
 return new Uint8Array(Buffer.from(s,'latin1'));
}

// Regra e currículo inventados, na forma que o portal devolve.
const OFERTAS=[...Array.from({length:14},(_,i)=>['PSX'+(1001+i),'OBRIGATORIA']),...Array.from({length:4},(_,i)=>['PSX'+(2001+i),'ELETIVA'])].map(([codigo,tipo])=>({codigo,tipo,nome:`Disciplina fictícia ${codigo.slice(3)}`}));
export const regraFicticia=(extra={})=>({id:'regra-ficticia-bach',estado:'ATIVO',curso_codigo:'47012',habilitacao_codigo:'0100',habilitacao:'Bacharelado',curriculo_codigo:'470120100991',versao_regras:'1',revisao:1,ultima_revisao_em:'2026-12-01T12:00:00.000Z',semestres_minimos:8,semestres_maximos:14,excedente_eletivas_compensa_livres:1,
 requisitos:[['OBRIGATORIAS_AULA','Créditos-aula obrigatórios','creditosPorTipo.obrigatorias.aula',52,'créditos'],['OBRIGATORIAS_TRABALHO','Créditos-trabalho obrigatórios','creditosPorTipo.obrigatorias.trabalho',12,'créditos'],['ELETIVAS_AULA','Créditos-aula eletivos','creditosPorTipo.eletivas.aula',12,'créditos'],['LIVRES_AULA','Créditos-aula livres','creditosPorTipo.livres.aula',4,'créditos'],['ESTAGIO','Estágio','cargaHorariaEstagio',200,'h'],['AAC','Atividades complementares (AAC)','cargaHorariaAAC',60,'h'],['EXT','Extensão','cargaHorariaEXT',90,'h']].map(([criterio,rotulo,campo,valor,unidade])=>({criterio,rotulo,campo,operador:'>=',valor,unidade,obrigatorio:1,descricao:null})),
 disciplinas:[{codigo:'PSX1001',nome:'Disciplina fictícia 1001',tipo:'OBRIGATORIA',grupo_id:null,status_aceitos:'A,AE,DS,DI'}],grupos:[],ofertas:OFERTAS,...extra});

const disc=(sigla,extra={})=>({sigla,nome:`Disciplina fictícia ${sigla.slice(3)}`,au:4,tr:1,ch:90,freq:100,nota:'8.5',status:'A',...extra});
// Cursou quase tudo: falta uma eletiva e parte da extensão. Com emCurso, a
// eletiva e a extensão que faltam estão no semestre atual.
export function alunoFicticio({emCurso=false,completo=false,...cabecalho}={}){
 const obrig=OFERTAS.slice(0,14).map(o=>o.codigo),semestres=Array.from({length:7},(_,i)=>({ano:2023+(i>>1),semestre:i%2+1,disciplinas:obrig.slice(i*2,i*2+2).map((c,j)=>disc(c,i>=5&&j===0?{ce:100}:{}))}));
 semestres[2].disciplinas.push(disc('PSX2001'));semestres[3].disciplinas.push(disc('PSX2002'));semestres[4].disciplinas.push(disc('MAC9001',{nome:'Disciplina de outra unidade'}),disc('PSX2004',{status:'RN',nota:'2.0'}));
 semestres[5].disciplinas.push({sigla:'AEX9001',nome:'Atividade de extensão fictícia',ext:60});
 semestres.push({ano:2026,semestre:2,disciplinas:completo?[disc('PSX2003',{ext:40})]:emCurso?[disc('PSX2003',{ext:40,nota:null,freq:null,status:'MA'})]:[disc('PSX2004',{status:'RF',nota:null})]});
 return historicoFicticio({...cabecalho,semestres,totais:{tipos:{obrigatorias:{aula:56,trabalho:14},eletivas:completo?{aula:12,trabalho:3}:{aula:8,trabalho:2},livres:{aula:4,trabalho:1}},estagio:200,aac:64,ext:completo?100:60}});
}
