// SA 50 — procedural lens. Local axis +Z points out through the front glass.
(()=>{
'use strict';
const hero=document.querySelector('.optic'), canvas=hero.querySelector('canvas'), img=hero.querySelector('img'),
 button=hero.querySelector('button'), slider=hero.querySelector('input'), label=hero.querySelector('output');
function videoFallback(){
 const v=document.createElement('video');
 v.muted=true;v.playsInline=true;v.preload='auto';
 const calm=matchMedia('(prefers-reduced-motion:reduce)');
 let resume=!calm.matches;
 v.src='assets/optic.mp4';
 canvas.replaceWith(v);
 function update(){
  slider.value=100*Math.min(v.currentTime,8);
  slider.setAttribute('aria-valuetext',Math.min(v.currentTime,8).toFixed(1)+' of 8 seconds');
  label.textContent=v.currentTime<2?'01 / Focus':v.currentTime<5.6?'02 / Inside the lens':'03 / Portrait';
  button.className=v.paused?'':'playing';
  button.setAttribute('aria-label',v.paused?(v.ended?'Replay animation':'Play animation'):'Pause animation');
 }
 function run(){v.play().catch(update)}
 v.onloadeddata=()=>{hero.classList.add('supported');update();if(resume)run()};
 v.onerror=()=>{hero.classList.remove('supported');v.remove()};
 v.onplay=v.onpause=v.ontimeupdate=v.onended=update;
 slider.oninput=()=>{resume=false;v.pause();v.currentTime=slider.value/100;update()};
 button.onclick=()=>{resume=v.paused;if(resume){if(v.ended||v.currentTime>=8)v.currentTime=0;run()}else v.pause()};
 calm.onchange=()=>{resume=false;v.pause()};
 if(window.IntersectionObserver)new IntersectionObserver(([e])=>{
  if(!e.isIntersecting)v.pause();else if(resume&&!v.ended&&v.readyState>=2)run()
 }).observe(hero)
}
const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});
if(!gl)return videoFallback();
if(!window.ResizeObserver||!window.IntersectionObserver)return videoFallback();
try{
const vertex=`#version 300 es
precision highp float;
in vec3 pos,nor;
in vec2 uv;
in float metal,groupId;
out vec3 N,P;
out vec2 tex;
flat out int m;
uniform vec4 pose;
uniform vec4 motion;
uniform float radius;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  vec3 p=pos,n=nor;
  tex=uv;m=int(metal+.5);
  if(m==7){
    // Each blade pivots about a pin on the perimeter of the diaphragm.
    p.xy=rot(-motion.z*1.26)*(p.xy-vec2(.69,0))+vec2(.69,0);
    p.xy=rot(groupId)*p.xy;
    tex.y=length(p.xy);p.z+=.0009*groupId;
  }
  float g=m==7?2.:groupId;
  float spin=g==1.?motion.y:g==3.?-.33*motion.y:g==2.?.14*motion.y:0.;
  p.xy=rot(spin)*p.xy; n.xy=rot(spin)*n.xy;
  p.z+=motion.x*(g-1.5)*.92;
  p.yz=rot(pose.x)*p.yz; n.yz=rot(pose.x)*n.yz;
  p.xz=rot(pose.y)*p.xz; n.xz=rot(pose.y)*n.xz;
  p.xy=rot(pose.z)*p.xy; n.xy=rot(pose.z)*n.xy;
  P=p;N=n;
  float w=1.-p.z*.109;
  gl_Position=vec4(p.xy*radius+vec2(pose.w,motion.w)*w,-.15*p.z,w);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 N,P;
in vec2 tex;
flat in int m;
uniform sampler2D front,band,portrait;
uniform vec4 motion;
uniform float lightPos,show;
out vec4 outColor;
float bell(float v,float width){float a=v/width;return exp(-a*a);}
float strip(float x,float center,float width){return bell(x-center,width);}
vec3 studio(vec3 r){
 float x=r.x+.26*r.y+.11*lightPos;
 float a=strip(x,-.56,.18)*.75+strip(x,-.77,.045)*.54+strip(x,.56,.11)*.5;
 float b=strip(r.y,.68,.16)*1.1+strip(r.y,-.5,.075)*.6;
 return vec3(.81,.89,1.)*a*(.6+.4*r.y)+vec3(1.,.97,.9)*b*(.6-.36*r.x)
 + vec3(.83,.86,1.)*pow(max(0.,-r.z),5.)*.46;
}
void main(){
 vec3 n=normalize(N),v=normalize(vec3(0,0,9.17)-P);
 if(dot(n,v)<0.) n=-n;
 vec3 r=reflect(-v,n);
 float rim=pow(1.-max(0.,dot(n,v)),3.);
 float key=max(0.,dot(n,normalize(vec3(-.56,.8,.45))));
 vec3 env=studio(r);
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
 vec3 col=vec3(.051,.057,.067)+vec3(.107)*key+env*.19+rim*.18;
 if(m==1)col=vec3(.19+.2*key)+env*.87+rim*.25;
 if(m==2)col=vec3(.99,.832,.035)*(.69+.28*key)+env*.135;
 if(m==3){
   float f=tex.x*168.;
   float rib=.5+.5*sin(f*6.28318);
   float fine=1.-smoothstep(.24,.55,fwidth(f));
   col=col*(.82+.53*(rib-.5)*fine)+vec3(.17*key+.12*rim)*pow(rib,4.)*fine;
 }
 if(m==4||m==5){
   vec4 t=m==4?texture(front,tex):texture(band,tex);
   col=mix(col*.83,t.rgb*(.79+.25*key),t.a);
 }
 if(m==6){
   // Multicoated convex glass with reflected strip lights and internal reflections.
   float d=length(tex);
   vec2 q=tex-.26*v.xy+vec2(.1*lightPos,0.);
   float l=length(q+vec2(.12,-.1));
   float a=atan(q.y,q.x);
   vec3 coat=vec3(.055,.289,.48)*bell(l-.7,.16)*(.52+.48*sin(a*3.+.55))
     +vec3(.407,.13,.67)*bell(length(q-vec2(.11,.09))-.74,.07)*max(0.,-q.y)
     +vec3(.10,.67,.64)*bell(l-.87,.025)*max(0.,q.y);
   float shine=strip(q.x+.43*q.y,-.16,.12)*smoothstep(.15,.8,q.y)*.68+
     strip(q.x+.43*q.y,-.39,.028)*smoothstep(.2,.68,q.y)*.62+
     bell(length(q-vec2(.38,-.38)),.095)*.45;
   vec2 pin=q-vec2(.25-.165*lightPos,.275);
   shine+=.68*bell(length(pin*vec2(.75,1.25)),.034)+.22*bell(length(pin),.093);
   coat+=vec3(.97,.47,.09)*bell(length(q+vec2(.04,.06))-.595,.012)*smoothstep(.3,.64,q.x);
   col=vec3(.008,.016,.033)+coat+env*.09+shine*.79+vec3(.09,.17,.24)*rim;
   outColor=vec4(col*(1.-.87*show),(.16+.27*d*d)*(1.-.84*show));return;
 }
 if(m==7){
   if(tex.y>.763)discard;
   col=vec3(.035,.047,.063)+vec3(.27,.30,.35)*tex.x+env*.07;
   col*=smoothstep(0.,.035,tex.x)*.8+.2;
 }
 if(m==8){
   vec2 at=vec2(.5,.414)+tex*vec2(.232,-.232);
   vec3 photo=texture(portrait,at).rgb;
   col=mix(vec3(.003,.006,.012),photo*1.06,show);
 }
 if(m==9)col*=.31+.37*tex.y;
 if(m==10)col=vec3(.91,.18,.08);
 outColor=vec4(col+grain*.019,1.);
}`;
function compile(type,source){
 const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;
}
const prog=gl.createProgram();
gl.attachShader(prog,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,fragment));
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
const loc=name=>gl.getUniformLocation(prog,name);
const U=Object.fromEntries(['pose','motion','radius','show','lightPos'].map(k=>[k,loc(k)]));
const tau=Math.PI*2,{cos,sin}=Math;
function upload(unit,name,image){
 gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
 gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.uniform1i(loc(name),unit);
}
function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
const face=surface(1536,1536);face.translate(768,768);face.textAlign='center';face.textBaseline='middle';
function engrave(str,angle,step,size,ink='#f6f6ef'){
 face.fillStyle=ink;face.font='bold '+size+'px Arial';
 Array.from(str).forEach((s,i)=>{face.save();face.rotate(angle+(i-(str.length-1)/2)*step);face.fillText(s,0,-634);face.restore()})
}
engrave('SHAHRUKH ASIF',0,.092,63);
engrave('50 mm   1 : 1.4',Math.PI,.066,53);
engrave('S A   /   0 1',tau*.75,.051,43,'#ffe600');
engrave('Ø 77',tau*.25,.073,46);
for(let i=0;i<180;i++){face.rotate(tau/180);face.fillStyle=i%15?'#797a80':'#ddd';face.fillRect(-1,-690,2,i%15?7:16)}
upload(0,'front',face.canvas);
const scale=surface(4096,192);scale.textAlign='center';scale.font='500 57px Arial';
for(let i=0;i<160;i++){
 const x=i*25.6;scale.fillStyle=i%10?'#eee':'#ffe600';
 scale.fillRect(x,0,3,i%5?27:59);
 if(i%10==0)scale.fillText(['1.4','2','2.8','4','5.6','8','11','16'][i/10%8],x,135)
}
upload(1,'band',scale.canvas);
const spare=surface(2,2);upload(2,'portrait',spare.canvas);
let ready=false;
function loadPhoto(){if(!img.naturalWidth)return;const c=surface(1024,1024);c.drawImage(img,0,0,1024,1024);upload(2,'portrait',c.canvas);ready=true;lastDraw=-1;wake()}
const verts=[],indices=[];
function vertexAt(x,y,z,nx,ny,nz,u,v,m,g){verts.push(x,y,z,nx,ny,nz,u,v,m,g)}
function quad(i){indices.push(i,i+1,i+2,i+1,i+2,i+3)}
// Lathe a separate chamfered metal profile for each rotating or sliding assembly.
function lathe(g,m,r0,z0,r1,z1){
 const start=verts.length/10,dr=r1-r0,dz=z1-z0,L=Math.hypot(dr,dz);
 for(let i=0;i<=120;i++){
   const a=tau*i/120,c=cos(a),s=sin(a);
   for(let j=0;j<2;j++){
    const r=j?r1:r0,x=c*r,y=s*r;
    let u=i/120,v=1-j;
    if(m==4){u=.5+.5*x;v=.5-.5*y}
    if(m==8){u=x/.69;v=y/.69}
    if(m==5)u=1-u;
    vertexAt(x,y,j?z1:z0,c*dz/L,s*dz/L,-dr/L,u,v,m,g)
   }
   if(i)quad(start+(i-1)*2)
 }
}
function ring(g,m,R,r,z,w,b=.009){
 b=Math.min(b,w*.35,(R-r)*.35);
 lathe(g,0,r,z,R-b,z);lathe(g,m==2?2:1,R-b,z,R,z+b);
 lathe(g,m,R,z+b,R,z+w-b);
 lathe(g,m==2?2:1,R,z+w-b,R-b,z+w);
 lathe(g,m==3||m==5?0:m,R-b,z+w,r,z+w);
 lathe(g,9,r,z+w,r,z)
}
ring(0,1,.77,.53,-.98,.092);
ring(0,0,.824,.52,-.887,.15);
ring(0,3,.88,.54,-.733,.12);
ring(0,2,.881,.57,-.608,.026);
ring(0,0,.9,.68,-.58,.144);
ring(0,1,.89,.68,-.432,.032);
lathe(0,8,.7,-.345,0,-.345);
ring(1,5,.93,.76,-.378,.242);
ring(1,0,.928,.76,-.132,.048);
ring(1,2,.935,.76,-.079,.019);
ring(1,3,.962,.76,-.055,.409);
ring(1,0,.961,.76,.36,.057);
ring(1,1,.95,.76,.42,.023);
ring(2,0,.965,.709,.461,.152);
ring(2,2,.97,.748,.618,.034);
ring(2,3,.982,.75,.659,.084);
ring(3,0,1,.751,.765,.127);
ring(3,3,.999,.747,.895,.052);
ring(3,0,1,.745,.949,.051);
lathe(3,4,.985,1.002,.742,1.002);
ring(3,1,.746,.73,.984,.021);
for(let i=0;i<7;i++)ring(3,9,.736-i*.01,.721-i*.01,.956-i*.027,.026,.002);
ring(0,9,.715,.645,-.367,.13);
// Nine sliding tapered iris leaves.
for(let k=0;k<9;k++){
 let i=verts.length/10;
 for(let j=0;j<=32;j++){
   const t=j/32,x=.87-1.27*t,y=.045+.24*t*t;
   vertexAt(x,y,.514,0,0,1,0,t,7,k*tau/9);
   vertexAt(x,y+.55*(1-.36*t),.515,0,0,1,1,t,7,k*tau/9);
   if(j)quad(i+(j-1)*2)
 }
}
const opaque=indices.length;
function glass(g,z,R,h){
 for(let j=0;j<12;j++){
  const start=verts.length/10;
  for(let i=0;i<=96;i++){
   const a=i*tau/96;
   for(let l=0;l<2;l++){
    const f=(j+l)/12,x=f*cos(a),y=f*sin(a);
    vertexAt(R*x,R*y,z+h*(1-f*f),2*h*x/R,2*h*y/R,1,x,y,6,g);
   }
   if(i)quad(start+(i-1)*2)
  }
 }
}
glass(1,-.18,.755,.12);glass(2,.546,.754,.155);glass(3,.757,.67,.154);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
for(const [name,size,offset] of [['pos',3,0],['nor',3,3],['uv',2,6],['metal',1,8],['groupId',1,9]]){
 const a=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,40,offset*4)
}
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW);
gl.enable(gl.DEPTH_TEST);
const clamp=v=>Math.max(0,Math.min(1,v)), smooth=(a,b,v)=>{let x=clamp((v-a)/(b-a));return x*x*(3-2*x)};
let px=0,py=0,sx=0,sy=0,frame=0,start=0,time=0,lastDraw=-1,inside=true;
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
let play=!reduce.matches,quality=1,slowFrames=0;
function draw(t){
 const intro=1-smooth(0,1.65,t), split=smooth(1.35,3.42,t)-smooth(4.18,6.22,t),
 turn=smooth(4.35,6.76,t),open=smooth(6.12,7.86,t),flash=smooth(5.64,6.14,t)-smooth(6.14,6.86,t);
 const settle=1-turn;
 const zoom=.578-.251*split+.213*open-.016*intro;
 gl.uniform4f(U.pose,.27*settle+.16*split+.145*intro+py*.16,-(-.56*settle-.54*split-.29*intro+px*.24),.23*settle+.16*split-.16*intro,0);
 gl.uniform4f(U.motion,split,1.22*intro+2.37*smooth(1.33,5.95,t)-2.37*turn,.22-.22*flash+.78*open,.074*settle);
 gl.uniform1f(U.radius,zoom);gl.uniform1f(U.show,ready?smooth(6.02,7.54,t):0);gl.uniform1f(U.lightPos,1.55*sin(.85*t-.7)+px);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.disable(gl.BLEND);gl.drawElements(gl.TRIANGLES,opaque,gl.UNSIGNED_INT,0);
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 gl.depthMask(false);gl.drawElements(gl.TRIANGLES,indices.length-opaque,gl.UNSIGNED_INT,opaque*4);gl.depthMask(true);
 slider.value=t*100;slider.setAttribute('aria-valuetext',t.toFixed(1)+' of 8 seconds');
 const caption=t<2?'01  /  Focus':t<5.6?'02  /  Inside the lens':'03  /  Portrait';if(label.textContent!==caption)label.textContent=caption;
}
function controls(){
 button.setAttribute('aria-label',play?'Pause animation':time>=8?'Replay animation':'Play animation');
 button.className=play?'playing':'';
}
function step(now){
 frame=0;if(!inside||document.hidden)return;
 const dt=start?Math.min(.15,(now-start)/1000):0;start=now;
 if(play && dt>.035 && quality>.62 && ++slowFrames>=10){
   quality*=.77;slowFrames=0;resize();return
 }
 if(play){time=Math.min(8,time+dt);if(time>=8){play=false;controls()}}
 let d=1-Math.exp(-dt*7);
 px+=(sx-px)*d;py+=(sy-py)*d;
 const t=time;
 if(t!==lastDraw||Math.abs(px-sx)+Math.abs(py-sy)>.0001){draw(t);lastDraw=t}
 if(play||Math.abs(px-sx)+Math.abs(py-sy)>.001)frame=requestAnimationFrame(step);
 else start=0
}
function wake(){if(!frame&&inside&&!document.hidden)frame=requestAnimationFrame(step)}
function resize(){
 const side=Math.min(1080,Math.round(canvas.clientWidth*Math.min(1.75,devicePixelRatio)*quality));
 if(!side||canvas.width===side&&canvas.height===side)return;
 canvas.width=canvas.height=side;gl.viewport(0,0,side,side);lastDraw=-1;wake()
}
button.onclick=()=>{if(time>=8)time=0;play=!play;controls();wake()};
slider.oninput=()=>{play=false;time=+slider.value/100;controls();wake()};
hero.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||reduce.matches)return;
 sx=e.clientX/innerWidth-.5;sy=e.clientY/innerHeight-.5;wake()
});
hero.onpointerleave=()=>{sx=sy=0;wake()};
addEventListener('scroll',()=>{
 if(reduce.matches||!inside||!play)return;
 time=Math.max(time,8*smooth(.02,.48,scrollY/hero.offsetHeight));wake()
},{passive:true});
document.addEventListener('visibilitychange',()=>{start=0;wake()});
reduce.onchange=()=>{play=false;time=px=py=sx=sy=0;lastDraw=-1;controls();wake()};
new IntersectionObserver(([e])=>{inside=e.isIntersecting;start=0;wake()}).observe(hero);
new ResizeObserver(resize).observe(canvas);
canvas.addEventListener('webglcontextlost',()=>{inside=false;hero.classList.remove('supported');videoFallback()});
if(img.complete)loadPhoto();else img.addEventListener('load',loadPhoto,{once:true});
resize();controls();draw(0);hero.classList.add('supported');
}catch(error){console.warn('Lens rendering unavailable',error);videoFallback()}
})();
