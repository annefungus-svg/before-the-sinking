const diveModes = {
 standard: {
  label: '标准研学', audience: '普通观众与研学',
  aid: '地图标出航标，探灯能照亮尚未调查的线索物，保留完整历史对白。',
  objective: '记录至少 2 类线索，回展厅提交一项判断。', minimum: 2, descentCost: 10
 },
 child: {
  label: '儿童探索', audience: '亲子体验',
  aid: '线索更容易看见，耗气更慢。历史对白和展厅说明使用短句。',
  objective: '记录至少 1 类线索，回展厅完成一次观察讨论。', minimum: 1, descentCost: 10
 },
 intense: {
  label: '刺激模式', audience: '限时挑战',
  aid: '抵达时余压 184 bar，水下持续耗气。用地图和手记剪影搜寻，回闪有倒计时抉择。',
  objective: '记录至少 2 类线索，余压归零前主动上浮，并提交判断。', minimum: 2, descentCost: 16
 }
};

function selectMode(selected){
 const config=diveModes[selected];
 dialog('体验模式','选择你的调查方式',[],'返回封面');
 sheet.dataset.view='mode';
 const options=document.createElement('div');
 options.className='mode-options';
 for(const [id,option] of Object.entries(diveModes)){
  const button=document.createElement('button');
  button.type='button';
  button.textContent=option.label;
  button.setAttribute('aria-pressed',String(selected===id));
  button.onclick=()=>selectMode(id);
  options.append(button);
 }
 const details=document.createElement('div');
 details.className='mode-description';
 details.setAttribute('aria-live','polite');
 if(config){
  const difficulty=document.createElement('p');
  difficulty.textContent=config.audience+' · '+config.aid;
  const objective=document.createElement('p');
  objective.textContent='任务条件　'+config.objective;
  const confirm=document.createElement('button');
  confirm.id='confirm-mode';
  confirm.textContent='确认模式并开始 →';
  confirm.onclick=()=>{
   mode=selected;
   projectRun=false;
   sheet.close();
   beginOpening();
  };
  details.append(difficulty,objective,confirm);
 }else{
  details.textContent='点选一种模式，查看操作提示与任务条件。';
 }
 $('body').append(options,details);
 sheet.scrollTop=0;
 (options.querySelector('[aria-pressed="true"]')||options.firstChild).focus({preventScroll:true});
}
$('start').onclick=()=>selectMode();

const clueTypes=[
 ['瓷器','bowl'],['航海技术','plank'],['香料','jar'],
 ['钱币与贸易','leaf'],['船上生活','box'],['航线与文献','bearing']
];
function syncClueCount(){
 $('count').textContent=logged.size+' / '+cards.length;
}
function showNotebook(){
 dialog('水下考古档案','调查手记',[
  '已记录 '+logged.size+' / '+cards.length+' 类线索 · 用剪影辨认器物'
 ]);
 sheet.dataset.view='notebook';
 const grid=document.createElement('div');
 grid.className='clue-grid';
 clueTypes.forEach(([type,shape],index)=>{
  const card=cards[index],unlocked=logged.has(index);
  const item=document.createElement(unlocked?'details':'article');
  item.className='clue-entry'+(unlocked?' unlocked':'');
  const face=document.createElement(unlocked?'summary':'div');
  const silhouette=document.createElement('i');
  silhouette.className='clue-silhouette';
  silhouette.dataset.shape=shape;
  silhouette.setAttribute('aria-hidden','true');
  const label=document.createElement('b');
  label.textContent=unlocked?card.name:type;
  const status=document.createElement('span');
  status.className='clue-status';
  status.textContent=unlocked?'已记录 · 展开':'待发现';
  face.append(silhouette,label,status);
  item.append(face);
  if(unlocked){
   for(const [title,copy] of [['现场观察',card.text],['证据边界',card.limit],['补充记录',(notes.get(index)||[]).join('、')]]){
    if(!copy)continue;
    const row=document.createElement('p');
    const prefix=document.createElement('strong');
    prefix.textContent=title+'　';
    row.append(prefix,copy);
    item.append(row);
   }
  }
  grid.append(item);
 });
 $('body').append(grid);
 sheet.scrollTop=0;
}
$('log').onclick=showNotebook;

let tutorialStage=-1, tutorialTimer=0;
function showTutorial(stage){
 clearTimeout(tutorialTimer);
 tutorialStage=stage;
 const touch=matchMedia('(pointer: coarse)').matches;
 const steps=[
  ['开启探灯','已到达沉船。开启「探灯」，照亮前方的船舷。'],
  ['查看舱区图',mode==='intense'?'点开舱区图，确认你的位置和朝向。用调查手记里的剪影找线索。':'点开舱区图。三角是你的位置和朝向，菱形是当前调查航标。'],
  ['开始探索',touch?'用左侧摇杆前进、后退，拖动画面转向。靠近器物后点「观察」。':'W 前进，S 后退，A / D 横移。拖动画面转向，靠近器物后按 E 观察。']
 ];
 $('lamp').classList.toggle('tutorial-highlight',stage===0);
 $('radar').classList.toggle('tutorial-highlight',stage===1);
 $('dive-tutorial').hidden=stage<0;
 $('demo-clue').hidden=!(projectRun&&playing&&(stage===2||stage===-1)&&!logged.has(2));
 if(stage<0)return;
 $('tutorial-step').textContent=steps[stage][0];
 $('tutorial-copy').textContent=steps[stage][1];
 $('dismiss-tutorial').hidden=stage!==2;
 if(stage===2)tutorialTimer=setTimeout(()=>showTutorial(-1),12000);
}
$('dismiss-tutorial').onclick=()=>showTutorial(-1);

let projectRun=false;
function returnToCover(){
 projectRun=false;
 caseClosing=false;
 clearTimeout(crisisTimer);
 if(sheet.open)sheet.close();
 restoreCover();
}
$('demo-clue').onclick=()=>{
 cam.position.set(25.2,13.4,6.9);
 offset.set(...cards[2].p).sub(cam.position);
 yaw=Math.atan2(-offset.x,-offset.z);
 pitch=Math.atan2(offset.y,Math.hypot(offset.x,offset.z));
 $('radar').classList.remove('expanded');
 $('radar').setAttribute('aria-expanded','false');
 $('radar').setAttribute('aria-label','放大舱区地图');
 showTutorial(-1);
 routeIndex=4;
 $('demo-clue').hidden=true;
};

const fullscreenRoot=document.documentElement;
const requestFullscreen=fullscreenRoot.requestFullscreen||fullscreenRoot.webkitRequestFullscreen;
const exitFullscreen=document.exitFullscreen||document.webkitExitFullscreen;
const canFullscreen=Boolean(requestFullscreen&&exitFullscreen&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true));
function isFullscreen(){
 return Boolean(document.fullscreenElement||document.webkitFullscreenElement);
}
async function setFullscreen(active){
 if(!canFullscreen||isFullscreen()===active)return;
 if(active)await requestFullscreen.call(fullscreenRoot);
 else await exitFullscreen.call(document);
}
function bindFullscreenButton(button,status){
 if(!canFullscreen)return;
 let statusTimer;
 function syncFullscreenButton(){
  const active=isFullscreen();
  button.textContent=active?'退出全屏':'⛶ 全屏';
  button.setAttribute('aria-pressed',String(active));
 }
 button.hidden=false;
 syncFullscreenButton();
 for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,syncFullscreenButton);
 button.onclick=async()=>{
  try{
   await setFullscreen(!isFullscreen());
   syncFullscreenButton();
  }catch{
   clearTimeout(statusTimer);
   status.textContent='这个浏览器无法切换全屏';
   status.hidden=false;
   statusTimer=setTimeout(()=>{status.hidden=true},4500);
  }
 };
}
bindFullscreenButton($('toggle-fullscreen'),$('fullscreen-status'));
