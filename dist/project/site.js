'use strict';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mast = document.querySelector('.mast');
const main = document.querySelector('main');
const hero = main.querySelector('.hero');
const heroFrame = hero.querySelector('.hero-frame');
const chapters = [...main.querySelectorAll(':scope > .chapter')];
const end = main.querySelector('.site-end');
const scenes = [hero, ...chapters, end];
const animatedScenes = [heroFrame, ...chapters, end];
const headerLinks = [...mast.querySelectorAll('nav a')];
const destinations = headerLinks.map(link => document.querySelector(link.hash));
let frame = 0;
let bounds = [];
let needsMeasure = true;

const clamp = value => Math.min(1, Math.max(0, value));

function paintScroll() {
 frame = 0;
 if (needsMeasure) {
  bounds = scenes.map(scene => ({top:scene.offsetTop,height:scene.offsetHeight}));
  needsMeasure = false;
 }
 const pageTop = main.getBoundingClientRect().top + scrollY;
 const current = destinations.findLast(section => section === main || (bounds[scenes.indexOf(section)] && pageTop + bounds[scenes.indexOf(section)].top <= scrollY + innerHeight * .48));
 for (const link of headerLinks) {
  if (link.hash === '#' + current?.id) link.setAttribute('aria-current', 'location');
  else link.removeAttribute('aria-current');
 }
 if (reduceMotion.matches) return;
 const exitTop = mast.offsetHeight * .52;
 const exitRange = Math.max(innerHeight * .48,1);
 const enterRange = Math.max(innerHeight * .45,1);
 for (const [index, scene] of animatedScenes.entries()) {
  const box = bounds[index];
  const top = pageTop + box.top - scrollY;
  const bottom = top + box.height;
  const entering = scene === heroFrame ? 1 : clamp((innerHeight - top) / enterRange);
  const leaving = clamp((bottom - exitTop) / exitRange);
  const progress = Math.min(entering, leaving);
  scene.style.transformOrigin = entering < leaving ? '50% 0%' : '';
  const next = (progress * progress * (3 - 2 * progress)).toFixed(3);
  if (scene.style.getPropertyValue('--scene-scale') !== next) {
   scene.style.setProperty('--scene-scale', next);
   scene.style.setProperty('--scene-opacity', (progress ** .75).toFixed(3));
  }
 }
}
function scheduleScroll() {
 if (!frame) frame = requestAnimationFrame(paintScroll);
}
function scheduleLayout() {
 needsMeasure = true;
 scheduleScroll();
}
document.documentElement.classList.add('scroll-staged');
const observer = new ResizeObserver(scheduleLayout);
observer.observe(main);
observer.observe(mast);
for (const chapter of chapters) observer.observe(chapter);
addEventListener('scroll', scheduleScroll, {passive:true});
addEventListener('resize', scheduleLayout);
reduceMotion.addEventListener('change', scheduleScroll);
scheduleLayout();

const yuan = new Intl.NumberFormat('zh-CN', {style:'currency',currency:'CNY',maximumFractionDigits:0});
const term = key => document.getElementById(key);
const budgetFields = ['cash','units','events','event-net','sponsor'];
function calculateBudget(fixed, quantity, events, eventNet, support) {
 const recovered = quantity*23 + events*eventNet + support;
 return {recovered, balance: recovered-fixed, coverage: recovered/fixed*100, totalUnits:Math.max(0,Math.ceil((fixed-events*eventNet-support)/23)), remainingUnits:Math.max(0,Math.ceil((fixed-recovered)/23))};
}
function updateBudget() {
 const values=budgetFields.map(k=>term(k).valueAsNumber);
 const [fixed,quantity,events,eventNet,support]=values;
 const r=calculateBudget(...values);
 budgetFields.forEach((k,i)=>term(k+'-out').value=([0,3,4].includes(i)?yuan.format(values[i]):String(values[i])+(i===1?' 件':' 场')));
 term('cash-total').textContent=yuan.format(fixed);
 term('recovered').textContent=yuan.format(r.recovered);
 term('balance').textContent=yuan.format(r.balance);
 term('balance').classList.toggle('deficit',r.balance<0);
 term('coverage').textContent=r.coverage.toFixed(1)+'%';
 term('coverage-meter').value=Math.min(100,r.coverage);
 term('breakeven').textContent=r.totalUnits+' 件';
 term('remaining-units').textContent=r.remainingUnits+' 件';
}
budgetFields.forEach(k=>term(k).addEventListener('input',updateBudget));
term('reset-sim').addEventListener('click',()=>{[4620,0,0,500,0].forEach((v,i)=>term(budgetFields[i]).value=v);updateBudget();});
updateBudget();

const shipToggle = document.getElementById('ship-toggle');
const shipCanvas = document.getElementById('ship3d');
const shipScene = shipCanvas.parentElement;
let model;
function renderShipModel(canvas) {
 const T = window.THREE;
 const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
 renderer.toneMapping = T.ACESFilmicToneMapping;
 renderer.toneMappingExposure = 1.22;
 const scene = new T.Scene();
 const camera = new T.PerspectiveCamera(36, 1, .1, 650);
 scene.add(new T.HemisphereLight('#fff7de', '#9d7952', 2.5));
 const key = new T.DirectionalLight('#c2ecf8', 2.15);
 key.position.set(-42, 83, 50);
 scene.add(key);
 const rim = new T.DirectionalLight('#ffe6af', 1.6);
 rim.position.set(50, 33, -70);
 scene.add(rim);
 const {root} = buildShip(T, null, null);
 const bounds = new T.Box3().setFromObject(root);
 const center = bounds.getCenter(new T.Vector3());
 const radius = bounds.getBoundingSphere(new T.Sphere()).radius;
 root.position.sub(center);
 scene.add(root);
 let azimuth = 1.06;
 let elevation = .43;
 let drag;
 let lastWidth = 0;
 let lastHeight = 0;
 function draw() {
  if (!shipScene.classList.contains('is-3d')) return;
  const {clientWidth:width, clientHeight:height} = canvas;
  if (!width || !height) return;
  if (width!==lastWidth||height!==lastHeight) {
   lastWidth=width;
   lastHeight=height;
   renderer.setSize(width,height,false);
   camera.aspect=width/height;
   camera.updateProjectionMatrix();
  }
  const time=reduceMotion.matches?0:performance.now()*.00066;
  key.position.set(-42+Math.sin(time)*35,83,50+Math.cos(time)*14);
  key.intensity=2.05+Math.sin(time*1.4)*.22;
  const distance = radius * (camera.aspect < 1.2 ? 3.75 : 3.1);
  camera.position.set(distance*Math.sin(azimuth)*Math.cos(elevation),distance*Math.sin(elevation),distance*Math.cos(azimuth)*Math.cos(elevation));
  camera.lookAt(0,0,0);
  renderer.render(scene,camera);
 }
 canvas.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  drag = {x:event.clientX,y:event.clientY};
 });
 canvas.addEventListener('pointermove',event => {
  if (!drag) return;
  azimuth -= (event.clientX - drag.x)*.012;
  elevation = Math.max(.06, Math.min(1.36, elevation + (event.clientY - drag.y)*.009));
  drag = {x:event.clientX,y:event.clientY};
  draw();
 });
 canvas.addEventListener('lostpointercapture', () => {drag = null});
 canvas.addEventListener('keydown', event => {
  if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  azimuth += event.key === 'ArrowLeft' ? .18 : -.18;
  draw();
 });
 new ResizeObserver(draw).observe(canvas);
 return {draw};
}
let lightTimer=0;
let modelVisible=false;
function syncModelLight() {
 if (lightTimer) clearInterval(lightTimer);
 lightTimer=0;
 if (model&&modelVisible&&!document.hidden&&!reduceMotion.matches&&shipScene.classList.contains('is-3d')) {
  lightTimer=setInterval(()=>model.draw(),70);
 }
}
const modelVisibility=new IntersectionObserver(([entry])=>{
 modelVisible=entry.isIntersecting;
 syncModelLight();
});
modelVisibility.observe(hero);
document.addEventListener('visibilitychange',syncModelLight);
reduceMotion.addEventListener('change',()=>{
 syncModelLight();
 model?.draw();
});
if (window.THREE && typeof buildShip === 'function') {
 shipToggle.hidden = false;
 shipToggle.addEventListener('click', () => {
  const active = shipToggle.getAttribute('aria-pressed') !== 'true';
  if (active && !model) {
   try {model = renderShipModel(shipCanvas)}
   catch {shipToggle.textContent = '当前设备无法显示 3D';shipToggle.disabled = true;return}
  }
  shipToggle.setAttribute('aria-pressed', String(active));
  shipToggle.textContent = active ? '查看复原图' : '查看 3D 沉船';
  shipCanvas.hidden = !active;
  shipCanvas.tabIndex = active ? 0 : -1;
  shipScene.classList.toggle('is-3d', active);
  if (active) model.draw();
  syncModelLight();
 });
}

if (window.parent!==window) {
 const parentOrigin=location.protocol==='file:'?'*':location.origin;
 for(const link of document.querySelectorAll('.launch')){
  link.addEventListener('click',event=>{
   event.preventDefault();
   window.parent.postMessage('bts:play',parentOrigin);
  });
 }
 addEventListener('keydown',event=>{
  if(event.key==='Escape')window.parent.postMessage('bts:close',parentOrigin);
 });
}
