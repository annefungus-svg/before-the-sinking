let returns=0,peak=120;
let alarmContext, recoveryStart=null, repliedAt=null, lastPaint=-1000;
let radioQueue=null,radioAt=0;
const returnDialogues=[
 ['老周：你刚才停在那儿没动，我把灯调亮了一档，你还是没反应。信号也黑了一下，我还以为线断了。','林溯：线没事。底下黑，盯久了眼前发花，缓了一会儿才好。','老周：发花就别硬撑。要不先退开两米，等眼睛缓过来再回去？','林溯：行，退一点。那只碗的位置我记住了，回头再来。','老周：行。气量我盯着，你好了叫我。'],
 ['老周：你贴着舱板不动，耳机里全是水流的声音。我还以为你在听什么。','林溯：在听水。这船泡了八百年，声音跟别处不太一样，闷。','老周：你这么一说，我这边也听见一声闷响，就在你脚底下，像什么东西松了。','林溯：那得绕上去看看。真是板子松了，别从底下过。','老周：绕吧，我跟着你的位置走。'],
 ['老周：你停在那只罐子边上半天没动，怎么了？','林溯：有味儿。闻着像香料，还挺冲。','老周：八百年了还有味儿？……你别凑太近，那东西不知道泡过什么。','林溯：知道，我就看一眼，不碰。你帮我盯着气量。','老周：一直盯着呢。看完这罐，你打算往哪边走？','林溯：舱里吧，这边差不多了。'],
 ['老周：你刚才在原地转了两圈，我这边看着还以为你迷路了。','林溯：没迷路。我在找一个东西——刚才那堆金片子旁边，好像还该有别的。','老周：你是说秤？上面木架上好像有几块铜的，我下水前扫过一眼。','林溯：那多半就是。我上去看看。','老周：行。那架子有点高，你慢点。'],
 ['老周：你刚才是不是在数数？我听见“九百九十九”。','林溯：……嗯。不知道怎么就数出来了，可能是看那堆货看的。','老周：你别吓我。人在水下数数，一般是气不够了。','林溯：气够。就是走了会儿神。','老周：走神也别在这儿走。你还想看，我陪你再看一圈；不想看，咱们就往上走。','林溯：再看一圈吧，我想看看那堆货最上面是什么。'],
 ['老周：你抬头看了好一会儿，上面有什么？','林溯：没什么。就是想看看船头朝哪边。','老周：朝西南。下水前我查过，二百四十度左右。你看到的也是这个数？','林溯：一样。那这条线，大概就是往南走的。','老周：记下来吧。看完这儿，咱们就该往回走了。']
];
function paintRadio(){
 const line=radioQueue[radioAt],split=line.indexOf('：'),speaker=line.slice(0,split),text=line.slice(split+1);
 $('rx').textContent='防水对讲机　／　'+speaker;$('message').textContent=text;$('reply').hidden=false;$('reply').textContent=radioAt===radioQueue.length-1?'结束对讲':'继续对讲';
}
function beginReturnRadio(index){
 radioQueue=returnDialogues[index]||null;radioAt=0;if(!radioQueue)return;
 $('contact').hidden=false;paintRadio();
}
function armAlarm(){
 try{const Audio=window.AudioContext||window.webkitAudioContext;if(Audio){alarmContext??=new Audio();alarmContext.resume().catch(()=>{})}}catch{}
}
function chirp(){
 if(alarmContext?.state!=='running')return;
 for(const delay of [0,.34]){
  const ctx=alarmContext,o=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+delay;
  o.frequency.value=670;gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.045,at+.02);gain.gain.exponentialRampToValueAtTime(.0001,at+.19);
  o.connect(gain).connect(ctx.destination);o.start(at);o.stop(at+.2)
 }
}
function resetTelemetry(){
 returns=0;radioQueue=null;radioAt=0;resetProximity();recoveryStart=repliedAt=null;$('contact').hidden=true;$('console').classList.remove('warning');
 $('radar').classList.remove('expanded');$('radar').setAttribute('aria-expanded','false');$('radar').setAttribute('aria-label','放大舱区地图')
}
memory.addEventListener('close',()=>{
 if(!playing||finished)return;
 peak=[120,136,150][Math.min(returns++,2)];recoveryStart=performance.now();repliedAt=null;chirp();$('console').classList.add('warning');beginReturnRadio(window.lastMemoryIndex);updateTelemetry()
});
$('reply').onclick=()=>{
 if(radioQueue){if(++radioAt<radioQueue.length){paintRadio();return}radioQueue=null;$('contact').hidden=true;return}
 repliedAt=performance.now();$('rx').textContent='防水对讲机　／　林溯';$('message').textContent='收到，我没事。继续调查。';$('reply').hidden=true;
};
$('radar').onclick=()=>{
 const big=$('radar').classList.toggle('expanded');
 $('radar').setAttribute('aria-expanded',String(big));
 $('radar').setAttribute('aria-label',big?'收起舱区地图':'放大舱区地图');
 drawNavigation();
 if(big&&tutorialStage===1)showTutorial(2);
};
function drawNavigation(){
 const c=$('navmap'),g=c.getContext('2d'),size=c.width,big=$('radar').classList.contains('expanded');
 // Fit the route and diver together even after swimming away from the wreck.
 const midX=cam.position.x,midZ=cam.position.z;
 const extent=big?Math.max(45,...trail.map(n=>Math.hypot(n[0]-midX,n[2]-midZ)*2.25)):44;
 const zoom=size/extent;
 const X=x=>size/2+(x-midX)*zoom,Y=z=>size/2+(z-midZ)*zoom;
 g.clearRect(0,0,size,size);g.fillStyle='#0c2427';g.fillRect(0,0,size,size);
 g.strokeStyle='#244144';g.lineWidth=1;g.beginPath();for(let j=0;j<size;j+=32){g.moveTo(j,0);g.lineTo(j,size);g.moveTo(0,j);g.lineTo(size,j)}g.stroke();
 g.fillStyle='#62756c';for(const b of boxes){if(b.min.y>cam.position.y+.4||b.max.y<cam.position.y-.4)continue;g.fillRect(X(b.min.x),Y(b.min.z),Math.max(2,(b.max.x-b.min.x)*zoom),Math.max(2,(b.max.z-b.min.z)*zoom))}
 if(mode!=='intense'){
  g.strokeStyle='#ccba83';g.lineWidth=3;g.setLineDash([7,6]);g.beginPath();g.moveTo(X(45),Y(1.85));for(const [x,,z] of trail)g.lineTo(X(x),Y(z));g.stroke();g.setLineDash([]);
  if(logged.size<cards.length){g.save();const gx=(trail[routeIndex][0]-midX)*zoom,gy=(trail[routeIndex][2]-midZ)*zoom;const factor=Math.min(1,size*.42/(Math.hypot(gx,gy)||1));g.translate(size/2+gx*factor,size/2+gy*factor);g.rotate(Math.PI/4);g.strokeStyle='#ffe29a';g.lineWidth=3;g.strokeRect(-8,-8,16,16);g.restore()}
 }
 g.save();g.translate(X(cam.position.x),Y(cam.position.z));g.rotate(-yaw);g.fillStyle='#9bdfd433';g.beginPath();g.moveTo(0,0);g.arc(0,0,30,-2.15,-.99);g.fill();g.fillStyle='#cbfff1';g.beginPath();g.moveTo(0,-12);g.lineTo(9,10);g.lineTo(0,6);g.lineTo(-9,10);g.closePath();g.fill();g.restore();
 if(big){g.fillStyle='#c7d7c8';g.font='14px sans-serif';g.fillText(mode==='intense'?'▲ 你的位置与朝向':'▲ 你的位置　◇ 当前航标',14,size-14)}
}
function updateTelemetry(){
 const now=performance.now();if(now-lastPaint<85)return;lastPaint=now;
 const age=recoveryStart===null?Infinity:(now-recoveryStart)/1000;
 const bpm=Math.round(age<6?peak:76+(peak-76)*Math.exp(-(age-6)/42)+Math.sin(now/1800));
 $('bpm').textContent=bpm;$('console').classList.toggle('warning',bpm>=104);
 if(!radioQueue&&age>=1.5&&Number.isFinite(age)&&repliedAt===null&&$('reply').hidden){
  $('rx').textContent='防水对讲机　／　老周';$('message').textContent='林溯，听得到吗？你还好吗？';$('reply').hidden=false;
 }
 if(repliedAt!==null&&now-repliedAt>3200)$('contact').hidden=true;
 const g=$('ecg').getContext('2d');g.clearRect(0,0,280,24);g.beginPath();g.lineWidth=2;g.strokeStyle=bpm>=104?'#ffae83':'#8bdbc3';
 for(let x=0;x<280;x++){const phase=(x/80+now/60000*bpm)%1;const y=14-12*Math.exp(-((phase-.45)**2)/.00065)+6*Math.exp(-((phase-.50)**2)/.0009)-3*Math.exp(-((phase-.7)**2)/.006);if(x)g.lineTo(x,y);else g.moveTo(x,y)}g.stroke();drawNavigation()
}

const hintSince=new Map(),hinted=new Set();
let lastHintTick=0,hintUntil=0;
const hintLines=['游过木台边缘，往下看。低处沙床上，那一圈浅色是碗沿。','从瓷碗向隔舱走两步。看脚下，那块横躺在泥上的断板。','看倒木背后的泥坡。两只罐子的肩和口沿露在外面。','抬灯，往头顶的高木架游。金叶子和砝码就在上面。','斜木板挡住了中层搁板。绕到侧面，找那只白色盒盖。','回到舱内矮柱旁，抬高灯头，复核船艏方向。'];
function resetProximity(){hintSince.clear();hinted.clear();lastHintTick=0;hintUntil=0;$('nearhint').hidden=true}
function updateProximity(){
 if(mode==='intense'||tutorialStage===0||tutorialStage===1){$('nearhint').hidden=true;return}
 const now=performance.now(),dt=Math.min(.5,(now-lastHintTick)/1000);lastHintTick=now;
 if(document.hidden)return;
 const radioBusy=recoveryStart!==null&&now-recoveryStart<8500;
 $('nearhint').hidden=now>=hintUntil||radioBusy;
 if(memory.open||sheet.open)return;
 const nearest=cards.map((c,i)=>({i,d:Math.hypot(cam.position.x-c.p[0],cam.position.y-c.p[1],cam.position.z-c.p[2])})).sort((a,b)=>a.d-b.d);
 for(const {i} of nearest){
  const point=cards[i].p,dist=Math.hypot(cam.position.x-point[0],cam.position.y-point[1],cam.position.z-point[2]);
  if(dist>5||logged.has(i)){hintSince.delete(i);continue}
  if(hinted.has(i))continue;
  const dwell=(hintSince.get(i)||0)+dt;hintSince.set(i,dwell);
  if(dwell<10||now<hintUntil||radioBusy)continue;
  hinted.add(i);hintUntil=now+7000;$('nearhint').hidden=false;
  $('nearhint').textContent='老周　·　'+hintLines[i];
 }
}
