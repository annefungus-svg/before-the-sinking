const projectDeck=$('project-deck');
const shareDialog=$('share-dialog');
$('share-game').onclick=()=>shareDialog.showModal();
const projectFrame=$('project-frame');
const hostedProject=location.protocol==='file:'?'*':location.origin;
let projectTrigger;
let resumedMedia=[];

function syncProjectVisibility(){
 projectFrame.contentWindow?.postMessage(projectDeck.open?'bts:visible':'bts:hidden',hostedProject);
}
projectFrame.addEventListener('load',syncProjectVisibility);

function openProject(trigger){
 if(projectDeck.open)return;
 projectTrigger=trigger||document.activeElement;
 keys.clear();
 stick.x=stick.y=moveY=0;
 pauseGameTimers(true);
 resumedMedia=[sceneVoice,voicePreview,diveWater,$('ascent-voice'),movie,music].filter(media=>!media.paused);
 for(const media of resumedMedia)media.pause();
 if(!projectFrame.hasAttribute('src'))projectFrame.src=projectFrame.dataset.src;
 projectDeck.showModal();
 syncProjectVisibility();
 $('project-close').focus({preventScroll:true});
}
function finishProject(){
 if(projectDeck.open)projectDeck.close();
}
function resumeProject(){
 openProject();
}
function enterFromProject(){
 const fromCover=!$('cover').hidden&&!sheet.open;
 finishProject();
 if(!fromCover)return;
 projectRun=true;
 mode='standard';
 armAlarm();
 surfaceReveal();
 playMusicForScreen();
}
projectDeck.addEventListener('close',()=>{
 if(projectDeck.open)return;
 syncProjectVisibility();
 pauseGameTimers(false);
 for(const media of resumedMedia){
  if(media===music&&!musicEnabled)continue;
  if(media===movie&&!memory.open)continue;
  if(media===voicePreview&&(!sheet.open||sheet.dataset.view!=='mode'))continue;
  media.play().catch(()=>{});
 }
 resumedMedia=[];
 if(projectTrigger?.isConnected&&!$('cover').hidden)projectTrigger.focus({preventScroll:true});
});
$('project-close').onclick=finishProject;
addEventListener('message',event=>{
 if(!projectDeck.open||event.source!==projectFrame.contentWindow)return;
 if(location.protocol==='file:'?event.origin!=='null':event.origin!==hostedProject)return;
 if(event.data==='bts:play')enterFromProject();
 if(event.data==='bts:close')finishProject();
});

const musicControls=[];
function syncMusicControls(){
 for(const button of musicControls){
  button.lastElementChild.textContent=musicEnabled?'音乐开启':'音乐关闭';
  button.setAttribute('aria-pressed',String(musicEnabled));
  button.title=musicEnabled?'关闭背景音乐':'开启背景音乐';
 }
}
const projectEntries=[
 sheet.querySelector('.sheet-tools'),memory,$('settlement'),$('exhibit-viewer')?.querySelector('.viewer-top')
].filter(Boolean);
$('show-project').onclick=event=>openProject(event.currentTarget);
for(const target of projectEntries){
 const button=document.createElement('button');
 button.type='button';button.className='project-entry';button.textContent='项目展示';
 button.onclick=event=>openProject(event.currentTarget);
 target.prepend(button);
}
for(const target of [document.body,...projectEntries]){
 const button=document.createElement('button');
 button.type='button';
 button.className='music-toggle';
 button.setAttribute('aria-label','背景音乐');
 button.innerHTML='<span aria-hidden="true">♫</span><span></span>';
 button.onclick=()=>{setMusicEnabled(!musicEnabled);syncMusicControls()};
 target.prepend(button);
 musicControls.push(button);
}
syncMusicControls();

const cover=$('cover');
const coverMotion=matchMedia('(prefers-reduced-motion: reduce)');
let lightFrame=0, lastLight=-100, lightTime=0;
function drawCoverLight(now){
 lightFrame=0;
 if(document.hidden||cover.hidden||projectDeck.open||coverMotion.matches)return;
 if(now-lastLight>=32){
  if(lastLight>=0)lightTime+=Math.min(now-lastLight,80)*.001;
  lastLight=now;
  cover.style.setProperty('--title-ray',(47+Math.sin(lightTime*.61)*26).toFixed(1)+'%');
  cover.style.setProperty('--title-glow',(.13+(.5+.5*Math.cos(lightTime*.87))*.18).toFixed(3));
 }
 syncCoverLight();
}
function syncCoverLight(){
 if(lightFrame||document.hidden||cover.hidden||projectDeck.open||coverMotion.matches)return;
 lightFrame=requestAnimationFrame(drawCoverLight);
}
new MutationObserver(syncCoverLight).observe(cover,{attributes:true,attributeFilter:['hidden']});
coverMotion.addEventListener('change',syncCoverLight);
document.addEventListener('visibilitychange',syncCoverLight);
projectDeck.addEventListener('close',syncCoverLight);
syncCoverLight();
