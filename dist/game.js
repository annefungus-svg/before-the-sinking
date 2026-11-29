const $ = selector => document.querySelector(selector);
const stage = $('#stage'), world = $('#world'), object = $('#object');
const film = $('#film'), next = $('#next'), subtitle = $('#subtitle'), hint = $('#hint');
const sand = $('#sand'), paint = sand.getContext('2d', {willReadFrequently:true});
const sound = $('#sound'), hud = $('#hud');
const scenes = window.scenes;
let index = 0, beat = 0, hasStarted = false, hasKey = false, entered = Date.now();
let audio, volume, audible = false, mediaRun = 0, watchdog;

function setSound(enabled) {
  audible = enabled;
  if (enabled) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio && !audio) {
      audio = new Audio();
      const drone = audio.createOscillator();
      volume = audio.createGain();
      volume.gain.value = 0;
      drone.type = 'sine';
      drone.frequency.value = 48;
      drone.connect(volume).connect(audio.destination);
      drone.start();
    }
    audio?.resume().catch(() => {});
  }
  film.muted = !enabled;
  sound.textContent = enabled ? '静音' : '开启声音';
  sound.setAttribute('aria-pressed', String(enabled));
  mix();
}
function mix() {
  if (volume) volume.gain.setTargetAtTime(audible && hasStarted && scenes[index].look === 'water' && film.hidden ? .035 : 0, audio.currentTime, .12);
}
sound.onclick = () => setSound(!audible);

function button(label, action) {
  next.hidden = !label;
  next.textContent = label || '';
  next.onclick = action || null;
}
function advance() {
  if (index === scenes.length - 1) {
    index = 0;
    hasKey = false;
    hasStarted = false;
  } else {
    index++;
  }
  render();
}
function prop(kind, label, activate) {
  const element = document.createElement(activate ? 'button' : 'div');
  element.className = 'prop ' + kind;
  if (activate) {
    element.setAttribute('aria-label', label);
    element.onclick = activate;
  } else {
    element.setAttribute('aria-hidden','true');
  }
  object.append(element);
  return element;
}
function storyboard() {
  const scene = scenes[index];
  subtitle.textContent = scene.lines[beat];
  const more = beat < scene.lines.length - 1;
  button(more ? '继续' : scene.action || (index === scenes.length - 1 ? '重新体验' : '进入下一场'), () => {
    if (more) {
      beat++;
      storyboard();
    } else {
      if (index === 0) {
        hasStarted = true;
        setSound(true);
      }
      advance();
    }
  });
}

function stopFilm() {
  mediaRun++;
  clearTimeout(watchdog);
  film.onended = film.onerror = film.ontimeupdate = film.onwaiting = film.onplaying = null;
  film.pause();
  if (film.hasAttribute('src')) {
    film.removeAttribute('src');
    film.load();
  }
  film.hidden = true;
  mix();
}
function playFilm(scene) {
  const run = ++mediaRun;
  const fallback = () => {
    if (run !== mediaRun) return;
    stopFilm();
    hint.textContent = '视频无法播放 · 动态分镜';
    storyboard();
  };
  const armWatchdog = () => {
    clearTimeout(watchdog);
    watchdog = setTimeout(fallback, 5000);
  };
  film.hidden = false;
  film.muted = !audible;
  film.onended = advance;
  film.onerror = fallback;
  film.onwaiting = armWatchdog;
  film.onplaying = () => clearTimeout(watchdog);
  film.ontimeupdate = () => {
    const cue = [...scene.cues].reverse().find(entry => entry.at <= film.currentTime);
    subtitle.textContent = cue?.text || '';
  };
  film.src = scene.src;
  button('跳过视频', advance);
  mix();
  armWatchdog();
  film.play().catch(fallback);
}
function scrub() {
  sand.hidden = false;
  paint.globalCompositeOperation = 'source-over';
  paint.fillStyle = '#635548';
  paint.fillRect(0,0,400,200);
  for (let i=0;i<1050;i++) {
    paint.fillStyle = i%2 ? '#baa28355' : '#27221f66';
    paint.fillRect(Math.random()*400,Math.random()*200,3,2);
  }
  paint.globalCompositeOperation = 'destination-out';
  hint.textContent = '按住并擦拭泥沙';
  let active = null, previous;
  function reveal() {
    sand.hidden = true;
    object.replaceChildren();
    prop('bowl','触碰青瓷盘',advance);
    hint.textContent = '触碰青瓷盘';
    button('触碰青瓷盘',advance);
  }
  function erase(event) {
    const rect = sand.getBoundingClientRect();
    const x = (event.clientX-rect.left)*400/rect.width;
    const y = (event.clientY-rect.top)*200/rect.height;
    paint.lineWidth = 55;
    paint.lineCap = 'round';
    paint.beginPath();
    paint.moveTo(...(previous || [x-.1,y]));
    paint.lineTo(x,y);
    paint.stroke();
    previous = [x,y];
    const pixels = paint.getImageData(0,0,400,200).data;
    let clean = 0;
    for (let i=3;i<pixels.length;i+=32) if (pixels[i]<64) clean++;
    if (clean >= 4400) reveal();
  }
  sand.onpointerdown = event => {
    if (active !== null) return;
    active = event.pointerId;
    sand.setPointerCapture(active);
    erase(event);
  };
  sand.onpointermove = event => {
    if (event.pointerId === active && !sand.hidden) erase(event);
  };
  sand.onlostpointercapture = () => { active = null; previous = null; };
  button('辅助清理',reveal);
}
function moveBoard() {
  const board = prop('board','移开木板',reveal);
  let start, pointer;
  hint.textContent = '按住木板，向旁边拖动';
  function reveal() {
    board.remove();
    prop('coin','拾起铜钱',advance);
    hint.textContent = '点击铜钱';
    button('拾起铜钱',advance);
  }
  board.onpointerdown = event => {
    pointer = event.pointerId;
    start = event.clientX;
    board.setPointerCapture(pointer);
  };
  board.onpointermove = event => {
    if (event.pointerId !== pointer) return;
    const distance = event.clientX-start;
    board.style.translate = distance+'px';
    if (Math.abs(distance) >= stage.clientWidth*.12) reveal();
  };
  board.onpointerup = board.onpointercancel = () => {pointer = undefined; board.style.translate = '';};
  board.onclick = event => { if (event.detail === 0) reveal(); };
  button('辅助移开木板',reveal);
}
function findKey() {
  const door = prop('door','用钥匙打开木门',() => {
    if (!hasKey || door.classList.contains('open')) return;
    door.classList.add('open');
    hint.textContent = '木门开启';
    subtitle.textContent = '光束照进货舱。';
    button('进入货舱',advance);
  });
  door.disabled = true;
  const jar = prop('jar','查看瓦罐',() => {
    hasKey = true;
    jar.remove();
    door.disabled = false;
    subtitle.textContent = '瓦罐底部压着一把钥匙。';
    hint.textContent = '已拾取钥匙';
    button('用钥匙开门',() => door.click());
  });
  jar.style.left = '88%';
  jar.style.top = '30%';
  hint.textContent = '查看门边的瓦罐';
  button('查看瓦罐',() => jar.click());
}
function render() {
  stopFilm();
  entered = Date.now();
  beat = 0;
  const scene = scenes[index];
  stage.dataset.look = scene.look;
  stage.style.setProperty('--lift',index === 0 ? '-32px' : index === 8 ? '15px' : '0px');
  stage.style.setProperty('--move','0px');
  stage.style.setProperty('--beam','52%');
  object.replaceChildren();
  sand.hidden = true;
  hud.hidden = !hasStarted || scene.look !== 'water';
  $('#chapter').textContent = scene.id+'/11 · '+(scene.status === 'placeholder' ? '占位分镜' : '剧情演出');
  $('h1').textContent = index === 0 ? '沉没之前' : scene.title;
  subtitle.textContent = scene.lines[0];
  hint.textContent = index === 0 ? '横屏体验 · 动态分镜原型' : '';
  hint.hidden = false;
  if (scene.task === 'sand') {
    prop('bowl');
    scrub();
  } else if (scene.task === 'board') {
    moveBoard();
  } else if (scene.task === 'key') {
    findKey();
  } else {
    if (scene.prop) prop(scene.prop);
    if (scene.src) playFilm(scene);
    else storyboard();
  }
  hint.hidden = false;
  updateHud();
  mix();
}
function updateHud() {
  if (hud.hidden) return;
  const seconds = (Date.now()-entered)/1000;
  const depth = index === 8 ? Math.max(0,24.6-seconds*1.8) : Math.min(24.6,17+index*2+seconds*.6);
  const air = Math.max(80,190-index*8-Math.floor(seconds/8));
  const pulse = Math.round(78+index*3+Math.sin(seconds*2)*3);
  hud.textContent = depth.toFixed(1)+' m　'+air+' bar　♥ '+pulse+' bpm';
}

world.style.touchAction = 'none';
world.onpointerdown = event => world.setPointerCapture(event.pointerId);
world.onpointermove = event => {
  if (event.pointerType !== 'mouse' && !world.hasPointerCapture(event.pointerId)) return;
  const ratio = (event.clientX-stage.getBoundingClientRect().left)/stage.clientWidth;
  stage.style.setProperty('--move',((ratio-.5)*65)+'px');
  stage.style.setProperty('--beam',(25+ratio*50)+'%');
};
setInterval(updateHud,400);
render();
