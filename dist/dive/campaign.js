// V12.2 reader, exploration costs and the museum conclusion share one run.
let mode='standard',ascentPlayed=false,caseClosing=false,crisisTimer=0,ascentTimer=0;
let ascentOutcome='',settlementPlayed=false;
const settlement=$('settlement');
const notes=new Map();
const reserveWarnings=new Set();
const actions=[
 ['举起火照','辨认芒口','跟着瓷箱上船'],['查看隔舱','校准水浮针','查看季风航程'],['翻译货单','区分抽解与博买','核对账册'],['辨认铺号','比较砝码','记录款识'],['接过钥匙','复核数货','查看舱门'],['读取石刻','对读公凭与《诸蕃志》','记录罗盘方向']
];
const children=[
 ['看看没有釉的碗口。','碗倒扣着烧，碗口和支座挨在一起。','工人把烧好的碗一箱箱搬上船。'],['隔板把船分成许多格。','火长白天看太阳，夜里看星。','云挡住星星时，他取出了指南针。'],['十袋香料摆在秤边。','其中一袋交税，另外一袋由官家出钱购买。','香料离开码头，有的进了香炉。'],['金片上有小小的店名。','看，秤的两边一样高了。','砝码帮助不同地方的人做买卖。'],['用钥匙打开货舱。','九百九十七、九百九十八、九百九十九……','同伴端来馄饨。数过的货还要核一遍。'],['摸摸石刻的拓片。','石头记着祈风的年份。','这些字没有告诉我们是哪一条船。']
];
const crises=[
 ['匣钵开始倾斜','扶稳匣钵','抢记箱数'],['云层遮住星位','先稳住针盘','追看星位'],['香料从跳板上倾落','重核抽解数','护住货单'],['客人质疑金叶成色','用试金石查验','先核店铺款识'],['值夜时舱门渗水','先堵住门缝','去找钥匙'],['雾气浸湿拓纸','按住纸角拓字','先抄下年份']
];
const traceNames=[
 ['火照试片','五窑口与外销器形','船舱装载'],['隔舱与船型','星、日与指南针','季风与返航'],['码头抽解','香料用途','香料税与博买'],['临安金铺款识','天秤与砝码','货币与信用'],['钥匙交接','数货与馄饨','未复核的交班（情境演绎）'],['祈风石刻','公凭与贸易文献','船艏朝向']
];
function resetCampaign(){ascentPlayed=false;ascentOutcome='';settlementPlayed=false;notes.clear();reserveWarnings.clear();caseClosing=false;clearTimeout(crisisTimer);clearTimeout(ascentTimer)}
function spendAir(cost){air=Math.max(0,air-cost*(mode==='child'?.5:1))}
function caseNote(i){const observations=(notes.get(i)||[]).join('、');return [cards[i].name,cards[i].text,observations&&'补充记录：'+observations,cards[i].limit].filter(Boolean).join('　')}
function addNote(i,text){const list=notes.get(i)||[];if(!list.includes(text))list.push(text);notes.set(i,list)}
function checkReserve(){
 if(caseClosing||memory.open||sheet.open)return;
 if(air<=0){forcedAscent();return}
 for(const level of [120,60,30])if(air<=level&&!reserveWarnings.has(level)){
  reserveWarnings.add(level);panel('潜水电脑　／　气量警示','余压 '+level+' bar',['余压已低于 '+level+' bar。移动与观察都会继续耗气，请决定是否返航。'],[['现在上浮',finish],['继续调查',()=>sheet.close()]]);return
 }
}
function forcedAscent(){
 if(!caseClosing)playSettlement('depleted');
}
function playSettlement(outcome){
 if(settlement.open)return;
 if($('project-deck').open){
  projectRun=true;
  $('project-deck').close();
 }
 const startingFromCover=!$('cover').hidden;
 if(startingFromCover){resetCampaign();logged.clear();air=START_PRESSURE_BAR}
 clearTimeout(openingTimer);
 clearTimeout(crisisTimer);
 clearTimeout(ascentTimer);
 chapter=-1;
 playing=false;
 ascentOutcome=outcome;
 showTutorial(-1);
 caseClosing=true;
 finished=false;
 if(outcome==='depleted')air=0;
 $('air').textContent=Math.ceil(air);
 $('start').disabled=false;
 $('show-project').disabled=false;
 $('zhouVoice').pause();
 $('homeBgm').pause();
 document.body.classList.remove('blackcut','descending');
 $('opening').hidden=true;
 $('rush')?.remove();
 $('log').disabled=false;
 $('cover').hidden=true;
 $('instruments').hidden=true;
 keys.clear();
 stick.x=stick.y=moveY=0;
 resetTelemetry();
 if(exhibitViewer.open)exhibitViewer.close();
 if(memory.open)memory.close();
 if(sheet.open)sheet.close();
 showAscentSettlement();
}
const settlementClues=document.createElement('ul');
settlementClues.className='settlement-clues';
settlementClues.setAttribute('aria-label','本次调查的线索');
$('settlement-evidence').before(settlementClues);
const galleryImage=new Image();
galleryImage.src='dive/museum-gallery.webp';
const museumExhibit=document.createElement('button');
museumExhibit.type='button';
museumExhibit.className='museum-exhibit';
museumExhibit.textContent='查看本次展品';
museumExhibit.setAttribute('aria-label','查看本次展品');
museumExhibit.onclick=showMuseumExhibits;
sheet.prepend(museumExhibit);
const exhibitAssets={
 '芒口青白瓷碗':'bowl','隔舱木板':'plank','香料罐':'spice-jar','金叶子':'gold-leaf',
 '德化粉盒':'powder-box','船艏方位':'bearing','锈结针盘':'needle','凝结香料':'spice',
 '银铤':'silver','成套砝码':'weights','墨书器具':'utensil','航线参照器物':'route-vessel'
};
function exhibitImageUrl(exhibit){return 'dive/exhibit-'+exhibitAssets[exhibit.name]+'.png'}
function investigatedExhibits(){return finds.filter(({group,name})=>logged.has(group)&&notes.get(group)?.includes(name))}
function bindHorizontalSwipe(area,move){
 let start=null;
 let lastSwipe=0;
 area.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0)return;
  lastSwipe=0;
  start={id:event.pointerId,x:event.clientX,y:event.clientY};
 });
 area.addEventListener('pointercancel',()=>{start=null});
 area.addEventListener('pointerup',event=>{
  if(start?.id!==event.pointerId)return;
  const dx=event.clientX-start.x;
  const dy=event.clientY-start.y;
  start=null;
  if(Math.abs(dx)<36||Math.abs(dx)<Math.abs(dy)*1.3)return;
  lastSwipe=performance.now();
  move(dx<0?1:-1);
 });
 return ()=>lastSwipe>0&&performance.now()-lastSwipe<500;
}
function animateExhibitChange(element,direction){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 for(const animation of element.getAnimations())animation.cancel();
 element.animate([{opacity:.2,translate:direction*24+'px 0'},{opacity:1,translate:'0 0'}],
  {duration:240,easing:'ease-out'});
}
const exhibitViewer=document.createElement('dialog');
exhibitViewer.id='exhibit-viewer';
exhibitViewer.setAttribute('aria-labelledby','exhibit-viewer-title');
exhibitViewer.innerHTML=`
 <div class="viewer-top">
  <button type="button" id="viewer-back">← 返回线索板</button>
  <p>南海Ⅰ号 <span>／</span> 本次展品</p>
  <button type="button" data-quick-result>一键通关</button>
 </div>
 <div class="viewer-stage">
  <h2 id="exhibit-viewer-title" tabindex="-1"></h2>
  <button type="button" id="viewer-object" aria-expanded="false" aria-controls="viewer-glass">
   <img draggable="false" alt="">
  </button>
  <p id="viewer-empty" hidden>本局还没有记录展品。</p>
  <aside id="viewer-glass" aria-label="展品讲解" hidden>
   <button type="button" id="viewer-close-detail">关闭讲解 ×</button>
   <h3></h3>
   <dl></dl>
  </aside>
 </div>
 <nav class="viewer-nav" aria-label="切换展品">
  <button type="button" id="viewer-prev" aria-label="上一件展品">←</button>
  <p id="viewer-position" aria-live="polite"></p>
  <button type="button" id="viewer-next" aria-label="下一件展品">→</button>
 </nav>`;
document.body.append(exhibitViewer);
let visibleExhibits=[];
let viewerIndex=0;
let viewerOwnsFullscreen=false;
const glass=$('viewer-glass');
const objectButton=$('viewer-object');
const objectImage=objectButton.querySelector('img');
function showMuseumExhibits(){
 visibleExhibits=investigatedExhibits();
 viewerIndex=0;
 renderMuseumExhibit();
 if(!exhibitViewer.open)exhibitViewer.showModal();
 if(!isFullscreen()&&canFullscreen){
  setFullscreen(true).then(()=>{
   if(exhibitViewer.open)viewerOwnsFullscreen=isFullscreen();
   else setFullscreen(false).catch(()=>{});
  }).catch(()=>{});
 }
 (visibleExhibits.length?objectButton:$('viewer-back')).focus({preventScroll:true});
}
function renderMuseumExhibit(){
 const exhibit=visibleExhibits[viewerIndex];
 glass.hidden=true;
 objectButton.setAttribute('aria-expanded','false');
 $('exhibit-viewer-title').textContent=exhibit?.name||'本次展品';
 objectButton.hidden=!exhibit;
 $('viewer-empty').hidden=Boolean(exhibit);
 exhibitViewer.querySelector('nav').hidden=!exhibit;
 if(!exhibit)return;
 objectButton.setAttribute('aria-label','查看'+exhibit.name+'的讲解');
 objectImage.src=exhibitImageUrl(exhibit);
 $('viewer-position').textContent=(viewerIndex+1)+' / '+visibleExhibits.length+'　·　'+(visibleExhibits.length>1?'左右滑动切换 · ':'')+'点击展品查看讲解';
 $('viewer-prev').disabled=viewerIndex===0;
 $('viewer-next').disabled=viewerIndex===visibleExhibits.length-1;
 for(const neighbor of [visibleExhibits[viewerIndex-1],visibleExhibits[viewerIndex+1]]){
  if(neighbor)new Image().src=exhibitImageUrl(neighbor);
 }
}
function moveMuseumExhibit(delta){
 const next=viewerIndex+delta;
 if(next<0||next>=visibleExhibits.length)return;
 const focusInside=glass.contains(document.activeElement);
 viewerIndex=next;
 renderMuseumExhibit();
 animateExhibitChange(objectImage,delta);
 if(focusInside||document.activeElement?.disabled)objectButton.focus({preventScroll:true});
}
function viewMuseumExhibit(){
 const exhibit=visibleExhibits[viewerIndex];
 if(!exhibit)return;
 const card=cards[exhibit.group];
 const recorded=(notes.get(exhibit.group)||[]).filter(note=>note!==exhibit.name).join('、');
 glass.querySelector('h3').textContent=exhibit.name;
 const list=glass.querySelector('dl');
 list.replaceChildren();
 const description=[[exhibit.p===card.p?'水下观察':'同类线索',card.text],['本局记录',recorded],['证据范围',card.limit]];
 for(const [label,text] of description){
  if(!text)continue;
  const dt=document.createElement('dt');
  const dd=document.createElement('dd');
  dt.textContent=label;dd.textContent=text;list.append(dt,dd);
 }
 glass.hidden=false;
 objectButton.setAttribute('aria-expanded','true');
 $('viewer-close-detail').focus({preventScroll:true});
}
const justSwiped=bindHorizontalSwipe(exhibitViewer.querySelector('.viewer-stage'),moveMuseumExhibit);
objectButton.onclick=()=>{if(!justSwiped())viewMuseumExhibit()};
$('viewer-close-detail').onclick=()=>{
 glass.hidden=true;
 objectButton.setAttribute('aria-expanded','false');
 objectButton.focus({preventScroll:true});
};
$('viewer-back').onclick=()=>exhibitViewer.close();
$('viewer-prev').onclick=()=>moveMuseumExhibit(-1);
$('viewer-next').onclick=()=>moveMuseumExhibit(1);
exhibitViewer.addEventListener('close',()=>{
 if(!viewerOwnsFullscreen)return;
 viewerOwnsFullscreen=false;
 setFullscreen(false).catch(()=>{});
});
exhibitViewer.addEventListener('cancel',event=>{
 if(glass.hidden)return;
 event.preventDefault();
 $('viewer-close-detail').click();
});
exhibitViewer.addEventListener('keydown',event=>{
 if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
 event.preventDefault();
 moveMuseumExhibit(event.key==='ArrowLeft'?-1:1);
});
function showAscentSettlement(){
 const depleted=ascentOutcome==='depleted';
 settlementPlayed=true;
 settlement.dataset.ascent=ascentOutcome;
 const label=depleted?'紧急上浮':ascentOutcome==='shortcut'?'演示通关':'安全上浮';
 settlement.querySelector('.settlement-kicker').textContent=label+' · 南海Ⅰ号';
 settlement.querySelector('.settlement-pressure strong').textContent=Math.ceil(air);
 settlement.querySelector('.settlement-pressure span').textContent=depleted?'瓶压归零':'返航瓶压';
 $('settlement-title').textContent='调查归档';
 settlementClues.replaceChildren(...clueTypes.map(([name,shape],index)=>{
  const item=document.createElement('li');
  const found=logged.has(index);
  item.classList.toggle('found',found);
  item.setAttribute('aria-label',name+'，'+(found?'已记录':'未发现'));
  item.style.setProperty('--clue-order',index);
  const icon=document.createElement('i');
  icon.className='clue-silhouette';
  icon.dataset.shape=shape;
  icon.setAttribute('aria-hidden','true');
  const label=document.createElement('span');
  label.textContent=name;
  item.append(icon,label);
  return item;
 }));
 $('settlement-evidence').textContent='已记录 '+logged.size+' / '+cards.length+' 类线索';
 if(sheet.open)sheet.close();
 settlement.showModal();
 $('settlement-title').focus();
 const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?1400:4400;
 ascentTimer=setTimeout(finishSettlement,duration);
}
function finishSettlement(){
 if(!settlement.open)return;
 clearTimeout(ascentTimer);
 settlement.close();
 ascentPlayed=true;
 openBoard();
}
for(const button of document.querySelectorAll('[data-quick-result]')){
 button.textContent='一键通关';
 button.dataset.ready='';
 button.addEventListener('click',()=>playSettlement('shortcut'));
}
$('settlement-next').onclick=finishSettlement;
settlement.addEventListener('cancel',event=>{event.preventDefault();finishSettlement()});
for(let index=0;index<28;index++){
 const particle=document.createElement('i');
 particle.style.setProperty('--x',((index*37)%100)+'%');
 particle.style.setProperty('--y',(42+(index*29)%65)+'%');
 particle.style.setProperty('--delay',((index%8)*.14)+'s');
 particle.style.setProperty('--size',(2+index%4)+'px');
 $('settlement-particles').append(particle);
}
function panel(tag,title,lines,choices){
 dialog(tag,title,lines);$('close').hidden=true;
 for(const [label,action] of choices){const b=document.createElement('button');b.textContent=label;b.onclick=action;$('body').append(b)}
 sheet.scrollTop=0
}
function mountClueReader(inDive=false){
 const reader=document.createElement('section');
 reader.className='museum-clue-reader';
 reader.setAttribute('aria-label','滑动浏览调查线索');
 reader.innerHTML=`
  <div class="museum-clue-slide" aria-live="polite">
   <div class="museum-clue-art"><img alt="" draggable="false"><i class="clue-silhouette" aria-hidden="true"></i></div>
   <div><p class="museum-clue-progress"></p><h3></h3><p class="museum-clue-summary"></p></div>
  </div>
  <nav aria-label="切换本局线索">
   <button type="button" aria-label="上一条线索">←</button>
   <p>左右滑动切换线索</p>
   <button type="button" aria-label="下一条线索">→</button>
  </nav>
  <details class="clue-observations" hidden>
   <summary>查看观察记录</summary>
   <dl></dl>
  </details>`;
 const detail=reader.querySelector('details');
 const detailList=detail.querySelector('dl');
 const photographed=investigatedExhibits();
 const [previous,next]=reader.querySelectorAll('button');
 const photo=reader.querySelector('img');
 const silhouette=reader.querySelector('i');
 let selected=cards.findIndex((_,index)=>logged.has(index));
 if(selected<0)selected=0;
 function render(){
  const [category,shape]=clueTypes[selected];
  const record=photographed.find(exhibit=>exhibit.group===selected);
  photo.hidden=!record;
  silhouette.hidden=Boolean(record);
  if(record)photo.src=exhibitImageUrl(record);
  silhouette.dataset.shape=shape;
  const found=logged.has(selected);
  reader.querySelector('.museum-clue-progress').textContent=(selected+1)+' / '+cards.length+'　·　'+(found?'已记录':'待调查');
  reader.querySelector('h3').textContent=found?cards[selected].name:category;
  reader.querySelector('.museum-clue-summary').textContent=found?cards[selected].text:'本次潜水还没有记录这类线索。';
  detail.open=false;
  detail.hidden=!inDive||!found;
  if(!detail.hidden){
   const card=cards[selected];
   detailList.replaceChildren();
   for(const [label,copy] of [['证据范围',card.limit],['补充记录',(notes.get(selected)||[]).join('、')]]){
    if(!copy)continue;
    const dt=document.createElement('dt');
    const dd=document.createElement('dd');
    dt.textContent=label;dd.textContent=copy;detailList.append(dt,dd);
   }
  }
  previous.disabled=selected===0;
  next.disabled=selected===cards.length-1;
 }
 function move(delta){
  const target=selected+delta;
  if(target<0||target>=cards.length)return;
  const focused=document.activeElement;
  selected=target;
  render();
  animateExhibitChange(reader.querySelector('.museum-clue-slide'),delta);
  if(focused===previous&&previous.disabled)next.focus({preventScroll:true});
  if(focused===next&&next.disabled)previous.focus({preventScroll:true});
 }
 previous.onclick=()=>move(-1);
 next.onclick=()=>move(1);
 bindHorizontalSwipe(reader.querySelector('.museum-clue-slide'),move);
 reader.addEventListener('keydown',event=>{
  if(!event.target.closest('nav')||!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  move(event.key==='ArrowLeft'?-1:1);
 });
 $('body').firstElementChild.after(reader);
 render();
}
function openBoard(){
 caseClosing=true;
 if(!ascentPlayed){
  ascentPlayed=true;
  if(mode==='intense'){
   const rise=()=>{clearTimeout(crisisTimer);openBoard()};
   panel('上浮　／　剩余三十秒','渔网勾住了脚踝',['呼吸开始急促。老周在水面等你。'],[['割开渔网',rise],['退一步绕出去',rise]]);
   crisisTimer=setTimeout(rise,30000)
  }else panel('上浮　／　防水对讲机','最后一次回望',['舷梯旁响起一声换气。老周接过气瓶：「上来就好。下面看到的，都记着了？」','甲板灯逐盏熄灭。脚下的木板，渐渐变成展厅的地砖。'],[['走向线索板',openBoard]]);
  return
 }
 if(!settlementPlayed&&ascentOutcome==='voluntary'){
  if(!settlement.open)showAscentSettlement();
  return;
 }
 const entries=cards.map((c,i)=>logged.has(i)?caseNote(i):c.name+'　·　此次未调查（未取得观察记录）');
 const options=mode==='child'?[0,1,2,4]:[0,1,2,3,4,5];
 const reason=ascentOutcome==='depleted'?'气量耗尽 · 紧急上浮':ascentOutcome==='shortcut'?'演示通关':'主动上浮';
 panel('博物馆　／　调查手记','沉船为什么沉没？',[
  reason+'，本局记录 '+logged.size+' / '+cards.length+' 类线索。',
  '讲解员：「请选一个可能性，也可以选择保持未知，再看看你手头的证据能说明什么。」'
 ],[['查看线索详情',()=>panel('博物馆　／　线索详情','已记录与未记录',entries,[['返回判断',openBoard]])],...options.map(i=>[screenplay.ends[i].title,()=>readEnding(i)])]);
 sheet.dataset.view='museum';
 mountClueReader();
}
function readEnding(i){
 const ending=screenplay.ends[i];
 const short=['瓷器很多。要知道是否超载，还要知道船能装多重。','风浪可能有关。我们还缺少那天海况的证据。','也许碰到了礁石。还需要找到撞击的痕迹。','','我们还不知道。等有了新的证据，再来看看。'];
 const config=diveModes[mode];
 const enough=logged.size>=config.minimum;
 const returned=mode!=='intense'||ascentOutcome==='voluntary';
 const result=ascentOutcome==='shortcut'?'演示结案':enough&&returned?'任务达成':'已完成结案，本局任务条件未全部满足';
 const choices=[['回到线索板',openBoard],['走进保护现场',()=>epilogue(0)]];
 if(projectRun)choices.unshift(['继续项目展示 →',resumeProject]);
 panel('展厅　／　结案讨论',ending.title,[result+' · '+config.label,...(mode==='child'?[short[i]]:ending.lines)],choices);
}
function epilogue(step){
 const sequence=mode==='child'?[0,1,4]:[0,1,2,3,4,5];
 if(step<sequence.length){const scene=screenplay.epilogue[sequence[step]];sheet.dataset.view='museum';panel('馆藏纪事　／　'+(step+1)+' · '+sequence.length,scene.place,scene.lines,[['继续',()=>epilogue(step+1)]]);return}
 const choices=[['结束本次调查',returnToCover],['重看线索板',openBoard]];
 if(projectRun)choices.unshift(['继续项目展示 →',resumeProject]);
 panel('调查结束','沉没之前，是一个活过的世界。',[...screenplay.closing.slice(1).map(s=>s.replace('这些都是真的——因为它们留下了证据。','器物与文献提供历史依据，具体人物和对白属于情境演绎。'))],choices)
}
sheet.addEventListener('cancel',e=>{if(caseClosing)e.preventDefault()});
sheet.addEventListener('close',()=>{if(!sheet.open)delete sheet.dataset.view});
