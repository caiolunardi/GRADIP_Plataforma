// Cérebro holográfico: mostra quanto do curso foi cumprido. Cada região é um
// requisito e acende na proporção já feita; a escolha das regiões é só visual,
// sem sentido anatômico. Desenho puro: os números vêm prontos de progresso()
// (conferencia.js), e os mesmos valores estão em texto nos cartões abaixo.
const W=350,H=320,VOLTA=Math.PI*2,CIANO='79,216,255',VERDE='75,231,160',AMBAR='255,196,84',CLARO='235,250,255',APAGADO='120,160,185';
// Ordem das regiões: frente, topo, trás, baixo, cerebelo e tronco.
export const REGIOES=['obrigatorias','eletivas','livres','estagio','ext','aac'];
const CORES=['72,213,151','92,178,255','255,134,200','255,181,71','182,156,255','95,230,224'];
const ANCORAS=[[1.02,.55,.55],[-.2,1.02,.35],[-1.28,.35,.3],[.45,-.5,.85],[-.95,-.72,.4],[-.42,-1.2,0]];
const ROTULOS=[[340,40,'right'],[122,22,'center'],[10,70,'left'],[340,202,'right'],[10,214,'left'],[128,292,'center']];
const lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),suave=x=>1-(1-lim(x))**3;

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
  l.push({x:x*1.32*r,y:Y+.12,z:z*.98*r,r:y<-.02-.2*(x+.2)&&x>-.55&&Math.abs(z)>.3?3:x>.22?0:x>-.62&&y>.02?1:2,s:sorteio(),f:sulco?1:.4});
 }
 for(let i=0;i<900;i++){const a=sorteio()*VOLTA,y=Math.round((sorteio()*2-1)*7)/7.4,q=Math.sqrt(1-y*y);l.push({x:-.86+q*Math.cos(a)*.42,y:-.6+y*.29,z:q*Math.sin(a)*.6,r:4,s:sorteio(),f:.8});}
 for(let i=0;i<420;i++){const h=sorteio(),a=Math.round(sorteio()*16)/16*VOLTA;l.push({x:-.28-h*.16+Math.cos(a)*(.17-.05*h),y:-.42-h*.85,z:Math.sin(a)*(.17-.05*h),r:5,s:1-h,f:.8});}
 // Cada região acende a partir de um canto, e não salpicada.
 for(let r=0;r<6;r++){const d=l.filter(p=>p.r===r);for(const p of d)p.o=p.x*.55+p.y*.8+p.s*.32;d.sort((a,b)=>a.o-b.o).forEach((p,i)=>{p.o=i/d.length*100;});}
 return l;
}

// Sem regiões, o cérebro aparece adormecido: só a forma, sem números.
// dados: {pct, falta, regioes:[{chave,nome,pct,emCurso,texto,cumprido}]}
export function criarCerebro(dados,aoEscolher){
 pontos??=criarPontos();
 const tela=document.createElement('canvas'),g=tela.getContext('2d'),dpr=Math.max(2,Math.min(3,devicePixelRatio||1));tela.width=W*dpr;tela.height=H*dpr;tela.className='cerebro';
 const dorme=!dados.regioes.length,regiao=REGIOES.map(k=>dados.regioes.find(x=>x.chave===k)??null),cor=dados.pct===100?VERDE:CIANO,brilho=[0,0,0,0,0,0],zonas=[];
 const proj=new Float32Array(pontos.length*3),fonte=(p,t)=>`${p} ${t}px system-ui,-apple-system,"Segoe UI",Arial,sans-serif`;
 // Um estilo por cor e transparência, em 24 passos: evita montar 10 mil textos por quadro.
 const estilos=new Map(),estilo=(c,a)=>{const n=Math.max(0,Math.min(24,Math.round(a*24))),k=c+n;let v=estilos.get(k);if(!v)estilos.set(k,v=`rgba(${c},${n/24})`);return v;};
 let foco=-1,rato=null,giro=0,alvo=0,arrasto=null,moveu=false,inclina=0,t=0,fase=0,antes=0,onda=null,pedido=0,visivel=true;
 const linha=(a,b,c,al)=>{g.strokeStyle=`rgba(${c},${al})`;g.lineWidth=1;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();};

 function achar(x,y){
  const z=zonas.find(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h);if(z)return z.i;
  const votos=[0,0,0,0,0,0];
  pontos.forEach((p,i)=>{if(proj[i*3+2]>.25)return;const d=(proj[i*3]-x)**2+(proj[i*3+1]-y)**2;if(d<200)votos[p.r]+=1/(d+12);});
  const m=Math.max(...votos),i=votos.indexOf(m);return m>0&&regiao[i]?i:-1;
 }
 function desenhar(){
  const f=suave(t/2.2),yaw=-.32+Math.sin(fase*VOLTA/26)*.62+giro,pitch=.13+Math.sin(fase*VOLTA/17)*.07+inclina,esc=86*(.7+.3*suave(t/.7));
  const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch),proje=(x,y,z)=>{const X=x*a+z*b,Z=-x*b+z*a,P=y*d+Z*c,k=5/(5+P);return [172+X*esc*k,134-(y*c-Z*d)*esc*k,P,k];};
  g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
  let q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#06131d');q.addColorStop(1,'#030c13');g.fillStyle=q;g.fillRect(0,0,W,H);
  g.fillStyle=`rgba(${cor},.10)`;for(let y=12;y<H;y+=17)for(let x=12;x<W;x+=17)g.fillRect(x,y,1,1);
  g.globalCompositeOperation='lighter';q=g.createRadialGradient(172,130,10,172,130,150);q.addColorStop(0,`rgba(${cor},.17)`);q.addColorStop(1,`rgba(${cor},0)`);g.fillStyle=q;g.fillRect(0,0,W,H);
  const algum=Math.max(...brilho);
  // Clarão por trás da região em foco.
  brilho.forEach((v,i)=>{if(v<.02)return;const [x,y]=proje(ANCORAS[i][0]*.8,ANCORAS[i][1]*.8,ANCORAS[i][2]*(proje(...ANCORAS[i])[2]<0?1:-1)),n=g.createRadialGradient(x,y,2,x,y,82);n.addColorStop(0,`rgba(${CORES[i]},${.34*v})`);n.addColorStop(1,`rgba(${CORES[i]},0)`);g.fillStyle=n;g.fillRect(0,0,W,H);});
  for(let i=0;i<pontos.length;i++){
   const p=pontos[i],X=p.x*a+p.z*b,Z=-p.x*b+p.z*a,P=p.y*d+Z*c,k=5/(5+P),x=172+X*esc*k,y=134-(p.y*c-Z*d)*esc*k;proj[i*3]=x;proj[i*3+1]=y;proj[i*3+2]=P;
   const v=brilho[p.r],frente=lim(.62-P*.62,.09,1),m=regiao[p.r],feito=(m?.pct??0)*f,curso=feito+(m?.emCurso??0)*f;
   let c1=dorme?CIANO:APAGADO,al=frente*(dorme?.5:.4)*p.f,s=1.05*k;
   if(p.o<feito){c1=CORES[p.r];al=frente*p.f;s=1.35*k;if(p.s>.985){c1=CLARO;s+=.8+.8*Math.sin(fase*4+p.x*9);}else if(feito-p.o<4&&m.pct<100){c1=CLARO;al=frente*(.6+.4*Math.sin(fase*5));s=1.7*k;}}
   else if(p.o<curso){c1=AMBAR;al=frente*(.5+.3*Math.sin(fase*4-p.o*.1));s=1.3*k;}
   if(v>.02){s*=1+.4*v;al=Math.min(1,al*(1+.8*v)+.1*v*frente);if(i%3===0){const h=s*2.4;g.fillStyle=estilo(CORES[p.r],.13*v*frente);g.beginPath();g.arc(x,y,h,0,VOLTA);g.fill();}}
   else if(algum>.02)al*=1-.55*algum;
   if(onda&&onda.r===p.r){const e=Math.abs(Math.hypot(x-onda.x,y-onda.y)-(fase-onda.t)*170);if(e<9){c1=CLARO;al=Math.min(1,al+.7*(1-e/9));s+=1;}}
   if(al<.02)continue;g.fillStyle=estilo(c1,al);g.fillRect(x-s/2,y-s/2,s,s);
  }
  // Pulsos correndo pelas dobras já acesas.
  for(let i=0;i<9;i++){const n=fase*2+i*.3,j=(i*577+Math.floor(n)*131)%8600,p=pontos[j],w=n%1;if(p.o>(regiao[p.r]?.pct??0)*f||proj[j*3+2]>.2)continue;g.strokeStyle=`rgba(${CORES[p.r]},${(1-w)*.8})`;g.lineWidth=1;g.beginPath();g.arc(proj[j*3],proj[j*3+1],2+w*13,0,VOLTA);g.stroke();}
  g.globalCompositeOperation='source-over';g.fillStyle='rgba(0,0,0,.13)';for(let y=0;y<H;y+=3)g.fillRect(0,y,W,1);
  if(dorme)return;
  const surge=suave((t-1)/.8);numero(f);g.globalAlpha=surge;zonas.length=0;
  [0,1,2,3,4,5].sort((x,y)=>brilho[x]-brilho[y]).forEach(i=>{if(regiao[i])rotulo(i,proje,f);});g.globalAlpha=1;
 }
 function rotulo(i,proje,f){
  const m=regiao[i],v=brilho[i],[ax,ay,lado]=ROTULOS[i],c=CORES[i],algum=Math.max(...brilho);
  // Os hemisférios são espelhados: aponta para o que está de frente.
  let p=proje(...ANCORAS[i]);if(p[2]>0)p=proje(ANCORAS[i][0],ANCORAS[i][1],-ANCORAS[i][2]);
  const pct=Math.floor(m.pct*f)+'%'+(m.cumprido&&f>.99?' ✓':'');g.font=fonte(600,11.5);let w=g.measureText(m.nome).width;g.font=fonte(700,14);w=Math.max(w,g.measureText(pct).width);if(v>.3){g.font=fonte(600,11.5);w=Math.max(w,g.measureText(m.texto).width);}
  const x0=lim(lado==='right'?ax-w:lado==='center'?ax-w/2:ax,9,W-9-w),alto=v>.3?47:31,cx=x0+(lado==='center'?w/2:Math.min(16,w/2)),acima=p[1]<ay;
  g.globalAlpha*=v>.02?1:1-.45*algum;linha(p,[cx,acima?ay-12:ay+20],c,.65+.35*v);g.fillStyle=`rgb(${c})`;g.beginPath();g.arc(p[0],p[1],2.4+2*v,0,VOLTA);g.fill();
  if(v>.3){g.fillStyle='rgba(4,14,22,.88)';g.strokeStyle=`rgba(${c},${v})`;g.lineWidth=1.2;g.shadowColor=`rgba(${c},.8)`;g.shadowBlur=12*v;g.beginPath();g.roundRect(x0-7,ay-14,w+14,alto+5,7);g.fill();g.stroke();g.shadowBlur=0;}
  g.textAlign='left';g.font=fonte(600,11.5);g.fillStyle='#e6f2f8';g.fillText(m.nome,x0,ay);g.font=fonte(700,14);g.fillStyle=`rgb(${c})`;g.fillText(pct,x0,ay+15);
  if(v>.3){g.font=fonte(600,11.5);g.fillStyle=m.cumprido?`rgb(${VERDE})`:`rgb(${AMBAR})`;g.fillText(m.texto,x0,ay+30);}
  g.globalAlpha=suave((t-1)/.8);zonas.push({i,x:x0-7,y:ay-14,w:w+14,h:alto+5});
 }
 function numero(f){
  g.textAlign='right';g.shadowColor=`rgba(${cor},.9)`;g.shadowBlur=14;g.fillStyle='#fff';g.font=fonte(750,46);g.fillText(Math.floor(dados.pct*f)+'%',340,279);g.shadowBlur=0;
  g.font=fonte(700,11);g.fillStyle=`rgb(${cor})`;g.fillText('CONCLUÍDO',340,295);g.font=fonte(600,12.5);g.fillStyle=dados.pct===100?`rgb(${VERDE})`:`rgb(${AMBAR})`;g.fillText(dados.falta,340,312);
 }

 const parado=matchMedia('(prefers-reduced-motion:reduce)');
 function quadro(agora){
  pedido=0;if(!tela.isConnected)return;// fora da tela, para; volta em animar()
  const dt=Math.min(.1,(agora-antes)/1000);
  // 30 quadros por segundo bastam para um movimento lento.
  if(dt<.03&&antes){animar();return;}antes=agora;
  if(parado.matches){t=10;for(let i=0;i<6;i++)brilho[i]=i===foco?1:0;onda=null;desenhar();return;}
  t+=dt;fase+=dt*(foco>=0?.45:1);// com o mouse numa região, desacelera
  for(let i=0;i<6;i++)brilho[i]+=((i===foco?1:0)-brilho[i])*Math.min(1,dt*7);
  if(!arrasto){alvo*=1-Math.min(1,dt*.9);}giro+=(alvo-giro)*Math.min(1,dt*8);inclina+=((rato&&!arrasto?(rato.y/H-.5)*.25:0)-inclina)*Math.min(1,dt*4);
  if(onda&&fase-onda.t>1)onda=null;
  if(rato&&!arrasto)focar(achar(rato.x,rato.y));
  desenhar();animar();
 }
 function animar(){if(!pedido&&visivel&&!document.hidden)pedido=requestAnimationFrame(quadro);}
 function focar(i){if(i===foco)return;foco=i;tela.dataset.regiao=i<0?'':REGIOES[i];tela.style.cursor=i<0?'grab':'pointer';if(i>=0&&rato)onda={r:i,x:rato.x,y:rato.y,t:fase};}
 const onde=e=>{const r=tela.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};};
 tela.addEventListener('pointermove',e=>{rato=onde(e);if(arrasto){const d=rato.x-arrasto.x;if(Math.abs(d)>4)moveu=true;if(moveu)alvo=arrasto.giro+d*.013;}else if(parado.matches)focar(achar(rato.x,rato.y));animar();});
 tela.addEventListener('pointerdown',e=>{if(e.button)return;rato=onde(e);arrasto={x:rato.x,giro};moveu=false;tela.setPointerCapture(e.pointerId);});
 tela.addEventListener('pointerup',e=>{if(!arrasto)return;arrasto=null;rato=onde(e);if(moveu)return;const i=achar(rato.x,rato.y);focar(i);if(i>=0)aoEscolher?.(REGIOES[i]);animar();});
 tela.addEventListener('pointercancel',()=>{arrasto=null;});
 tela.addEventListener('pointerleave',()=>{if(arrasto)return;rato=null;focar(-1);animar();});
 document.addEventListener('visibilitychange',animar);
 // Rolado para fora ou com a janela minimizada, o desenho para.
 new IntersectionObserver(l=>{visivel=l.at(-1).isIntersecting;animar();}).observe(tela);
 if(dorme){tela.setAttribute('aria-hidden','true');return {tela,animar};}
 tela.setAttribute('role','img');
 tela.setAttribute('aria-label',`${dados.pct}% concluído, ${dados.falta}. ${dados.regioes.map(r=>`${r.nome}: ${r.pct}%, ${r.texto}`).join('. ')}.`);
 return {tela,animar};
}
