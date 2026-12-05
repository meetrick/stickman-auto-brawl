import { createBout, normalizeBoutLayout } from './bout-setup.js?v=20261205-discipline-weight';
import { STEP } from './app.js?v=20261205-discipline-weight';
import { Renderer } from './renderer.js?v=20261205-discipline-weight';
import { loadPreferences } from './settings.js?v=20261205-discipline-weight';
import { MotionDirector, fighterScale } from './motion-director.js?v=20261205-discipline-weight';
import { STUDY_PAIRS, normalizeStudyPair, sampleDisciplineStudy, disciplinePhase } from './discipline-studies.js?v=20261205-discipline-weight';

const $ = s => document.querySelector(s), canvas = $('canvas'), renderer = new Renderer(canvas), ctx = renderer.ctx;
let storage; try { storage = localStorage; } catch { /* Embedded browser. */ }
let locale = loadPreferences(storage).language;
const words = {
  title: ['Every step. Every strike.', '발걸음부터, 타격까지.'],
  description: ['Two fighters, up close. Watch the movement without effects.', '두 캐릭터를 가까이에서, 효과 없이 살펴보세요.'],
  study: ['Movement study', '동작 연구'], live: ['Live bout', '실제 대련'],
  studyNote: ['Choreographed movement study. No scoring or damage.', '연출된 동작 연구입니다. 점수와 피해 판정은 없습니다.'],
  liveNote: ['Real combat simulation. Hits, defense and results follow the game rules.', '실제 전투입니다. 타격·방어·결과는 게임 규칙을 따릅니다.'],
  run: ['Run in', '달려서 진입'], ready: ['Brake & ready', '멈추고 대련 자세'], exchange: ['Grounded exchange', '지상 공방'],
  reset: ['Reset & guard', '물러서서 가드'], jab: ['Jab & slip', '잽과 회피'], kick: ['Side kick', '옆차기'], hook: ['Hook & guard', '훅과 방어'], reaction: ['Hit reaction', '피격 반응'],
  counter: ['Slip & counter', '회피 후 반격'], combo: ['Jab · cross · uppercut', '잽 · 스트레이트 · 어퍼컷'],
  boxingChain: ['Cross & recoil', '스트레이트와 피격'], boxingHook: ['Bent-arm hook', '팔을 굽혀 치는 훅'], boxingCounter: ['Slip into cross', '회피 후 스트레이트'],
  chamber: ['Chamber & drive', '무릎 접고 밀어차기'], highKick: ['High roundhouse', '높은 돌려차기'], hookKick: ['Turning hook kick', '회전 뒤후려차기'], kickCounter: ['Slip into side kick', '피하고 옆차기'],
  layout: ['Live starting positions', '실제 대련 시작 위치'], level: ['Side by side', '나란히'], diagonal: ['Diagonal', '대각선'],
  pair: ['Style matchup', '무술 조합'], Ninja: ['NINJA', '닌자'], Judo: ['JUDO', '유도'], Kickboxing: ['KICKBOXING', '킥복싱'], Boxing: ['BOXING', '복싱'], Taekwondo: ['TAEKWONDO', '태권도'],
  palm: ['Low palm', '낮은 손바닥 공격'], sweep: ['Rotating sweep', '회전 쓸어차기'], slip: ['Low slip', '낮게 회피'], rush: ['Driving rush', '낮은 돌파'],
  grip: ['Two-hand grip', '양손 잡기'], load: ['Hip loading', '골반에 싣기'], throw: ['Hip throw', '허리 던지기'], hipTurn: ['Turning throw', '돌아 던지기'],
  kickChain: ['Punches into body kick', '연타 후 몸통 차기'], bodyGuard: ['Guard & counter', '막고 반격'], heel: ['Turning heel', '회전 뒤꿈치 차기'], heelFinish: ['Heel finish', '회전 킥 마무리'],
  pause: ['Pause', '일시정지'], resume: ['Play', '재생'], restart: ['Restart', '처음부터'], effects: ['Effects', '효과'],
  boxing: ['BOXING', '복싱'], taekwondo: ['TAEKWONDO', '태권도'], bout: ['Live bout', '실제 대련'], ended: ['Round over', '대련 종료'],
};
const tr = key => words[key][locale === 'ko' ? 1 : 0];
const params = new URLSearchParams(location.search);
let pair = normalizeStudyPair(params.get('pair')), layout = normalizeBoutLayout(params.get('layout'));
const makeWorld = () => createBout(STUDY_PAIRS[pair].styles, layout);
let actors = makeWorld().fighters;
const director = new MotionDirector();
let world = makeWorld(), mode = params.get('mode') === 'live' ? 'live' : 'study', time = 0, last = 0, accumulator = 0, speed = 1;
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
function translate() {
  document.documentElement.lang = locale;
  for (const id of ['title', 'description', 'study', 'live', 'restart']) $(('#' + id)).textContent = tr(id);
  $('#language').textContent = locale === 'en' ? '한국어' : 'English';
  $('#pause').textContent = tr(paused ? 'resume' : 'pause');
  $('#effects-label').textContent = tr('effects'); $('#boxer-label').textContent = tr(STUDY_PAIRS[pair].styles[0]); $('#kicker-label').textContent = tr(STUDY_PAIRS[pair].styles[1]);
  $('#pair-label').textContent = tr('pair'); $('#layout-label').textContent = tr('layout');
  for (const option of $('#bout-layout').options) option.textContent = tr(option.value);
  for (const option of $('#study-pair').options) option.textContent = STUDY_PAIRS[option.value].styles.map(tr).join(' / ');
  $('#mode-note').textContent = tr(mode === 'study' ? 'studyNote' : 'liveNote');
  $('#speed').textContent = `${speed}×`;
  for (const key of Object.keys(STUDY_PAIRS[pair].marks)) $(`#mark-${key}`).textContent = tr(key);
}
function draw() {
  const rect = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(rect.width * dpr)) canvas.width = Math.round(rect.width * dpr);
  if (canvas.height !== Math.round(rect.height * dpr)) canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#eeeadd'; ctx.fillRect(0, 0, rect.width, rect.height);
  const floor = rect.height * .79;
  ctx.strokeStyle = '#c4c9b5'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, floor + 2); ctx.lineTo(rect.width, floor + 2); ctx.stroke();
  const fighters = mode === 'study' ? sampleDisciplineStudy(actors, pair, time) : world.fighters;
  director.observe(mode === 'study' ? { fighters, events: [], time } : world);
  const extent = mode === 'study' ? time < 2 ? 440 - 140 * time / 2 : 300 : Math.max(300, Math.abs(fighters[0].x - fighters[1].x) + 150);
  const centerY = (fighters[0].y + fighters[1].y) / 2;
  const scale = Math.min(2.2, rect.width / extent, rect.height / (220 + Math.abs(fighters[0].y - fighters[1].y)));
  const center = mode === 'study' ? 0 : (fighters[0].x + fighters[1].x) / 2;
  const ordered = [...fighters.entries()].sort((a, b) => Number(Boolean(b[1].settled)) - Number(Boolean(a[1].settled)) || a[1].y - b[1].y);
  for (const [index, f] of ordered) {
    const p = director.poseFor(f, mode === 'study' ? time : world.time, mode === 'study' ? actors[index] : f);
    const x = rect.width / 2 + (f.x - center) * scale;
    ctx.save(); ctx.translate(x, floor + (f.y - centerY - f.z) * scale); ctx.scale(scale * fighterScale(f) * f.facing, scale * fighterScale(f));
    if (!f.alive && f.z === 0 && !p.corpse) ctx.translate(0, 37);
    ctx.translate(...p.hip); ctx.rotate(p.rotation); ctx.translate(-p.hip[0], -p.hip[1]);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; renderer.skeleton(p, f, '#292b27'); ctx.restore();
  }
  if (mode === 'live' && $('#effects').checked) {
    ctx.save(); ctx.translate(rect.width / 2 - center * scale, floor - centerY * scale); ctx.scale(scale, scale);
    for (const effect of world.effects) renderer.effect(effect); ctx.restore();
  }
  $('#phase').textContent = tr(mode === 'live' ? world.finished ? 'ended' : 'bout' : disciplinePhase(pair, time));
  $('#clock').textContent = `${(mode === 'live' ? world.time : time).toFixed(2)}s`;
  $('#timeline').value = time;
}
function setMode(next) {
  mode = next; time = accumulator = last = 0; world = makeWorld(); director.reset();
  $('#study').setAttribute('aria-pressed', String(mode === 'study')); $('#live').setAttribute('aria-pressed', String(mode === 'live'));
  $('#timeline').disabled = mode === 'live'; $('#bout-layout').disabled = mode !== 'live'; translate(); draw();
}
$('#study').onclick = () => setMode('study'); $('#live').onclick = () => setMode('live');
$('#pause').onclick = () => { paused = !paused; last = 0; translate(); draw(); };
$('#restart').onclick = () => setMode(mode);
$('#speed').onclick = () => { speed = speed === .5 ? 1 : .5; $('#speed').textContent = `${speed}×`; };
$('#language').onclick = () => { locale = locale === 'en' ? 'ko' : 'en'; translate(); draw(); };
$('#effects').onchange = draw;
function seek(value) { time = value; paused = true; director.reset(); translate(); draw(); }
function renderBookmarks() {
  const container = $('.bookmarks'); container.replaceChildren();
  for (const [key, value] of Object.entries(STUDY_PAIRS[pair].marks)) {
    const button = document.createElement('button'); button.id = `mark-${key}`; button.textContent = tr(key);
    button.onclick = () => { if (mode !== 'study') setMode('study'); seek(value); }; container.append(button);
  }
  $('#timeline').max = STUDY_PAIRS[pair].duration;
}
for (const key of Object.keys(STUDY_PAIRS)) {
  const option = document.createElement('option'); option.value = key; $('#study-pair').append(option);
}
$('#study-pair').value = pair; $('#bout-layout').value = layout;
$('#bout-layout').onchange = event => { layout = normalizeBoutLayout(event.target.value); setMode('live'); };
$('#study-pair').onchange = event => {
  pair = normalizeStudyPair(event.target.value); actors = makeWorld().fighters; renderBookmarks(); setMode(mode);
};
$('#timeline').oninput = () => seek(Number($('#timeline').value));
renderBookmarks();
document.addEventListener('visibilitychange', () => { last = 0; });
new ResizeObserver(draw).observe(canvas);
setMode(mode);
function frame(now) {
  const elapsed = last ? Math.min(.05, (now - last) / 1000) * speed : 0; last = now;
  if (!paused && !document.hidden) {
    if (mode === 'study') time = (time + elapsed) % STUDY_PAIRS[pair].duration;
    else { accumulator += elapsed; while (accumulator >= STEP) { world.update(); accumulator -= STEP; } }
    draw();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
