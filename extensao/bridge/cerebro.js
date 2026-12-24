// Cérebro do progresso, em luz no tema escuro e em aquarela no claro: mostra quanto do curso foi cumprido. Cada região é um
// requisito e acende na proporção já feita; a escolha das regiões é só visual,
// sem sentido anatômico. Desenho puro: os números vêm prontos de progresso()
// (conferencia.js), e os mesmos valores estão em texto nos cartões abaixo.
import {criarAquarela,regiaoPintada} from './aquarela.js';
const VOLTA=Math.PI*2;
// Grande, com palco e rótulos (janela), ou discreto, só a forma (ficha do aluno).
const GRANDE={W:350,H:320,cx:172,cy:134,esc:86,k:1},DISCRETO={W:172,H:160,cx:90,cy:74,esc:51,k:.6};
// No escuro, luz somada sobre fundo quase preto. No claro, aquarela sobre papel
// branco (aquarela.js); estes tons fechados, com contraste de texto (4,5:1 ou
// mais), são dos rótulos e dos pontinhos que ficam quando não há WebGL2.
const ESCURO={ciano:'79,216,255',verde:'75,231,160',ambar:'255,196,84',claro:'235,250,255',apagado:'120,160,185',texto:'230,242,248',numero:'255,255,255',caixa:'4,14,22',fundo:['#06131d','#030c13'],cores:['72,213,151','92,178,255','255,134,200','255,181,71','182,156,255','95,230,224'],soma:'lighter'};
const DIA={ciano:'0,84,158',verde:'15,97,48',ambar:'138,60,2',claro:'12,44,78',apagado:'132,152,172',texto:'23,34,45',numero:'16,42,68',caixa:'255,255,255',fundo:['#fdfefe','#fdfefe'],cores:['17,115,68','26,94,178','176,42,118','156,82,0','104,68,196','0,112,104'],soma:'source-over'};
// Ordem das regiões: frente, topo, trás, baixo, cerebelo e tronco.
export const REGIOES=['obrigatorias','eletivas','livres','estagio','ext','aac'];
const ANCORAS=[[1.02,.55,.55],[-.2,1.02,.35],[-1.28,.35,.3],[.45,-.5,.85],[-.95,-.72,.4],[-.42,-1.2,0]];
// Contorno do selo e psi em pontos, lidos uma vez de um desenho escondido.
const PSI='600 25px Georgia,"Times New Roman",serif';let selado=null;
function pontosDoSelo(){
 if(selado)return selado;
 const k=8,t=document.createElement('canvas');t.width=t.height=40*k;const g=t.getContext('2d',{willReadFrequently:true});g.scale(k,k);g.translate(20,20);
 const ler=psi=>{const d=g.getImageData(0,0,t.width,t.height).data,l=[],passo=psi?1.5:1.7;for(let y=.5;y<40;y+=passo)for(let x=.5;x<40;x+=passo)if(d[(Math.floor(y*k)*t.width+Math.floor(x*k))*4+3]>90)l.push({x:x-20,y:y-20,psi});return l;};
 g.lineWidth=2;g.beginPath();g.roundRect(-17,-17,34,34,6);g.stroke();const borda=ler(false);
 g.clearRect(-20,-20,40,40);g.font=PSI;g.textAlign='center';g.fillText('Ψ',0,8.5);
 return selado=[...borda,...ler(true)];
}
const ROTULOS=[[340,40,'right'],[122,22,'center'],[10,70,'left'],[340,202,'right'],[10,214,'left'],[128,292,'center']];
// Na aquarela a forma é mais cheia: as linhas apontam para dentro dela.
const ANCORAS_TINTA=[[.86,.45,.72],[-.3,.8,.6],[-1.05,.3,.5],[.45,-.38,.8],[-.95,-.62,.5],[-.42,-1.1,0]],ROTULO_EXT=[10,228,'left'];
const lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>1-(1-lim(x))**3;

// Vista de frente: x para a direita, y para cima e z negativo na direção de quem
// olha. Devolve o ponto virado (x, altura, profundidade), antes da perspectiva.
export const virar=(x,y,z,[a,b,c,d])=>{const Z=-x*b+z*a;return [x*a+z*b,y*c-Z*d,y*d+Z*c];};
export const angulos=(yaw,pitch)=>[Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch)];
// Arrastar é como pôr o dedo no cérebro: a parte da frente acompanha o ponteiro,
// nos dois eixos. Na vertical para antes de mostrar o vão entre os hemisférios.
export const arrastar=(inicio,x,y)=>({giro:inicio.giro-(x-inicio.x)*.013,tomba:lim(inicio.tomba-(y-inicio.y)*.013,-.85,.85)});

let pontos=null;
// Sempre a mesma forma: o sorteio tem semente fixa.
function criarPontos(){
 let semente=11;const sorteio=()=>(semente=(semente*16807)%2147483647)/2147483647,l=[];
 const dobra=(x,y,z)=>{z=Math.abs(z);x+=.13*Math.sin(6*y+2*z)+.09*Math.sin(9*z+1);y+=.13*Math.sin(6.5*x+3*z+1);return Math.sin(9.5*x+1.9*Math.sin(5.6*y+1.3))+Math.sin(10*y+1.9*Math.sin(6.2*z+.7))+Math.sin(9*z+1.8*Math.sin(5.9*x+2));};
 while(l.length<8600){
  const y=sorteio()*2-1,a=sorteio()*VOLTA,q=Math.sqrt(1-y*y),x=q*Math.cos(a),z=q*Math.sin(a),f=dobra(x,y,z),sulco=Math.abs(f)<.17;
  if(!sulco&&sorteio()>.07||Math.abs(z)<.3&&y<-.45)continue;
  const r=1+.035*Math.cos(f*2)-.17*Math.exp(-((z/.11)**2))*lim(y+.45);let Y=y*(y<0?.74:.95)*r;
  if(y<-.15&&x>-.3&&x<.75)Y-=.17*Math.sin((x+.3)/1.05*Math.PI)*lim(Math.abs(z)*1.7);if(x>.55)Y-=.05;
  l.push({x:x*1.32*r,y:Y+.12,z:z*.98*r,r:y<-.02-.2*(x+.2)&&x>-.55&&Math.abs(z)>.3?3:x>.22?0:x>-.62&&y>.02?1:2,s:sorteio(),f:sulco?1:.4,tinta:regiaoPintada(x,y)});
 }
 for(let i=0;i<900;i++){const a=sorteio()*VOLTA,y=Math.round((sorteio()*2-1)*7)/7.4,q=Math.sqrt(1-y*y);l.push({x:-.86+q*Math.cos(a)*.42,y:-.6+y*.29,z:q*Math.sin(a)*.6,r:4,tinta:4,s:sorteio(),f:.8});}
 for(let i=0;i<420;i++){const h=sorteio(),a=Math.round(sorteio()*16)/16*VOLTA;l.push({x:-.28-h*.16+Math.cos(a)*(.17-.05*h),y:-.42-h*.85,z:Math.sin(a)*(.17-.05*h),r:5,tinta:5,s:1-h,f:.8});}
 // Cada região acende a partir de um canto, e não salpicada.
 for(let r=0;r<6;r++){const d=l.filter(p=>p.r===r);for(const p of d)p.o=p.x*.55+p.y*.8+p.s*.32;d.sort((a,b)=>a.o-b.o).forEach((p,i)=>{p.o=i/d.length*100;});}
 return l;
}
// Quadros que a aquarela descarta e depois mede antes de julgar o computador.
const AQUECER=3,MEDIR=9;
// Um só ateliê por tamanho, para todos os cérebros da página: o navegador limita
// quantos existem ao mesmo tempo. Se falhar ou a placa de vídeo o derrubar mais
// de uma vez, ficam os pontinhos.
const atelies={};
function atelie(discreto,leve){
 const chave=(discreto?'d':'g')+(leve?'l':''),a=atelies[chave]??={quedas:0};if(a.obra||a.quedas>1)return a.obra??null;
 try{
  const {W,H,k}=discreto?DISCRETO:GRANDE,ordens=[0,1,2,3,4,5].map(r=>pontos.filter(p=>p.tinta===r).map(p=>p.x*.55+p.y*.8).sort((x,y)=>x-y));
  a.obra=criarAquarela(W,H,k,leve?1.1:Math.max(2,Math.min(3,devicePixelRatio||1))*1.25,ordens);if(!a.obra)a.quedas=2;
  a.obra?.tela.addEventListener('webglcontextlost',()=>{a.obra=null;a.quedas++;});
 }catch{a.obra=null;a.quedas=2;}
 return a.obra;
}

// Sem regiões, o cérebro aparece adormecido: só a forma, sem números.
// opcoes: aoEscolher(chave), aoFocar(região ou null), discreto, claro() diz o tema.
// dados: {pct, falta, regioes:[{chave,nome,pct,emCurso,texto,cumprido,naoLido}]}
// Região não lida mostra "?": 0% diria que o aluno não fez nada.
export function criarCerebro(dados,{aoEscolher,aoFocar,discreto=false,claro=()=>false}={}){
 pontos??=criarPontos();
 const {W,H,cx,cy,esc:ESC,k:E}=discreto?DISCRETO:GRANDE;let C=ESCURO,CORES=C.cores,dia=false;
 const tela=document.createElement('canvas'),g=tela.getContext('2d'),dpr=Math.max(2,Math.min(3,devicePixelRatio||1));tela.width=W*dpr;tela.height=H*dpr;tela.className='cerebro'+(discreto?' discreto':'');
 let total=dados.pct;
 const separar=()=>REGIOES.map(k=>dados.regioes.find(x=>x.chave===k)??null),dorme=!dados.regioes.length,brilho=[0,0,0,0,0,0],zonas=[];
 let regiao=separar(),alvos=null;// alvos: valores novos, enquanto o desenho anda até eles
 const proj=new Float32Array(pontos.length*3),fonte=(p,t)=>`${p} ${t}px system-ui,-apple-system,"Segoe UI",Arial,sans-serif`;
 // Um estilo por cor e transparência, em 24 passos: evita montar 10 mil textos por quadro.
 const estilos=new Map(),estilo=(c,a)=>{const n=Math.max(0,Math.min(24,Math.round(a*24))),k=c+n;let v=estilos.get(k);if(!v)estilos.set(k,v=`rgba(${c},${n/24})`);return v;};
 let foco=-1,rato=null,giro=0,alvo=0,tomba=0,alvoY=0,arrasto=null,moveu=false,inclina=0,t=0,fase=0,antes=0,onda=null,pedido=0,visivel=true;
 // Aquarela: respingos no papel e quanto cada quadro custa (s), para não pesar sem placa de vídeo.
 let obra=null,respingos=[],custo=0,tempos=[],leve=false,pesado=false;
 const linha=(a,b,c,al)=>{g.strokeStyle=`rgba(${c},${al})`;g.lineWidth=1;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();};

 function achar(x,y){
  const z=zonas.find(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h);if(z)return z.i;
  const votos=[0,0,0,0,0,0];
  pontos.forEach((p,i)=>{if(proj[i*3+2]>.25)return;const d=(proj[i*3]-x)**2+(proj[i*3+1]-y)**2;if(d<200*E)votos[obra?p.tinta:p.r]+=1/(d+12);});
  const m=Math.max(...votos),i=votos.indexOf(m);return m>0&&regiao[i]?i:-1;
 }
 function desenhar(){
  dia=claro();C=dia?DIA:ESCURO;obra=dia?atelie(discreto,leve):null;CORES=C.cores;const cor=total===100?C.verde:C.ciano,ganho=discreto?.7:1;
  const f=suave(t/2.2),yaw=-.32+Math.sin(fase*VOLTA/(discreto?36:26))*(discreto?.45:.62)+giro,pitch=.13+Math.sin(fase*VOLTA/17)*.07+inclina+tomba,esc=ESC*(.7+.3*suave(t/.7));
  const vista=angulos(yaw,pitch),[a,b,c,d]=vista,proje=(x,y,z)=>{const [X,Y,P]=virar(x,y,z,vista),k=5/(5+P);return [cx+X*esc*k,cy-Y*esc*k,P,k];};
  g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
  let q;g.clearRect(0,0,W,H);
  if(!discreto){
   if(obra){g.fillStyle=C.fundo[0];g.fillRect(0,0,W,H);}else{
   q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,C.fundo[0]);q.addColorStop(1,C.fundo[1]);g.fillStyle=q;g.fillRect(0,0,W,H);
   g.fillStyle=`rgba(${cor},.10)`;for(let y=12;y<H;y+=17)for(let x=12;x<W;x+=17)g.fillRect(x,y,1,1);
   q=g.createRadialGradient(cx,130,10,cx,130,150);q.addColorStop(0,`rgba(${cor},${dia?.07:.17})`);q.addColorStop(1,`rgba(${cor},0)`);g.fillStyle=q;g.fillRect(0,0,W,H);}
  }
  g.globalCompositeOperation=C.soma;
  const algum=Math.max(...brilho);
  // Clarão por trás da região em foco.
  if(!obra)brilho.forEach((v,i)=>{if(v<.02)return;const [x,y]=proje(ANCORAS[i][0]*.8,ANCORAS[i][1]*.8,ANCORAS[i][2]*(proje(...ANCORAS[i])[2]<0?1:-1)),n=g.createRadialGradient(x,y,2,x,y,discreto?34:82);n.addColorStop(0,`rgba(${CORES[i]},${(dia?.16:.34)*v*ganho})`);n.addColorStop(1,`rgba(${CORES[i]},0)`);g.fillStyle=n;g.fillRect(0,0,W,H);});
  for(let i=0;i<pontos.length;i++){
   const p=pontos[i];if(discreto&&p.s>.62&&p.r<5)continue;const X=p.x*a+p.z*b,Z=-p.x*b+p.z*a,P=p.y*d+Z*c,k=5/(5+P),x=cx+X*esc*k,y=cy-(p.y*c-Z*d)*esc*k;proj[i*3]=x;proj[i*3+1]=y;proj[i*3+2]=P;if(obra)continue;
   const v=brilho[p.r],frente=lim(.62-P*.62,.09,1),m=regiao[p.r],feito=(m?.pct??0)*f,curso=feito+(m?.emCurso??0)*f;
   let c1=dorme?C.ciano:C.apagado,al=frente*(dorme?.5:dia?.6:.4)*p.f,s=1.05*k;
   if(p.o<feito){c1=CORES[p.r];al=frente*p.f;s=1.35*k;if(p.s>.985&&!discreto){c1=C.claro;s+=.8+.8*Math.sin(fase*4+p.x*9);}else if(feito-p.o<4&&m.pct<100&&!discreto){c1=C.claro;al=frente*(.6+.4*Math.sin(fase*5));s=1.7*k;}}
   else if(p.o<curso){c1=C.ambar;al=frente*(.5+.3*Math.sin(fase*4-p.o*.1));s=1.3*k;}
   if(discreto)s*=.78;
   if(v>.02){s*=1+.4*v;al=Math.min(1,al*(1+.8*v)+.1*v*frente);if(i%3===0){const h=s*2.4;g.fillStyle=estilo(CORES[p.r],(dia?.09:.13)*v*frente);g.beginPath();g.arc(x,y,h,0,VOLTA);g.fill();}}
   else if(algum>.02)al*=1-.55*algum;
   if(onda&&onda.r===p.r){const e=Math.abs(Math.hypot(x-onda.x,y-onda.y)-(fase-onda.t)*170);if(e<9){c1=C.claro;al=Math.min(1,al+.7*(1-e/9));s+=1;}}
   if(al<.02)continue;g.fillStyle=estilo(c1,al);g.fillRect(x-s/2,y-s/2,s,s);
  }
  if(obra)pintar(vista,esc,f);
  // Pulsos correndo pelas dobras já acesas.
  if(!discreto&&!obra)for(let i=0;i<9;i++){const n=fase*2+i*.3,j=(i*577+Math.floor(n)*131)%8600,p=pontos[j],w=n%1;if(p.o>(regiao[p.r]?.pct??0)*f||proj[j*3+2]>.2)continue;g.strokeStyle=`rgba(${CORES[p.r]},${(1-w)*.8})`;g.lineWidth=1;g.beginPath();g.arc(proj[j*3],proj[j*3+1],2+w*13,0,VOLTA);g.stroke();}
  g.globalCompositeOperation='source-over';if(dorme||discreto)return;
  if(!dia){g.fillStyle='rgba(0,0,0,.13)';for(let y=0;y<H;y+=3)g.fillRect(0,y,W,1);}
  const surge=suave((t-1)/.8);numero(f,cor);g.globalAlpha=surge;zonas.length=0;
  [0,1,2,3,4,5].sort((x,y)=>brilho[x]-brilho[y]).forEach(i=>{if(regiao[i])rotulo(i,proje,f);});if(total===100&&f>.99)selo();g.globalAlpha=1;
 }
 function pintar(giro,esc,f){
  const antes=performance.now(),feito=regiao.map(m=>(m?.pct??0)*f),curso=regiao.map((m,i)=>feito[i]+(m?.emCurso??0)*f);
  obra.desenhar({giro,cx,cy,esc,feito,curso,brilho,respingos,onda:onda&&{x:onda.x,y:onda.y,raio:(fase-onda.t)*110,forca:Math.max(0,1-(fase-onda.t))}});
  g.globalCompositeOperation='multiply';g.drawImage(obra.tela,0,0,W,H);
  // Os primeiros quadros incluem o preparo da placa de vídeo e não contam. Decide a
  // mediana: um engasgo isolado não pode passar por computador lento.
  tempos.push((performance.now()-antes)/1000);if(tempos.length>AQUECER+MEDIR)tempos.splice(AQUECER,1);
  const uteis=tempos.slice(AQUECER).sort((a,b)=>a-b);custo=uteis[uteis.length>>1]??0;
  if(custo>.04&&uteis.length===MEDIR){if(leve||obra.semPlaca)pesado=true;else{leve=true;custo=0;tempos=[];}}
 }
 // Tudo cumprido: o selo do psi. No papel, carimbo azul do IPUSP; no escuro, pontos de luz.
 function selo(){
  g.save();g.translate(33,33);
  if(dia){g.rotate(-.05);g.fillStyle='#00509d';g.beginPath();g.roundRect(-17,-17,34,34,5);g.fill();g.fillStyle='#fff';g.font=PSI;g.textAlign='center';g.fillText('Ψ',0,8.5);}
  else{
   g.globalCompositeOperation='lighter';const luz=g.createRadialGradient(0,0,3,0,0,32);luz.addColorStop(0,'rgba(45,138,209,.5)');luz.addColorStop(1,'rgba(45,138,209,0)');g.fillStyle=luz;g.fillRect(-33,-33,66,66);
   for(const p of pontosDoSelo()){const v=.72+.28*Math.sin(fase*3+p.x*.35+p.y*.2);g.fillStyle=p.psi?`rgba(214,240,255,${v})`:`rgba(74,170,245,${v})`;const l=p.psi?1.25:1.35;g.fillRect(p.x-l/2,p.y-l/2,l,l);}
  }
  g.restore();
 }
 function rotulo(i,proje,f){
  const m=regiao[i],v=brilho[i],[ax,ay,lado]=obra&&i===4?ROTULO_EXT:ROTULOS[i],c=CORES[i],algum=Math.max(...brilho);
  // Os hemisférios são espelhados: aponta para o que está de frente.
  const [px,py,pz]=(obra?ANCORAS_TINTA:ANCORAS)[i];let p=proje(px,py,pz);if(p[2]>0)p=proje(px,py,-pz);
  const pct=m.naoLido?'?':Math.floor(m.pct*f)+'%'+(m.cumprido&&f>.99?' ✓':'');g.font=fonte(600,11.5);let w=g.measureText(m.nome).width;g.font=fonte(700,14);w=Math.max(w,g.measureText(pct).width);if(v>.3){g.font=fonte(600,11.5);w=Math.max(w,g.measureText(m.texto).width);}
  const x0=lim(lado==='right'?ax-w:lado==='center'?ax-w/2:ax,9,W-9-w),alto=v>.3?47:31,cx=x0+(lado==='center'?w/2:Math.min(16,w/2)),acima=p[1]<ay;
  g.globalAlpha*=v>.02?1:1-.45*algum;linha(p,[cx,acima?ay-12:ay+20],c,.65+.35*v);g.fillStyle=`rgb(${c})`;g.beginPath();g.arc(p[0],p[1],2.4+2*v,0,VOLTA);g.fill();
  if(v>.3){g.fillStyle=`rgba(${C.caixa},.92)`;g.strokeStyle=`rgba(${c},${v})`;g.lineWidth=1.2;g.shadowColor=`rgba(${c},${dia?.35:.8})`;g.shadowBlur=12*v;g.beginPath();g.roundRect(x0-7,ay-14,w+14,alto+5,7);g.fill();g.stroke();g.shadowBlur=0;}
  // Respingo por trás do texto: um halo de papel mantém a leitura.
  if(obra&&v<=.3){g.textAlign='left';g.strokeStyle=`rgba(${C.caixa},.85)`;g.lineWidth=3.5;g.lineJoin='round';g.font=fonte(600,11.5);g.strokeText(m.nome,x0,ay);g.font=fonte(700,14);g.strokeText(pct,x0,ay+15);}
  g.textAlign='left';g.font=fonte(600,11.5);g.fillStyle=`rgb(${C.texto})`;g.fillText(m.nome,x0,ay);g.font=fonte(700,14);g.fillStyle=`rgb(${c})`;g.fillText(pct,x0,ay+15);
  if(v>.3){g.font=fonte(600,11.5);g.fillStyle=`rgb(${m.cumprido?C.verde:C.ambar})`;g.fillText(m.texto,x0,ay+30);}
  g.globalAlpha=suave((t-1)/.8);zonas.push({i,x:x0-7,y:ay-14,w:w+14,h:alto+5});
 }
 function numero(f,cor){
  g.textAlign='right';g.shadowColor=`rgba(${cor},.9)`;g.shadowBlur=dia?0:14;g.fillStyle=`rgb(${C.numero})`;g.font=fonte(750,46);g.fillText(Math.floor(total*f)+'%',340,279);g.shadowBlur=0;
  g.font=fonte(700,11);g.fillStyle=`rgb(${cor})`;g.fillText('CONCLUÍDO',340,295);g.font=fonte(600,12.5);g.fillStyle=`rgb(${total===100?C.verde:C.ambar})`;g.fillText(dados.falta,340,312);
 }

 const parado=matchMedia('(prefers-reduced-motion:reduce)');
 // Em computador lento, a aquarela grande ocuparia a página metade do tempo: vira um
 // quadro parado, repintado só quando muda um número, a região apontada ou o tema.
 // Vale o tempo medido, e não o nome da placa: o Brave o esconde dos sites, mas não
 // das extensões, e há processador que dá conta sem placa.
 const quieto=()=>parado.matches||!discreto&&claro()&&pesado;
 let pintado='',calma=0,espera=0;
 function quadroParado(agora){
  // Enquanto a pessoa digita, espera: pintar a cada tecla prenderia o campo.
  if(agora<calma){clearTimeout(espera);espera=setTimeout(animar,calma-agora);return;}
  t=10;andar(1);for(let i=0;i<6;i++)brilho[i]=i===foco?1:0;onda=null;respingos=respingos.filter(x=>x.r===foco);for(const x of respingos)x.idade=9;
  tela.dataset.parado=parado.matches?'movimento reduzido':'pintura lenta';
  const agoraE=JSON.stringify([claro(),foco,total,dados.falta,regiao,respingos]);if(agoraE===pintado&&(!obra||obra===atelie(discreto,leve)))return;
  pintado=agoraE;desenhar();
 }
 function quadro(agora){
  pedido=0;if(!tela.isConnected)return;// fora da tela, para; volta em animar()
  const dt=Math.min(.1,(agora-antes)/1000);if(quieto()){antes=agora;quadroParado(agora);return;}pintado='';delete tela.dataset.parado;
  // 30 quadros por segundo bastam para um movimento lento.
  // Sem placa de vídeo a aquarela custa mais: no máximo metade do tempo desenhando.
  if((agora-antes)/1000<Math.max(.03,obra?Math.min(.25,custo*2):0)&&antes){animar();return;}antes=agora;
  andar(Math.min(1,dt*4));t+=dt;fase+=dt*(foco>=0?.45:1);// com o mouse numa região, desacelera
  for(let i=0;i<6;i++)brilho[i]+=((i===foco?1:0)-brilho[i])*Math.min(1,dt*7);
  if(!arrasto){alvo*=1-Math.min(1,dt*.9);alvoY*=1-Math.min(1,dt*.9);}giro+=(alvo-giro)*Math.min(1,dt*8);tomba+=(alvoY-tomba)*Math.min(1,dt*8);inclina+=((rato&&!arrasto?(rato.y/H-.5)*.25:0)-inclina)*Math.min(1,dt*4);
  if(onda&&fase-onda.t>1)onda=null;
  // Enquanto o mouse está na região, o respingo fica; depois seca e some.
  for(const x of respingos){x.idade+=dt;if(x.r!==foco)x.forca-=dt/.7;}respingos=respingos.filter(x=>x.forca>0);
  if(rato&&!arrasto)focar(achar(rato.x,rato.y));
  desenhar();animar();
 }
 // Números novos (calculadora do aluno): o desenho anda até eles.
 function andar(passo){
  if(!alvos)return;const ir=(de,para)=>Math.abs(para-de)<.4||passo===1?para:de+(para-de)*passo;let falta=false;
  total=ir(total,dados.pct);falta=total!==dados.pct;
  regiao.forEach((m,i)=>{if(m){m.pct=ir(m.pct,alvos[i].pct);falta||=m.pct!==alvos[i].pct;}});if(!falta)alvos=null;
 }
 function atualizar(novos){
  const antes=regiao;dados=novos;alvos=separar();descrever();
  regiao=alvos.map((m,i)=>m&&{...m,pct:antes[i]?.pct??0});
  // A região que avançou acende, ou respinga, por um instante.
  regiao.forEach((m,i)=>{if(!m||m.pct>=alvos[i].pct)return;brilho[i]=Math.max(brilho[i],.8);respingar(i);});
  if(quieto())calma=performance.now()+250;
  animar();
 }
 function animar(){if(!pedido&&visivel&&!document.hidden)pedido=requestAnimationFrame(quadro);}
 function focar(i){if(i===foco)return;foco=i;tela.dataset.regiao=i<0?'':REGIOES[i];tela.style.cursor=i>=0&&aoEscolher?'pointer':quieto()?'default':'grab';aoFocar?.(regiao[i]??null);if(i<0)return;if(rato&&!discreto)onda={r:i,x:rato.x,y:rato.y,t:fase};
  // Só espirra a região que já tem tinta. Sorteio novo a cada passada.
  if(regiao[i]?.pct>0)respingar(i);}
 function respingar(i){respingos=[...respingos.filter(x=>x.r!==i),{r:i,semente:1+Math.floor(Math.random()*9e4),idade:0,forca:1}].slice(-3);}
 const onde=e=>{const r=tela.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};};
 tela.addEventListener('pointermove',e=>{rato=onde(e);if(arrasto){if(Math.hypot(rato.x-arrasto.x,rato.y-arrasto.y)>4)moveu=true;if(moveu)({giro:alvo,tomba:alvoY}=arrastar(arrasto,rato.x,rato.y));}else if(quieto())focar(achar(rato.x,rato.y));animar();});
 tela.addEventListener('pointerdown',e=>{if(e.button)return;rato=onde(e);arrasto={...rato,giro,tomba};moveu=false;tela.setPointerCapture(e.pointerId);});
 tela.addEventListener('pointerup',e=>{if(!arrasto)return;arrasto=null;rato=onde(e);if(moveu)return;const i=achar(rato.x,rato.y);focar(i);if(i>=0)aoEscolher?.(REGIOES[i]);animar();});
 tela.addEventListener('pointercancel',()=>{arrasto=rato=null;});
 tela.addEventListener('pointerleave',e=>{if(arrasto)return;rato=null;
  // No toque, o dedo sai logo: a região tocada continua em destaque.
  if(e.pointerType!=='touch')focar(-1);animar();});
 document.addEventListener('visibilitychange',animar);
 // Rolado para fora ou com a janela minimizada, o desenho para.
 new IntersectionObserver(l=>{visivel=l.at(-1).isIntersecting;animar();}).observe(tela);
 if(dorme){tela.setAttribute('aria-hidden','true');return {tela,animar};}
 tela.setAttribute('role','img');
 function descrever(){tela.setAttribute('aria-label',`${dados.pct}% concluído, ${dados.falta}. ${dados.regioes.map(r=>`${r.nome}: ${r.naoLido?'':r.pct+'%, '}${r.texto}`).join('. ')}.`);}
 descrever();return {tela,animar,atualizar};
}
