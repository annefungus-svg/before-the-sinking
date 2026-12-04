// Paths are relative to dist/index.html. MP4 can carry its own sound.
// Separate music is optional. Timed captions are in seconds.
const flashbacks=screenplay.chapters.map(ch=>({name:ch.title,video:'',music:'',cues:[]}));
const memory=document.getElementById('memory'),movie=document.getElementById('movie'),music=new Audio();
let animation=0,run=0;
const leadPortraits=['kiln','navigator','interpreter','goldsmith','hold','prayer'];
const portraitNames=[...leadPortraits,'merchant','clerk','captain','scholar','attendant','ritual-aide','office-assistant','zhou'];
const portraitAssets=portraitNames.map(name=>{const image=new Image();image.src='media/'+({merchant:'quanzhou-merchant',clerk:'quanzhou-clerk',interpreter:'quanzhou-interpreter'}[name]||'role-'+name)+'.webp';image.decode().catch(()=>{});return image});
const supportingPortraits={
 '文人':'scholar','阿拉伯商人':'merchant','差役':'clerk','纲首':'captain','侍女':'attendant',
 '随从':'ritual-aide','助手':'office-assistant'
};
function showMemorySpeaker(role, figure, text, pair=false) {
 const speaker=document.getElementById('speaker');
 const portrait=document.getElementById('paper-figure');
 speaker.textContent=role;
 portrait.dataset.figure=pair?'scholar':figure;
 portrait.hidden=!pair&&!figure;
 document.getElementById('paper-counterpart').hidden=!pair;
 memory.toggleAttribute('data-pair',pair);
 memory.dataset.speaker=role;
 const captions=document.getElementById('captions');
 captions.replaceChildren();
 const tail=text.match(/[^\s]{2,4}[。？！]$/u);
 if(!tail){captions.textContent=text;return}
 captions.append(text.slice(0,tail.index));
 const kept=document.createElement('span');kept.className='keep-tail';kept.textContent=tail[0];captions.append(kept);
}
function playMemory(index){
 stopReturnRadio();
 playSceneVoice();
 diveWater.pause();
 window.lastMemoryIndex=index;
 const film=flashbacks[index],token=++run;
 const canvas=document.getElementById('reel'),ctx=canvas.getContext('2d');
 canvas.width=960;canvas.height=540;
 memory.showModal();
 document.getElementById('filmname').textContent=film.name;
 let fallbackTime=performance.now(),started=false,progress=0,progressAt=fallbackTime;
 function fallback(){
  movie.hidden=true;movie.pause();started=false;fallbackTime=performance.now();
  if(!memory.querySelector('.crisis')) present();
 }
 if(film.music){music.src=film.music;music.volume=.55;if(musicEnabled)music.play().catch(()=>{})}
 const chapter=screenplay.chapters[index],next=document.getElementById('nextbeat');
 const beats=chapter.scenes.flatMap((scene,n)=>scene.lines.map((text,j)=>({text,place:scene.place,n,last:j===scene.lines.length-1})));
 const pages=mode==='child'?children[index].map((text,n)=>({text,place:chapter.scenes[n]?.place||chapter.title,n,last:true})):beats;
 let page=0;
 function present(){
  const beat=pages[page];
  const match=beat.text.match(/^([^\s（(]{1,12})(?:[（(]([^）)]+)[）)])?　+(.+)$/s);
  document.getElementById('filmname').textContent=beat.place;
  const isPlayer=match?.[1]==='林溯';
  const role=isPlayer?(match[2]||chapter.role):(match?.[1]||'');
  const figure=isPlayer?leadPortraits[index]:match?(supportingPortraits[role]||'guest'):'';
  const text=match?.[3]||beat.text;
  const stageDirection=text.startsWith('（')&&text.indexOf('）')===text.length-1;
  const pair=index===2&&beat.n===1;
  showMemorySpeaker(role,figure,text,pair);
  if(linVoicePack==='a')playSceneVoice(isPlayer&&!stageDirection?'lin-a-memory-'+index+'-'+page:null);
  next.setAttribute('aria-label',beat.last?(actions[index][Math.min(beat.n,2)]||'记录观察'):'推进回闪');
  next.hidden=false
 }
 function advance(){
  const beat=pages[page];
  if(beat.last){addNote(index,traceNames[index][Math.min(beat.n,2)])}
  if(++page>=pages.length){memory.close();return}present()
 }
 function crisis(){
  const [question,...opts]=crises[index];
  document.getElementById('filmname').textContent=pages[page].place;
  showMemorySpeaker('情境抉择','',question+'　·　请在十秒内决定');
  next.hidden=true;
  function resolve(label){clearGameTimeout(crisisTimer);memory.querySelectorAll('.crisis').forEach(b=>b.remove());addNote(index,label+'（情境推演）');if(spendAir(3))present()}
  opts.forEach((label,i)=>{const b=document.createElement('button');b.className='crisis choice'+i;b.textContent=label;b.onclick=()=>resolve(label);memory.append(b)});
  crisisTimer=setGameTimeout(()=>{if(memory.open&&token===run){resolve('仓促观察');page=Math.min(pages.length-1,pages.findIndex(b=>b.last)+1);present()}},10000)
 }
 next.onclick=advance;
 if(mode==='intense'){
  crisis();
  memory.querySelector('.crisis')?.focus({preventScroll:true});
 }else{
  present();
  next.focus({preventScroll:true});
 }
 if(film.video){
  movie.src=film.video;
  movie.onerror=fallback;
  movie.onplaying=()=>{
   started=true;movie.hidden=false;progressAt=performance.now();
   playSceneVoice();
   showMemorySpeaker('','', '');
  };
  movie.onended=()=>memory.close();
  movie.play().catch(()=>{if(token===run)fallback()});
 }
 function tick(now){
  if(token!==run||!memory.open)return;
  if(gameTimedUiPaused){progressAt=now;animation=requestAnimationFrame(tick);return}
  const t=started?movie.currentTime:(now-fallbackTime)/1000;
  if(started){if(t!==progress){progress=t;progressAt=now}else if(now-progressAt>4500){fallback()}}
  if(started)next.hidden=true;
  const cue=film.cues.filter(c=>c[0]<=t).pop();if(started&&cue)document.getElementById('captions').textContent=cue[1];
  if(!started){

   const glow=ctx.createRadialGradient(570,250,10,570,250,610);
   glow.addColorStop(0,index===0?'#db8e50':'#ab9263');glow.addColorStop(1,'#171d20');ctx.fillStyle=glow;ctx.fillRect(0,0,960,540);
   ctx.save();ctx.translate(-t*2,0);ctx.fillStyle='#423529';
   if(index===0){for(let n=0;n<7;n++){let x=60+n*155,y=290+Math.sin(n)*30;ctx.beginPath();ctx.ellipse(x,y,84,29,0,0,Math.PI);ctx.fill();ctx.strokeStyle='#f3c992';ctx.beginPath();ctx.ellipse(x,y,82,9,0,0,Math.PI*2);ctx.stroke()}}
   if(index===1){for(let n=0;n<9;n++){ctx.save();ctx.translate(n*144-50,0);ctx.rotate(.14);ctx.fillRect(0,-55,29,680);ctx.restore()}ctx.fillRect(0,320,1100,18)}
   if(index===2){ctx.fillRect(0,330,1100,20);for(let n=0;n<4;n++){let x=180+n*230;ctx.fillRect(x,65,6,265);ctx.beginPath();ctx.moveTo(x+8,75);ctx.lineTo(x+98,232);ctx.lineTo(x+8,246);ctx.fill()}for(let n=0;n<6;n++){let x=90+n*119;ctx.beginPath();ctx.ellipse(x,323,25,32,0,0,Math.PI*2);ctx.fill();ctx.fillRect(x-12,281,24,20)}}
   if(index===4){
    ctx.fillRect(0,310,1100,20);for(let n=0;n<10;n++){let x=228+n*54;ctx.beginPath();ctx.ellipse(x,298+(n%2)*4,15,23,0,0,Math.PI*2);ctx.fill()}
    ctx.strokeStyle='#edbb79';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(112,214);ctx.bezierCurveTo(88,183,136,174,108,140);ctx.stroke();
    ctx.beginPath();ctx.ellipse(110,239,58,32,0,0,Math.PI);ctx.fill()
   }
   if(index===5){
    for(let n=0;n<3;n++){ctx.fillStyle=['#605440','#493f32','#302f28'][n];ctx.beginPath();ctx.moveTo(0,540);for(let x=0;x<=1100;x+=15)ctx.lineTo(x,192+n*69+37*Math.sin(x/122+n)+23*Math.cos(x/80+n));ctx.lineTo(1100,540);ctx.fill()}
    ctx.fillStyle='#9d8b68';ctx.fillRect(550,135,130,197);ctx.fillStyle='#493e32';ctx.font='26px serif';ctx.fillText('遣舶',584,203);ctx.fillText('祈风',584,247)
   }
   if(index===3){ctx.strokeStyle='#dbc38d';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(480,110);ctx.lineTo(480,320);ctx.moveTo(260,175);ctx.lineTo(700,164);ctx.stroke();for(const x of [260,700]){ctx.beginPath();ctx.moveTo(x,172);ctx.lineTo(x-51,265);ctx.lineTo(x+51,265);ctx.closePath();ctx.stroke();ctx.beginPath();ctx.ellipse(x,265,54,14,0,0,Math.PI);ctx.fill()}}
   ctx.fillStyle='#d8bd87';for(let n=0;n<38;n++){ctx.globalAlpha=.2;ctx.fillRect((n*79+t*3)%990,(n*57-t*2+540)%540,2,2)}ctx.restore();
  }
  animation=requestAnimationFrame(tick)
 }
 animation=requestAnimationFrame(tick)
}
memory.onclose=()=>{playSceneVoice();clearGameTimeout(crisisTimer);memory.querySelectorAll('.crisis').forEach(b=>b.remove());run++;cancelAnimationFrame(animation);movie.onerror=movie.onended=movie.onplaying=null;for(const media of [movie,music]){media.pause();media.removeAttribute('src');media.load()}};
document.getElementById('backwater').onclick=()=>memory.close();
// Draw the title's bathymetric contours at the current viewport aspect ratio.
function chartTitle(){
 const c=document.getElementById('chart');c.width=innerWidth;c.height=innerHeight;const g=c.getContext('2d');
 const cx=c.width*.76,cy=c.height*.48,r=Math.min(c.width*.46,c.height*.65);
 for(let k=1;k<83;k++){g.beginPath();for(let j=0;j<=320;j++){const t=j*Math.PI/160,h=k/64;
 const radius=r*h*(1+.15*Math.sin(t*3+h*1.7)+.08*Math.cos(t*6-h*2)+.035*Math.sin(t*10+h));
 const x=cx+radius*Math.cos(t)*1.13,y=cy+radius*Math.sin(t)*.83;
 if(!j)g.moveTo(x,y);else g.lineTo(x,y)}
 g.strokeStyle=k%8===0?'rgba(156,187,160,.4)':'rgba(114,164,150,.21)';g.stroke()}
}
chartTitle();addEventListener('resize',chartTitle)
