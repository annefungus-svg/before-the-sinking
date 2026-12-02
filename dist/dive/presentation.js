const projectDeck=$('project-deck');
const projectSlides=[...projectDeck.querySelectorAll('.deck-slide')];
const liveSlide=projectSlides.findIndex(slide=>slide.classList.contains('deck-demo'));
const resumeSlide=projectSlides.findIndex(slide=>slide.classList.contains('deck-meaning'));
let projectPage=0;
let deckTouch=null;

const projectDots=projectSlides.map((slide,index)=>{
 const button=document.createElement('button');
 button.type='button';
 button.className='deck-dot';
 button.setAttribute('aria-label',(index+1)+' · '+slide.dataset.page);
 button.title=slide.dataset.page;
 button.onclick=()=>showProject(index);
 $('deck-dots').append(button);
 return button;
});
function showProject(index){
 projectPage=Math.max(0,Math.min(index,projectSlides.length-1));
 projectSlides.forEach((slide,position)=>{
  slide.hidden=position!==projectPage;
  if(position===projectPage)projectDots[position].setAttribute('aria-current','step');
  else projectDots[position].removeAttribute('aria-current');
 });
 const current=projectSlides[projectPage];
 $('deck-page-number').textContent=String(projectPage+1).padStart(2,'0')+' / '+String(projectSlides.length).padStart(2,'0')+'　'+current.dataset.page;
 $('deck-prev').disabled=projectPage===0;
 $('deck-next').textContent=projectPage===liveSlide?'进入游戏 →':projectPage===projectSlides.length-1?'完成汇报 ✓':'下一页 →';
 if(!projectDeck.open){projectDeck.showModal();playHomeMusic()}
 current.scrollTop=0;
 current.querySelector('h2').focus({preventScroll:true});
}
function finishProject(){
 projectDeck.close();
 returnToCover();
 $('show-project').focus({preventScroll:true});
}
function startProjectDemo(){
 projectRun=true;
 mode='standard';
 projectDeck.close();
 armAlarm();
 surfaceReveal();
}
function resumeProject(){
 if(sheet.open)sheet.close();
 showProject(resumeSlide);
}
function advanceProject(){
 if(projectPage===liveSlide)startProjectDemo();
 else if(projectPage===projectSlides.length-1)finishProject();
 else showProject(projectPage+1);
}
$('show-project').onclick=()=>{
 projectRun=false;
 setFullscreen(true).catch(()=>{});
 showProject(0);
};
$('deck-prev').onclick=()=>showProject(projectPage-1);
$('deck-next').onclick=advanceProject;
$('deck-exit').onclick=finishProject;
$('deck-launch').onclick=startProjectDemo;
if($('deck-skip-demo'))$('deck-skip-demo').onclick=()=>showProject(resumeSlide);
for(const button of projectDeck.querySelectorAll('[data-deck-to]')){
 button.onclick=()=>showProject(Number(button.dataset.deckTo));
}
bindFullscreenButton($('deck-fullscreen'),$('deck-fullscreen-status'));
projectDeck.addEventListener('cancel',event=>{
 event.preventDefault();
 finishProject();
});
projectDeck.addEventListener('keydown',event=>{
 const key=event.key;
 if(!['ArrowLeft','ArrowRight','PageUp','PageDown','Home','End',' '].includes(key))return;
 if(key===' '&&event.target.closest('button'))return;
 event.preventDefault();
 if(key==='Home')showProject(0);
 else if(key==='End')showProject(projectSlides.length-1);
 else if(key==='ArrowLeft'||key==='PageUp')showProject(projectPage-1);
 else advanceProject();
});
const projectStage=projectDeck.querySelector('.deck-stage');
projectStage.addEventListener('touchstart',event=>{
 if(event.touches.length!==1||event.target.closest('button'))return;
 const point=event.touches[0];
 deckTouch={x:point.clientX,y:point.clientY};
},{passive:true});
projectStage.addEventListener('touchend',event=>{
 if(!deckTouch)return;
 const point=event.changedTouches[0];
 const distance=point.clientX-deckTouch.x;
 const rise=point.clientY-deckTouch.y;
 deckTouch=null;
 if(Math.abs(distance)<60||Math.abs(distance)<Math.abs(rise)*1.5)return;
 if(distance>0)showProject(projectPage-1);
 else if(projectPage!==liveSlide&&projectPage<projectSlides.length-1)advanceProject();
},{passive:true});
projectStage.addEventListener('touchcancel',()=>{deckTouch=null},{passive:true});

const projectExamples={
 spice:{index:2,shape:'jar',asset:'spice-jar',memory:'泉州码头的通事说明抽解与博买，香料成为理解海上贸易的线索。'},
 bowl:{index:0,shape:'bowl',asset:'bowl',memory:'窑场伙计用火照判断窑温，回闪演示瓷碗生产与装船。'},
 plank:{index:1,shape:'plank',asset:'plank',memory:'船上火长向学徒解释分舱如何减缓进水扩散。'}
};
const exampleButtons=[...projectDeck.querySelectorAll('[data-example]')];
function showProjectExample(key){
 const example=projectExamples[key];
 const card=cards[example.index];
 const object=$('deck-object');
 if(object instanceof HTMLImageElement)object.src='dive/exhibit-'+example.asset+'.png';
 else object.dataset.shape=example.shape;
 $('deck-case-title').textContent=card.name;
 const details=$('deck-case-details');
 details.replaceChildren();
 for(const [label,copy] of [['现场观察',card.text],['触发回闪',example.memory],['证据边界',card.limit]]){
  const title=document.createElement('dt');
  const text=document.createElement('dd');
  title.textContent=label;
  text.textContent=copy;
  details.append(title,text);
 }
 for(const button of exampleButtons)button.setAttribute('aria-pressed',String(button.dataset.example===key));
}
for(const button of exampleButtons)button.onclick=()=>{
 showProjectExample(button.dataset.example);
 $('deck-case').animate([{opacity:.5,transform:'translateY(5px)'},{opacity:1,transform:'none'}],
  {duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:280,easing:'ease-out'});
};
showProjectExample('spice');

const musicControls=[];
function syncMusicControls(){
 for(const button of musicControls){
  button.lastElementChild.textContent=musicEnabled?'音乐开启':'音乐关闭';
  button.setAttribute('aria-pressed',String(musicEnabled));
  button.title=musicEnabled?'关闭背景音乐':'开启背景音乐';
 }
}
for(const target of [document.body,projectDeck.querySelector('.deck-tools'),sheet.querySelector('.sheet-tools'),memory,$('settlement'),$('exhibit-viewer')?.querySelector('.viewer-top')].filter(Boolean)){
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
