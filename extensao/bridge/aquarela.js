// O cérebro do tema claro, pintado em aquarela com traço de sumi-e, sem preto:
// a tinta de cada região carrega conforme o requisito avança. Desenho puro, em
// WebGL2 e sem biblioteca; quem anima, responde ao mouse e escreve os rótulos é
// cerebro.js. Sem WebGL2, criarAquarela devolve null e ficam os pontinhos.
const VOLTA=Math.PI*2,lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
// Cada região vai de uma cor à outra, na ordem de REGIOES (cerebro.js).
const P1=['#12a150','#1767d2','#e3186f','#f7820a','#6b2fd0','#00a08f'],P2=['#a9c913','#22b8e6','#ff5f86','#ffb700','#b83ad6','#25c49a'];
// Mesma divisão do regiao() da 1ª passada, sem a ondulação: x e y na esfera.
export const regiaoPintada=(x,y)=>x<-.58?2:y<-.04-.2*(x+.2)?3:x>.06?0:1;
const F=.66;// dobras largas: poucas pinceladas, forma mais solta
const dobra=(x,y,z)=>{z=Math.abs(z);x+=.13*Math.sin(6*F*y+2*z)+.09*Math.sin(9*F*z+1);y+=.13*Math.sin(6.5*F*x+3*F*z+1);return Math.sin(9.5*F*x+1.9*Math.sin(5.6*F*y+1.3))+Math.sin(10*F*y+1.9*Math.sin(6.2*F*z+.7))+Math.sin(9*F*z+1.8*Math.sin(5.9*F*x+2));};
const corpo=(x,y,z)=>{const f=dobra(x,y,z),r=1-.055*Math.exp(-f*f*9)-.19*Math.exp(-((z/.1)**2))*lim(y+.45);let Y=y*(y<0?.74:.95)*r;
 if(y<-.15&&x>-.3&&x<.75)Y-=.17*Math.sin((x+.3)/1.05*Math.PI)*lim(Math.abs(z)*1.7);Y-=.05*lim((x-.45)*5);return [x*1.32*r,Y+.12,z*.98*r];};
const cerebelo=(x,y,z)=>{const r=1-.05*Math.pow(Math.abs(Math.cos(y*9)),6);return [-.86+x*.42*r,-.6+y*.3,z*.6*r];};
const tronco=(x,y,z)=>{const h=(1-y)/2,a=Math.atan2(z,x),q=(.18-.05*h)*Math.min(1,Math.sqrt(1-y*y)*2.2);return [-.28-h*.16+Math.cos(a)*q,-.42-h*.85,Math.sin(a)*q];};
// O mesmo ruído dos programas, para o que só varia devagar: fica pronto nos vértices.
const fr=x=>x-Math.floor(x),acaso=(x,y,z)=>{x=fr(x*.3183+.1)*17;y=fr(y*.3183+.1)*17;z=fr(z*.3183+.1)*17;return fr(x*y*z*(x+y+z));};
function ruido(x,y,z){
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),s=t=>t*t*(3-2*t),u=s(x-i),v=s(y-j),w=s(z-k),m=(a,b,t)=>a+(b-a)*t;
 return m(m(m(acaso(i,j,k),acaso(i+1,j,k),u),m(acaso(i,j+1,k),acaso(i+1,j+1,k),u),v),m(m(acaso(i,j,k+1),acaso(i+1,j,k+1),u),m(acaso(i,j+1,k+1),acaso(i+1,j+1,k+1),u),v),w);
}
const manchas=([x,y,z],e,d)=>{x=x*e+d;y=y*e+d;z=z*e+d;return ruido(x,y,z)*.5+ruido(x*2.1+3,y*2.1+3,z*2.1+3)*.27+ruido(x*4.3+7,y*4.3+7,z*4.3+7)*.23;};
function malha(){
 const v=[],idx=[];
 for(const [fn,parte,N,M] of [[corpo,0,220,140],[cerebelo,4,70,70],[tronco,5,32,40]]){
  const base=v.length/16,ps=[],ns=[];
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const t=j/M*Math.PI,y=Math.cos(t),q=Math.sin(t),a=i/N*VOLTA,s=[q*Math.cos(a),y,q*Math.sin(a)];ps.push([s,fn(...s)]);ns.push([0,0,0]);}
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;for(const t of [[a,b,c],[b,d,c]]){idx.push(...t.map(n=>n+base));const [p,q,r]=t.map(n=>ps[n][1]),u=q.map((w,k)=>w-p[k]),w=r.map((e,k)=>e-p[k]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];for(const m of t)for(let k=0;k<3;k++)ns[m][k]+=n[k];}}
  for(let j=0;j<=M;j++){const a=j*(N+1),b=a+N;for(let k=0;k<3;k++)ns[a][k]=ns[b][k]=ns[a][k]+ns[b][k];}
  ps.forEach(([s,p],i)=>{const n=ns[i],l=Math.hypot(...n)||1;v.push(p[0],p[1],p[2],n[0]/l,n[1]/l,n[2]/l,s[0],s[1],s[2],parte,manchas(p,2.6,2),manchas(p,6,9),manchas(p,6,30),manchas(p,2.1,50),manchas(p,2.3,20),manchas(p,1.7,90));});
 }
 return [new Float32Array(v),new Uint32Array(idx)];
}
const VS=`#version 300 es
precision highp float;in vec3 p,n,s;in float parte;in vec4 r1;in vec2 r2;uniform vec4 rot;uniform vec4 cena;uniform vec2 tam;
out vec3 vn,vs,vp;out vec4 v1;out vec2 v2;flat out float vparte;
vec3 vira(vec3 q){float X=q.x*rot.x+q.z*rot.y,Z=-q.x*rot.y+q.z*rot.x;return vec3(X,q.y*rot.z-Z*rot.w,q.y*rot.w+Z*rot.z);}
void main(){vec3 q=vira(p);float k=5./(5.+q.z);vec2 e=vec2(cena.x+q.x*cena.z*k,cena.y-q.y*cena.z*k);gl_Position=vec4(e.x/tam.x*2.-1.,1.-e.y/tam.y*2.,q.z/3.,1.);vn=vira(n);vs=s;vp=p;vparte=parte;v1=r1;v2=r2;}`;
const RUIDO=`
float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float no(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return no(p)*.5+no(p*2.1+3.)*.27+no(p*4.3+7.)*.15+no(p*8.7+1.)*.08;}
`;
// 1ª passada: quanto pigmento cai em cada ponto (aguada e pincelada), em absorção de luz.
const FS=`#version 300 es
precision highp float;in vec3 vn,vs,vp;in vec4 v1;in vec2 v2;flat in float vparte;layout(location=0)out vec4 aguada;layout(location=1)out vec4 pincel;layout(location=2)out vec4 forma;
uniform vec3 cores[6],cores2[6];uniform vec2 corte[6];uniform float brilho[6],tom[6];uniform float algum,esc;
${RUIDO}
float dobra(vec3 q){float x=q.x,y=q.y,z=abs(q.z);const float F=${F};x+=.13*sin(6.*F*y+2.*z)+.09*sin(9.*F*z+1.);y+=.13*sin(6.5*F*x+3.*F*z+1.);return sin(9.5*F*x+1.9*sin(5.6*F*y+1.3))+sin(10.*F*y+1.9*sin(6.2*F*z+.7))+sin(9.*F*z+1.8*sin(5.9*F*x+2.));}
int regiao(vec3 q){if(vparte>4.5)return 5;if(vparte>3.5)return 4;float o=.05*sin(q.y*11.+q.z*4.),u=.05*sin(q.x*10.+2.);
 if(q.x+o<-.58)return 2;if(q.y+u<-.04-.2*(q.x+.2))return 3;return q.x+o>.06?0:1;}
void main(){
 vec3 n=normalize(vn);float px=esc,m=v1.x,m2=v1.y;
 int r=regiao(vs+(vec3(m2,v1.z,0.)-.5)*.22);
 float f=vparte<.5?dobra(vs):vparte<4.5?cos(vs.y*4.6+.7*sin(vs.x*2.6)+.4):1.;
 float d=vparte<4.5?abs(f)/max(length(vec2(dFdx(f),dFdy(f))),.0001):99.;
 float luz=dot(n,normalize(vec3(-.4,.75,-.6)));
 float ordem=vp.x*.55+vp.y*.8+(m2-.45)*.34;
 float cheio=smoothstep(-.012,.012,corte[r].x-ordem),curso=smoothstep(-.012,.012,corte[r].y-ordem)*(1.-cheio);
 float foco=mix(1.,mix(.42,1.38,brilho[r]),algum);
 vec3 c=mix(cores[r],cores2[r],smoothstep(.36,.62,m));vec3 A=-log(clamp(c,.03,.995));
 // Aguada: cheia na sombra e junto às dobras, quase papel onde a luz bate.
 float vale=vparte<.5?exp(-f*f*2.2):exp(-f*f*3.)*.6;
 float q=mix(1.15,.42,smoothstep(-.35,.95,luz))*(.45+1.1*smoothstep(.22,.72,m2))+vale*.5*smoothstep(.3,.6,m);
 // Pinceladas largas e meio secas: o papel aparece entre as cerdas.
 float ang=(float(r)*1.3+.4+m*2.2),lado=dot(vp.xy,vec2(-sin(ang),cos(ang))),ao=dot(vp.xy,vec2(cos(ang),sin(ang)));
 float risco=no(vec3(lado*24.,ao*1.7,float(r)*7.))*.6+no(vec3(lado*52.,ao*2.6,float(r)*3.))*.4,seco=smoothstep(.44,.66,v1.w);
 q*=mix(1.,smoothstep(.36,.6,risco)*1.15,seco*.93)*(.82+.36*risco);
 float dens=(cheio*q+curso*.3*q+(1.-cheio-curso)*.045)*foco*tom[r];
 aguada=vec4(A*dens/3.,cheio+.45*curso);
 // Pincelada: engrossa, afina e falha como o pincel meio seco; cada uma na cor da região, mais carregada.
 float pressao=smoothstep(.25,.7,v2.x),larg=(vparte<.5?mix(.2,8.5,pressao*pressao*pressao):mix(.3,4.2,pressao*pressao))*px*(1.+.45*brilho[r]);
 float t=1.-smoothstep(larg*.55,larg+.8*px,d);
 float cerda=no(vec3(d/px*1.5*sign(f)+40.,vp.x*3.,vp.y*3.+vp.z*3.));t*=mix(1.,smoothstep(.25,.62,cerda),.8*(1.-pressao)+.3)*smoothstep(.36,.5,v2.y);
 vec3 C=-log(clamp(mix(cores[r],cores2[r],.25)*vec3(.62,.6,.74),.03,.995));
 pincel=vec4(C*t*mix(.34,1.,max(cheio,curso*.7))*foco/3.,1.);
 // Corpo do desenho e parte pintada da região apontada: só mancha onde já há tinta.
 forma=vec4(1.,brilho[r]*cheio,0.,1.);
}`;
// 2ª passada: a água. Borra, sangra uma cor na outra, escurece a borda e granula no papel.
const VQ=`#version 300 es
out vec2 u;void main(){u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(u*2.-1.,0.,1.);}`;
// O papel não muda: fibras, manchas e ondulações são calculadas uma vez só.
const FP=`#version 300 es
precision highp float;in vec2 u;layout(location=0)out vec4 a;layout(location=1)out vec4 b;layout(location=2)out vec4 c;uniform vec2 tam;uniform float esc;
${RUIDO}
void main(){vec2 s=u*tam/esc;
 a=vec4(fb(vec3(s*.05,1.)),fb(vec3(s*.05,9.)),no(vec3(s*.33,3.)),no(vec3(s*.33,8.)));
 b=vec4(fb(vec3(s*.017,71.)),fb(vec3(s*.017,79.)),no(vec3(s*.9,5.))*.6+no(vec3(s*2.1,2.))*.4,fb(vec3(s*.035,40.)));
 c=vec4(fb(vec3(s*.04,21.)),fb(vec3(s*.065,60.)),fb(vec3(s*.0165,120.)),fb(vec3(s*.03,140.)));}`;
const FQ=`#version 300 es
precision highp float;in vec2 u;out vec4 cor;uniform sampler2D ta,tp,tf,tr,na,nb,nc;uniform vec3 corFoco;uniform vec2 tam;uniform float esc,foco,solto;uniform vec4 onda;
${RUIDO}
vec4 L(sampler2D t,vec2 p,float l){vec2 e=exp2(l)*.6/tam;return .25*(textureLod(t,p+e*vec2(1,.4),l)+textureLod(t,p+e*vec2(-.4,1),l)+textureLod(t,p+e*vec2(-1,-.4),l)+textureLod(t,p+e*vec2(.4,-1),l));}
void main(){
 // Borrões em proporção ao tamanho do desenho, e não aos pontos da tela.
 float ml=log2(esc),z=ml-1.32;
 vec2 s=u*tam/esc;vec4 ra=textureLod(na,u,0.),rb=textureLod(nb,u,0.),rc=textureLod(nc,u,0.);vec2 w=ra.xy-.46,w2=ra.zw-.5,w3=rb.xy-.46;
 vec2 p=u+(w*15.+w2*1.8+w3*30.)*esc/tam,pt=u+(w*4.+w2*1.+w3*13.)*esc/tam;
 vec4 a=textureLod(ta,p,max(0.,1.3+z)),b=L(ta,p,4.+z),c=L(ta,p+w*14.*esc/tam,5.6+z);
 float papel=rb.z;
 float borda=a.a*(1.-smoothstep(.45,1.,b.a));
 vec3 A=mix(a.rgb,b.rgb,.38)*(1.+1.15*borda);
 // Água que escapou do contorno.
 A+=c.rgb*(1.-a.a)*smoothstep(.5,.66,rb.w)*.62;
 // Região apontada: a tinta molha o papel e deixa a marca da água na beirada.
 float molha=0.,fora=1.-smoothstep(.35,.75,textureLod(tf,p,.8).r);
 if(foco>0.){
  vec2 pm=u+w*30.*esc/tam;molha=.4*L(tf,pm,4.6+ml).g+.6*L(tf,pm,5.8+ml).g;float frente=molha*1.25+(rc.x-.46)*.42*smoothstep(0.,.12,molha),lim=mix(.6,.34,foco);
  float poca=smoothstep(lim,lim+.035,frente)*smoothstep(0.,.25,foco)*fora,beira=poca*(1.-smoothstep(lim+.02,lim+.1,frente));
  A+=-log(clamp(corFoco,.03,.995))/3.*(poca*(.16+.62*smoothstep(lim,.62,frente))*(.55+.85*rc.y)+beira*.3);
 }
 // Respingo: jatos e gotas viram tinta de verdade, com borda carregada e miolo aguado.
 vec2 pr=u+(w*5.+w2*1.5)*esc/tam;float g0=textureLod(tr,pr,.6).a*fora;
 if(g0>.1){vec4 g1=L(tr,pr,2.4);A+=g1.rgb/max(g1.a,.02)*smoothstep(.12,.5,g0)*(.22+1.05*smoothstep(.34,.66,rc.y)*L(tr,pr,4.2).a+.62*(1.-smoothstep(.35,.95,g1.a)));}
 // Onda de tinta que sai do ponto onde o mouse entrou.
 float anel=exp(-pow((length(s-onda.xy+w*16.)-onda.z)/7.,2.))*onda.w;A*=1.+anel*.9;
 A*=1.38*(.78+.44*papel);
 vec4 t=textureLod(tp,pt,max(0.,.5+z)),t2=L(tp,p,max(0.,2.6+z));
 A+=t.rgb*(.8+.35*papel)+t2.rgb*.28;
 // Contorno: pincel largo em volta do corpo, que engrossa, falha e deixa as cerdas à mostra.
 float co=textureLod(tf,pt,.8).r,m1=co>.3?L(tf,pt,3.9+ml).r:0.,g=rc.z,pres=smoothstep(.38,.6,g),ate=mix(.52,.97,pres*pres);
 float faixa=smoothstep(.3,.7,co)*(1.-smoothstep(ate-.07,ate,m1))*smoothstep(.36,.43,g);
 if(faixa>0.){
  float cerdas=no(vec3(m1*26.,s*.05))*.6+no(vec3(m1*60.,s*.09))*.4;faixa*=mix(smoothstep(.34,.56,cerdas),1.,smoothstep(.5,.72,rc.w)*.85);
  vec4 pe=L(ta,p,3.4+z);A+=(normalize(pe.rgb+1e-4)+vec3(.16,.16,.08))*faixa*(.7+.5*cerdas)*mix(.12,.8,smoothstep(.1,.5,pe.a))*mix(1.,mix(.5,1.15,smoothstep(.0,.3,textureLod(tf,p,3.5+z).g)),foco);
 }
 // Pingos: herdam a cor do que está perto.
 vec4 longe=textureLod(ta,u,7.+z);float livre=1.-smoothstep(.0,.3,textureLod(tf,u,4.+z).r);
 if(livre>0.&&longe.a>.03)for(int k=0;k<2;k++){float g=k==0?21.:11.;vec2 q=s/g,i=floor(q);float h=hh(vec3(i,3.+float(k)));if(h>(k==0?.8:.87)){vec2 o=.3+.4*vec2(hh(vec3(i,11.)),hh(vec3(i,17.)));float raio=(.05+.2*pow(hh(vec3(i,23.)),2.))*(1.+.25*(no(vec3(s*.5,2.))-.5)),dd=length(q-i-o);
  float gota=smoothstep(raio,raio-.05,dd)*(.55+.6*smoothstep(raio*.5,raio,dd));A+=normalize(longe.rgb+1e-4)*gota*.34*livre*smoothstep(.03,.14,longe.a)*(1.+foco*1.8*smoothstep(.02,.12,molha))*(.4+h);}}
 // Sem moldura (ficha do aluno), a tinta some antes da beira do papel.
 if(solto>0.){vec2 e=min(u,1.-u)*tam/esc;A*=smoothstep(0.,16.,min(e.x,e.y));}
 cor=vec4(exp(-A*3.),1.);
}`;

// Respingo de uma região: jatos que afinam e terminam em gota, gotas soltas e uma névoa.
// x: {r, semente, idade (s), forca 0..1}. Sai da borda do desenho para fora.
const BORDAS=[[0,0,112,74,-.45,1.15],[0,0,112,74,-1.75,1],[0,0,112,74,-2.95,.95],[0,0,112,74,1.05,1.1],[-74,54,38,27,2.75,1.5],[-34,92,17,36,1.75,1.7]];
const tinta=(r,m)=>{const a=rgb(P1[r]),b=rgb(P2[r]);return `rgb(${a.map((v,i)=>Math.round(Math.min(1,-Math.log(Math.max(.03,Math.min(.995,v+(b[i]-v)*m)))/3)*255)).join()})`;};
function respingar(g,{r,semente,idade,forca},cx,cy,k){
 let q=semente*7919%2147483647||1;const z=()=>(q=q*16807%2147483647)/2147483647,[ox,oy,rx,ry,dir,abre]=BORDAS[r];g.globalAlpha=forca;
 const X=cx+ox*k,Y=cy+(oy+4)*k,gota=(x,y,t,a,est=1)=>{g.beginPath();g.ellipse(x,y,t*est,t/Math.sqrt(est),a,0,VOLTA);g.fill();};
 for(let i=0;i<25;i++){
  const u=((i+z()*2.4)/26*2-1)*(.75+.25*z()),a=dir+u*abre,ca=Math.cos(a),sa=Math.sin(a),borda=1/Math.hypot(ca/rx,sa/ry),atraso=z()*.1,e=1-Math.exp(-Math.max(0,idade-atraso)*8.5),longo=z()**2.4,comp=(5+72*longo*(1-.45*Math.abs(u)))*k*e,base=(4+13*z()*z()+5*longo)*k,pesc=(.7+1.1*z())*k,ponta=(1.1+3.4*z()*z()+longo*1.6)*k,curva=(z()-.5)*.55;
  g.fillStyle=tinta(r,z()*.75);const n=12,L=[],R=[];let x=X+ca*(borda-22)*k,y=Y+sa*(borda-22)*k,t=a;const passo=(comp+22*k)/n;
  for(let j=0;j<=n;j++){const h=j/n,l=(base*(1-h)**1.9+pesc)*Math.min(1,e*1.6)*(1+.25*Math.sin(h*9+i));L.push([x-Math.sin(t)*l,y+Math.cos(t)*l]);R.push([x+Math.sin(t)*l,y-Math.cos(t)*l]);if(j<n){x+=Math.cos(t)*passo;y+=Math.sin(t)*passo;t+=curva/n;}}
  g.beginPath();[...L,...R.reverse()].forEach((p,j)=>j?g.lineTo(...p):g.moveTo(...p));g.fill();gota(x,y,ponta*e,t,1.35);
  // Gotas que se soltaram da ponta.
  const soltas=Math.floor(z()*3.6);let d=ponta+3*k;for(let j=0;j<soltas;j++){d+=(3+11*z())*k*e;const tm=(.6+2.3*z()*z())*k*Math.min(1,e*1.3),f=t+(z()-.5)*.25;gota(x+Math.cos(f)*d,y+Math.sin(f)*d,tm,f,1+.9*z());}
 }
 for(let i=0;i<46;i++){const a=dir+(z()*2-1)*abre*1.12,ca=Math.cos(a),sa=Math.sin(a),e=1-Math.exp(-Math.max(0,idade-z()*.14)*7),d=1/Math.hypot(ca/rx,sa/ry)+(8+88*z()**1.5)*e;g.fillStyle=tinta(r,z());gota(X+ca*d*k,Y+sa*d*k,(.35+1.5*z()**4)*k*e,a,1+z());}
 g.globalAlpha=1;
}
const compilar=(gl,vs,fs)=>{
 const pr=gl.createProgram();
 for(const [tipo,fonte] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(tipo);gl.shaderSource(o,fonte);gl.compileShader(o);gl.attachShader(pr,o);}
 gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error('Aquarela: '+gl.getProgramInfoLog(pr));
 const guardados={};return {pr,u:n=>guardados[n]??=gl.getUniformLocation(pr,n)};
};
const textura=(gl,i,w,h,niveis=Math.floor(Math.log2(Math.max(w,h)))+1)=>{
 const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,niveis,gl.RGBA8,w,h);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const e of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,e,gl.CLAMP_TO_EDGE);return t;
};
// k: tamanho em relação ao cérebro grande. ordens[r]: quanto cada ponto da região
// r demora a encher, em ordem crescente; dela sai até onde a tinta chega.
export function criarAquarela(W,H,k,escala,ordens){
 const w=Math.round(W*escala),h=Math.round(H*escala),tela=document.createElement('canvas');tela.width=w;tela.height=h;
 const gl=tela.getContext('webgl2',{antialias:false,alpha:false});if(!gl)return null;
 // Computador sem placa de vídeo (o processador faz o papel dela): já começa menor.
 const e=gl.getExtension('WEBGL_debug_renderer_info'),semPlaca=/swiftshader|llvmpipe|basic render/i.test(gl.getParameter(e?.UNMASKED_RENDERER_WEBGL??gl.RENDERER));
 if(semPlaca&&escala>1.1){gl.getExtension('WEBGL_lose_context')?.loseContext();return criarAquarela(W,H,k,1.1,ordens);}
 const forma=compilar(gl,VS,FS),agua=compilar(gl,VQ,FQ),px=escala*(k<1?.62:1),cores=P1.flatMap(rgb),cores2=P2.flatMap(rgb);
 const corpoVao=gl.createVertexArray(),telaVao=gl.createVertexArray();gl.bindVertexArray(corpoVao);
 const [v,idx]=malha();gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
 for(const [n,t,o] of [['p',3,0],['n',3,12],['s',3,24],['parte',1,36],['r1',4,40],['r2',2,56]]){const l=gl.getAttribLocation(forma.pr,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,t,gl.FLOAT,false,64,o);}
 const quadro=gl.createFramebuffer(),prof=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,quadro);
 for(let i=0;i<3;i++)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,textura(gl,i,w,h),0);
 gl.bindRenderbuffer(gl.RENDERBUFFER,prof);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,prof);gl.drawBuffers([0,1,2].map(i=>gl.COLOR_ATTACHMENT0+i));
 const papel=document.createElement('canvas'),g=papel.getContext('2d');papel.width=W*2;papel.height=H*2;g.scale(2,2);textura(gl,3,W*2,H*2);
 {
  const fibras=compilar(gl,VQ,FP),q=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,q);for(let i=0;i<3;i++)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,textura(gl,4+i,w,h,1),0);
  gl.drawBuffers([0,1,2].map(i=>gl.COLOR_ATTACHMENT0+i));gl.viewport(0,0,w,h);gl.bindVertexArray(telaVao);gl.useProgram(fibras.pr);gl.uniform2f(fibras.u('tam'),w,h);gl.uniform1f(fibras.u('esc'),px);gl.drawArrays(gl.TRIANGLES,0,3);gl.deleteFramebuffer(q);gl.deleteProgram(fibras.pr);
 }
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.viewport(0,0,w,h);gl.cullFace(gl.FRONT);
 const corte=(r,p)=>p<=0?-9:p>=99.9?9:ordens[r][Math.floor(p/100*(ordens[r].length-1))];
 let molhado='';
 function molhar(lista,cx,cy){
  // Depois de assentar, o respingo não muda: não é pintado de novo.
  const chave=lista.map(x=>[x.r,x.semente,Math.min(1.6,x.idade).toFixed(2),x.forca.toFixed(2)]).join('|');if(chave===molhado)return;molhado=chave;
  g.clearRect(0,0,W,H);for(const x of lista)respingar(g,x,cx,cy,k);
  gl.activeTexture(gl.TEXTURE3);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,papel);gl.generateMipmap(gl.TEXTURE_2D);
 }
 // giro: cossenos e senos da vista. feito e curso: 0 a 100 por região.
 return {tela,semPlaca,desenhar({giro,cx,cy,esc,feito,curso,brilho,onda,respingos}){
  const foco=Math.max(...brilho);molhar(respingos,cx,cy);
  gl.bindFramebuffer(gl.FRAMEBUFFER,quadro);gl.bindVertexArray(corpoVao);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  let u=forma.u;gl.useProgram(forma.pr);gl.uniform4f(u('rot'),...giro);gl.uniform4f(u('cena'),cx,cy,esc,0);gl.uniform2f(u('tam'),W,H);gl.uniform1f(u('esc'),px);
  gl.uniform3fv(u('cores'),cores);gl.uniform3fv(u('cores2'),cores2);gl.uniform2fv(u('corte'),feito.flatMap((p,r)=>[corte(r,p),corte(r,curso[r])]));gl.uniform1fv(u('brilho'),brilho);gl.uniform1f(u('algum'),foco);
  // Quanto mais avançado o requisito, mais carregada a tinta.
  gl.uniform1fv(u('tom'),feito.map(p=>.8+.28*p/100));
  gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_INT,0);
  for(let i=0;i<3;i++){gl.activeTexture(gl.TEXTURE0+i);gl.generateMipmap(gl.TEXTURE_2D);}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(telaVao);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
  u=agua.u;gl.useProgram(agua.pr);['ta','tp','tf','tr','na','nb','nc'].forEach((n,i)=>gl.uniform1i(u(n),i));gl.uniform2f(u('tam'),w,h);gl.uniform1f(u('esc'),px);gl.uniform1f(u('foco'),foco);gl.uniform1f(u('solto'),k<1?1:0);gl.uniform3fv(u('corFoco'),rgb(P1[brilho.indexOf(foco)]));
  const z=escala/px;gl.uniform4f(u('onda'),(onda?.x??0)*z,(H-(onda?.y??0))*z,(onda?.raio??0)*z,onda?.forca??0);
  gl.drawArrays(gl.TRIANGLES,0,3);
 }};
}
