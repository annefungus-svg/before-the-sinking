'use strict';
const $=id=>document.getElementById(id),T=window.THREE;
let gameTimedUiPaused=false;
const gameTimers=new Set();
function startGameTimer(timer){
 timer.endsAt=performance.now()+timer.remaining;
 timer.handle=setTimeout(()=>{
  gameTimers.delete(timer);
  timer.callback();
 },timer.remaining);
}
function setGameTimeout(callback,remaining){
 const timer={callback,remaining,endsAt:0,handle:0};
 gameTimers.add(timer);
 if(!gameTimedUiPaused)startGameTimer(timer);
 return timer;
}
function clearGameTimeout(timer){
 if(!gameTimers.delete(timer))return;
 clearTimeout(timer.handle);
}
function pauseGameTimers(paused){
 if(gameTimedUiPaused===paused)return;
 gameTimedUiPaused=paused;
 for(const timer of gameTimers){
  if(paused){
   clearTimeout(timer.handle);
   timer.remaining=Math.max(0,timer.endsAt-performance.now());
  }else startGameTimer(timer);
 }
}
const canvas=$('sea'),cam=new T.PerspectiveCamera(61,1,.075,420);
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}
catch{ $('start').disabled=true;$('cover').querySelector('p').textContent='当前设备未能开启三维显示，可观看故事分镜。';throw Error('WebGL unavailable') }
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
const scene=new T.Scene();scene.background=new T.Color(0x235962);scene.fog=new T.FogExp2(0x235962,.035);
function texture(url,color){const tex=new T.TextureLoader().load(url);if(color)tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex}
const ship=buildShip(T,texture(woodURL,true),texture(grainURL,false));
const boxes=ship.solids.map(m=>new T.Box3().setFromObject(m));
// Batch repeated timbers and cargo for mobile rendering.
const waterClock={value:0};
function shadeUnderwater(material){
 material.onBeforeCompile=shader=>{
  shader.uniforms.waterClock=waterClock;
  shader.vertexShader='varying vec3 underwaterPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   vec4 underwaterWorld=vec4(transformed,1.0);
   #ifdef USE_INSTANCING
    underwaterWorld=instanceMatrix*underwaterWorld;
   #endif
   underwaterPoint=(modelMatrix*underwaterWorld).xyz;
   #include <project_vertex>`);
  shader.fragmentShader='uniform float waterClock; varying vec3 underwaterPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 waterUV=underwaterPoint.xz;
   float ripples=sin(waterUV.x*.72+sin(waterUV.y*.43+waterClock*.74))+
                 cos(waterUV.y*.66+sin(waterUV.x*.51-waterClock*.65));
   float bands=pow(max(0.0,1.0-abs(ripples)),5.0);
   float grain=sin(dot(underwaterPoint,vec3(20.3,32.4,26.2)));
   outgoingLight*=1.0+grain*.045;
   outgoingLight+=diffuseColor.rgb*vec3(.11,.53,.63)*bands*.23;
   #include <opaque_fragment>`);
 };
 return material;
}
const groups=new Map();
for(const m of ship.root.children){const k=m.geometry.uuid+m.material.uuid;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m)}
for(const material of new Set(ship.root.children.map(mesh=>mesh.material)))shadeUnderwater(material);
for(const list of groups.values()){const mesh=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);list.forEach((m,i)=>mesh.setMatrixAt(i,m.matrixWorld));mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh)}
const ambient=new T.HemisphereLight(0x9fc4cf,0x243037,.4);scene.add(ambient);
const sun=new T.DirectionalLight(0x97c1d3,.32);sun.position.set(-7,15,-8);scene.add(sun);
// The surrounding sediment meets the arrival depth and slopes into the exposed hold.
function bedHeight(x,z){
 const edge=Math.max((Math.abs(x)-32)/12,(Math.abs(z)-86)/20);
 return 11.58+2.04*T.MathUtils.smoothstep(edge,0,1)+.035*Math.sin(x*.12+z*.09)
}
const eyeClearance=.52;
const floor=new T.PlaneGeometry(1800,1800,110,110);floor.rotateX(-Math.PI/2);
const p=floor.attributes.position,colors=[];
for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.sin(x*2.41+z*.6)*.038+Math.sin(z*.63+x*.35)*.12;
const localX=Math.sign(x)*900*(Math.abs(x)/900)**1.65,localZ=Math.sign(z)*900*(Math.abs(z)/900)**1.65;
 p.setXYZ(i,localX,bedHeight(localX,localZ),localZ);const c=new T.Color(0x7d8271).multiplyScalar(.84+r);colors.push(c.r,c.g,c.b)}
floor.setAttribute('color',new T.Float32BufferAttribute(colors,3));floor.computeVertexNormals();scene.add(new T.Mesh(floor,shadeUnderwater(new T.MeshStandardMaterial({vertexColors:true,roughness:1}))));
let randomSeed=135;function rnd(){randomSeed=(1664525*randomSeed+1013904223)>>>0;return randomSeed/4294967296}
const stonePalette=[0x554e41,0x686456,0x71695c,0x565950];
for(let k=0;k<4;k++){
 const stones=new T.InstancedMesh(wornStone(T,k+1),new T.MeshStandardMaterial({color:stonePalette[k],roughness:1,metalness:0}),70),temp=new T.Object3D();
 for(let i=0;i<stones.count;i++){const size=.09+rnd()*.65;const x=(rnd()-.5)*164,z=(rnd()-.5)*220;temp.position.set(x,bedHeight(x,z)+size*.08,z);temp.scale.set(size*(.85+rnd()*.45),size*(.52+rnd()*.48),size*(.69+rnd()*.55));temp.rotation.set(rnd()*.45,rnd()*6,rnd()*.27);temp.updateMatrix();stones.setMatrixAt(i,temp.matrix)}
 scene.add(stones)
}
// A repeated ripple field and a soft contact shadow anchor the hull to the seabed.
const bed=document.createElement('canvas');bed.width=bed.height=256;
const ctx=bed.getContext('2d'),ripple=ctx.createImageData(256,256);
for(let j=0;j<256;j++)for(let i=0;i<256;i++){
 const u=i*Math.PI/128,v=j*Math.PI/128;
 const ridge=Math.sin(7*v+1.3*Math.sin(u*2)+.5*Math.cos(3*u+2*v));
 const n=204+ridge*14+9*rnd()+7*Math.sin(u*2+v);
 const k=(j*256+i)*4;ripple.data.set([n,n,n,255],k)
}
ctx.putImageData(ripple,0,0);const bedMap=new T.CanvasTexture(bed);bedMap.wrapS=bedMap.wrapT=T.RepeatWrapping;bedMap.repeat.set(67,67);
scene.children.find(m=>m.geometry===floor).material.map=bedMap;
const decal=document.createElement('canvas');decal.width=decal.height=128;
const ink=decal.getContext('2d'),falloff=ink.createRadialGradient(64,64,12,64,64,64);
falloff.addColorStop(0,'rgba(6,22,20,.85)');falloff.addColorStop(.64,'rgba(6,22,20,.60)');falloff.addColorStop(1,'rgba(6,22,20,0)');
ink.fillStyle=falloff;ink.fillRect(0,0,128,128);
const shadow=new T.Mesh(new T.PlaneGeometry(130,290),new T.MeshBasicMaterial({map:new T.CanvasTexture(decal),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=11.64;scene.add(shadow);
const specks=new T.BufferGeometry(),particles=[];for(let i=0;i<2100;i++)particles.push((rnd()-.5)*55,rnd()*17,(rnd()-.5)*55);
specks.setAttribute('position',new T.Float32BufferAttribute(particles,3));const dust=new T.Points(specks,new T.PointsMaterial({color:0xd4edda,size:.022,transparent:true,opacity:.58,depthWrite:false}));scene.add(dust);
const lamp=new T.SpotLight(0xe2eee5,215,11,.55,.55,1.7);lamp.visible=false;lamp.position.set(.24,-.19,-.17);lamp.castShadow=true;lamp.shadow.mapSize.set(512,512);lamp.shadow.camera.near=.15;lamp.shadow.bias=-.0008;renderer.shadowMap.enabled=true;cam.add(lamp,lamp.target);lamp.target.position.z=-4;scene.add(cam);
// The guide line follows the offshore approach to the wreck.
const lineStart=new T.Vector3(95,45,58),lineEnd=new T.Vector3(95,1,58);
const slope=lineEnd.clone().sub(lineStart);
const tether=new T.Mesh(new T.CylinderGeometry(.023,.023,slope.length(),8),new T.MeshStandardMaterial({color:0xb3a080}));
tether.position.copy(lineStart).lerp(lineEnd,.5);tether.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),slope.clone().normalize());scene.add(tether);
for(let i=1;i<50;i++){const band=new T.Mesh(new T.CylinderGeometry(.034,.034,.11,8),new T.MeshStandardMaterial({color:0xcf9b52}));band.position.copy(lineStart).lerp(lineEnd,i/50);band.quaternion.copy(tether.quaternion);scene.add(band)}
const cards=[
 {name:'芒口瓷碗',p:[10.6,11.79,20.10],text:'碗口有一圈露胎。覆烧时，器物倒扣，这一圈为支托留下接触面。',limit:'可以据此讨论烧造工艺；仅凭这只碗，还无法判断沉船是否超载。'},
 {name:'横向隔舱板',p:[20.9,13.28,22.92],text:'一段松脱的隔舱木板斜搁在沉沙上。沿它的断边望过去，还能看见舱内横向排列的隔板。',limit:'隔舱结构有助于理解船舶设计。此处供游览的通道与破口为教学设计。'},
 {name:'储物陶罐',p:[23.2,12.96,5.88],text:'口部较窄，腹部膨大。靠近罐肩观察轮廓，比较它与敞口碗的形状。',limit:'器形提示可能的储存用途。判断原有内容物，还需要残留物等证据。'}];
cards[2].name='香料罐与香料结块';
cards.push(
 {name:'金叶子、银铤与砝码',p:[20,18.48,15.4],text:'高处木架上，薄片、银铤与成套砝码并排压在薄沙里。',limit:'款识与称量工具可以讨论交易和信用。仅凭贵金属不能判断超载。'},
 {name:'德化粉盒与墨书器具',p:[16.7,15.62,24],text:'一只小粉盒的盖子落在旁边，附近还有带墨书的器具。',limit:'数货、馄饨与交接钥匙为剧情演绎，具体船员身份仍未知。'},
 {name:'船艏朝向观测点',p:[15.4,16.62,-3.89],text:'从观测点复核罗盘方向，再与石刻、文献对读。',limit:'船艏朝向不能单独证明航线或触礁。九日山石刻是岸上参照。'}
);
const finds=cards.map((c,i)=>({group:i,name:['芒口青白瓷碗','隔舱木板','香料罐','金叶子','德化粉盒','船艏方位'][i],p:c.p}));
finds.push(
 {group:1,name:'锈结针盘',p:[17.9,12.56,23.32]},
 {group:2,name:'凝结香料',p:[22.2,12.61,5.97]},
 {group:3,name:'银铤',p:[20.3,18.57,15.74]},
 {group:3,name:'成套砝码',p:[21.1,18.65,15.36]},
 {group:4,name:'墨书器具',p:[16.6,15.58,24.74]},
 {group:5,name:'航线参照器物',p:[16.5,14.58,-3.39]}
);
let focusName='';
const START_PRESSURE_BAR=200;
const logged=new Set(),sheet=$('sheet'),keys=new Set(),stick={x:0,y:0};let playing=false,yaw=0,pitch=0,air=START_PRESSURE_BAR,focus=-1,finished=false,moveY=0;
const clamp=T.MathUtils.clamp;cam.rotation.order='YXZ';
function resize(){renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}addEventListener('resize',resize);resize();
function dialog(tag,title,lines,label='继续探索'){keys.clear();stick.x=stick.y=moveY=0;$('tag').textContent=tag;$('heading').textContent=title;$('body').replaceChildren(...lines.map(t=>{let el=document.createElement('p');el.textContent=t;return el}));$('close').textContent=label;$('close').hidden=false;if(!sheet.open)sheet.showModal()}
function enter(){
 playDiveWater();
 resetTelemetry();resetCampaign();routeIndex=0;playing=true;finished=false;
 logged.clear();syncClueCount();
 air=START_PRESSURE_BAR-diveModes[mode].descentCost;
 $('air').textContent=air;
 cam.position.set(45,14.2,1.85);lamp.visible=false;$('lamp').textContent='探灯 · 关';
 waterLight();yaw=Math.PI/2;pitch=-.08;
 $('cover').hidden=true;$('instruments').hidden=false;
 $('quest').hidden=mode==='intense';
 document.body.classList.add('play');
 showTutorial(0);
}
let chapter=-1, elapsed=0;
const radioLines=[
 ['防水对讲机　／　老周','都检查过了？'],
 ['潜水员　／　林溯',`检查过了。气瓶满的，${START_PRESSURE_BAR} bar。`],
 ['防水对讲机　／　老周','三天后它就上去了。今天能记多少记多少，别硬撑。']
];
const introduction=[
 ['档案引言　／　南海Ⅰ号','二〇〇七年十二月，广东台山与阳江交界海域。\n八百多年前，一艘商船沉在这里。船体完整，货物还按原位码在舱里。后来，人们从这里清理出十八万件套文物。\n\n它为什么沉，至今没有答案。'],
 ['打捞前夕　／　最后的原貌','三天后，一只五千五百吨的钢沉箱会把整艘船连同泥沙一起托出水面。\n\n这是它沉没以来，最后一次以原来的样子留在海底。'],
 ['任务简报　／　调查员 林溯',`本次任务：打捞前最后一次水下调查。\n记录六类遗存：瓷器、香料、钱币与贸易、航海技术、船上生活、航线与文献。\n\n气瓶满压 ${START_PRESSURE_BAR} bar。余压降至 50 bar 时，系统立即启动上升程序。`]
];
const homeMusic=$('homeBgm');
const storyMusic=$('storyBgm');
const sceneVoice=$('zhouVoice');
const diveWater=$('dive-water');
let linVoicePack='b';
diveWater.volume=.21;
let voiceTimer=0,voiceRequest=0;
function playSceneVoice(clip,onDone){
 const request=++voiceRequest;
 clearGameTimeout(voiceTimer);
 sceneVoice.onended=sceneVoice.onerror=null;
 sceneVoice.pause();
 if(!clip){
  if(onDone)voiceTimer=setGameTimeout(onDone,3000);
  return;
 }
 const finish=delay=>{
  if(request!==voiceRequest)return;
  sceneVoice.onended=sceneVoice.onerror=null;
  clearGameTimeout(voiceTimer);
  voiceTimer=setGameTimeout(onDone,delay);
 };
 sceneVoice.src='media/voice/'+clip+'.m4a';
 if(onDone){
  sceneVoice.onended=()=>finish(250);
  sceneVoice.onerror=()=>finish(3000);
  voiceTimer=setGameTimeout(()=>finish(0),5000);
 }
 sceneVoice.play().then(()=>{
  if(!onDone||request!==voiceRequest||!sceneVoice.onended)return;
  clearGameTimeout(voiceTimer);
  const duration=Number.isFinite(sceneVoice.duration)?sceneVoice.duration*1000:15000;
  voiceTimer=setGameTimeout(()=>finish(0),Math.ceil(duration)+3000);
 }).catch(()=>{if(onDone&&sceneVoice.onended)finish(3000)});
}
function playDiveWater(){diveWater.play().catch(()=>{})}
let musicEnabled=true;
let musicFade=0;
try{musicEnabled=localStorage.getItem('bts-music')!=='off'}catch{}
function playHomeMusic(){
 clearTimeout(musicFade);
 if(!musicEnabled)return;
 homeMusic.volume=.52;
 homeMusic.play().catch(()=>{});
}
function playStoryMusic(){
 if(!musicEnabled||!storyMusic.paused)return;
 fadeHomeMusic();
 storyMusic.volume=0;
 storyMusic.play().then(()=>{
  const start=performance.now();
  const fade=now=>{
   if(storyMusic.paused)return;
   storyMusic.volume=T.MathUtils.clamp(.20*(now-start)/900,0,.20);
   if(storyMusic.volume<.20)requestAnimationFrame(fade);
  };
  requestAnimationFrame(fade);
 }).catch(()=>{});
}
function playMusicForScreen(){
 if($('cover').hidden)playStoryMusic();
 else playHomeMusic();
}
function startHomeMusic(){
 homeMusic.autoplay=false;
 playHomeMusic();
 function resume(event){
  if(event.target.closest?.('.music-toggle'))return;
  document.removeEventListener('click',resume);
  playMusicForScreen();
 }
 document.addEventListener('click',resume);
}
startHomeMusic();
function fadeHomeMusic(){
 clearTimeout(musicFade);
 if(homeMusic.paused)return;
 function step(){
  homeMusic.volume=Math.max(0,homeMusic.volume-.06);
  if(homeMusic.volume>.02)musicFade=setTimeout(step,90);
  else homeMusic.pause();
 }
 step();
}
function setMusicEnabled(enabled){
 musicEnabled=enabled;
 try{localStorage.setItem('bts-music',enabled?'on':'off')}catch{}
 clearTimeout(musicFade);
 if(enabled){
  playMusicForScreen();
  if(memory.open&&music.getAttribute('src'))music.play().catch(()=>{});
 }else{
  homeMusic.pause();
  storyMusic.pause();
  music.pause();
 }
}
function sceneCopy(text){
 const line=$('line');
 line.replaceChildren(...text.split(/\n+/).map(part=>{
  const span=document.createElement('span');
  const ending=part.match(/[^\s]{2,4}[。？！”]$/u);
  if(ending){span.append(part.slice(0,ending.index));const tail=document.createElement('span');tail.className='keep-tail';tail.textContent=ending[0];span.append(tail)}
  else span.textContent=part;
  return span;
 }));
}
function radioStep(){
 const line=chapter<0?introduction[chapter+3][1]:radioLines[chapter][1];
 const zhou=chapter===0||chapter===2;
 $('zhou-portrait').hidden=!zhou;
 $('opening').classList.toggle('has-portrait',zhou);
 sceneCopy(chapter<0?line:(zhou?'老周：':'林溯【你】：')+line);
 playSceneVoice(['narrator-01','narrator-02','narrator-03','zhou-01','lin-'+linVoicePack+'-reply','zhou-02'][chapter+3]);
}
function beginOpening(){
 $('proceed').hidden=false;
 armAlarm();resetCampaign();logged.clear();syncClueCount();
 delete $('opening').dataset.rushed;delete $('opening').dataset.checked;
 const opening=$('opening');
 opening.prepend($('predive-backdrop'));
 chapter=-3;$('cover').hidden=true;opening.hidden=false;$('log').disabled=true;playMusicForScreen();radioStep();
}
function surfaceReveal(){cam.far=420;cam.updateProjectionMatrix();chapter=-1;$('opening').hidden=true;$('log').disabled=false;document.body.classList.remove('descending');scene.fog.density=.035;enter()}
$('proceed').onclick=()=>{
 if(chapter===3)return;
 if(++chapter<3){radioStep();return}
 elapsed=0;
 delete $('line').dataset.descent;
 $('zhou-portrait').hidden=true;
 $('opening').classList.remove('has-portrait');
 $('proceed').hidden=true;
 document.body.classList.add('descending');
 playDiveWater();
 descent(0);
};
function descent(dt){
 elapsed+=dt;
 const t=Math.min(1,elapsed/22);
 const reveal=T.MathUtils.smoothstep(t,.12,.52);
 const approach=T.MathUtils.smootherstep(t,.51,1);
 cam.far=270;
 cam.updateProjectionMatrix();
 cam.position.set(136-23*reveal-68*approach,42-14*reveal-13.8*approach,104-56*reveal-46.15*approach);
 cam.lookAt(3+32*approach,12+1.1*approach,2);
 waterLight();
 scene.fog.density=.12*(1-reveal)+.011*reveal+.021*approach;
 sun.intensity+=.6*reveal*(1-.58*approach);
 ambient.intensity+=.38*reveal*(1-.78*approach);
 const cue=elapsed<3?0:elapsed<6?1:elapsed<9?2:elapsed<19.35?3:4;
 const lines=['林溯【你】：沿绳下潜。','海水清透，四周静得令人屏息。','思绪放空了片刻。再凝神时，绳端已近。','','老周：林溯，看到船舷了吗？'];
 if(lines[cue]!==$('line').dataset.descent){
  $('line').dataset.descent=lines[cue];sceneCopy(lines[cue]);
  const clip=cue===4?'zhou-03':cue===0&&linVoicePack==='a'?'lin-a-descent':null;
  playSceneVoice(clip);
 }
 if(t>=1){delete $('line').dataset.descent;surfaceReveal()}
}
$('close').onclick=()=>sheet.close();
function restoreCover(){
 playSceneVoice();
 diveWater.pause();diveWater.currentTime=0;
 storyMusic.pause();storyMusic.currentTime=0;
 playing=false;
 finished=false;
 showTutorial(-1);
 $('cover').hidden=false;
 $('instruments').hidden=true;
 document.body.classList.remove('play');
 playHomeMusic();
}
function finish(){
 if(caseClosing)return;
 if(air<=ASCENT_RESERVE_BAR){forcedAscent();return}
 ascentOutcome='voluntary';
 playing=false;
 showTutorial(-1);
 resetTelemetry();
 openBoard();
}
$('finish').onclick=finish;
function inspect(){
 if(gameTimedUiPaused||!playing||sheet.open||memory.open||focus<0)return;
 logged.add(focus);
 addNote(focus,focusName);
 syncClueCount();
 showTutorial(-1);
 keys.clear();stick.x=stick.y=moveY=0;
 if(spendAir(9))playMemory(focus);
}
$('inspect').onclick=inspect;
$('lamp').onclick=()=>{
 lamp.visible=!lamp.visible;
 $('lamp').textContent='探灯 · '+(lamp.visible?'开':'关');
 if(lamp.visible&&tutorialStage===0)showTutorial(1);
};
let pointer=null,lastX,lastY;
canvas.onpointerdown=e=>{if(gameTimedUiPaused||!playing||sheet.open||memory.open)return;pointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(pointer)};
canvas.onpointermove=e=>{if(e.pointerId!==pointer)return;yaw-=(e.clientX-lastX)*.005;pitch=clamp(pitch-(e.clientY-lastY)*.004,-1.32,1.32);lastX=e.clientX;lastY=e.clientY};canvas.onlostpointercapture=()=>pointer=null;
const pad=$('pad');function joystick(e){const r=pad.getBoundingClientRect();stick.x=clamp((e.clientX-r.left-r.width/2)/(r.width*.42),-1,1);stick.y=clamp((e.clientY-r.top-r.height/2)/(r.height*.42),-1,1);pad.firstChild.style.transform='translate('+stick.x*19+'px,'+stick.y*19+'px)'}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);joystick(e)};pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))joystick(e)};pad.onlostpointercapture=()=>{stick.x=stick.y=0;pad.firstChild.style.transform=''};
for(const [id,dy] of [['rise',1],['sink',-1]]){const b=$(id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);moveY=dy};b.onlostpointercapture=()=>moveY=0}
addEventListener('keydown',e=>{if(gameTimedUiPaused||!playing||sheet.open||memory.open)return;keys.add(e.code);if(e.code==='KeyE'&&!e.repeat)inspect();if(e.code.startsWith('Arrow'))e.preventDefault()});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();moveY=stick.x=stick.y=0});
const direction=new T.Vector3(),offset=new T.Vector3(),test=new T.Vector3(),ray=new T.Ray(),hit=new T.Vector3();
const artifactNames=new Set(['Qingbai bowl','Unglazed rim','Inscribed silver ingot','Stamped gold leaf','Nested weighing weights','Dehua powder box','Displaced box lid','Inscribed utensil','Navigation dial','Corroded needle','Bearing observation post','Survey bearing reference','Spice concretion','Route reference vessel','Second observation shelf']);
const cargoBounds=ship.root.children.filter(m=>artifactNames.has(m.name)).map(m=>new T.Box3().setFromObject(m));
const glowGroups=[
 ['Qingbai bowl','Unglazed rim'],['Detached bulkhead plank','Navigation dial','Corroded needle'],
 ['Storage jar','Spice concretion'],['Stamped gold leaf','Inscribed silver ingot','Nested weighing weights'],
 ['Dehua powder box','Displaced box lid','Inscribed utensil'],
 ['Bearing observation post','Survey bearing reference','Route reference vessel']
];
const clueGlowMaterial=new T.MeshBasicMaterial({
 color:0xffd98b,transparent:true,opacity:.32,depthWrite:false,
 blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
});
const clueGlows=glowGroups.flatMap((names,index)=>ship.root.children.filter(item=>names.includes(item.name)).map(item=>{
 const glow=new T.Mesh(item.geometry,clueGlowMaterial);
 glow.matrixAutoUpdate=false;
 glow.matrix.copy(item.matrixWorld);
 glow.visible=false;
 scene.add(glow);
 return {glow,index,point:new T.Vector3().setFromMatrixPosition(item.matrixWorld)};
}));
const recordedGlowMaterial=clueGlowMaterial.clone();
recordedGlowMaterial.color.setHex(0x72eed8);
function highlightClues(){
 recordedGlowMaterial.opacity=.22+Math.sin(waterClock.value*2.2)*.105;
 clueGlowMaterial.opacity=mode==='child'?.53:.32;
 for(const {glow,index,point} of clueGlows){
  offset.copy(point).sub(cam.position);
  const recorded=logged.has(index)&&offset.lengthSq()<110;
  glow.material=recorded?recordedGlowMaterial:clueGlowMaterial;
  glow.visible=recorded||mode!=='intense'&&lamp.visible&&!logged.has(index)&&offset.lengthSq()<81&&offset.normalize().dot(direction)>.83;
 }
}
function move(axis,amount){if(!amount)return;test.copy(cam.position);test[axis]+=amount;if(Math.abs(test.x)>850||Math.abs(test.z)>850||test.y>41)return;test.y=Math.max(test.y,bedHeight(test.x,test.z)+eyeClearance);if(boxes.some(b=>b.distanceToPoint(test)<.28)||cargoBounds.some(b=>b.distanceToPoint(test)<.22))return;cam.position.copy(test)}
const shallows=new T.Color(0x296074), deep=new T.Color(0x081920), hold=new T.Color(0x020508);
function waterLight(){
 const depth=clamp((42-cam.position.y)/28,0,1);
 const enclosure=clamp((36-cam.position.x)/9,0,1)*clamp((24-cam.position.y)/4,0,1)*clamp((30-Math.abs(cam.position.z))/6,0,1);
 scene.background.copy(shallows).lerp(deep,depth).lerp(hold,enclosure);
 scene.fog.color.copy(scene.background);scene.fog.density=.045+.045*depth+.025*enclosure;
 ambient.intensity=(.72-.51*depth)*(1-.89*enclosure);sun.intensity=(.75-.59*depth)*(1-.98*enclosure);
 dust.material.opacity=.27-.18*depth;
}
// Breadcrumbs on the navigable side of each obstruction.
const trail=[
 [37,14.2,1.85,'寻找右舷窄缝'],[31,14.2,1.85,'穿过断裂的舷板'],[31,14.2,6.9,'沿倒木绕行'],[25,14,6.9,'绕至木堆背面'],
 [23.8,13,6.1,'调查角落的陶罐'],[18.5,13,7,'绕过堆木'],[10.2,12.65,18.8,'游下台沿，在低处沙床找碗沿'],[20.4,13.8,21.7,'观察散落的隔舱木板'],[20.3,19.5,21.55,'沿断板外侧上浮'],[19.7,19.3,14.4,'靠近高木架，辨认金叶款识'],[18.1,16.4,24.2,'绕过斜板，寻找中层粉盒'],[14.2,18.3,23.6,'游过斜板上缘'],[16.7,18.3,9,'从垂索右侧返回'],[15.6,16.5,-3,'复核船艏朝向']
];
let routeIndex=0;const goal=new T.Vector3();
function trackRoute(){
 let node=trail[routeIndex];goal.set(...node.slice(0,3));
 const evidence={4:2,6:0,7:1,9:3,10:4,13:5};
 const reached=evidence[routeIndex]===undefined?cam.position.distanceTo(goal)<2.6:logged.has(evidence[routeIndex]);
 if(reached&&routeIndex<trail.length-1){node=trail[++routeIndex];goal.set(...node.slice(0,3))}
 const done=logged.size===cards.length;
 $('objective').textContent=done?'返回展厅整理手记':node[3];
 const dx=goal.x-cam.position.x,dz=goal.z-cam.position.z;
 const angle=T.MathUtils.euclideanModulo(Math.atan2(-dx,-dz)-yaw+Math.PI,2*Math.PI)-Math.PI;
 const steer=Math.abs(angle)>2.35?'转身':angle>.36?'向左':angle<-.36?'向右':'前方';
 const dy=goal.y-cam.position.y;
 $('way').textContent=done?'六类线索已入档':steer+'　'+Math.ceil(cam.position.distanceTo(goal))+' m'+(Math.abs(dy)>2?(dy>0?'　↑ 上方':'　↓ 下方'):'');
}
function update(dt){
 waterLight();
 const f=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))-stick.y;
 const s=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+stick.x;
 yaw+=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')))*dt*1.45;
 const speed=dt*3.8/Math.max(1,Math.hypot(f,s));move('x',(Math.cos(yaw)*s-Math.sin(yaw)*f)*speed);move('z',(-Math.cos(yaw)*f-Math.sin(yaw)*s)*speed);move('y',(moveY+Number(keys.has('KeyR'))-Number(keys.has('KeyF')))*dt*2);
 cam.rotation.set(pitch,yaw,0,'YXZ');cam.getWorldDirection(direction);
 focus=-1;let best=.7;
 finds.forEach(c=>{const i=c.group;offset.set(...c.p).sub(cam.position);const d=offset.length(),dot=offset.normalize().dot(direction);if(d>3.5||dot<best)return;ray.set(cam.position,offset);if(boxes.some((b,j)=>!(i===2&&ship.solids[j].name==='Storage jar')&&ray.intersectBox(b,hit)&&hit.distanceTo(cam.position)<d-.5))return;best=dot;focus=i;focusName=c.name});
 $('inspect').hidden=focus<0;
 $('guide').textContent=focus>=0?focusName:'';
 $('guide').parentElement.hidden=focus<0;
 if(mode!=='intense')trackRoute();
 highlightClues();
 updateProximity();
 updateTelemetry();
 const effort=Math.hypot(f,s)+Math.abs(moveY)+Number(keys.has('KeyR')||keys.has('KeyF'));
 if(mode==='intense')spendAir(dt*(effort>.08?.58:.18));
 else if(effort>.08)spendAir(dt*(effort>1.2?.32:.16));
 $('depth').textContent=(42-cam.position.y).toFixed(1);$('air').textContent=Math.ceil(air);checkReserve();
}
const matchMediaReduced=matchMedia('(prefers-reduced-motion: reduce)');
let previous=performance.now();function frame(now){const frameDelta=(now-previous)/1000,dt=Math.min(.05,frameDelta);previous=now;if(!gameTimedUiPaused&&!matchMediaReduced.matches)waterClock.value+=dt;if(gameTimedUiPaused){requestAnimationFrame(frame);return}if(chapter===3)descent(Math.max(0,frameDelta));else if(playing&&!sheet.open&&!memory.open)update(dt);dust.position.y=Math.sin(now*.00015)*.3;if(playing||chapter===3)renderer.render(scene,cam);requestAnimationFrame(frame)}requestAnimationFrame(frame);
