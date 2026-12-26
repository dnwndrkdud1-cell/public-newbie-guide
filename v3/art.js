// All pixel art is drawn on an integer grid. One office tile is 24 pixels.
const INK='#28263e', PAPER='#fffae6', NAVY='#424568', GOLD='#ffcf52', MINT='#55f4cb';
let pen;
function use(surface) {
  pen=surface.getContext('2d');
  pen.imageSmoothingEnabled=false;
}
function box(x,y,w,h,c){
  pen.fillStyle=c; pen.fillRect(Math.round(x),Math.round(y),w,h);
}
function rim(x,y,w,h,c,border=INK){
  box(x,y,w,h,border); box(x+1,y+1,w-2,h-2,c);
}
function at(x,y,draw,scale=1) {
  pen.save(); pen.translate(Math.round(x),Math.round(y)); pen.scale(scale,scale);
  draw(); pen.restore();
}
function poly(points,c) {
  pen.fillStyle=c; pen.beginPath();
  for(let i=0;i<points.length;i+=2)pen.lineTo(points[i],points[i+1]);
  pen.closePath();pen.fill();
}
function shine(x,y,c=PAPER) {
  box(x+2,y,1,5,c);box(x,y+2,5,1,c);
}
function documentSheet(x,y,color=PAPER){
  rim(x,y,10,12,color);box(x+2,y+2,5,1,'#77a2bc');
  box(x+2,y+4,6,1,'#a4bccc');box(x+2,y+6,3,1,'#a4bccc');
  box(x+6,y+8,2,2,'#ff7362');
}
// The AX pilot is a little desk terminal with a status LED and retractable antenna.
function bot(x,y,t,alert=false){
  at(x,y,()=>{
    const accent=alert?'#ff7659':'#67fad0', blink=t%3000<120;
    rim(-2,-11,4,6,'#81bed2');rim(-3,-13,6,5,accent);
    rim(-13,-3,26,8,'#4a6b9d');
    box(-12,-2,2,4,accent);box(10,-2,2,4,accent);
    rim(-10,-7,20,16,'#83afc9');box(-8,-6,16,11,'#eff7ed');
    rim(-8,-4,16,10,'#183751');
    box(-5,-2,3,blink?1:4,accent);box(2,-2,3,blink?1:4,accent);
    box(-2,alert?2:3,4,1,accent);box(4,6,3,1,'#ff7767');box(-7,6,7,1,'#537599');
  });
}
export function logo(canvas){
  use(canvas);bot(13,14,700);
}
function laptop(x,y,t,danger=false){
  at(x,y,()=>{
    rim(-13,-9,26,17,'#7e95bb');box(-11,-7,22,13,'#192f50');
    const c=danger?'#ff8066':MINT;
    for(const [j,bits] of [2,5,7,5,5].entries()){
      for(let i=0;i<3;i++)if(bits&(4>>i))box(-6+i*2,-6+j*2,2,2,c);
    }
    box(2,-6,6,2,c);box(4,-5,2,8,c);box(2,2,6,2,c);
    rim(-15,7,30,4,'#b6d4e4');box(-4,8,8,1,'#6384a2');
    if(t%1300<630)box(9,8,3,1,c);
  });
}
function calendar(x,y,n){
  at(x,y,()=>{
    rim(-12,-10,24,21,PAPER);
    box(-11,-9,22,5,'#f66260');
    for(const i of [-7,5])rim(i,-12,3,6,'#bcc4ce');
    digits(n,n>9?-7:-3,-2,INK,2);
  });
}
function badgeShield(x,y,alert=false){
  at(x,y,()=>{
    for(let i=0;i<10;i++){
      const w=9-Math.max(0,i-4);
      box(-w,i*2-8,w*2,2,INK);box(-w+2,i*2-8,w*2-4,2,alert?'#e44848':'#228ab2');
    }
    box(-9,-9,18,2,INK);box(-6,-7,12,1,alert?'#ffa278':MINT);
    if(alert){box(-1,-5,3,7,PAPER);box(-1,3,3,2,PAPER)}
    else{rim(-3,-4,6,6,'#346c99',PAPER);box(-4,0,8,5,PAPER);box(-1,1,2,2,INK)}
  });
}
const people=[
  // Hair, reflected light, skin, cheek shade, coat, fabric shadow
  ['#32304d','#59577a','#ffcc90','#ed8c66','#386fab','#24437a'],
  ['#995039','#de8850','#ffda9a','#e6916c','#73c5ae','#347a80'],
  ['#41335b','#755887','#ebad7b','#c67054','#bb91ec','#7355aa'],
  ['#833e54','#c86061','#ffce98','#e58369','#ff9261','#b85455'],
  ['#423553','#706184','#f7bd80','#d4815a','#f6c751','#bf7842'],
  ['#47415c','#9091ac','#ffdfb9','#f2977c','#734063','#4a324f'],
  ['#304c69','#549bc7','#ffcd91','#df855e','#499c99','#38597b']
];
function face(n,back,blink,panic,turn){
  const [hair,light,skin,shade]=people[n];
  if(n===2||n===4){rim(-10,4,20,12,hair);box(5,14,5,2,INK)}
  if(n===3){rim(-5,-4,9,6,hair);box(-3,-3,4,1,light)}
  box(-6,0,12,16,INK);box(-8,2,16,12,INK);box(-9,4,18,7,INK);
  box(-8,4,16,6,hair);box(-7,3,14,9,hair);box(-5,1,10,4,hair);
  box(-6,2,12,2,hair);box(-5,2,6,1,light);box(-7,4,3,1,light);box(3,3,2,1,light);
  if(back){
    box(-6,10,12,4,hair);box(-4,13,8,2,hair);
    if(n===0){box(-3,14,6,1,shade);box(-7,1,4,2,hair)}
    return;
  }
  box(-6,8,12,6,skin);box(-5,14,10,1,shade);
  box(-8,10,16,3,INK);box(-7,10,14,2,shade);box(-6,8,12,5,skin);
  box(-6,7,12,1,shade);box(-6,6,12,1,skin);
  if(n===0||n===1||n===5){
    box(-7,6,6,2,hair);box(-7,8,3,1,hair);box(-2,5,4,2,hair);
    box(5,5,2,4,hair);box(4,5,2,2,hair);
    box(-7,0,4,2,INK);box(-6,1,3,2,hair);
  }else{
    box(-6,5,12,3,hair);box(-6,8,2,1,hair);box(0,7,1,1,shade);box(3,7,1,1,skin);
  }
  at(turn,0,()=>{
    box(-5,12,2,1,shade);box(4,12,2,1,shade);
    for(const x of [-4,1]){
      if(n===0||n===4){
        rim(x-1,9,5,4,'#ffe9bd');box(x,10,1,1,PAPER);
      }
      box(x+1,blink?11:10,1,blink?1:2,INK);
    }
    if(n===0||n===4)box(-1,10,2,1,INK);
    if(n===5){box(-5,7,3,1,INK);box(-3,8,2,1,INK);box(2,8,2,1,INK);box(4,7,2,1,INK)}
    if(n===6){box(-9,8,2,5,'#8ca4c0');box(-7,12,2,2,'#716484');box(-5,13,3,1,INK);box(-3,12,2,2,'#526b86')}
    if(panic){
      box(-1,13,3,2,'#7a3144');box(0,14,1,1,'#fb7364');
      box(-4,7,3,1,INK);box(2,7,3,1,INK);
      box(7,6,2,4,'#419bd1');box(6,8,4,2,'#419bd1');box(7,7,1,2,'#cdfafe');
    }else box(-1,13,2,1,'#943f49');
  });
}
function person(n,{step=0,back=false,turn=0,blink=false,panic=false,sitting=false}={}){
  const [,,skin,shade,coat,dark]=people[n];
  for(const side of [-1,1]){
    const x=side<0?-5:1, y=step===side?21:23;
    rim(x,20,5,y-14,NAVY);box(x+(turn<0?-1:0),y+2,5,2,INK);
    box(x+1,y+2,2,1,'#736484');
  }
  box(-5,15,10,9,INK);box(-6,16,12,6,INK);
  box(-4,16,8,6,dark);box(-4,16,8,5,coat);box(-4,16,8,1,'#93cced');
  if(!back)at(turn,0,()=>{
    box(-2,16,4,3,PAPER);box(-1,18,2,3,n===0?'#ff665b':PAPER);
    box(-1,16,2,1,n===0?'#c63f52':'#5a86bb');box(2,19,2,2,GOLD);
  });
  else box(-3,16,6,1,dark);
  for(const side of [-1,1]){
    const x=side<0?-8:4, y=sitting?15:16+(step===side?1:0);
    rim(x,y,5,7,dark);box(x+1,y+1,3,3,coat);box(x+1,y+4,3,1,PAPER);
    box(x+1,y+5,3,1,shade);box(x+1,y+4,2,2,skin);
  }
  at(0,step?0:1,()=>face(n,back,blink,panic,turn));
}
export function portrait(canvas,n=0,panic=true){
  use(canvas);pen.clearRect(0,0,canvas.width,canvas.height);
  at(16,5,()=>person(n,{panic}),1.45);
}
export function cover(canvas,t){
  use(canvas);const w=canvas.width,h=canvas.height;
  box(0,0,w,h,'#15456a');
  for(let i=0;i<11;i++){
    const y=3+i*11;
    box(0,y,w,1,'#275a7d');box(8+i*15,0,1,h,'#275a7d');
    const k=Math.floor((t/50+i*19)%175)-15;
    box(k,y,13,1,i%2?'#4c8b9e':'#3684ac');
    box(k+12,y-1,2,3,'#8de9df');
  }
  at(w/2,h/2,()=>{
    for(let i=0;i<16;i++){
      pen.rotate(Math.PI/8);poly([0,2,104,-6,98,4],'#89fae319');
    }
    for(const [x,y,a] of [[-65,-24,-.25],[47,-22,.26],[-36,5,.3],[34,-8,-.3]]){
      at(x,y+Math.sin(t/380+x)*3,()=>{pen.rotate(a);documentSheet(0,0)},1.32);
    }
    at(-22,-28+Math.floor(Math.sin(t/300)),()=>person(0,{panic:true,blink:t%3200<90}),2.6);
    at(19,-11+Math.floor(Math.sin(t/315)*2),()=>bot(0,0,t),1.75);
    at(15,19,()=>laptop(0,0,t),1.68);
    at(-52,17,()=>badgeShield(0,0,true),1.18);
    at(53,15,()=>calendar(0,0,12),1.04);
    for(const [x,y] of [[-44,-27],[38,-26],[30,4]])shine(x,y,t%1000<500?GOLD:PAPER);
  });
}
function plant(x,y,variant=0){
  at(x,y,()=>{
    box(-8,-2,16,3,'#59445e69');
    rim(-6,-9,12,9,'#cc6752');rim(-7,-10,14,4,'#eb945d');
    box(-4,-6,2,4,'#fda765');box(-5,-9,6,1,'#ffcf8d');
    box(-1,-18,2,9,'#226467');
    for(const [a,b] of [[-7,-18],[1,-20],[-4,-23],[3,-16],[-9,-14],[-4,-16],[-1,-13]]){
      box(a,b+1,7,4,'#23505c');box(a+1,b,5,6,'#23505c');
      box(a+1,b+1,5,3,variant?'#3bb196':'#62ae6a');
      box(a+1,b+1,3,1,variant?'#7ae7b2':'#a9dc70');
    }
  });
}
function monitor(x,y,variant){
  at(x,y,()=>{
    box(-5,-2,11,2,INK);box(-2,-5,5,4,INK);box(-1,-4,3,3,'#717794');
    rim(-9,-16,18,13,'#505678');box(-8,-15,16,1,'#a3b6c8');
    box(-7,-14,14,9,'#253350');box(-6,-13,12,7,variant===2?'#ea7c74':'#65b4cf');
    box(-6,-13,12,1,'#b1ece3');box(-5,-11,4,4,'#daf5e4');
    box(0,-11,5,1,PAPER);box(0,-9,3,1,'#47679a');box(5,-4,2,1,MINT);
  });
}
function mug(x,y,c) {
  rim(x+3,y-5,4,4,c);rim(x,y-6,6,7,c);
  box(x+1,y-5,4,1,'#863f46');box(x+1,y-4,1,3,PAPER);
}
function books(x,y){
  for(const [i,c] of ['#517cbb','#e57862','#5bc4a7'].entries()){
    rim(x+(i%2),y-i*4,12,5,c);box(x+2+(i%2),y+2-i*4,9,1,'#ffe3b5');
  }
}
function printer(x,y) {
  at(x,y,()=>{
    rim(-8,-22,17,15,'#737997');documentSheet(-5,-24);
    rim(-11,-15,22,15,'#99adbe');box(-10,-14,20,5,'#e3f2eb');
    rim(-7,-7,14,6,'#515675');box(-5,-5,10,5,PAPER);
    box(-4,-4,6,1,'#7d9bb0');box(5,-12,3,2,'#4fad91');box(1,-12,2,2,'#e56158');
  });
}
function cabinet(x,y,w=24) {
  rim(x,y-30,w,30,'#757c94');box(x+1,y-29,w-2,4,'#d5e4dc');
  for(let i=0;i<3;i++){
    const top=y-25+i*8;
    rim(x+1,top,w-2,9,'#a6bccc','#4e5874');
    box(x+2,top+1,w-4,1,'#dcebe7');box(x+6,top+3,w-12,3,'#5c6584');box(x+7,top+3,w-14,1,PAPER);
  }
}
function desk(x,y,w,variant=0) {
  box(x+1,y-1,w+2,3,'#61435555');
  rim(x+1,y-14,w-2,14,'#a45647');
  box(x+3,y-12,w-6,10,'#c27850');box(x+3,y-5,w-6,2,'#d99059');
  for(const side of [x+2,x+w-13]){
    rim(side,y-12,11,12,'#eca864','#77424a');box(side+1,y-5,9,1,'#b7624d');
    box(side+4,y-7,3,1,'#85404c');box(side+4,y-3,3,1,'#85404c');
  }
  rim(x,y-23,w,16,'#b76c51');box(x+1,y-22,w-2,12,'#e79b63');
  box(x+1,y-21,w-2,10,'#f6b976');box(x+2,y-21,w-4,1,'#ffe296');
  box(x+1,y-11,w-2,2,'#ffd186');
  if(w>=24){
    const mx=x+Math.floor(w/2);
    monitor(mx,y-16,variant);
    rim(mx-8,y-15,16,5,'#c1c5cd','#64556a');
    for(let i=0;i<6;i++)box(mx-6+i*2,y-14,1,2,'#77758e');
    if(w>=44){
      mug(mx+11,y-13,variant%2?'#ef7665':'#73bfbe');
      if(variant%2) books(mx-22,y-16);
      else documentSheet(mx-21,y-22);
    }
    if(w>62)books(x+w-15,y-18);
  }
}

const T=24, W=648, H=432, X=36, Y=42;
const cx=x=>X+x*T+12, cy=y=>Y+y*T+12;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

const seasons=[
  {rug:'#537cb1',trim:'#39547e',edge:'#b2c6d7',floor:['#ecd3ae','#f3ddbf'],light:'#d4eefd',accent:'#c6e2ef',leaf:'#6099a3'},
  {rug:'#d17083',trim:'#a04d6e',edge:'#b5cebc',floor:['#efcfaa','#f9dfb7'],light:'#d7f7fc',accent:'#f6b3ca',leaf:'#81bd79'},
  {rug:'#2f918d',trim:'#246869',edge:'#9dc3c7',floor:['#dfc69b','#f1d9b4'],light:'#86e2f7',accent:'#7fe7b4',leaf:'#48926b'},
  {rug:'#c86543',trim:'#933e49',edge:'#cfb080',floor:['#edc590','#f6d6a4'],light:'#ffddb1',accent:'#f4a340',leaf:'#ba6343'}
];
const climate=m=>m===12||m<3?0:m<6?1:m<9?2:3;
function canopy(x,y,s){
  const {accent,leaf}=seasons[s];
  at(x,y,()=>{
    box(-1,-9,3,13,'#745265');
    for(const [a,b] of [[-7,-7],[-1,-5],[3,-8],[-4,-12]]){
      box(a,b,7,6,leaf);box(a-1,b+1,9,4,leaf);
      box(a,b,7,3,accent);box(a+1,b-1,4,1,accent);
      box(a+1,b,3,1,s===0?PAPER:'#ffe4b2');
    }
  });
}
function seasonalDesk(x,y,m,s){
  at(x,y,()=>{
    if(s===0){
      if(m===12){
        rim(-5,-4,10,7,'#bf7153');box(-1,-14,2,10,INK);
        for(let i=0;i<6;i++)box(-i-2,-17+i*2,5+2*i,3,i%2?'#318577':'#46a379');
        shine(-2,-21,GOLD);box(-3,-11,2,2,'#ff6859');box(3,-8,2,2,GOLD);
      }else{
        box(-4,-9,9,10,'#78a7c5');box(-6,-7,13,6,'#abcfe0');box(-5,-8,11,6,PAPER);
        box(-4,-16,9,8,PAPER);box(-5,-15,11,5,'#e5f6ff');
        box(-5,-9,11,2,'#d73648');box(2,-9,2,5,'#ed5c4b');
        box(-3,-14,1,1,INK);box(2,-14,1,1,INK);box(-1,-12,3,1,'#e79144');
        box(-4,-19,9,4,INK);box(-6,-16,13,1,INK);
      }
    }else if(s===2){
      rim(-7,-3,14,4,'#6995b8');rim(-2,-13,5,11,'#b2e0ec');
      rim(-8,-20,17,15,'#45768d');rim(-7,-19,15,13,'#94d9e5');
    }else{
      rim(-5,-5,11,6,'#df8d57');canopy(0,-8,s);
    }
  });
}
function weather(m,s,t,night){
  const rain=m===6||m===7;
  for(const x of [34,120,254,395,484]){
    for(let pane=0;pane<3;pane++){
      const a=x+4+pane*24;
      if(night)box(a,10,21,21,'#332e65bb');
      for(let i=0;i<5;i++){
        const xx=a+1+((i*13+pane*17+x)%18);
        const y=11+Math.floor((t/(rain?40:155)+i*13+x+pane*4)%16);
        if(night)box(xx,15+(i*7)%15,2,1,'#ffe2a9');
        else if(rain)box(xx,y,1,4,'#b3eafa');
        else if(s!==2)box(xx+Math.round(Math.sin(t/505+i)),y,2,2,[PAPER,'#ffadd4','#75be8a','#ff8848'][s]);
      }
    }
  }
  if(s===2)for(const x of [156,492]){
    at(x,Y+3*T+6,()=>{
      for(let i=0;i<3;i++){
        const a=t/170+i*Math.PI*2/3;
        for(let r=1;r<6;r++)box(Math.cos(a)*r,Math.sin(a)*r,2,2,'#477aa6');
      }
      box(-1,-1,3,3,PAPER);
    });
  }
}
function windowBay(x,s){
  at(x,3,()=>{
    rim(0,0,78,33,'#537996','#32455f');box(2,2,74,28,seasons[s].light);
    box(2,18,74,12,'#bceff2');
    for(const [x,y] of [[6,10],[52,6],[30,15]]){
      box(x,y,13,2,PAPER);box(x+4,y-2,6,2,PAPER);
    }
    for(let i=0;i<9;i++){
      const y=19+((i*7)%9);
      box(2+i*8,y,8,30-y,'#72acc9');
      box(4+i*8,y+1,2,2,'#eaffdc');box(8+i*8,y+1,1,2,'#c6e3e3');
    }
    canopy(10,27,s);canopy(61,28,s);
    for(const start of [5,13,44,64]){
      for(let j=0;j<25;j++)box(start+Math.floor((24-j)/3),j+3,3,'#fffde949');
    }
    for(const i of [1,25,50,74]){
      box(i,1,3,30,'#466886');box(i,1,1,30,'#d4f4e3');
    }
    for(const y of [1,4]){
      box(1,y,76,2,'#c4dedc');box(1,y+2,76,1,'#7296ac');
    }
    rim(-2,29,82,5,'#85acae','#43546d');box(0,30,78,1,'#e3f8dd');
  });
}
function noticeBoard(x){
  rim(x,5,58,29,'#a96a4e');rim(x+2,7,54,25,'#d79559','#ffd08a');
  for(const i of [0,1,2,3]){
    const px=x+6+i*12,py=10+((i*5)%7);
    box(px+1,py+1,9,12,'#bc7450');box(px,py,9,12,[PAPER,'#ffdf65','#93e5cb','#ffbeb0'][i]);
    box(px+4,py-1,2,2,'#ce4747');box(px+1,py+4,6,1,'#937987');box(px+1,py+7,4,1,'#937987');
  }
}
function rack(x,y) {
  at(x,y,()=>{
    box(-1,2,30,49,'#51406078');
    rim(0,0,28,50,'#7a4651');box(1,1,26,5,'#f6b975');
    box(2,7,24,40,'#5c465b');
    for(let j=0;j<3;j++){
      const b=18+j*14;
      for(let i=0;i<6;i++){
        const h=7+(i*5+j*7)%4,c=['#6798c4','#e26c61','#ffd66c','#86d4af','#b588bf'][(i+j)%5];
        box(3+i*4,b-h,3,h,c);box(3+i*4,b-4,3,1,'#ffe6bd');
      }
      box(1,b,26,3,'#d88e5c');box(2,b,24,1,'#ffce81');
    }
  });
}
function chair(x,y,shade){
  at(x,y,()=>{
    box(-8,-1,16,3,'#5b4b6766');
    box(-5,-4,11,3,INK);box(-1,-7,3,5,INK);
    rim(-8,-12,16,7,'#66789a');
    rim(-9,-21,18,13,'#455577');box(-7,-20,14,9,shade);
    box(-6,-19,12,1,'#b6d4d8');box(-6,-14,12,1,'#435774');
  });
}
function workstation(x,y,i){
  const shade=['#539bb3','#8b81ab','#60af9b','#d37b72','#8e90be','#539bb3'][i];
  const bottom=y+48;
  // Two desks sharing a strip of pinboard, with chairs tucked inside the footprint.
  box(x+1,y+4,97,48,'#79546455');
  box(x,y+3,96,44,'#917265');
  rim(x,y+1,96,15,shade);
  box(x+1,y+2,94,2,'#e0f0db');
  for(const j of [0,1]){
    const a=x+j*48;
    chair(a+24,y+23,shade);
    rim(a+3,y+6,8,6,j?'#ffc664':'#fff7c7','#795368');
    box(a+5,y+8,4,1,'#af6258');
    box(a+35,y+5,8,6,'#ffe68b');box(a+38,y+4,2,2,'#ed7459');
    desk(a,bottom,48,i+j);
  }
  box(x+46,y+2,4,20,'#444561');box(x+47,y+3,2,18,'#c3dfe1');
  if(i===0||i===4)plant(x+47,y+28,1);
  if(i===3||i===2)books(x+41,y+25);
  if(i===5)mug(x+45,y+24,'#f37b74');
}
function utility(x,y,left){
  box(x+1,y+4,50,47,'#72547668');
  cabinet(x,y+48,24);cabinet(x+24,y+48,24);
  rim(x-1,y+4,50,20,'#89615f');box(x,y+5,48,16,'#ebb67c');
  box(x,y+6,48,2,'#ffda9a');box(x,y+19,48,3,'#f8c686');
  if(left){
    printer(x+15,y+20);books(x+29,y+17);
    box(x+30,y+4,9,5,PAPER);box(x+32,y+6,5,1,'#8ba7bf');
  }else{
    plant(x+35,y+16);
    rim(x+2,y-3,19,23,'#475376');rim(x+3,y-2,17,7,'#c96b59');
    box(x+5,y,6,2,GOLD);box(x+16,y,2,2,MINT);
    box(x+5,y+6,13,11,INK);box(x+10,y+5,3,4,'#c5d5cf');
    mug(x+8,y+16,'#f99362');mug(x+22,y+19,'#65bfba');
  }
}
function background(map,m){
  const s=climate(m),palette=seasons[s];
  const canvas=document.createElement('canvas');
  canvas.width=W;canvas.height=H;use(canvas);
  box(0,0,W,H,'#3f415f');
  box(3,1,W-6,H-4,'#7aa7ab');
  box(3,4,W-6,37,'#a1d6ca');
  for(let x=8;x<W;x+=16)box(x,5,1,34,'#8bc3be');
  box(4,36,W-8,7,'#514960');box(4,36,W-8,2,'#68a6a6');
  for(const x of [34,120,254,395,484])windowBay(x,s);
  noticeBoard(344);noticeBoard(573);calendar(373,19,m);
  // Clock and shift calendar.
  rim(212,6,24,24,INK);rim(214,8,20,20,PAPER,'#805861');
  box(223,10,2,9,INK);box(223,17,6,2,INK);box(222,16,3,3,'#de6557');
  for(const x of [X-6,X+T*24])box(x,42,6,384,'#4a626e');
  for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){
    const a=X+x*T,b=Y+y*T;
    const edge=x===0||x===23||y===0||y===15;
    const c=edge?[palette.edge,palette.edge]:palette.floor;
    box(a,b,T,T,c[(x+y)%2]);box(a,b,24,1,'#80575828');box(a,b,1,24,'#80575822');
    box(a+1,b+1,22,1,'#ffffff35');
    if((x*11+y*7)%5===0){box(a+4,b+17,3,1,'#89645526');box(a+9,b+15,2,1,'#8964551a')}
  }
  // Sunlight is baked into the floor, never into the walking sprites.
  for(const x of [50,141,263,404,494]){
    for(let y=0;y<185;y++){
      const a=x+Math.floor(y*.33);
      box(a,42+y,49,1,'#fff9c030');box(a+54,42+y,13,1,'#fff9c033');
    }
  }
  for(const x of [0,W-30]){
    box(x,42,30,382,'#634e63');
    for(let y=44;y<423;y+=24){box(x+1,y,28,22,'#a87361');box(x+2,y,26,2,'#d29c6a')}
    for(const y of [47,98,276,327])rack(x+1,y);
    for(const y of [180,234,411])plant(x+15,y,1);
    cabinet(x+3,212);
    cabinet(x+3,269);
  }
  for(const x of [19,246,476,637])plant(x,41,1);
  for(const x of [62,132,268,568]){box(x,36,18,2,'#643f5344');plant(x+9,37)}
  box(X,Y,576,5,'#554b7135');box(X,Y,576,2,'#4c496640');
  box(X,Y,4,384,'#443e5726');
  // Fabric runners indicate the main aisle and the team tables.
  const runner=(x,y,w,h,c,edge)=>{
    rim(x,y,w,h,c,edge);box(x+2,y+2,w-4,1,edge);box(x+2,y+h-3,w-4,1,edge);
    for(let q=x+6;q<x+w-5;q+=6){
      box(q,y+1,2,1,'#ffedd08a');box(q,y+h-2,2,1,'#ffedd08a');
    }
  };
  runner(X+8*T,Y+7*T-3,192,54,palette.rug,palette.trim);
  for(let i=0;i<8;i++){
    const a=cx(i+8),b=cy(7)+12;
    for(let j=-7;j<=7;j++){
      box(a-7+Math.abs(j),b+j,1,1,'#fff2d049');box(a+7-Math.abs(j),b+j,1,1,'#fff2d049');
    }
  }
  for(const [j,row] of [3,11].entries())for(const [i,col] of [3,10,17].entries()){
    const x=X+col*T,y=Y+row*T;
    runner(x-5,y-4,106,60,'#85aaa6','#62848d');
    workstation(x,y,j*3+i);
    if(i!==1)seasonalDesk(x+48,y+19,m,s);
    if(i===1&&j===1)calendar(x+48,y+13,m);
  }
  utility(X+6*T,Y+7*T,true);
  utility(X+16*T,Y+7*T,false);
  for(const a of [X+2*T,X+8*T,X+15*T,X+21*T]){
    for(const b of [Y+2*T,Y+13*T]){
      // Floor tape makes the gaps between workstations easy to read.
      box(a+6,b+10,12,2,'#ca936f66');box(a+10,b+6,3,10,'#ca936f66');
    }
  }
  for(const x of [X,X+24*T-3])box(x,Y,3,384,'#242d4e21');
  box(0,H-6,W,2,'#e7ae76');box(0,H-4,W,4,'#70455c');
  return canvas;
}
function digits(value,x,y,c,scale=2){
  const patterns=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
  const str=String(value);
  for(let i=0;i<str.length;i++){
    for(let b=0;b<5;b++)for(let a=0;a<3;a++){
      if(patterns[str[i]][b]&(4>>a))box(x+(i*4+a)*scale,y+b*scale,scale,scale,c);
    }
  }
}
function bubble(x,y,n,danger,focus,left,t,compact){
  const color=danger?'#ff594f':'#ffcf45';
  at(x,y,()=>{
    const w=n>9?24:18;
    if(focus){box(-w/2-2,-3,w+4,23,MINT);box(-w/2-3,-1,w+6,19,MINT)}
    box(-w/2,-1,w,20,INK);box(-w/2-1,1,w+2,16,INK);
    box(-w/2+1,1,w-2,16,color);box(-w/2,2,w,14,color);
    box(-w/2+2,1,w-4,1,'#fff9bb');
    box(-4,18,8,2,INK);box(-2,20,4,2,INK);box(-2,17,4,2,color);
    digits(n,n>9?-7:-3,4,danger?PAPER:INK);
    box(-w/2+1,15,w-2,2,INK);box(-w/2+1,15,Math.ceil((w-2)*left),2,danger?'#ffce90':'#f17744');
    if((Math.floor(t/320)%2)===1){
      box(w/2+3,2,2,3,color);box(w/2+5,0,2,3,color);box(w/2+4,7,4,2,color);
      box(-w/2-4,2,2,3,color);box(-w/2-6,0,2,3,color);
    }
  },compact?1.35:1.15);
}
function talk(x,y,text,lo,hi,top){
  pen.font='900 11px "Malgun Gothic",sans-serif';
  const w=Math.ceil(pen.measureText(text).width)+12;
  if(y<top||x<lo+8||x>hi-8)return;
  const left=clamp(x-Math.round(w/2),lo+2,hi-w-2);
  const point=clamp(x-left-3,3,w-9);
  at(left,y,()=>{
    rim(0,0,w,19,PAPER);box(point,18,5,3,INK);box(point+1,18,3,2,PAPER);
    pen.fillStyle=INK;pen.textBaseline='top';pen.fillText(text,6,4);
  });
}
function incidentObject(px,py,e,t){
  at(px,py,()=>{
    box(-10,6,21,5,'#733e4a65');
    for(const j of [-1,1])for(const i of [-1,1]){
      const r=Math.floor(t/350)%2+12,c=e.severity===3?'#ff453e':'#fff5b1';
      box(i*r+(i>0?-4:0),j*r,6,2,c);
      box(i*r,j*r+(j>0?-4:0),2,6,c);
    }
    prop(e,t);
    if(e.remainingMs<8000)for(let i=0;i<3;i++){
      const phase=Math.floor((t/100+i*5)%14);
      box((i-1)*10,-phase,2,2,i===0?'#ff5849':GOLD);
    }
  });
}
export function officeRenderer(canvas){
  let bg,camX=0,camY=0,dx=0,dy=0,stepAt=-1000,duration=119,previous,marks=[],effects=[];
  let worldW=W,worldH=H;
  let lastSize=0;
  const shadow=(x,y)=>{box(x-10,y-3,20,4,'#3827444d');box(x-7,y-4,14,6,'#38274440')};
  function reset(state){
    if(!bg||bg.month!==state.month){bg=background(state.map,state.month);bg.month=state.month}
    previous=state.player;dx=dy=0;stepAt=-1000;effects=[];marks=[];
  }
  function hit(x,y){
    const rect=canvas.getBoundingClientRect();
    const a=camX+(x-rect.left)*worldW/rect.width,b=camY+(y-rect.top)*worldH/rect.height;
    const close=marks.filter(m=>Math.abs(m.x-a)<=18&&Math.abs(m.y-b)<=20)
      .sort((m,n)=>Math.hypot(m.x-a,m.y-b)-Math.hypot(n.x-a,n.y-b))[0];
    return close||{x:Math.floor((a-X)/T),y:Math.floor((b-Y)/T)};
  }
  function draw(state,{t,numbers,limits,selected,route,urgent,preview,reduced}){
    const player=state.player;
    const progress=reduced?1:clamp((t-stepAt)/duration,0,1);
    if(reduced){t=550;effects=[]}
    const x=cx(previous.x+(player.x-previous.x)*progress);
    const y=cy(previous.y+(player.y-previous.y)*progress);
    const small=canvas.clientWidth<530;
    const scale=small&&!preview?Math.min(1.17,canvas.clientWidth/356):Math.max(canvas.clientWidth/W,canvas.clientHeight/H);
    worldW=Math.min(W,Math.round(canvas.clientWidth/scale)||W);
    worldH=Math.min(H,Math.round(canvas.clientHeight/scale)||H);
    camX=Math.floor(clamp(x-worldW/2,0,W-worldW));camY=Math.floor(clamp(y-worldH/2,0,H-worldH));
    if(lastSize!==worldW*1000+worldH){
      canvas.width=worldW;canvas.height=worldH;lastSize=worldW*1000+worldH;
    }
    use(canvas);
    pen.save();pen.translate(-camX,-camY);
    pen.drawImage(bg,0,0);
    const callFlash=state.incidents.some(e=>e.source==='upstream')&&Math.floor(t/420)%2;
    // The red phone flashes when a report is due.
    at(275,21,()=>{
      rim(-8,-2,16,11,'#c5374d');rim(-11,-6,22,6,'#fa5b53');
      box(-9,-5,15,1,'#ffbe87');box(-3,1,6,5,INK);
      for(let i=-2;i<=2;i+=2)for(let j=2;j<=4;j+=2)box(i,j,1,1,PAPER);
      if(callFlash)for(const side of [-1,1]){
        box(13*side,-5,2,4,'#e33245');box(15*side,-8,2,3,'#e33245');
      }
    });
    if(state.meters.infrastructure<=35){
      rim(X+6*T+6,Y+7*T+6,16,12,'#bd4152');
      box(X+6*T+13,Y+7*T+7,3,6,PAPER);box(X+6*T+13,Y+7*T+14,3,2,PAPER);
    }
    const proportion=state.elapsed/state.monthDurationMs;
    const late=state.ax.overtime>=60||proportion>.78;
    if(late){
      pen.save();pen.globalAlpha=state.ax.overtime>=60?.38:Math.min(.37,(proportion-.78)*2);
      box(0,0,W,H,'#1b235a');pen.restore();
      for(const dx of [156,324,492])for(const dy of [Y+3*T+23,Y+11*T+23]){
        box(dx-44,dy-9,88,32,'#ffd7722e');
        box(dx-32,dy-6,15,11,'#aefaff66');box(dx+16,dy-6,15,11,'#aefaff66');
      }
    }
    weather(state.month,climate(state.month),t,late);
    const alarm=state.ax.securityRisk>=55||state.ax.discipline>0;
    at(342,129,()=>bot(0,Math.round(Math.sin(t/340)),t,alarm),1.1);
    at(X+16*T+32,Y+7*T+12,()=>laptop(0,0,t,alarm),.85);
    if(alarm)badgeShield(201,240,true);
    if(state.ax.automationDebt>35)books(330,335);
    // The hands move toward six o'clock over a shift.
    box(215,9,18,18,PAPER);
    for(let h=0;h<12;h++){
      const a=Math.PI*h/6;
      box(224+7*Math.sin(a),18-7*Math.cos(a),1,1,NAVY);
    }
    for(const [length,speed] of [[5,.75],[7,9]]){
      const a=2*Math.PI*(speed*proportion+(length===5?.75:0));
      for(let i=0;i<=length;i++)box(224+i*Math.sin(a),18-i*Math.cos(a),1,2,INK);
    }
    box(223,17,3,3,'#ec635c');
    // Unfinished work visibly piles up on the desks.
    const piles=Math.ceil(state.meters.backlog/10);
    for(let i=0;i<piles;i++){
      const a=X+[3,17,10,3,17,10][i%6]*T+4+(i>5?74:0);
      const b=Y+(i%6<3?3:11)*T;
      for(let j=0;j<3;j++){
        rim(a+(j%2)*2,b+21-j*3,13,6,PAPER,'#775565');
        box(a+3+(j%2)*2,b+22-j*3,7,1,'#92acc4');
      }
    }
    // The copier spits sheets, the break area's mug steams.
    const cycle=Math.floor(t/140)%14;
    box(X+6*T+10,Y+7*T+16,10,1+cycle%6,PAPER);
    box(X+6*T+11,Y+7*T+17,6,1,'#6e859a');
    for(let j=0;j<3;j++){
      const phase=(cycle+j*5)%14;
      box(X+16*T+25+Math.round(Math.sin(phase/2)),Y+7*T+9-phase,2,3,'#fff9e6d9');
    }
    let rx=player.x,ry=player.y;
    for(const dir of route){
      rx+=dir==='right'?1:dir==='left'?-1:0;
      ry+=dir==='down'?1:dir==='up'?-1:0;
      rim(cx(rx)-2,cy(ry)-2,5,5,MINT,'#326878');
    }
    for(const [i,p] of state.staff.entries()){
      const a=cx(p.x),b=cy(p.y)+9,phase=t+i*1157;
      const stressed=state.incidents.some(e=>e.detail.startsWith(p.name));
      const jump=stressed&&phase%1750<200?3:0;
      shadow(a,b);
      at(a,b-27-jump,()=>person(i+1,{panic:stressed,turn:i%2?-1:1,blink:phase%2900<140}));
      if(phase%7500<1950&&Math.abs(x-a)>40){
        talk(a,b-53,stressed?['AI가 그랬어요!','원본이요?','접속 불가!','또 야근?!'][i]:(late?['불 꺼져요…','막차가…','커피 추가!','퇴근은요?']:['근거 확인!','실험 중!','권한 요청!','검수 중!'])[i],camX,camX+worldW,camY+1);
      }
    }
    for(const e of state.incidents)incidentObject(cx(e.x),cy(e.y),e,t);
    shadow(x,y+10);
    if(progress<1){
      for(let i=0;i<3;i++){
        const r=Math.floor(progress*9)+i*3;
        box(x-dx*(7+r)+dy*(i-1)*4,y+5-dy*r+dx*(i-1)*3,3,2,'#fffbcebb');
      }
    }
    const walking=progress<1;
    at(x,y-19+(walking&&progress>.5?-1:0),()=>person(0,{
      turn:dx,back:dy<0&&walking,step:walking?(Math.floor(t/120)%2?1:-1):0,
      panic:state.meters.stress>=75,blink:t%3600<115
    }),1.12);
    const occupied=state.incidents.some(e=>e.x===player.x&&e.y===player.y);
    if(!occupied){
      const j=Math.round(Math.sin(t/180));
      at(x,y-30+j,()=>{
        box(-7,0,14,3,INK);box(-5,3,10,2,INK);box(-3,5,6,2,INK);box(-1,7,2,2,INK);
        box(-5,1,10,2,MINT);box(-3,3,6,2,MINT);box(-1,5,2,2,MINT);
      });
    }
    marks=[];
    for(const e of state.incidents){
      const a=cx(e.x),b=cy(e.y),n=numbers.get(e.id);
      let ax=clamp(a,camX+17,camX+worldW-17);
      const ay=clamp(b-37+Math.round(Math.sin(t/195+n)*2),camY+6,camY+worldH-32);
      const offscreen=ax!==a;
      if(!offscreen&&Math.abs(ax-x)<17&&Math.abs(ay+11-y+6)<19)ax+=24;
      if(offscreen){
        const edgeX=ax;
        for(let i=0;i<8&&marks.some(m=>Math.abs(m.x-ax)<25&&Math.abs(m.y-ay-11)<22);i++){
          ax+=edgeX<a?-28:28;
        }
      }
      const on=selected===e.id||Math.abs(player.x-e.x)+Math.abs(player.y-e.y)<=1;
      bubble(ax,ay,n,urgent(e),on,Math.min(1,Math.min(state.monthDurationMs-state.elapsed,e.remainingMs)/(limits.get(e.id)||e.remainingMs)),t+500*n,small);
      if(offscreen){
        const edge=ax<a?1:-1;
        for(let j=0;j<4;j++)box(ax+edge*(12+j),ay+9+j,1,8-j*2,INK);
      }
      marks.push({x:ax,y:ay+11,id:e.id},{x:a,y:b,id:e.id});
    }
    effects=effects.filter(f=>t-f.at<660);
    for(const f of effects){
      const dt=(t-f.at)/660;
      for(let i=0;i<11;i++){
        const angle=2*Math.PI*i/11;
        const a=cx(f.p.x)+Math.cos(angle)*dt*41,b=cy(f.p.y)+Math.sin(angle)*dt*40-10+dt*dt*27;
        if(i%3===0)shine(a,b,f.ok?PAPER:'#fa7f59');
        else box(a,b,3,4,f.ok?[MINT,GOLD][i%2]:['#ff6b59','#734761'][i%2]);
      }
    }
    pen.restore();
  }
  return {reset,draw,hit,
    step(from,to,t,ms){previous=from;stepAt=t;duration=ms;dx=to.x-from.x;dy=to.y-from.y},
    effect(p,ok,at){effects.push({p,ok,at})}
  };
}

// Each mishap leaves its own animated prop at the actual incident tile.
function prop(e,t){
  const phase=Math.floor(t/150)%6;
  const bob=Math.round(Math.sin(t/180));
  if(/보안|개인정보|반출|권한|망분리|업무망|마스킹|실명란|점검단|징계|감사/.test(e.title)){badgeShield(0,0,true);return}
  if(/민원|전화|회신|시범 창구|상담 종료|다른 사람의 답변|안내부터|읽어 주지/.test(e.title)){
    rim(-9,-4,18,12,'#d53656');rim(-11,-8-bob,22,6,'#ff765b');rim(-4,-1,8,7,PAPER);
    box(-2,1,4,3,NAVY);if(phase%2)shine(8,-12,GOLD);return;
  }
  const icon=
    /계정|검색창|과잉 수집/.test(e.title)?'lock':
    /녹음|시연 투어|회의 요약/.test(e.title)?'mic':
    /접속 불가|멈춘 화면|유지보수|비상 알림/.test(e.title)?'freeze':
    /양식|공문|복사 붙여넣기|매뉴얼/.test(e.title)?'print':
    /파일|증빙|공개 설명서|안내문|그림 한 장|로그가/.test(e.title)?'file':
    /휴가|교육장|야근|당직표|퇴근/.test(e.title)?'date':
    /예산|퍼센트|백 점|학습량|절감 시간 수거반|만족도|의회 자료/.test(e.title)?'rows':
    /챗봇|로봇|모델|프롬프트|환각|봇 작명|말투|발명하는 AI/.test(e.title)?'bot':
    e.source==='upstream'?'stamp':'laptop';
  switch(icon){
    case 'bot':bot(0,bob,t,true);return;
    case 'rows':
      rim(-10,-8,21,16,'#267c78');box(-8,-6,17,12,'#daffe6');
      for(let i=0;i<3;i++){
        const h=3+(phase+3*i)%9;
        box(-6+i*5,5-h,3,h,['#48b9a0','#ffbc42','#ef5a54'][i]);
      }
      box(-8,-5,4,1,'#438999');box(-9,8,19,2,INK);
      rim(4,-11+bob,9,9,'#ed564c');box(8,-10+bob,1,4,PAPER);box(8,-5+bob,1,1,PAPER);return;
    case 'mic':
      rim(-4,-7,8,12,'#767596');box(-3,-4,6,1,INK);box(-3,-2,6,1,INK);
      box(-1,4,2,5,INK);box(-5,8,10,2,INK);
      for(const side of [-1,1])for(let j=0;j<1+phase%3;j++){
        box((6+j*3)*side,-3-j,2,5+j*2,j%2===0?'#e94850':GOLD);
      }
      return;
    case 'date':
      rim(-10,-8,20,18,PAPER);box(-9,-7,18,5,'#e74c55');
      for(const x of [-6,4])rim(x,-10,3,5,'#a9d5e2');
      if(e.source==='upstream'){
        box(-2,0,4,5,'#ee5745');box(-2,6,4,2,'#ee5745');
      }else digits(30,-7,-1,'#675063',2);
      if(phase%2)shine(8,-10,GOLD);
      return;
    case 'lock':
      rim(-5,-10-bob,12,13,'#798aa8');box(-2,-7-bob,6,9,'#f2d3a4');
      box(3,-4,5,6,'#f2d3a4');rim(-9,-2,19,13,GOLD);
      box(-8,0,17,2,'#fff0a8');box(-2,2,5,4,INK);box(-1,6,3,3,INK);
      box(1,4,1,1,PAPER);return;
    case 'print':
      printer(0,11);box(-5,6,10,phase+2,PAPER);box(-4,6,8,1,NAVY);
      if(phase>2)box(-4,9,5,1,NAVY);return;
    case 'stamp':
      rim(-10,1,19,10,PAPER);box(-8,4,14,1,'#8dabcb');box(-8,6,7,1,'#8dabcb');
      rim(1,4,5,5,'#ff8676','#c54847');
      at(0,-(phase>2?4:0),()=>{
        rim(-7,-2,15,6,'#bf384c');box(-6,2,13,1,'#ff8063');
        rim(-3,-8,7,8,'#954151');rim(-4,-9,9,5,'#ed7259');
        box(-2,-8,3,1,'#ffb375');
      });
      if(phase===0)shine(9,-4);return;
    case 'freeze':
      rim(-11,-9,22,16,'#6c86a7');rim(-9,-7,18,12,'#24426c');
      box(-3,7,6,2,INK);box(-7,9,14,2,INK);
      for(let k=-3;k<=3;k++){
        box(k,-2+k,2,2,'#ff8974');box(k,-2-k,2,2,'#ff8974');
      }
      box(6,5,2,1,phase%2?GOLD:INK);
      if(phase<3){box(10,-11-bob,3,2,GOLD);box(12,-13-bob,2,2,'#ff634f')}
      return;
    case 'file':
      rim(-11,-4,22,14,'#ef8663');
      for(let i=0;i<10;i++)box(-10+i,-4+Math.floor(i*.7),20-i*2,1,'#fff5ce');
      documentSheet(-5,-9+bob);
      rim(3,-2,9,10,'#e74c55');box(7,0,1,4,PAPER);box(7,5,1,1,PAPER);
      return;
    default:
      laptop(0,0,t,phase%2===1);
  }
}
