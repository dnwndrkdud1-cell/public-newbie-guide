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
export function logo(canvas) {
  use(canvas);box(1,4,10,17,INK);box(0,7,25,15,INK);box(2,6,8,4,'#f79842');
  box(2,9,21,11,'#ef8840');at(5,1,()=>documentSheet(0,0));
  box(1,11,25,11,INK);box(3,13,21,7,GOLD);box(3,13,21,1,'#fff2ab');
  box(3,18,21,2,'#ffaf46');box(6,15,5,2,PAPER);
  rim(15,0,10,11,'#ff6259');box(17,10,4,2,INK);box(18,9,2,2,'#ff6259');
  box(19,2,2,4,PAPER);box(19,7,2,2,PAPER);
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
export function cover(canvas,t) {
  use(canvas);
  const w=canvas.width,h=canvas.height;
  box(0,0,w,h,'#ffcb61');
  at(w/2,h/2,()=>{
    for(let i=0;i<18;i++){
      pen.rotate(Math.PI/9);poly([0,0,130,-7,130,13],'#ffae54');
    }
    for(let i=-4;i<5;i++){
      box(-84,i*10,29-(i%3)*4,1,'#fff2a2');
      box(50+(i%3)*4,i*10,29,1,'#fff2a2');
    }
    for(const [x,y,angle] of [[-57,5,-.4],[44,-21,.3],[-35,23,-.2],[58,-7,.45]]){
      at(x,y+Math.sin(t/380+x)*3,()=>{pen.rotate(angle);documentSheet(0,0)},1.45);
    }
    // A hand from the approval desk keeps dropping another stamped file.
    at(-58,-31+Math.floor(Math.sin(t/270)*2),()=>{
      rim(-28,0,32,11,'#643657');rim(0,0,6,11,PAPER);rim(5,1,11,9,'#f4a977');
      rim(11,-5,16,24,PAPER);box(13,-3,10,2,NAVY);box(13,1,8,1,NAVY);
      rim(16,6,8,8,PAPER,'#d43e49');box(19,8,2,4,'#d43e49');box(18,9,4,2,'#d43e49');
      box(10,2,5,4,'#ffc480');
    });
    at(55,14+Math.floor(Math.sin(t/250)*3),()=>{
      rim(-3,-1,31,11,'#397497');rim(-7,-1,5,11,PAPER);rim(-15,0,10,8,'#ffbe86');
      rim(-20,-10,11,19,'#647189');box(-18,-7,7,12,'#223558');
      box(-16,-6,3,6,'#ff6958');box(-16,1,3,2,'#ff6958');
    });
    at(0,-27+Math.floor(Math.sin(t/270)),()=>person(0,{panic:true,step:Math.sin(t/150)>0?1:-1,blink:t%3300<100}),3);
    at(25,-31,()=>{
      rim(0,0,15,16,'#ed5258');box(2,15,5,3,INK);box(3,14,3,3,'#ed5258');
      box(6,2,3,7,PAPER);box(6,11,3,2,PAPER);
    },1.3);
    shine(-29,-33);shine(36,28);shine(-39,12);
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

function windowBay(x){
  at(x,3,()=>{
    rim(0,0,78,33,'#537996','#32455f');box(2,2,74,28,'#81d7ea');
    box(2,18,74,12,'#bceff2');
    for(const [x,y] of [[6,10],[52,6],[30,15]]){
      box(x,y,13,2,PAPER);box(x+4,y-2,6,2,PAPER);
    }
    for(let i=0;i<9;i++){
      const y=19+((i*7)%9);
      box(2+i*8,y,8,30-y,'#72acc9');
      box(4+i*8,y+1,2,2,'#eaffdc');box(8+i*8,y+1,1,2,'#c6e3e3');
    }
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
function background(map){
  const canvas=document.createElement('canvas');
  canvas.width=W;canvas.height=H;use(canvas);
  box(0,0,W,H,'#3f415f');
  box(3,1,W-6,H-4,'#7aa7ab');
  box(3,4,W-6,37,'#a1d6ca');
  for(let x=8;x<W;x+=16)box(x,5,1,34,'#8bc3be');
  box(4,36,W-8,7,'#514960');box(4,36,W-8,2,'#68a6a6');
  for(const x of [34,120,254,395,484])windowBay(x);
  noticeBoard(344);noticeBoard(573);
  // Clock and shift calendar.
  rim(212,6,24,24,INK);rim(214,8,20,20,PAPER,'#805861');
  box(223,10,2,9,INK);box(223,17,6,2,INK);box(222,16,3,3,'#de6557');
  for(const x of [X-6,X+T*24])box(x,42,6,384,'#4a626e');
  for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){
    const a=X+x*T,b=Y+y*T;
    const edge=x===0||x===23||y===0||y===15;
    const c=edge?['#9fb9be','#a7c4c4']:['#e8cda4','#f2d8ae'];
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
  runner(X+8*T,Y+7*T-3,192,54,'#ce7d60','#a35d53');
  for(let i=0;i<8;i++){
    const a=cx(i+8),b=cy(7)+12;
    for(let j=-7;j<=7;j++){
      box(a-7+Math.abs(j),b+j,1,1,'#e6966f');box(a+7-Math.abs(j),b+j,1,1,'#e6966f');
    }
  }
  for(const [j,row] of [3,11].entries())for(const [i,col] of [3,10,17].entries()){
    const x=X+col*T,y=Y+row*T;
    runner(x-5,y-4,106,60,'#85aaa6','#62848d');
    workstation(x,y,j*3+i);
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
    if(!bg)bg=background(state.map);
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
    if(state.elapsed>73000){
      pen.save();pen.globalAlpha=Math.min(.18,(state.elapsed-73000)/245000);
      box(0,0,W,H,'#f97450');pen.restore();
      for(const x of [34,120,254,395,484])box(x+2,11,74,20,'#ffa05d66');
    }
    // The hands move toward six o'clock over a shift.
    box(215,9,18,18,PAPER);
    for(let h=0;h<12;h++){
      const a=Math.PI*h/6;
      box(224+7*Math.sin(a),18-7*Math.cos(a),1,1,NAVY);
    }
    for(const [length,speed] of [[5,.75],[7,9]]){
      const a=2*Math.PI*(speed*state.elapsed/120000+(length===5?.75:0));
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
        talk(a,b-53,stressed?['헉, 팀장님!','어라라?','저기요…','긴급이요!'][i]:['저장 완료!','척척!','커피 한 잔?','확인 중!'][i],camX,camX+worldW,camY+1);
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
      bubble(ax,ay,n,urgent(e),on,Math.min(1,Math.min(120000-state.elapsed,e.remainingMs)/(limits.get(e.id)||e.remainingMs)),t+500*n,small);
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
  switch(e.key){
    case 'blank':case 'rule':case 'cost':case 'percent':case 'sum':case 'rows':
      rim(-10,-8,21,16,'#267c78');box(-8,-6,17,12,'#daffe6');
      for(let i=0;i<3;i++){
        const h=3+(phase+3*i)%9;
        box(-6+i*5,5-h,3,h,['#48b9a0','#ffbc42','#ef5a54'][i]);
      }
      box(-8,-5,4,1,'#438999');box(-9,8,19,2,INK);
      if(e.key!=='rows'){
        rim(6,-12+bob,8,9,GOLD);box(9,-10+bob,2,5,'#b8653d');
      }else{
        rim(4,-11+bob,9,9,'#ed564c');box(8,-10+bob,1,4,PAPER);box(8,-5+bob,1,1,PAPER);
      }
      return;
    case 'mic':
      rim(-4,-7,8,12,'#767596');box(-3,-4,6,1,INK);box(-3,-2,6,1,INK);
      box(-1,4,2,5,INK);box(-5,8,10,2,INK);
      for(const side of [-1,1])for(let j=0;j<1+phase%3;j++){
        box((6+j*3)*side,-3-j,2,5+j*2,j%2===0?'#e94850':GOLD);
      }
      return;
    case 'priority':case 'instant':case 'deadline':case 'room':case 'meeting':case 'date':
      rim(-10,-8,20,18,PAPER);box(-9,-7,18,5,'#e74c55');
      for(const x of [-6,4])rim(x,-10,3,5,'#a9d5e2');
      if(e.source==='upstream'){
        box(-2,0,4,5,'#ee5745');box(-2,6,4,2,'#ee5745');
      }else digits(e.key==='date'?30:31,-7,-1,'#675063',2);
      if(phase%2)shine(8,-10,GOLD);
      return;
    case 'link':case 'privacy':case 'copies':
      rim(-5,-10-bob,12,13,'#798aa8');box(-2,-7-bob,6,9,'#f2d3a4');
      box(3,-4,5,6,'#f2d3a4');rim(-9,-2,19,13,GOLD);
      box(-8,0,17,2,'#fff0a8');box(-2,2,5,4,INK);box(-1,6,3,3,INK);
      box(1,4,1,1,PAPER);return;
    case 'print':case 'scan':case 'queue':
      printer(0,11);box(-5,6,10,phase+2,PAPER);box(-4,6,8,1,NAVY);
      if(phase>2)box(-4,9,5,1,NAVY);return;
    case 'ai':
      box(-1,-11,2,6,INK);rim(-3,-13,6,5,phase%2?GOLD:'#ff5353');
      rim(-12,-3,24,8,'#8993ae');rim(-10,-6,20,16,'#8caac7');
      rim(-8,-4,16,10,INK);box(-5,-2,3,4,MINT);box(2,-2,3,4,MINT);
      box(-3,3,6,1,'#ff7c72');box(4,7,3,1,PAPER);return;
    case 'returned':case 'stamp':case 'approval':case 'route':case 'deputy':
      rim(-10,1,19,10,PAPER);box(-8,4,14,1,'#8dabcb');box(-8,6,7,1,'#8dabcb');
      rim(1,4,5,5,'#ff8676','#c54847');
      at(0,-(phase>2?4:0),()=>{
        rim(-7,-2,15,6,'#bf384c');box(-6,2,13,1,'#ff8063');
        rim(-3,-8,7,8,'#954151');rim(-4,-9,9,5,'#ed7259');
        box(-2,-8,3,1,'#ffb375');
      });
      if(phase===0)shine(9,-4);return;
    case 'bus':
      rim(-12,-6+bob,24,14,GOLD);box(-11,-4+bob,22,6,'#477493');
      for(let i=0;i<3;i++)box(-10+i*7,-3+bob,5,4,'#afeded');
      for(const x of [-9,4])rim(x,5,6,6,'#7a6e85');
      box(9,3+bob,2,2,PAPER);return;
    case 'license':case 'legacy':case 'freeze':case 'vacancy':
      rim(-11,-9,22,16,'#6c86a7');rim(-9,-7,18,12,'#24426c');
      box(-3,7,6,2,INK);box(-7,9,14,2,INK);
      if(e.key==='legacy'){
        box(-7,-2,14,3,INK);box(-7,-2,11+phase%2,2,MINT);
      }else{
        for(let k=-3;k<=3;k++){
          box(k,-2+k,2,2,'#ff8974');box(k,-2-k,2,2,'#ff8974');
        }
      }
      box(6,5,2,1,phase%2?GOLD:INK);
      if(phase<3){box(10,-11-bob,3,2,GOLD);box(12,-13-bob,2,2,'#ff634f')}
      return;
    case 'memo':case 'notice':case 'reply':case 'file':
      rim(-11,-4,22,14,'#ef8663');
      for(let i=0;i<10;i++)box(-10+i,-4+Math.floor(i*.7),20-i*2,1,'#fff5ce');
      documentSheet(-5,-9+bob);
      rim(3,-2,9,10,'#e74c55');box(7,0,1,4,PAPER);box(7,5,1,1,PAPER);
      return;
    default:
      documentSheet(-4,-6+bob);
  }
}
