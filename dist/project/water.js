'use strict';

for(const canvas of document.querySelectorAll('#water-surface,[data-water]')){
 const projectSurface=canvas.id==='water-surface';
 const host=canvas.parentElement;
 const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
 const root = document.documentElement;
 let frame = 0;
 let previous = -100;
 let motionTime = 0;
 let lighting = null;
 let flashAt = -10;
 let shown = true;

 const fragment = `
 precision mediump float;
 uniform vec2 u_size;
 uniform float u_time;
 uniform float u_scroll;
 uniform float u_pulse;

 vec2 hashCell(vec2 cell) {
  vec3 p = fract(vec3(cell.xyx) * vec3(.1031,.1030,.0973));
  p += dot(p,p.yzx + 33.33);
  return fract((p.xx+p.yz)*p.zy);
 }

 float caustic(vec2 p, float time) {
  vec2 grid = floor(p), local = fract(p);
  float first=10., second=10.;
  for (int y=-1;y<=1;y++) {
   for (int x=-1;x<=1;x++) {
    vec2 n=vec2(float(x),float(y)), h=hashCell(grid+n);
    vec2 cell=n+.5+.36*sin(h*6.28318+time)-local;
    float d=dot(cell,cell);
    second=min(second,max(first,d));
    first=min(first,d);
   }
  }
  return 1.-smoothstep(.018,.15,second-first);
 }

 void main() {
  vec2 uv=gl_FragCoord.xy/u_size;
  vec2 p=(uv-.5)*vec2(u_size.x/u_size.y,1.);
  float air=uv.y;
  float t=u_time*.41;
  vec2 ripple=vec2(p.x*6.8,(1.-air)*7.5+u_scroll*.22);
  ripple += .34*vec2(sin(p.y*17.+p.x*5.+t),sin(p.x*14.-p.y*8.-t*.8));
  ripple += .13*vec2(sin(p.x*26.-p.y*15.+t*1.4),sin(p.y*30.+p.x*17.+t));
  float web=caustic(ripple,t);
  float crossing=caustic(ripple*.67+vec2(.3,-.45),t+.9);
  float water=pow(web,2.2)*(.42+.58*crossing)+crossing*.21;
  float rayX=p.x-.31+(1.-air)*.63;
  float rays=pow(max(0.,.51+.49*sin(rayX*20.+sin(t)*.56+sin(rayX*6.7)*.77)),8.);
  rays*=exp(-abs(rayX)*2.1)*pow(air,1.06);
  float pool=exp(-length(vec2((p.x-.28)*1.72,(air-1.02)*1.42)));
  float glint=water*(.32+.68*pow(air,1.45))*(.37+.63*pool);
  vec3 sea=mix(vec3(.064,.168,.213),vec3(.143,.329,.383),pow(air,1.4)*(.36+.64*pool));
  sea+=vec3(.075,.192,.205)*(glint*.72+rays*.67);
  sea*=.91+.09*(1.-smoothstep(.18,.94,abs(p.x)));
  float lamp=exp(-3.9*length(vec2(p.x-.12,air-.54)));
  sea+=vec3(.13,.32,.33)*lamp*u_pulse;
  gl_FragColor=vec4(sea,1.);
 }
 `;

 function initLighting() {
  const gl = canvas.getContext('webgl',{alpha:false,depth:false,antialias:false,powerPreference:'low-power'});
  if (!gl) return null;
  const vertex = 'attribute vec2 a_point; void main(){gl_Position=vec4(a_point,0.,1.);}';
  const program = gl.createProgram();
  const shaders = [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]].map(([type,source])=>{
   const shader=gl.createShader(type);
   gl.shaderSource(shader,source);
   gl.compileShader(shader);
   gl.attachShader(program,shader);
   return shader;
  });
  gl.linkProgram(program);
  for (const shader of shaders) gl.deleteShader(shader);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const position=gl.getAttribLocation(program,'a_point');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  return {
   gl,
   size:gl.getUniformLocation(program,'u_size'),
   time:gl.getUniformLocation(program,'u_time'),
   depth:gl.getUniformLocation(program,'u_scroll'),
   pulse:gl.getUniformLocation(program,'u_pulse')
  };
 }

 function paint(time) {
  frame=0;
  if (!shown||document.hidden||!lighting||!canvas.getClientRects().length) return;
  const animated=!reducedMotion.matches;
  if (time-previous>=32||!animated) {
   if (animated&&previous>=0) motionTime+=Math.min(time-previous,80)*.001;
   previous=time;
   const {gl,size,time:clock,depth,pulse}=lighting;
   const ratio=Math.min(.74,960/Math.max(innerWidth,innerHeight));
   const width=Math.max(1,Math.round(canvas.clientWidth*ratio));
   const height=Math.max(1,Math.round(canvas.clientHeight*ratio));
   if (canvas.width!==width||canvas.height!==height) {
    canvas.width=width;
    canvas.height=height;
    gl.viewport(0,0,width,height);
   }
   gl.uniform2f(size,width,height);
   gl.uniform1f(clock,motionTime);
   gl.uniform1f(depth,animated?scrollY/Math.max(innerHeight,1):0);
   const flashAge=motionTime-flashAt;
   gl.uniform1f(pulse,animated&&flashAge>=0&&flashAge<.55 ? Math.sin(Math.PI*flashAge/.55)*.58 : 0);
   root.style.setProperty('--type-glint', (47+Math.sin(motionTime*.61)*26).toFixed(1)+'%');
   root.style.setProperty('--type-glow',(.13+(.5+.5*Math.cos(motionTime*.87))*.18).toFixed(3));
   gl.drawArrays(gl.TRIANGLES,0,3);
  }
  if (animated) schedule();
 }
 function schedule() {
  if (!frame&&shown&&lighting&&!document.hidden) frame=requestAnimationFrame(paint);
 }
 function show() {
  try {lighting=initLighting()}
  catch {lighting=null}
  (projectSurface?root:host).classList.toggle('live-water',Boolean(lighting));
  schedule();
 }
 canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  lighting=null;
  (projectSurface?root:host).classList.remove('live-water');
 });
 canvas.addEventListener('webglcontextrestored',show);
 const marketing = document.getElementById('marketing');
 const spotlight = new IntersectionObserver(([entry])=>{
  if (!entry.isIntersecting||document.hidden) return;
  flashAt=motionTime;
  spotlight.disconnect();
  schedule();
 },{rootMargin:'0px 0px -40% 0px'});
 if(marketing)spotlight.observe(marketing);
 new ResizeObserver(schedule).observe(canvas);
 if(window.parent!==window){
  addEventListener('message',event=>{
   if(event.source!==window.parent||event.origin!==(location.protocol==='file:'?'null':location.origin))return;
   if(event.data==='bts:hidden')shown=false;
   else if(event.data==='bts:visible'){shown=true;schedule()}
  });
 }
 document.addEventListener('visibilitychange',schedule);
 addEventListener('resize',schedule);
 addEventListener('scroll',schedule,{passive:true});
 reducedMotion.addEventListener('change',schedule);
 show();
}
