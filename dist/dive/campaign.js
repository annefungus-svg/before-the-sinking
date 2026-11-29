// V12.2 reader, exploration costs and the museum conclusion share one run.
let mode='standard',ascentPlayed=false,reserveAcknowledged=false,caseClosing=false,crisisTimer=0;
const notes=new Map();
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
function resetCampaign(){ascentPlayed=false;notes.clear();reserveAcknowledged=false;caseClosing=false;clearTimeout(crisisTimer)}
function spendAir(cost){air=Math.max(0,air-cost*(mode==='child'?.5:1))}
function caseNote(i){return cards[i].name+'　'+cards[i].text+'　'+(notes.get(i)||[]).join('、')+'。'+cards[i].limit}
function addNote(i,text){const list=notes.get(i)||[];if(!list.includes(text))list.push(text);notes.set(i,list)}
function checkReserve(){
 if(caseClosing||memory.open||sheet.open)return;
 if(air<=0){finish();return}
 if(air<=60&&!reserveAcknowledged){reserveAcknowledged=true;panel('防水对讲机','气量警示',['余压已低于 60 bar。现在返回，还是继续调查？'],[['上浮',finish],['继续调查',()=>sheet.close()]])}
}
function panel(tag,title,lines,choices){
 dialog(tag,title,lines);$('close').hidden=true;
 for(const [label,action] of choices){const b=document.createElement('button');b.textContent=label;b.onclick=action;$('body').append(b)}
 sheet.scrollTop=0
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
 const entries=cards.map((c,i)=>logged.has(i)?caseNote(i):c.name+'　·　此次未调查');
 const options=mode==='child'?[0,1,2,4]:[0,1,2,3,4,5];
 panel('博物馆　／　调查手记','沉船为什么沉没？',[...entries,'讲解员：「这些东西能告诉我们船上有什么。至于它为什么沉，你愿意给出一个判断吗？」'],options.map(i=>[screenplay.ends[i].title,()=>readEnding(i)]))
}
function readEnding(i){
 const ending=screenplay.ends[i];
 const short=['瓷器很多。要知道是否超载，还要知道船能装多重。','风浪可能有关。我们还缺少那天海况的证据。','也许碰到了礁石。还需要找到撞击的痕迹。','','我们还不知道。等有了新的证据，再来看看。'];
 panel('展厅　／　结案讨论',ending.title,mode==='child'?[short[i]]:ending.lines,[['回到线索板',openBoard],['走进保护现场',()=>epilogue(0)]])
}
function epilogue(step){
 const sequence=mode==='child'?[0,1,4]:[0,1,2,3,4,5];
 if(step<sequence.length){const scene=screenplay.epilogue[sequence[step]];sheet.dataset.view='museum';panel('馆藏纪事　／　'+(step+1)+' · '+sequence.length,scene.place,scene.lines,[['继续',()=>epilogue(step+1)]]);return}
 panel('调查结束','沉没之前，是一个活过的世界。',[...screenplay.closing.slice(1).map(s=>s.replace('这些都是真的——因为它们留下了证据。','器物与文献提供历史依据，具体人物和对白属于情境演绎。'))],[['结束本次调查',()=>{finished=true;caseClosing=false;sheet.close()}],['重看线索板',openBoard]])
}
sheet.addEventListener('cancel',e=>{if(caseClosing)e.preventDefault()});
sheet.addEventListener('close',()=>{delete sheet.dataset.view;$('close').hidden=false});
function setupDive(){
 const select=document.createElement('select');select.id='mode';select.setAttribute('aria-label','体验模式');
 for(const [v,label] of [['standard','标准研学'],['child','儿童探索'],['intense','限时调查']])select.add(new Option(label,v));
 select.onchange=()=>{mode=select.value};$('opening').append(select)
}
setupDive();
