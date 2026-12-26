import {createGame,move,tick,resolve,advanceDay} from './engine.js';
import {logo,cover,portrait,officeRenderer} from './art.js';

const $=s=>document.querySelector(s);
const origins={upstream:'결재',team:'팀',infrastructure:'지원'};
const citizen=e=>/시범 창구|무한 대기|상담 종료|민원|읽어 주지|다른 사람의 답변|안내문 쉬운 말/.test(e.title);
const senderOf=e=>citizen(e)?'민원':origins[e.source];
const pressure=()=>state.meters.upstreamPressure>=65;
const scarce=()=>state.meters.infrastructure<=35;
function conditions(){
  const notices=[];
  if(pressure())notices.push('새 마감 3초 단축');
  if(scarce())notices.push('검토 +1초 · 분담 예산 +2');
  return notices.join(' / ');
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const channel=$('#wire');
const radio=[
  ['lead','팀장','왜 AI를 붙였는데 일이 더 늘었죠?',0],
  ['boss','본부장','예산은 그대로, AI 성과는 두 배로!',5],
  ['staff','1년 차 방울','봇 셋을 만들고 회신을 깜빡했어요.',4],
  ['tech','전산지원','테스트망 계정은 신청하셨나요?',6],
  ['lead','팀장','AI가 줄인 5분, 검수로 30분 추가.',0],
  ['staff','팀원','근거를 물었더니 사과문이 왔어요.',2],
  ['boss','본부장','결재는 다음 주, 실적은 오늘까지!',5],
  ['tech','전산지원','반출 승인 전에 원문부터 빼 주세요.',6],
  ['staff','팀원','시연은 되는데 저장이 안 돼요!',3],
  ['lead','팀장','자동 분류 오류를 수동으로 분류 중.',0],
  ['staff','팀원','야근 신청도 자동화해 볼까요?',4],
  ['boss','본부장','실제 줄어든 시간은 몇 분인가요?',5]
];
const openingLines=[
  '현장에서 뭘 줄이고 싶은지부터 묻자.',
  '신청한 권한과 받은 권한이 다르다!',
  '망은 나뉘었는데 일정은 한 줄이다.',
  '작게 실험하고, 실패 비용도 기록하자.',
  '개인정보가 예시 파일에 왜 있죠?',
  '답이 매끈할수록 원문부터 대조!',
  '시범 운영 첫날, 전화기가 뜨겁다.',
  '휴가자는 셋인데 점검표는 네 장.',
  '교육은 끝, 질문은 이제 시작이다.',
  '실적표에 검수 시간도 넣으셨나요?',
  '감사 자료를 찾는 데 하루가 갔다.',
  '마지막 결재까지, 효과는 근거로!'
];
let lastLine='',lastRadio=0;
function updateWire(){
  const preview=view==='start';
  const secondsIn=preview?(animationTime-lastRadio)/1000:state.elapsed/1000;
  const index=(Math.floor(secondsIn/(preview?4.5:8))+(state.day-1)*3)%radio.length;
  let [role,sender,quote,face]=radio[index];
  if(!preview){
    if(secondsIn<4){
      role='lead';sender=state.month+'월';quote=openingLines[state.month-1];face=0;
      if(state.month===1&&prompt.offsetHeight===0)quote='번호를 눌러 이동하고 현장에서 대응!';
    }
    const urgentOne=state.incidents.reduce((a,b)=>!a||a.remainingMs>b.remainingMs?b:a,null);
    const status=state.meters;
    if(urgentOne&&Math.min(shiftMs-state.elapsed,urgentOne.remainingMs)<5500){
      role='boss';sender='결재권자';face=5;
      quote=numbers.get(urgentOne.id)+'번 마감 임박! 지금 보고해 주세요.';
    }else if(state.ax.discipline>=2&&index%3===1){
      role='lead';sender='감사';face=0;quote='점검 지적 후 '+state.disciplineLabel+'. 조치 내역을 남겨요.';
    }else if(state.ax.overtime>=60&&index%3===2){
      role='staff';sender='팀원';face=1;quote='AI 퇴근시키고 우리도 퇴근해요…';
    }else if(scarce()&&index%3===1){
      role='tech';sender='지원 창구';face=6;quote='장비 부족! 검토 +1초, 분담 예산 +2';
    }else if(pressure()&&index%3===0){
      role='boss';sender='결재권자';face=5;quote='보고 당깁니다. 새 업무 마감 3초 단축!';
    }else if(index%3===1&&status.budget<24){
      role='tech';sender='전산지원';face=6;quote='남은 예산 '+status.budget+'. 추가 지원은 어렵습니다.';
    }else if(index%3===2&&status.stress>=75){
      role='lead';sender='팀장';face=0;quote='잠깐, 숨부터. 분담할 예산이 있나?';
    }
  }
  const line=sender+quote;
  if(lastLine===line)return;
  lastLine=line;channel.dataset.role=role;
  channel.querySelector('b').textContent=sender;
  channel.querySelector('span').textContent=quote;
  portrait(channel.querySelector('canvas'),face,role==='staff'||role==='lead');
  if(!reduced.matches)channel.querySelector('span').animate([{transform:'translateY(3px)',opacity:.4},{transform:'none',opacity:1}],{duration:180,easing:'steps(4)'});
}
function sourceOf(e){
  if(e.source==='upstream')return ['결재권자',5];
  if(e.source==='infrastructure')return ['지원 창구',6];
  const idx=state.staff.findIndex(p=>e.detail.startsWith(p.name));
  return idx<0?['팀장',0]:[(state.staff[idx].id==='bell'?'1년 차 ':'')+state.staff[idx].name,idx+1];
}

const game=$('#game'),panel=$('#panel'),office=$('#office'),prompt=$('#prompt'),action=$('#action');
const side=document.createElement('div');
side.className='side';
side.append(...document.querySelectorAll('aside>section'));
$('aside').append(side);
const start=document.createElement('section');
start.id='start';
start.className='side';
start.innerHTML=`
  <div class="splash"><canvas id="cover" width="160" height="110" aria-hidden="true"></canvas></div>
  <div class="intro">
    <h2>AI로 진짜 일을 줄여라!</h2>
    <p>팀장으로서 12개월간 AI 도입 효과를 검증하고 팀을 지켜 <b>연말 고과 A 이상</b>에 도전하세요.</p>
  </div>
  <div class="missionSteps"><span>수요 조사</span><i>›</i><span>검증</span><i>›</i><span>시범 운영</span><i>›</i><span>평가</span></div>
  <div class="settings"><div class="label">난이도 <span id="modeHint"></span></div><div class="levels" role="group" aria-label="난이도"></div></div>
  <div class="seed"><label for="seed" title="같은 난이도와 번호로 같은 캠페인을 다시 플레이합니다">사건 시드</label><input id="seed" inputmode="numeric" pattern="[0-9]*" maxlength="10" value="1"><button id="random">무작위</button></div>
  <div class="startButtons"><button id="resume" hidden></button><button class="primary" id="begin">▶　1월 업무 시작</button></div>
  <p class="disclaimer">가상 기관과 인물로 구성한 게임입니다.<br>실제 보안 절차나 인사평가 기준과 무관합니다.</p>`;
$('aside').append(start);
const modes={normal:'보통',hard:'어려움',nightmare:'악몽'};
const meters={stress:['스트레스','#ff8b79'],trust:['신뢰','#68e7b4'],budget:['예산','#ffcf60'],backlog:['밀린 일','#b99aff'],upstreamPressure:['결재 압박','#ffae75'],infrastructure:['인프라 여력','#75ceff']};
const thresholds={upstreamPressure:'65 이상이면 새 업무의 마감이 3초 짧아집니다.',infrastructure:'35 이하면 검토에 1초, 분담에 예산 2가 더 듭니다.'};
const reviewFields={
  performance:['업무 실적','#ffcf60'],integrity:['안전·윤리','#79dcff'],
  teamGrowth:['팀 성장','#8de6b7'],serviceQuality:['민원 서비스','#b9a8ff'],wellbeing:['지속가능성','#ff9e80']
};
const axFields={
  adoption:['도입률','#9ab9ff'],quality:['검증 품질','#62e6c4'],automationDebt:['자동화 부채','#ffae75']
};
const fieldSets={team:meters,ax:axFields,review:reviewFields};
const pins=document.createElement('section');
pins.className='pins';
pins.innerHTML='<span>검증 성과 <b id="wins"></b></span><span>보안 위험 <b id="risk"></b></span><span>야근 부담 <b id="overtime"></b></span>';
$('#status').prepend(pins);
const compliance=document.createElement('button');
compliance.className='compliance';compliance.id='discipline';
compliance.onclick=()=>reviewPanel();
const watchList=document.createElement('div');
watchList.id='watchList';
$('#dispatch').before(watchList);
const ratingGuide=document.createElement('button');
ratingGuide.className='compliance';
ratingGuide.textContent='근거 보기 ›';ratingGuide.onclick=()=>reviewPanel();
for(const [tab,fields] of Object.entries(fieldSets))for(const [key,[label,c]] of Object.entries(fields)){
  const m=document.createElement('div');
  m.style.setProperty('--tone',c);m.id=key;
  if(thresholds[key])m.title=thresholds[key];
  m.innerHTML=`<div class="m-label">${label}<b></b></div><div class="track"><span class="fill"></span></div>`;
  $('#'+tab).append(m);
}
$('#ax').append(compliance);$('#review').append(ratingGuide);
function selectTab(name){
  for(const btn of document.querySelectorAll('[data-tab]')){
    const show=btn.dataset.tab===name;
    btn.setAttribute('aria-pressed',String(show));$('#'+btn.dataset.tab).hidden=!show;
  }
}
for(const btn of document.querySelectorAll('[data-tab]')){
  btn.onclick=()=>{selectTab(btn.dataset.tab);office.focus({preventScroll:true})};
}
function dangerFor(key,value){
  if(key==='upstreamPressure')return pressure();
  if(key==='infrastructure')return scarce();
  if(['stress','backlog'].includes(key))return value>=80;
  if(['trust','budget'].includes(key))return value<=20;
  return key==='automationDebt'&&value>=60;
}
let pinnedState='';
function refreshStatus(){
  const ax=state.ax,review=state.annualReview;
  const key=JSON.stringify([ax,state.meters,review.score,review.grade,state.month,state.stats.resolved,state.stats.failed]);
  if(pinnedState===key)return;
  pinnedState=key;
  for(const [selector,text,risky] of [['#wins',ax.verifiedWins+'건',false],['#risk',ax.securityRisk,ax.securityRisk>=50],['#overtime',ax.overtime,ax.overtime>=60]]){
    putText($(selector),text);$(selector).parentNode.classList.toggle('alert',risky);
  }
  putText(compliance,ax.discipline?state.disciplineLabel+' ›':'징계 위험 없음 ›');
  compliance.classList.toggle('alert',ax.discipline>0);
  for(const [name,fields] of Object.entries(fieldSets)){
    const values=name==='team'?state.meters:name==='ax'?ax:review;
    for(const k of Object.keys(fields)){
      const value=values[k],el=$('#'+k);
      if(el.dataset.value===String(value))continue;
      el.dataset.value=value;putText(el.querySelector('b'),value+(k==='adoption'?'%':''));
      el.querySelector('.fill').style.width=value+'%';
      el.classList.toggle('atRisk',dangerFor(k,value));
    }
  }
  const warnings=Object.keys(meters).filter(k=>dangerFor(k,state.meters[k]));
  $('[data-tab=team]').classList.toggle('alert',warnings.length>0);
  $('[data-tab=ax]').classList.toggle('alert',ax.discipline>0);
  const line=warnings.map(k=>meters[k][0]+' '+state.meters[k]);
  if(ax.discipline)line.unshift(state.disciplineLabel);
  watchList.hidden=!line.length;putText(watchList,line.slice(0,3).join(' · '));
}
const monthRail=$('#timeline');
const seasons=['겨울','겨울','봄','봄','봄','여름','여름','여름','가을','가을','가을','겨울'];
const stageNames=['현장 수요와 권한','개념검증과 품질','시범 운영과 교육','감사와 연말 평가'];
function yearHeader(){
  const m=state.month;
  const previous=state.monthHistory;
  const theme=['winter','winter','spring','spring','spring','summer','summer','summer','fall','fall','fall','winter'][m-1];
  game.dataset.season=theme;
  monthRail.replaceChildren();
  for(let q=0;q<4;q++){
    const quarter=document.createElement('span');
    quarter.className='quarter'+(q===state.season-1?' current':'');
    quarter.innerHTML='<strong>'+(q+1)+'분기</strong>';
    for(let i=q*3+1;i<=q*3+3;i++){
      const id=document.createElement('span');
      id.className=i===m?'month now':i<m?'month done':'month';
      id.textContent=i;
      if(previous[i-1])id.title=i+'월 · '+previous[i-1].annualReview.grade+' / '+previous[i-1].annualReview.score+'점';
      quarter.append(id);
    }
    monthRail.append(quarter);
  }
  putText($('#shift'),m+'월');putText($('#theme'),m===8?'가상 보안점검단':state.monthTitle);
  putText($('#level'),seasons[m-1]+' · '+modes[state.difficulty]);
  $('#agenda').title=state.season+'분기 · '+state.stage+' · 달력 보기 (C)';
}
$('#timeline').onclick=()=>agendaPanel();
$('#agenda').onclick=()=>agendaPanel();
$('#grade').onclick=()=>reviewPanel();
logo($('#logo'));
const scene=officeRenderer(office);
let shiftMs=40000;
const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right'};
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const seconds=ms=>Math.max(0,Math.ceil(ms/1000));
const clock=ms=>[Math.floor(seconds(ms)/60),seconds(ms)%60].map(n=>String(n).padStart(2,'0')).join(':');
const STEP=119;
let state, mode='hard', view='start', menu='', route=[], selected=null;
let held=[],buffered='',nextStep=0,animationTime=0,prevTime=0,toastUntil=0,pausedFrom='',choiceTarget=null;
const tickets=new Map(), numbers=new Map(), limits=new Map();
// Only this tab can resume a shift. No personal input or network storage.
const saveKey='public-ax:annual:DD9B2A16193D';
let pendingRun=null;
try{
  const run=JSON.parse(sessionStorage.getItem(saveKey));
  if(run?.phase==='playing'&&run?.ax&&run?.annualReview&&run.monthDurationMs===40000&&
    run?.month>=1&&run.month<=12&&run?.map?.width===24&&run?.player&&
    Array.isArray(run.incidents)&&Array.isArray(run.monthHistory)&&Array.isArray(run.queue)&&
    typeof run.seed==='number'&&Object.hasOwn(modes,run.difficulty)){
    pendingRun=run;
    $('#resume').hidden=false;
    $('#resume').textContent=run.month+'월 이어하기';
  }
}catch{}
function checkpoint(){
  if(!state||view!=='playing')return;
  try{
    if(state.phase==='playing')sessionStorage.setItem(saveKey,JSON.stringify(state));
    else if(state.phase==='dayEnd')sessionStorage.setItem(saveKey,JSON.stringify(advanceDay(state)));
    else sessionStorage.removeItem(saveKey);
  }catch{}
}
$('#resume').onclick=()=>{
  if(!pendingRun)return;
  mode=pendingRun.difficulty;
  setGame(pendingRun,false);
};
window.addEventListener('pagehide',checkpoint);
let displayedLog, promptKey='';
const active=()=>view==='playing'&&!panel.open&&state.phase==='playing';
const lookup=id=>state.incidents.find(e=>e.id===id);
const local=()=>state.incidents.filter(e=>dist(e,state.player)<=1)
  .sort((a,b)=>Number(b.id===selected)-Number(a.id===selected)||a.remainingMs-b.remainingMs)[0];

function clearMovement(cancelPath=true){
  held=[];buffered='';
  document.querySelectorAll('.pressed').forEach(x=>x.classList.remove('pressed'));
  if(cancelPath){route=[];selected=null}
}
function dismiss(){
  if(panel.open)panel.close();delete panel.dataset.result;
  menu='';prevTime=performance.now();
  if(view==='playing')office.focus({preventScroll:true});
}
function message(text,bad=false,timeout=2400){
  const el=$('#toast');
  el.textContent=text;
  el.classList.toggle('bad',bad);el.hidden=false;
  toastUntil=animationTime+timeout;
}
function setGame(next,preview){
  clearMovement();
  numbers.clear();limits.clear();tickets.clear();$('#list').replaceChildren();
  promptKey='';prompt.dataset.live='';prompt.classList.remove('ready');nextStep=0;
  selected=null;choiceTarget=null;
  state=next;view=preview?'start':'playing';dismiss();
  lastRadio=animationTime;lastLine='';pinnedState='';
  shiftMs=state.monthDurationMs;
  yearHeader();
  if(!preview){
    pendingRun=null;$('#resume').hidden=true;checkpoint();selectTab('ax');
  }
  game.classList.toggle('start',preview);
  $('#modeHint').textContent={normal:'첫 도입에 추천',hard:'결재와 현장을 동시에',nightmare:'예산은 빠듯, 마감은 코앞'}[mode];
  start.hidden=!preview;side.hidden=preview;
  $('#pause').disabled=preview;
  $('#toast').hidden=true;
  $('#seed').value=state.seed;
  $('#seedTag').textContent='사건 시드 #'+state.seed;
  for(const btn of $('.levels').children)btn.setAttribute('aria-pressed',btn.dataset.mode===mode);
  scene.reset(state);
  hud();
}
function readSeed(){const input=$('#seed').value.replace(/\D/g,'');return input?Math.min(4294967295,Number(input)):1}
function preview(){setGame(createGame(readSeed(),mode),true)}
function begin(){
  if(pendingRun){
    const body=openPanel('replace','새해를 시작할까요?');
    para(body,'새로 시작하면 이 탭에 남아 있는 '+pendingRun.month+'월 진행 기록이 사라집니다.');
    button(body,'기존 기록 이어하기',$('#resume').onclick,'primary');
    button(body,'새로 시작',()=>setGame(createGame(readSeed(),mode),false));
    showPanel();return;
  }
  setGame(createGame(readSeed(),mode),false);
}
function retry(){setGame(createGame(state.seed,state.difficulty),false)}
for(const [value,title] of Object.entries(modes)){
  const btn=document.createElement('button');
  btn.textContent=title;btn.dataset.mode=value;
  btn.onclick=()=>{mode=value;preview()};
  $('.levels').append(btn);
}
$('#random').onclick=()=>{
  $('#seed').value=1+Math.floor(Math.random()*999999);
  preview();
};
$('#seed').oninput=e=>{e.target.value=e.target.value.replace(/\D/g,'')};
$('#seed').onchange=preview;
$('#begin').onclick=begin;
function putText(el,text){
  if(el.textContent!==String(text))el.textContent=text;
}
function hud(){
  putText($('#grade span'),state.annualReview.final?'확정':'전망');
  putText($('#grade strong'),state.annualReview.grade);
  putText($('#grade b'),state.annualReview.score+'점');
  $('#grade').classList.toggle('good',['S','A'].includes(state.annualReview.grade));
  $('#grade').setAttribute('aria-label','고과 전망 '+state.annualReview.grade+' '+state.annualReview.score+'점 · 세부 보기');
  $('#shiftBar').style.transform='scaleX('+Math.max(0,1-state.elapsed/shiftMs)+')';

  putText($('#score'),state.stats.resolved);
  putText($('#timer'),clock(shiftMs-state.elapsed));
  $('#timer').classList.toggle('danger',state.elapsed>=shiftMs-7000);
  const activeIDs=new Set(state.incidents.map(e=>e.id));
  for(const [id,btn] of tickets){
    if(!activeIDs.has(id)){btn.remove();tickets.delete(id);limits.delete(id);numbers.delete(id)}
  }
  const nextNumber=()=>{
    const used=new Set(numbers.values());
    let n=1;while(used.has(n))n++;return n;
  };
  for(const e of state.incidents){
    if(!numbers.has(e.id)){
      numbers.set(e.id,nextNumber());
      limits.set(e.id,e.remainingMs);
    }
  }
  if(view==='start'){
    prompt.innerHTML='<span><b class="marker">▼ 내가 팀장</b>　번호를 눌러 이동한 뒤 현장에서 대응!</span>';
    return;
  }
  refreshStatus();
  putText($('#count'),state.incidents.length);
  putText($('#listHelp'),state.incidents.length>3&&matchMedia('(max-width:900px),(pointer:coarse)').matches?'옆으로 밀기 →':state.incidents.length?'눌러서 이동':'잠시 숨 고르기');
  if(state.incidents.length)$('#list .empty')?.remove();
  else if(!$('#list .empty'))$('#list').innerHTML='<div class="empty">'+(state.queue.length?'조용하다… 너무 조용한데?':'이번 달 호출 끝! 마감해서 결과를 확인하세요.')+'</div>';
  for(const e of state.incidents){
    let btn=tickets.get(e.id);
    if(!btn){
      btn=document.createElement('button');btn.className='ticket';
      btn.innerHTML='<em></em><b class="origin"></b><span></span><time></time><i></i>';
      btn.dataset.source=e.source;
      btn.querySelector('.origin').textContent=senderOf(e);
      if(citizen(e))btn.classList.add('citizen');
      btn.querySelector('em').textContent=numbers.get(e.id);
      btn.querySelector('span').textContent=e.title;
      btn.title=e.title+' · 현장으로 이동';
      btn.setAttribute('aria-label',numbers.get(e.id)+'번 '+e.title+' 현장으로 이동');
      const id=e.id;
      btn.onclick=()=>visit(id);
      tickets.set(id,btn);$('#list').append(btn);
    }
    btn.classList.toggle('active',e.id===selected||dist(e,state.player)<=1);
    btn.classList.toggle('urgent',urgent(e));
    btn.classList.toggle('critical',Math.min(e.remainingMs,shiftMs-state.elapsed)<=5500);
    putText(btn.querySelector('time'),seconds(Math.min(e.remainingMs,shiftMs-state.elapsed))+'초');
    btn.querySelector('i').style.width=Math.ceil(e.remainingMs/limits.get(e.id)*100)+'%';
  }
  if(displayedLog!==state.log.at(-1)){
    displayedLog=state.log.at(-1);
    $('#log').replaceChildren(...state.log.slice(-3).reverse().map(l=>{
      const p=document.createElement('p');p.textContent=l.text;p.title=l.text;return p;
    }));
  }
  const near=local(), going=lookup(selected);
  const key=near?'near'+near.id:going?'go'+going.id:state.incidents.length?'walk':state.queue.length?'skip':'close';
  if(key!==promptKey||!prompt.dataset.live){
    promptKey=key;prompt.dataset.live='1';
    const tap=matchMedia('(max-width:900px),(pointer:coarse)').matches;
    const ready=!!near||!state.incidents.length;
    prompt.classList.toggle('ready',ready);action.classList.toggle('ready',ready);
    action.textContent=key==='close'?'마감':key==='skip'?'다음':'대응';
    const text=near?`▶ ${near.title} · ${tap?'대응':'Space'}`:
      going?'이동 중 · '+going.title:
      key==='close'?`▶ ${tap?'마감':'Space'} · ${state.month}월 업무 마치기`:
      key==='skip'?`▶ ${tap?'다음':'Space'} · 다음 사고까지 시간 넘기기`:
      tap?'번호를 눌러 이동 · 현장에 도착하면 대응':'방향키로 이동 · 사고 옆에서 Space로 대응';
    prompt.textContent=text;
  }
}
function urgent(e){return Math.min(e.remainingMs,shiftMs-state.elapsed)<=8000||e.severity===3}

// Shortest legal path through the engine's tile map. The engine validates every step.
function pathTo(target,range){
  const {width,height,blocked}=state.map;
  const visited=new Set(blocked.map(([x,y])=>y*width+x));
  const queue=[{...state.player,steps:[]}];
  visited.add(state.player.y*width+state.player.x);
  for(let i=0;i<queue.length;i++){
    const cur=queue[i];
    if(dist(cur,target)<=range)return cur.steps;
    for(const [dir,[dx,dy]] of Object.entries(dirs)){
      const x=cur.x+dx,y=cur.y+dy,k=y*width+x;
      if(x<0||x>=width||y<0||y>=height||visited.has(k))continue;
      visited.add(k);queue.push({x,y,steps:cur.steps.concat(dir)});
    }
  }
  return null;
}
function visit(id){
  if(!active())return;
  const e=lookup(id);
  if(!e)return;
  clearMovement();selected=id;
  if(dist(e,state.player)<=1){decide(e);return}
  route=pathTo(e,1)||[];
  if(!route.length){selected=null;message('통로가 막혔어요.',true)}
  nextStep=animationTime;hud();
  office.focus({preventScroll:true});
}
office.addEventListener('pointerdown',event=>{
  if(panel.open)return;
  const p=scene.hit(event.clientX,event.clientY);
  if(view==='start'&&p.id!=null){
    event.preventDefault();begin();
  }
  if(!active())return;
  event.preventDefault();office.focus({preventScroll:true});
  if(p.id!=null){visit(p.id);return}
  clearMovement();
  const path=pathTo(p,0);
  if(!path){message('책상은 못 넘어요! 빈 바닥을 눌러 주세요.',true,1300);return}
  route=path;nextStep=animationTime;
});
function walk(dir){
  const [dx,dy]=dirs[dir],from=state.player;
  state=move(state,dx,dy);
  nextStep=animationTime+STEP;
  if(dist(state.player,from)>0)scene.step(from,state.player,animationTime,STEP);
  else route=[];
  hud();
}
function press(dir,source){
  if(!active()||held.some(h=>h.source===source))return;
  route=[];selected=null;
  held.push({dir,source});
  if(animationTime>=nextStep){buffered='';walk(dir)}else buffered=dir;
}
function release(source){held=held.filter(h=>h.source!==source)}
document.querySelectorAll('[data-dir]').forEach(btn=>{
  btn.onpointerdown=e=>{
    e.preventDefault();
    if(!active())return;
    btn.setPointerCapture(e.pointerId);
    btn.classList.add('pressed');press(btn.dataset.dir,e.pointerId);
  };
  btn.onlostpointercapture=e=>{release(e.pointerId);btn.classList.remove('pressed')};
});
action.onclick=interact;
prompt.onclick=()=>{if(prompt.classList.contains('ready'))interact()};
function interact(){
  if(!active())return;
  const e=local();
  if(e){decide(e);return}
  if(!state.incidents.length){
    clearMovement();
    let next=state;
    for(let i=0;i<=Math.ceil(shiftMs/250)&&next.phase==='playing'&&!next.incidents.length;i++)next=tick(next,250);
    update(next);return;
  }
  message('사고 지점 바로 옆에서 대응하세요!',true,1500);
}
function update(next,handled,decision){
  const prev=state;state=next;
  const failures=next.stats.failed-prev.stats.failed;
  if(handled||failures||next.phase!=='playing')checkpoint();
  const oldIDs=new Set(prev.incidents.map(e=>e.id));
  const fresh=next.incidents.find(e=>!oldIDs.has(e.id));
  if(selected!=null&&!lookup(selected))clearMovement();
  if(fresh||failures)hud();
  const changed=next.day===prev.day&&((next.meters.upstreamPressure>=65)!==(prev.meters.upstreamPressure>=65)||(next.meters.infrastructure<=35)!==(prev.meters.infrastructure<=35));
  if(failures){
    const missed=prev.incidents.find(e=>e.id!==handled?.id&&!lookup(e.id));
    message('시간 초과! '+(missed?.title||failures+'건')+(handled?' · '+handled.title+' 처리':''),true);
    scene.effect(missed||state.player,false,animationTime);
  }else if(changed&&conditions()){
    message('근무 조건 변경 · '+conditions(),true,3000);
    if(handled)scene.effect(handled,true,animationTime);
  }else if(handled){
    const report=state.log.slice().reverse().find(l=>!prev.log.includes(l)&&l.text.startsWith(handled.title));
    message(decision?.outcome||report?.text||'처리 완료! '+handled.title,false,3000);
    scene.effect(handled,true,animationTime);
  }else if(fresh){
    message(senderOf(fresh)+' 호출 · '+fresh.title,true,1700);
  }
  if(next.phase!=='playing'){$('#toast').hidden=true;hud();result(decision?.outcome)}
}
function openPanel(kind,title,closable=true){
  clearMovement();menu=kind;
  panel.dataset.type=kind;
  panel.innerHTML='<div class="dialogHeader"><div><small class="gameTitle"></small><h2 id="panelTitle"></h2></div></div><div class="dialogBody"></div>';
  panel.querySelector('.gameTitle').textContent=document.title;
  $('#panelTitle').textContent=title;
  if(closable){
    const close=document.createElement('button');close.className='close';
    close.setAttribute('aria-label','닫기');close.textContent='×';close.onclick=back;
    $('.dialogHeader').append(close);
  }
  return $('.dialogBody');
}
function showPanel(){
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
  (panel.querySelector('.primary')||panel.querySelector('.close'))?.focus({preventScroll:true});
}
function speech(body,text,n=0,panic=true){
  const wrap=document.createElement('div');
  wrap.className='speech';
  wrap.innerHTML='<canvas width="32" height="32"></canvas><p></p>';
  portrait(wrap.querySelector('canvas'),n,panic);
  wrap.querySelector('p').textContent=text;body.append(wrap);
}
function button(parent,label,click,cls='minor'){
  const btn=document.createElement('button');btn.className=cls;
  btn.textContent=label;btn.onclick=click;parent.append(btn);return btn;
}
function para(parent,label,cls='muted'){
  const p=document.createElement('p');p.className=cls;
  p.textContent=label;parent.append(p);return p;
}
function decide(e){
  if(!active()||dist(state.player,e)>1)return;
  hud();choiceTarget=e;checkpoint();
  const body=openPanel('choice',e.title);
  const [speaker,face]=sourceOf(e);
  speech(body,e.detail,face,face<5);
  panel.querySelector('.gameTitle').textContent=numbers.get(e.id)+'번 '+(citizen(e)?'민원':'호출')+'  /  '+speaker+'  /  '+seconds(Math.min(e.remainingMs,shiftMs-state.elapsed))+'초 남음';
  const fictional=/보안점검단/.test(e.title);
  if(fictional)para(body,'가상 점검단은 지적만 합니다. 징계는 기관 내부 인사위에서 결정합니다.','inspection');
  const lens=block(body,'lenses');
  const teamLens=button(lens,'팀 자원',()=>selectLens(false),'lens');
  const axLens=button(lens,'AX 영향',()=>selectLens(true),'lens');
  block(lens,'','span','선택 중 일시정지');
  const snapshot=block(body,'readout');
  const impactFields={
    adoption:['도입률','#9ab9ff'], quality:['검증 품질','#62e6c4'],verifiedWins:['성과','#62e6c4'],
    securityRisk:['보안 위험','#ff9473'],overtime:['야근','#ffbf68'],automationDebt:['부채','#ffae75']
  };
  function selectLens(axMode){
    teamLens.setAttribute('aria-pressed',String(!axMode));axLens.setAttribute('aria-pressed',String(axMode));
    snapshot.replaceChildren();
    const values=axMode?state.ax:state.meters,fields=axMode?impactFields:meters;
    for(const [key,[label,color]] of Object.entries(fields)){
      const cell=block(snapshot,'','span',label+' '+values[key]);cell.style.color=color;
    }
    for(const [i,btn] of body.querySelectorAll('.choice').entries()){
      const c=e.choices[i],detail=btn.querySelector('small');
      detail.replaceChildren();
      const parts=axMode?[c.costMs/1000+'초',...Object.entries(fields).filter(([key])=>c.axChanges[key]).map(([key,[label]])=>label+signed(c.axChanges[key]))]:c.description.split(' · ');
      for(const part of parts){
        const chunk=block(detail,'','span',part);
        if(/^(압박|여력|검증|성과)/.test(part))chunk.className='factor';
        if(/^(보안 위험|야근|부채)\+/.test(part))chunk.className='negative';
      }
    }
  }
  if(conditions())para(body,'적용 중 · '+conditions(),'muted choiceHint flagged');
  for(const [i,c] of e.choices.entries()){
    const b=button(body,'',()=>choose(i),'choice');
    b.innerHTML='<span class="badge"></span><strong></strong><small></small>';
    b.querySelector('span').textContent=i+1;
    b.querySelector('strong').textContent=c.label;
    if(c.reviewHint){
      const hint=block(b,'reviewHint','small',(c.shortcut?'검증 주의 · ':'')+c.reviewHint);
      if(c.shortcut)hint.classList.add('shortcut');
    }
    const miss=state.incidents.filter(o=>o.id!==e.id&&Math.min(o.remainingMs,shiftMs-state.elapsed)<=c.costMs);
    const fatal=['stress','trust','budget','backlog'].some(k=>{
      const v=state.meters[k]+(c.changes?.[k]||0);
      return k==='stress'||k==='backlog'?v>=100:v<=0;
    });
    if(miss.length||fatal){
      const warning=document.createElement('small');warning.className='warning';
      warning.textContent=fatal?'위험! 바로 게임 오버':'주의! '+miss.map(o=>numbers.get(o.id)+'번').join(', ')+' 마감 초과';
      b.append(warning);
    }
  }
  selectLens(false);showPanel();
}
function choose(i){
  const e=choiceTarget,c=e?.choices[i];
  if(menu!=='choice'||!c||!lookup(e.id)||dist(state.player,e)>1)return;
  dismiss();choiceTarget=null;
  update(resolve(state,e.id,c.id),e,c);hud();
}
const plans=[
  '현장 수요 조사','업무망의 벽','권한과 책임',
  '개념검증 첫날','데이터 다이어트','검증 성적표',
  '시범 창구 개장','가상 보안점검단','교육과 본업',
  '진짜 절감액','감사와 소명','연말 인사고과'
];
const gradePolicy='게임 속 가상 고과입니다. A는 80점, S는 90점부터이며 균형과 검증 요건도 충족해야 합니다.';
const disciplineNames=['없음','기관 시정 요구','내부 인사위 회부','내부 인사위 징계 결정'];
const signed=v=>v>0?'+'+v:String(v);
let reportBack='',calendarBack='',lastOutcome='';
function block(parent,cls,tag='div',text=''){
  const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
}
function summary(parent,review,caption){
  const grade=block(parent,'gradeStrip');
  grade.dataset.grade=review.grade;
  block(grade,'gradeStamp','strong',review.grade);
  const info=block(grade,'summaryInfo');
  block(info,'','b',caption+' · '+review.score+'점');
  block(info,'','p',review.notes[0]||'도입 효과와 팀의 지속가능성을 함께 확인하세요.');
}
function bars(parent,review,previous){
  const wrap=block(parent,'axisBars');
  for(const [k,[label,color]] of Object.entries(reviewFields)){
    const row=block(wrap,'axisRow');
    row.style.setProperty('--tone',color);
    block(row,'','span',label);
    block(block(row,'axisTrack'),'axisFill','span').style.width=review[k]+'%';
    block(row,'','b',String(review[k]));
    const diff=previous?review[k]-previous[k]:0;
    block(row,diff<0?'negative':'positive','small',diff?signed(diff):'');
  }
}
function facts(parent,ax){
  const wrap=block(parent,'yearFacts');
  const entries=[['도입률',ax.adoption+'%'],['검증 품질',ax.quality],['검증 성과',ax.verifiedWins+'건'],['보안 위험',ax.securityRisk],['야근 부담',ax.overtime],['자동화 부채',ax.automationDebt]];
  for(const [name,value] of entries){
    const fact=block(wrap,'fact');
    block(fact,'','span',name);block(fact,'','b',String(value));
  }
  block(parent,'disciplineLine'+(ax.discipline?' flagged':''),'p','보안 점검 후속 · '+disciplineNames[ax.discipline]);
}
function historyChart(parent){
  const chart=block(parent,'historyChart');
  chart.setAttribute('aria-label','1월부터 12월까지 월말 점수');
  for(let j=1;j<=12;j++){
    const month=state.monthHistory.find(item=>item.month===j);
    const col=block(chart,'historyMonth');
    const score=month?.annualReview.score;
    block(col,'','b',score==null?'–':String(score));
    const track=block(col,'chartTrack');
    const fill=block(track,'chartFill');
    fill.style.height=(score||0)+'%';
    fill.dataset.grade=month?.annualReview.grade||'';
    block(col,'','span',String(j));
    if(month)col.title=j+'월 '+month.monthTitle+' · '+score+'점';
  }
}
function monthRows(parent,month){
  const resolved=month.resolved,failed=month.failed;
  const row=block(parent,'monthRows');
  for(const [label,n] of [['처리',resolved],['시간 초과',failed],['분담',month.delegated]]){
    const item=block(row,'');block(item,'','span',label);block(item,'','b',n+'건');
  }
}
function targetChecklist(body,r,ax){
  const top=r.grade==='A'||r.grade==='S';
  const details=block(body,'goals','details');
  const rows=[
    ['평균 점수',r.score,top?90:80],['다섯 항목 최저점',Math.min(...Object.keys(reviewFields).map(k=>r[k])),top?80:65],
    ['도입률',ax.adoption,top?70:55],['검증 품질',ax.quality,top?80:65],['검증 성과',ax.verifiedWins,top?24:18],
    ['보안 위험',ax.securityRisk,top?25:45,true],['자동화 부채',ax.automationDebt,top?25:45,true],
    [top?'점검 후속 조치':'내부 인사위 회부',ax.discipline>=(top?1:2)?1:0,0,true]
  ];
  const checked=rows.map(([,n,goal,lower])=>lower?n<=goal:n>=goal);
  block(details,'','summary',(top?'S':'A')+' 등급 조건 보기　'+checked.filter(Boolean).length+' / '+rows.length);
  rows.forEach(([label,n,goal,lower],i)=>{
    const line=block(details,'goal');
    block(line,checked[i]?'positive':'flagged','b',checked[i]?'✓':'!');
    block(line,'','span',label);
    block(line,'','small',i===7?(top?(n?'조치 있음':'조치 없음'):(n?'회부됨':'회부 없음')):(n+' / '+goal+(lower?' 이하':' 이상')));
  });
}
function inspectionNotice(body){
  const level=state.ax.discipline;
  if(!level)return;
  const sanction=level===1?'기관에서 시정 자료를 요구했습니다.':level===2?'기관 내부 인사위에 회부돼 A 이상이 제한됩니다.':'기관 내부 인사위가 징계를 결정해 사업이 중단됐습니다.';
  para(body,'가상 보안점검단이 증빙 미비를 지적했습니다. '+sanction,'inspection');
}
function reviewPanel(){
  reportBack=menu;
  const body=openPanel('review','연말 고과 전망');
  const r=state.annualReview,ax=state.ax;
  summary(body,r,state.month+'월 현재 전망');
  bars(body,r,state.monthHistory.at(-1)?.annualReview);
  facts(body,ax);inspectionNotice(body);targetChecklist(body,r,ax);
  para(body,gradePolicy,'finePrint');
  button(body,'돌아가기',back,'primary');
  showPanel();
}
function agendaPanel(){
  calendarBack=menu;
  const body=openPanel('agenda','연간 달력 · 인수인계');
  const grid=block(body,'agendaGrid');
  const detail=block(body,'agendaDetail');
  function select(m){
    detail.replaceChildren();
    for(const btn of grid.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(+btn.dataset.month===m));
    const hist=state.monthHistory.find(item=>item.month===m);
    const present=m===state.month;
    const label=hist?.monthTitle||(present?state.monthTitle:plans[m-1]);
    block(detail,'','h3',m+'월 · '+label);
    if(!hist&&!present){
      para(detail,'예정 업무 · '+openingLines[m-1]);return;
    }
    const source=hist||state;
    if(present&&!hist)para(detail,state.briefing);
    if(hist)monthRows(detail,hist);
    const r=source.annualReview;
    para(detail,(hist?'월말':'현재')+' '+(r.final?'확정':'전망')+' '+r.grade+' · '+r.score+'점　검증 성과 '+source.ax.verifiedWins+'건');
    bars(detail,r,state.monthHistory.find(item=>item.month===m-1)?.annualReview);
    para(detail,r.notes[0]||'다음 달 업무를 준비하세요.','hintBox');
    if(hist&&hist.ax){
      para(detail,'도입률 '+hist.ax.adoption+'% · 품질 '+hist.ax.quality+' · 보안 위험 '+hist.ax.securityRisk+' · 야근 '+hist.ax.overtime+' · 부채 '+hist.ax.automationDebt,'recap');
      if(hist.ax.discipline)para(detail,'기관 조치 · '+disciplineNames[hist.ax.discipline],'inspection');
    }
    if(present){
      const entries=block(detail,'handover');
      for(const message of state.log.slice(-3).reverse())block(entries,'','p','› '+message.text);
    }
  }
  for(let q=0;q<4;q++){
    const row=block(grid,'agendaRow');
    const label=block(row,'qTitle');
    block(label,'','b',(q+1)+'분기');block(label,'','small',stageNames[q]);
    for(let m=q*3+1;m<=q*3+3;m++){
      const hist=state.monthHistory.find(item=>item.month===m);
      const btn=button(row,'',()=>select(m),'dateCell');
      btn.dataset.month=m;
      if(m===state.month)btn.classList.add('present');
      block(btn,'','strong',m+'월');
      block(btn,'','small',hist?hist.annualReview.grade+' '+hist.annualReview.score:m===state.month?'진행 중':'예정');
    }
  }
  select(state.month);
  button(body,'돌아가기',back,'primary');showPanel();
}
function pause(){
  if(!active())return;
  checkpoint();
  const body=openPanel('pause','잠깐, 숨 고르기');
  speech(body,'“봇도 잠깐 멈췄어요. 커피 한 잔만요.”',0,false);
  para(body,state.month+'월 · '+state.monthTitle+' / '+modes[state.difficulty]+' / 시드 #'+state.seed);
  para(body,state.briefing,'hintBox');
  para(body,'팀 숙련 · '+(state.trained?.join(', ')||'아직 없음')+'　함께 검토한 분야는 다음 분담에 도움이 됩니다.');
  button(body,'▶　계속하기',dismiss,'primary');
  const tools=block(body,'row');
  button(tools,'업무 달력',agendaPanel);button(tools,'고과 전망',reviewPanel);button(tools,'도움말',help);
  button(body,'1월부터 다시 도전',()=>confirmReset(false));
  button(body,'시작 화면으로',()=>confirmReset(true));
  showPanel();
}
function confirmReset(home){
  const body=openPanel('reset','올해 기록을 지울까요?');
  para(body,'현재 진행을 끝내면 1월부터 시작합니다. 같은 시드와 난이도로 같은 첫 사건을 다시 만날 수 있어요.');
  button(body,'계속하기',dismiss,'primary');
  button(body,home?'시작 화면으로':'1월부터 다시 도전',()=>{
    if(home){try{sessionStorage.removeItem(saveKey)}catch{}preview()}
    else retry();
  });
  showPanel();
}
function help(){
  pausedFrom=menu;
  const body=openPanel('help','AI 도입 첫해를 보내는 법');
  body.innerHTML=`<div class="instructions">
  <p class="hintBox">한 달은 40초입니다. 검수까지 포함해서 실제 일이 줄어든 사례를 쌓고, 12월 말 가상 고과 A 이상을 받으세요.</p>
  <p><b>1. 현장으로 이동</b><br>▼가 팀장입니다. 지도나 호출 목록에서 번호를 누르면 걸어갑니다. 방향키·WASD·방향 패드로 직접 움직일 수도 있어요.</p>
  <p><b>2. 현장에서 결정</b><br>같은 칸이나 상하좌우 한 칸에서 대응, Space 또는 사고 번호를 누르세요. 선택 중엔 정지합니다. 결정한 만큼 다른 마감도 다가옵니다. 호출이 없을 때는 다음 버튼이나 Space로 시간을 넘겨요.</p>
  <p><b>3. 보고보다 검증</b><br>도입률만 높이면 오류를 고치는 일과 야근이 쌓여요. 원본 대조, 자료 반출 승인, 업무 시간 전후 비교로 효과를 검증하세요. 점검단은 지적만 하고 징계 여부는 가상 기관의 내부 인사위가 결정합니다.</p>
  <p><b>4. 팀 보호</b><br>스트레스·밀린 일 100 또는 신뢰·예산 0이면 중단됩니다. 결재 압박 65 이상은 새 마감이 3초 짧아지고, 인프라 여력 35 이하는 검토 1초와 분담 예산 2가 더 듭니다.</p>
  <p><b>5. 검토와 분담</b><br>직접 검토한 분야는 다음에 더 적은 예산으로 분담할 수 있어요. 한 달 안에 같은 방식으로 세 번 연속 검토하거나 분담하면 한쪽에 일이 몰립니다. 민감한 자료는 분담 뒤에도 팀장의 확인이 필요해요.</p>
  <p><b>6. 인수인계</b><br>월 표시나 C로 달력을, 등급이나 R로 전망을 여세요. Esc로 잠시 멈춥니다. 브라우저가 허용하면 같은 탭에서 새로고침 후 이어갈 수 있어요.</p>
  <p class="finePrint">${gradePolicy}</p></div>`;
  button(body,'알겠어요',back,'primary');showPanel();
}
function back(){
  if(menu==='result')return;
  const restore=menu==='help'?pausedFrom:menu==='agenda'?calendarBack:menu==='review'?reportBack:menu==='reset'?'pause':'';
  dismiss();
  if(restore==='pause')pause();
  if(restore==='result')result(lastOutcome);
}
function result(outcome=''){
  lastOutcome=outcome;
  const end=state.phase==='dayEnd',success=state.phase==='won';
  const review=state.annualReview,final=review.final,ax=state.ax;
  const caption=final?(success?'연말 고과 · 목표 달성':'연말 고과 · 목표 미달'):end?state.month+'월 업무 마감':state.month+'월 · 캠페인 중단';
  const body=openPanel('result',ax.discipline===3&&!final?'내부 인사위 결정 · 사업 중단':caption,false);
  panel.dataset.result=final?(success?'win':'low'):end?'next':'loss';
  panel.querySelector('.gameTitle').textContent=document.title+' · '+state.season+'분기';
  if(final||end){
    summary(body,review,final?'12월 확정 고과':state.month+'월 말 전망');
    if(final){
      const conclusion=success?'“드디어 AI가 일을 줄였어요. 팀장님, 오늘 같이 퇴근해요!”':ax.discipline>=2?'“점검단 지적 뒤에 내부 인사위까지… 검토 기록부터 챙겼어야 했어요.”':ax.overtime>=55?'“자동화 실적은 늘었는데 왜 막차 시간표가 닳았죠?”':'“도입 보고서는 두꺼운데, 줄어든 일을 더 보여 줘야겠어요.”';
      para(body,conclusion,'finalQuote');
    }
    if(ax.discipline>(state.monthHistory.at(-2)?.ax.discipline||0))inspectionNotice(body);
    monthRows(body,final?state.stats:state.monthHistory.at(-1));
    const previous=state.monthHistory.at(-2)?.annualReview;
    bars(body,review,previous);
    if(final){
      facts(body,ax);
      block(body,'sectionLine','h3','1월부터 12월까지 · 고과 점수');
      historyChart(body);
      if(review.grade!=='S')targetChecklist(body,review,ax);
    }else{
      const next=advanceDay(state);
      const delta=ax.verifiedWins-(state.monthHistory.at(-2)?.ax.verifiedWins||0);
      para(body,'이번 달 검증 '+delta+'건 · 누적 '+ax.verifiedWins+'건　야근 '+ax.overtime+'　보안 위험 '+ax.securityRisk,'recap');
      if(outcome)para(body,outcome,'handover');
      para(body,'다음 달 · '+next.monthTitle+'\n'+next.briefing,'hintBox');
    }
  }else{
    const reason=ax.discipline===3?'가상 보안점검단 지적 후 '+state.endReason+'. 다음엔 반출 승인과 검증 기록을 챙겨 보세요.':state.endReason||'팀이 업무를 이어갈 수 없어 캠페인을 마칩니다.';
    speech(body,reason,0,true);
    const tip=ax.discipline===3?'점검단은 지적만 하고, 징계는 가상 기관 내부 인사위가 정합니다.':state.meters.stress>=100?'한 사람에게 검토가 몰렸어요. 실증이나 숙련된 팀원의 도움을 활용하세요.':state.meters.trust<=0?'잘못된 답변과 성과 과장을 줄이고 근거를 기록하세요.':state.meters.budget<=0?'지원 비용을 아끼려면 먼저 팀원과 함께 검토하세요.':'밀린 일을 함께 검토하고 다음 마감까지 남은 시간을 확인하세요.';
    para(body,tip+' 연말 전 중단으로 고과는 미확정입니다.','hintBox');
    monthRows(body,state.stats);facts(body,ax);
  }
  para(body,'가상 평가 · 실제 인사 기준과 무관　'+modes[state.difficulty]+' #'+state.seed,'finePrint');
  const actions=block(body,'reportActions');
  button(actions,'달력',agendaPanel);
  if(end)button(actions,'▶　'+(state.month+1)+'월 시작',()=>setGame(advanceDay(state),false),'primary');
  else button(actions,'↻　같은 시드로 재도전',retry,'primary');
  if(!end)button(actions,'처음으로',preview);
  showPanel();
}
$('#pause').onclick=pause;
$('#help').onclick=help;
panel.oncancel=e=>{e.preventDefault();back()};
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(panel.open){
    if(menu==='choice'&&!e.repeat&&/^[123]$/.test(e.key))choose(Number(e.key)-1);
    return;
  }
  if(!(e.target instanceof HTMLInputElement)&&(e.code==='KeyC'||e.code==='KeyR')){
    e.preventDefault();if(!e.repeat)(e.code==='KeyC'?agendaPanel:reviewPanel)();return;
  }
  if(view==='start'){
    if(e.key==='Enter'&&!e.repeat&&!(e.target instanceof HTMLButtonElement))begin();
    return;
  }
  if(!active())return;
  if(keys[e.code]){e.preventDefault();if(!e.repeat)press(keys[e.code],e.code);return}
  if(e.key==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)pause();return}
  if(e.code==='Space'||e.code==='KeyE'){
    if(e.code==='Space'&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return;
    e.preventDefault();if(!e.repeat)interact();
  }
});
window.addEventListener('keyup',e=>release(e.code));
window.addEventListener('blur',()=>{clearMovement();if(active())pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active())pause()});
window.addEventListener('resize',()=>{prompt.dataset.live='';hud()});
let lastHud=0;
function frame(now){
  // Avoid redrawing the entire pixel floor on every refresh of high-Hz displays.
  if(now-prevTime<30){requestAnimationFrame(frame);return}
  const dt=Math.max(0,Math.min(250,now-prevTime));prevTime=now;
  if(!panel.open){
    animationTime+=dt;
    if(active()){
      update(tick(state,dt));
      if(active()&&animationTime>=nextStep){
        const dir=buffered||held.at(-1)?.dir||route.shift();buffered='';
        if(dir)walk(dir);
      }
      if(animationTime-lastHud>90){hud();lastHud=animationTime}
    }else if(view==='start')cover($('#cover'),reduced.matches?500:animationTime);
    updateWire();
    if(animationTime>=toastUntil)$('#toast').hidden=true;
    scene.draw(state,{t:animationTime,numbers,limits,selected,route,urgent,preview:view==='start',reduced:reduced.matches});
  }
  requestAnimationFrame(frame);
}
preview();
requestAnimationFrame(frame);
