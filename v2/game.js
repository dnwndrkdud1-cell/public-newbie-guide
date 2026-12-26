import {createGame,move,tick,resolve,advanceDay} from './engine.js';
import {logo,cover,portrait,officeRenderer} from './art.js';

const $=s=>document.querySelector(s);
const origins={upstream:'결재',team:'팀',infrastructure:'지원'};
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
  ['boss','결재권자','보고서 아직이죠? 회의 당겼어요.',5],
  ['tech','전산지원','대체 장비요? 내년 예산에 올렸어요.',6],
  ['staff','팀원','팀장님! 최종본이 네 개인데요?',1],
  ['boss','결재권자','한 장으로요. 근거는 다 넣고요.',5],
  ['tech','전산지원','장애 접수는 그 멈춘 시스템에서요.',6],
  ['staff','팀원','전송 취소 버튼이… 전송이었어요.',2],
  ['boss','결재권자','아까 반려한 건, 지금 바로 올려요.',5],
  ['tech','전산지원','기사님은 내일, 마감은 오늘이네요.',6],
  ['lead','팀장','내 도장도 휴가 신청을 냈다.',0]
];
let lastLine='',lastRadio=0;
function updateWire(){
  const preview=view==='start';
  const secondsIn=preview?(animationTime-lastRadio)/1000:state.elapsed/1000;
  const index=(Math.floor(secondsIn/(preview?4.5:8))+(state.day-1)*3)%radio.length;
  let [role,sender,quote,face]=radio[index];
  if(!preview){
    const urgentOne=state.incidents.reduce((a,b)=>!a||a.remainingMs>b.remainingMs?b:a,null);
    const status=state.meters;
    if(urgentOne&&Math.min(shiftMs-state.elapsed,urgentOne.remainingMs)<5500){
      role='boss';sender='결재권자';face=5;
      quote=numbers.get(urgentOne.id)+'번 마감 임박! 지금 보고해 주세요.';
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
  return idx<0?['팀장',0]:[state.staff[idx].name,idx+1];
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
    <h2>아래에선 사고,<br>위에선 결재 독촉.</h2>
    <p>지원은 없고 책임은 내 것.<br>우리 팀, 사흘만 버텨 보자!</p>
  </div>
  <div class="settings"><div class="label">난이도 <span id="modeHint"></span></div><div class="levels" role="group" aria-label="난이도"></div></div>
  <div class="seed"><label for="seed" title="같은 번호와 난이도로 같은 사건을 다시 플레이할 수 있습니다">사건 시드</label><input id="seed" inputmode="numeric" pattern="[0-9]*" maxlength="10" value="1"><button id="random">무작위</button></div>
  <button class="primary" id="begin">▶ &nbsp; 첫 출근하기</button>`;
$('aside').append(start);
const modes={normal:'보통',hard:'어려움',nightmare:'악몽'};
const meters={stress:['스트레스','#ff8b79'],trust:['신뢰','#68e7b4'],budget:['예산','#ffcf60'],backlog:['밀린 일','#b99aff'],upstreamPressure:['결재 압박','#ffae75'],infrastructure:['인프라 여력','#75ceff']};
const thresholds={upstreamPressure:'65 이상이면 새 업무의 마감이 3초 짧아집니다.',infrastructure:'35 이하면 검토에 1초, 분담에 예산 2가 더 듭니다.'};
for(const [key,[label,c]] of Object.entries(meters)){
  const m=document.createElement('div');
  m.style.setProperty('--tone',c);
  m.id=key;
  if(thresholds[key])m.title=thresholds[key];
  m.innerHTML=`<div class="m-label">${label}<b></b></div><div class="track"><span class="fill"></span></div>`;
  $('.metrics').append(m);
}
logo($('#logo'));
const scene=officeRenderer(office);
const shiftMs=120000;
const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right'};
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const seconds=ms=>Math.max(0,Math.ceil(ms/1000));
const clock=ms=>[Math.floor(seconds(ms)/60),seconds(ms)%60].map(n=>String(n).padStart(2,'0')).join(':');
const STEP=119;
let state, mode='hard', view='start', menu='', route=[], selected=null;
let held=[],buffered='',nextStep=0,animationTime=0,prevTime=0,toastUntil=0,pausedFrom='',choiceTarget=null;
const tickets=new Map(), numbers=new Map(), limits=new Map();
const notebook=document.createElement('section');
notebook.id='notebook';
$('#dispatch').after(notebook);
let skillKey;
function refreshSkills(){
  const key=(state.trained||[]).join('/');
  if(skillKey===key)return;
  skillKey=key;
  notebook.innerHTML='<div class="dispatchHeading"><h2>팀 수첩</h2><small>검토하면 분담 비용 ↓</small></div><div class="roster"></div>';
  state.staff.forEach((s,i)=>{
    const trained=state.trained?.includes(s.team);
    const member=document.createElement('div');
    member.className=trained?'trained':'';
    member.innerHTML='<canvas width="32" height="32"></canvas><b></b><small></small>';
    member.querySelector('b').textContent=s.name;
    member.querySelector('small').textContent=s.team+(trained?' ✓':'');
    portrait(member.querySelector('canvas'),i+1,false);
    notebook.querySelector('.roster').append(member);
  });
}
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
  lastRadio=animationTime;lastLine='';
  game.classList.toggle('start',preview);
  $('#modeHint').textContent={normal:'두 건부터 차근차근',hard:'동시 접수 3건',nightmare:'예산은 빠듯, 마감은 코앞'}[mode];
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
function begin(){setGame(createGame(readSeed(),mode),false)}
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
  putText($('#shift'),state.day+'일차 / 3');
  $('#shiftBar').style.transform='scaleX('+Math.max(0,1-state.elapsed/shiftMs)+')';
  putText($('#level'),modes[state.difficulty]);
  putText($('#score'),state.stats.resolved);
  putText($('#timer'),clock(shiftMs-state.elapsed));
  $('#timer').classList.toggle('danger',state.elapsed>=shiftMs-15000);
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
  refreshSkills();
  for(const k in meters){
    const value=Math.round(state.meters[k]);
    const el=$('#'+k);
    if(el.dataset.value!==String(value)){
      el.dataset.value=value;putText(el.querySelector('b'),value);
      el.querySelector('.fill').style.width=value+'%';
      const danger=k==='upstreamPressure'?pressure():k==='infrastructure'?scarce():(k==='stress'||k==='backlog')?value>=80:value<=20;
      el.classList.toggle('atRisk',danger);
      el.style.color=danger?'#ff8b79':'';
    }
  }
  putText($('#count'),state.incidents.length);
  putText($('#listHelp'),state.incidents.length>3&&matchMedia('(max-width:900px),(pointer:coarse)').matches?'옆으로 밀기 →':state.incidents.length?'눌러서 이동':'잠시 숨 고르기');
  if(state.incidents.length)$('#list .empty')?.remove();
  else if(!$('#list .empty'))$('#list').innerHTML='<div class="empty">조용하다… 너무 조용한데?</div>';
  for(const e of state.incidents){
    let btn=tickets.get(e.id);
    if(!btn){
      btn=document.createElement('button');btn.className='ticket';
      btn.innerHTML='<em></em><b class="origin"></b><span></span><time></time><i></i>';
      btn.dataset.source=e.source;
      btn.querySelector('.origin').textContent=origins[e.source];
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
  const key=near?'near'+near.id:going?'go'+going.id:state.incidents.length?'walk':'skip';
  if(key!==promptKey||!prompt.dataset.live){
    promptKey=key;prompt.dataset.live='1';
    const tap=matchMedia('(max-width:900px),(pointer:coarse)').matches;
    const ready=!!near||key==='skip';
    prompt.classList.toggle('ready',ready);action.classList.toggle('ready',ready);
    action.textContent=key==='skip'?'다음':'대응';
    const text=near?`▶ ${near.title} · ${tap?'대응':'Space'}`:
      going?'이동 중 · '+going.title:
      key==='skip'?`▶ ${tap?'다음':'Space'} · 다음 사고까지 시간 넘기기`:
      tap?'사고 번호를 누르거나 방향 패드로 이동하세요':'방향키로 이동 · 사고 옆에서 Space로 대응';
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
    for(let i=0;i<480&&next.phase==='playing'&&!next.incidents.length;i++)next=tick(next,250);
    update(next);return;
  }
  message('사고 지점 바로 옆에서 대응하세요!',true,1500);
}
function update(next,handled){
  const prev=state;state=next;
  const failures=next.stats.failed-prev.stats.failed;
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
    message(report?.text||'처리 완료! '+handled.title,false,2800);
    scene.effect(handled,true,animationTime);
  }else if(fresh){
    message(origins[fresh.source]+' 호출 · '+fresh.title,true,1700);
  }
  if(next.phase!=='playing'){$('#toast').hidden=true;hud();result()}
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
  hud();choiceTarget=e;
  const body=openPanel('choice',e.title);
  const [speaker,face]=sourceOf(e);
  speech(body,e.detail,face,face<5);
  panel.querySelector('.gameTitle').textContent=numbers.get(e.id)+'번 호출  /  '+speaker+'  /  '+seconds(Math.min(e.remainingMs,shiftMs-state.elapsed))+'초 남음';
  const snapshot=document.createElement('div');
  snapshot.className='readout';
  for(const [key,[label,color]] of Object.entries(meters)){
    const cell=document.createElement('span');cell.style.color=color;
    cell.textContent=label+' '+state.meters[key];snapshot.append(cell);
  }
  body.append(snapshot);
  para(body,conditions()?'적용 중 · '+conditions():'선택 중엔 일시정지 · 처리 시간은 모든 마감에 반영','muted choiceHint'+(conditions()?' flagged':''));
  for(const [i,c] of e.choices.entries()){
    const b=button(body,'',()=>choose(i),'choice');
    b.innerHTML='<span class="badge"></span><strong></strong><small></small>';
    b.querySelector('span').textContent=i+1;
    b.querySelector('strong').textContent=c.label;
    const detail=b.querySelector('small');
    for(const part of c.description.split(' · ')){
      const chunk=document.createElement('span');
      chunk.textContent=part;
      if(/^(압박|여력)/.test(part))chunk.className='factor';
      detail.append(chunk);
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
  showPanel();
}
function choose(i){
  const e=choiceTarget,c=e?.choices[i];
  if(menu!=='choice'||!c||!lookup(e.id)||dist(state.player,e)>1)return;
  dismiss();choiceTarget=null;
  update(resolve(state,e.id,c.id),e);hud();
}
function pause(){
  if(!active())return;
  const body=openPanel('pause','잠깐, 숨 고르기');
  speech(body,'“커피 한 모금만… 다들 마우스에서 손 떼요!”',0,false);
  para(body,`${state.day}일차 · ${modes[state.difficulty]} · 사건 시드 #${state.seed}`);
  para(body,state.briefing+'\n오늘 결재 압박 하한 '+state.limits.pressureFloor+' · 인프라 여력 상한 '+state.limits.infrastructureCap,'muted skillTip');
  para(body,'숙련 분야 · '+(state.trained?.join(', ')||'없음')+'\n함께 검토한 분야는 다음 분담에 드는 시간과 예산이 줄어요.','muted skillTip');
  button(body,'▶  계속하기',dismiss,'primary');
  button(body,'조작법 보기',help);
  button(body,'처음부터 다시 도전',()=>confirmReset(false));
  button(body,'난이도와 시드 변경',()=>confirmReset(true));
  showPanel();
}
function confirmReset(home){
  const body=openPanel('reset','근무를 마칠까요?');
  para(body,'현재 진행 상황은 사라집니다. 같은 시드와 난이도로 시작하면 같은 첫 사고가 발생해요.');
  button(body,'계속하기',dismiss,'primary');
  button(body,home?'시작 화면으로':'1일차부터 다시 도전',home?preview:retry);
  showPanel();
}
function help(){
  pausedFrom=menu;
  const body=openPanel('help','사흘 동안 팀을 지키는 법');
  body.innerHTML=`<div class="instructions">
  <p class="mission">보고는 지금 당장, 장비 교체는 내년. 팀원과 일을 나누며 결재 마감과 예산을 함께 지키세요.</p>
  <p><b>1. 현장으로 이동</b><br>머리 위에 ▼가 있는 사람이 팀장이에요. 방향키, WASD, 방향 패드로 걷거나 지도와 접수 목록에서 사고 번호를 누르세요.</p>
  <p><b>2. 사고 옆에서 대응</b><br>같은 칸이나 상하좌우 한 칸에서 대응 버튼, Space 또는 사고 번호를 누르세요. 빨간 번호는 심각하거나 마감이 임박한 사고예요.</p>
  <p><b>3. 우선순위 정하기</b><br>선택지를 누르거나 숫자 1~3으로 결정하세요. 함께 검토하면 그 분야의 다음 분담이 빨라지고 예산도 아껴요. 처리 중에는 다른 사고의 시간도 흘러요. 사고가 없으면 Space나 다음 버튼으로 시간을 넘길 수 있어요.</p>
  <p><b>4. 결재와 지원 사이</b><br>결재 압박이 65 이상이면 새 업무 마감이 3초 당겨져요. 인프라 여력이 35 이하면 검토에 1초, 분담에 예산 2가 더 들어요. 결재 건을 검토하고 장비 지원을 요청하면 완화할 수 있어요.</p>
  <p><b>5. 사흘 버티기</b><br>하루는 2분이에요. 스트레스나 밀린 일이 100이 되거나 신뢰나 예산이 0이 되면 실패해요. Esc로 멈추고 숨을 고르세요.</p></div>`;
  button(body,'알겠어요',back,'primary');showPanel();
}
function back(){
  if(menu==='result')return;
  const restore=(menu==='help'&&pausedFrom==='pause')||menu==='reset';
  dismiss();
  if(restore)pause();
}
function result(){
  const end=state.phase==='dayEnd',won=state.phase==='won';
  const body=openPanel('result',end?state.day+'일차 무사 퇴근':won?'사흘 생존! 드디어 정시 퇴근':'게임 오버 · 비상회의 소집',false);
  panel.dataset.result=won?'win':end?'next':'loss';
  const m=state.meters;
  const reason=m.stress>=100?'스트레스가 한계에 도달했어요.':m.backlog>=100?'밀린 일이 산더미가 됐어요.':m.trust<=0?'팀의 신뢰가 바닥났어요.':m.budget<=0?'예산을 다 썼어요.':'근무를 이어갈 수 없어요.';
  const line=state.day===1?'“오늘치 보고 끝! 내일 아침 회의가 오늘 저녁으로 당겨졌다고요?”':'“내일이면 마지막 날. 프린터야, 너도 같이 버티자.”';
  speech(body,end?line:won?'“결재 완료. 지원 요청은 아직도 접수 중. 그래도 오늘은 다 같이 퇴근!”':reason,0,!won);
  if(!end&&!won){
    const tip=m.stress>=100?'검토가 몰리면 한 건은 분담해 보세요. 팀장의 스트레스가 내려가요.':m.backlog>=100?'마감이 넉넉한 사고를 함께 검토하면 밀린 일이 줄어요.':m.trust<=0?'응급조치만 반복하면 신뢰가 떨어져요. 함께 검토해 회복하세요.':'한 분야를 먼저 검토해 두면 다음 분담에 드는 예산이 줄어요.';
    para(body,'다음 근무 팁 · '+tip,'retryTip');
  }else if(end){
    const next=advanceDay(state);
    para(body,'내일의 근무 · '+next.briefing+' 결재 압박 '+next.meters.upstreamPressure+' / 인프라 여력 '+next.meters.infrastructure,'retryTip');
  }
  const row=document.createElement('div');row.className='row';body.append(row);
  for(const [k,label] of Object.entries({resolved:'처리',failed:'시간 초과',delegated:'분담'})){
    const stat=document.createElement('div');stat.className='stat';
    stat.innerHTML=`<b>${state.stats[k]}</b>${label}`;row.append(stat);
  }
  para(body,`${state.day}일차 · ${modes[state.difficulty]} · 사건 시드 #${state.seed}`);
  if(end)button(body,'▶  '+(state.day+1)+'일차 출근',()=>setGame(advanceDay(state),false),'primary');
  else button(body,'↻  같은 시드로 다시 도전',retry,'primary');
  button(body,'시작 화면으로',preview);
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
