// Cenarios separados em camadas transparentes, para o jogo mover cada uma com profundidade.
const CAMADAS={};
// corta a borda vazia de uma figura
const recorte=(c,pad=6)=>{const d=c.getImageData(0,0,W,H).data;let x0=W,y0=H,x1=0,y1=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>6){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);const w=Math.min(W,x1+pad)-x0,h=Math.min(H,y1+pad)-y0,o=cv(w,h);o.drawImage(c.canvas,-x0,-y0);o.caixa=[x0,y0,w,h];return o};

// ---------- ceus ----------
CAMADAS['ceu-noite']=()=>{seed(5);const c=cv();c.fillStyle=grad(c,[[0,'#050a1a'],[.35,'#0d1a33'],[.6,'#2a2038'],[.74,'#5a2a26']]);c.fillRect(0,0,W,H);stars(c,420,640);moon(c,1560,215,92);clouds(c,{sc:[2.6,5],off:3,lo:.55,hi:.95,col:[14,22,42],a:.6,y0:-.2,y1:.72});clouds(c,{sc:[3,8],off:9,lo:.5,hi:.85,col:[150,70,45],a:.5,y0:.35,y1:.85});return c};
CAMADAS['ceu-dia']=()=>{seed(6);const c=cv();c.fillStyle=grad(c,[[0,'#2b1a33'],[.25,'#5b2a3c'],[.5,'#b4512c'],[.68,'#f0a848']]);c.fillRect(0,0,W,H);glow(c,1240,720,760,'255,190,90',.75);glow(c,1240,720,190,'255,235,170',.9);clouds(c,{sc:[2.4,6],off:13,lo:.46,hi:.82,col:[58,24,42],a:.8,y0:-.2,y1:.7});clouds(c,{sc:[3,10],off:19,lo:.5,hi:.85,col:[255,170,90],a:.4,y0:.25,y1:.8});return c};
CAMADAS['ceu-tempestade']=()=>{seed(8);const c=cv();c.fillStyle=grad(c,[[0,'#0b151d'],[.3,'#1d3440'],[.6,'#4a6a72']]);c.fillRect(0,0,W,H);clouds(c,{sc:[2.4,4],off:21,lo:.4,hi:.75,col:[10,18,26],a:.95,y0:-.3,y1:.62});clouds(c,{sc:[4,9],off:30,lo:.52,hi:.85,col:[150,180,186],a:.35,y0:-.1,y1:.6});return c};
CAMADAS['ceu-fogo']=()=>{seed(12);const c=cv();c.fillStyle=grad(c,[[0,'#16070a'],[.3,'#4e130f'],[.55,'#b23c17'],[.68,'#f08a2c']]);c.fillRect(0,0,W,H);clouds(c,{sc:[2.5,4.5],off:41,lo:.42,hi:.74,col:[26,7,9],a:.95,y0:-.3,y1:.68});clouds(c,{sc:[4,10],off:50,lo:.5,hi:.8,col:[255,130,50],a:.35,y0:.2,y1:.7});glow(c,1300,640,900,'255,110,30',.4);return c};
CAMADAS['ceu-lua']=()=>{seed(15);const c=cv();c.fillStyle=grad(c,[[0,'#04060f'],[.45,'#141a30'],[.75,'#2c2836']]);c.fillRect(0,0,W,H);stars(c,300,600);moon(c,960,560,330);clouds(c,{sc:[2.2,6],off:33,lo:.5,hi:.9,col:[16,18,32],a:.75,y0:-.1,y1:.95});return c};

// ---------- acampamento ----------
// Sentado no chão, de perfil, com a perna em uma forma só (sem quebra no contorno).
const sentado=(c,{poc='#8c2a1f',st='#e0b96a',mate,hatC,skin,mulher,lenco='#b3261a'}={})=>{
 blob(c,[[-34,-26],[4,-40],[34,-52],[50,-50],[55,-38],[52,-20],[54,-9],[40,-8],[36,-24],[10,-8],[-30,-4]],'#5b5148',.9);
 blob(c,[[37,-15],[54,-15],[58,-8],[70,-4],[71,1],[37,1]],'#1c1310',.7);
 c.save();c.beginPath();spl(c,[[-10,-116],[9,-116],[20,-106],[31,-76],[42,-52],[30,-32],[4,-12],[-26,-2],[-46,-4],[-46,-26],[-36,-62],[-20,-106]],.8);c.fillStyle=poc;c.fill();c.clip();
 [[-34,4,st],[-27,7,'#1f0f10'],[-17,4,st]].forEach(([y,h,k])=>{c.fillStyle=k;c.beginPath();c.moveTo(-70,y+10);c.quadraticCurveTo(0,y+10,70,y-34);c.lineTo(70,y-34+h);c.quadraticCurveTo(0,y+10+h,-70,y+10+h);c.fill()});
 c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=2;[-24,-8,8,22].forEach(x=>{c.beginPath();c.moveTo(x*.35,-114);c.quadraticCurveTo(x*.9,-70,x*1.4,-10);c.stroke()});c.restore();
 limb(c,[[10,-102,14],[28,-76,11],[49,-82,7]],poc);c.fillStyle=skin??'#b5794f';c.beginPath();c.arc(50,-83,4.8,0,7);c.fill();
 if(mate){blob(c,[[47,-96],[56,-96],[59,-88],[52,-81],[45,-88]],'#6d3f1d');line(c,[[53,-95],[47,-108]],1.8,'#d9d2c0')}
 if(mulher){blob(c,[[-10,-133],[-2,-146],[9,-144],[15,-132],[12,-118],[0,-111],[-15,-112]],'#d8c7a4');blob(c,[[3,-138],[11,-137],[15,-129],[11,-120],[3,-121]],'#a86f4a')}else head(c,1,-130,{hatC,skin,scarf:lenco})};
const FX=1240,FY=880,LF={x:FX,y:FY-60};
CAMADAS['acampamento-fundo']=()=>{seed(5);const c=cv();jarau(c,1330,740,430,235,'#1a1626',5);hills(c,735,26,3,2,'#120f1a');mist(c,735,130,[150,80,60],.3,4);
 [[1660,800,1.25,true,'#5a3d28'],[1820,812,1.35,true,'#3b2a22'],[880,800,1.2,false,'#6b4a30']].forEach(([x,y,s,f,k])=>lit(c,o=>at(o,x,y,s,q=>horse(q,{pose:'stand',col:k}),f),{amb:'#2a2434',lights:[{...LF,r:900,c:'190,90,40',a:.6}],L:{...LF,cx:x,cy:y-110},rim:4,rimA:.6}));
 seed(77);tree(c,560,800,95,24,-1.57,0,'#0a0912');hills(c,800,14,4,7,'#0e0b10');glow(c,FX,FY+20,640,'200,85,25',.5,'source-atop');glow(c,FX,FY+25,300,'255,140,50',.35,'source-atop');
 seed(4);grass(c,815,900,38,x=>{const k=cl(1-Math.abs(x-FX)/800);return`rgb(${20+k*105|0},${14+k*48|0},${15+k*14|0})`});return c};
const lenha=c=>{
 lit(c,o=>{[[-70,6,60,-14],[-60,-14,72,8],[-30,12,34,-22]].forEach(([a,b,d,e])=>line(o,[[FX+a,FY+b],[FX+d,FY+e]],19,'#6b4327'))},{amb:'#5a3a26',lights:[{x:FX,y:FY-20,r:200,c:'255,140,60'}],L:{x:FX,y:FY-60,cx:FX,cy:FY+40},rim:5});
 for(let i=0;i<14;i++){const a=i/14*6.28;blob(c,[[-13,2],[-8,-9],[5,-10],[13,0],[7,8],[-8,8]].map(([u,v])=>[FX+Math.cos(a)*112+u*1.3,FY+16+Math.sin(a)*30+v*1.2]),Math.sin(a)<0?'#6b3a22':'#1d1416')}};
CAMADAS['campo-lenha']=()=>{const c=cv();lenha(c);return c};
CAMADAS['acampamento-roda']=()=>{const c=cv();
 [[1035,858,1.62,false,{poc:'#4b4a63',mulher:1,st:'#c9b994'}],[1440,858,1.62,true,{poc:'#3f5a4c',mate:1}]].forEach(([x,y,s,f,o1])=>lit(c,o=>at(o,x,y,s,q=>sentado(q,o1),f),{amb:'#2b2230',lights:[{...LF,r:640,c:'255,170,95',a:1}],L:{...LF,cx:x,cy:y-90},rim:5}));
 lenha(c);return c};
CAMADAS['acampamento-frente']=()=>{const c=cv();
 [[845,1000,2.3,false,{poc:'#8c2a1f',lenco:null}],[1650,1004,2.35,true,{poc:'#5a3a28',st:'#cdbb8a',lenco:null,hatC:'#1d1a20'}]].forEach(([x,y,s,f,o1])=>lit(c,o=>at(o,x,y,s,q=>sentado(q,o1),f),{amb:'#1d1722',lights:[{...LF,r:640,c:'255,150,80',a:.85}],L:{...LF,cx:x,cy:y-130},rim:7,blur:1}));
 c.fillStyle=grad(c,[[0,'rgba(6,5,9,0)'],[1,'rgba(6,5,9,.95)']],930,1080);c.fillRect(0,930,W,150);return c};
CAMADAS['capim-frente']=()=>{seed(6);const c=cv();grass(c,1085,1500,120,()=>R()<.08?'#2a1a14':'#070609',{w:5});return c};

// ---------- lugares da campanha (noite, luz fria) ----------
const FRIO={amb:'#3a4a54',L:{x:800,y:100,cx:1300,cy:520},rimC:'140,190,205',rim:4,rimA:.7,rimR:1500};
const chao=(c,y=605)=>{seed(3);hills(c,y,10,5,1,'#131d20')};
const pasto=(c,luz=9999,y=628)=>{seed(3);grass(c,y,1500,36,x=>{const k=cl(1-Math.abs(x-luz)/220);return`rgb(${16+k*110|0},${27+k*48|0},29)`})};
const cruz=(o,x,y,h,t=0)=>{o.save();o.translate(x,y);o.rotate(t);o.fillStyle='#5c5a55';o.fillRect(-h*.06,-h,h*.12,h+6);o.fillRect(-h*.28,-h*.78,h*.56,h*.12);o.restore()};
const longe=(c,s=9)=>{jarau(c,620,560,330,150,'#263e48',s);seed(s);hills(c,545,20,3,4,'#1a2c33');mist(c,555,130,[140,170,175],.45,2)};
const casaAcesa=(c,hx,hy,s,luz=true)=>{lit(c,o=>at(o,hx,hy,s,q=>house(q)),{...FRIO,lights:luz?[{x:hx+110*s/1.35,y:hy-70,r:190,c:'255,160,60',a:.5}]:[]});if(luz){const k=s/1.35;win(c,hx+68*k,hy-122*k,88*k,68*k);glow(c,hx+112*k,hy-88*k,230*k,'255,160,50',.55)}};
const rioAte=(c)=>{const g=c.createLinearGradient(0,600,0,800);g.addColorStop(0,'#4d7480');g.addColorStop(1,'#16262c');blob(c,[[980,598],[1130,598],[1210,650],[1500,720],[1700,830],[900,830],[1010,720],[1040,650]],g,.8);c.strokeStyle='rgba(190,225,230,.35)';c.lineWidth=2;seed(4);for(let i=0;i<40;i++){const y=R(610,800),x=1080+(y-600)*R(-.4,1.6);c.beginPath();c.moveTo(x,y);c.lineTo(x+R(14,60),y);c.stroke()}};
CAMADAS['lugar-estancia']=()=>{const c=cv();longe(c);seed(31);tree(c,1735,628,100,30,-1.57,0,'#0a1216');chao(c);casaAcesa(c,1400,610,1.35);pasto(c,1510);return c};
CAMADAS['lugar-vila']=()=>{const c=cv();longe(c,4);chao(c);casaAcesa(c,1010,604,.8,false);casaAcesa(c,1290,612,1.05);casaAcesa(c,1660,622,1.3,false);seed(12);tree(c,840,610,60,15,-1.57,1,'#0a1216');pasto(c,1390);return c};
CAMADAS['lugar-mata']=()=>{const c=cv();longe(c,6);[['#1c3036',540,18,60,14],['#14242a',575,14,82,22],['#0a1317',615,9,118,34]].forEach(([k,y,n,l,w],q)=>{seed(40+q);for(let i=0;i<n;i++){const x=q==2?(i<3?R(-20,330):R(1080,1940)):R(0,W);tree(c,x,y,l*R(.8,1.15),w,-1.57+R(-.08,.08),1,k)}mist(c,y-20,170,[120,160,160],.35,q*3)});chao(c);pasto(c);return c};
CAMADAS['lugar-igreja']=()=>{const c=cv();longe(c,11);chao(c);lit(c,o=>at(o,1390,612,2.1,q=>{q.fillStyle='#8b857a';q.fillRect(-95,-88,150,88);poly(q,[[-102,-85],[-84,-132],[-40,-126],[-18,-104],[4,-96],[30,-112],[62,-85]],'#3b2f2a');q.fillStyle='#9a9387';q.fillRect(46,-150,54,150);poly(q,[[40,-148],[73,-206],[90,-172],[106,-148]],'#3b2f2a');cruz(q,73,-200,38,.12);q.fillStyle='#120e0d';q.fillRect(-36,-52,28,52);q.beginPath();q.arc(-22,-52,14,0,7);q.fill();q.fillRect(64,-126,18,30);q.beginPath();q.arc(73,-126,9,0,7);q.fill();q.fillRect(-82,-60,20,26);q.fillStyle='rgba(20,16,14,.5)';poly(q,[[10,-88],[20,-60],[14,-44],[26,-20],[8,-46]],'#1d1816')}),{...FRIO,lights:[]});seed(18);tree(c,1010,618,70,18,-1.5,1,'#0a1216');pasto(c);return c};
CAMADAS['lugar-cemiterio']=()=>{const c=cv();longe(c,13);seed(23);tree(c,1580,622,112,34,-1.62,0,'#0a1216');chao(c);lit(c,o=>{[[980,612,90,-.08],[1090,622,120,.05],[1210,612,80,.14],[1330,628,140,-.04],[1450,616,100,.1],[1700,626,130,-.1],[1830,614,90,.06]].forEach(([x,y,h,t],i)=>{if(i%3==2){o.fillStyle='#55534f';o.fillRect(x-24,y-h*.6,48,h*.6+4);o.beginPath();o.arc(x,y-h*.6,24,0,7);o.fill()}else cruz(o,x,y,h,t)})},{...FRIO,lights:[]});pasto(c);mist(c,625,120,[150,185,185],.5,5);return c};
CAMADAS['lugar-farroupilha']=()=>{const c=cv();longe(c,7);chao(c);lit(c,o=>{[[1010,612,1.5],[1290,618,2],[1640,626,2.5]].forEach(([x,y,s])=>at(o,x,y,s,q=>{poly(q,[[-52,0],[0,-86],[52,0]],'#a2977c');poly(q,[[0,-86],[52,0],[28,0]],'#7b7059');poly(q,[[-15,0],[0,-52],[15,0]],'#17110f')}));o.fillStyle='#4b3828';o.fillRect(1448,360,7,262);flag(o,1452,366,100,56)},{...FRIO,lights:[{x:1470,y:600,r:330,c:'255,150,60',a:.8}]});glow(c,1470,610,210,'255,140,50',.5);pasto(c,1470);return c};
CAMADAS['lugar-batalha']=()=>{const c=cv();longe(c,15);chao(c);lit(c,o=>{seed(9);[[960,.25,1],[1080,-.3,0],[1230,.12,1],[1390,-.18,1],[1560,.36,0],[1700,-.1,1],[1840,.28,0]].forEach(([x,a,f],i)=>{o.save();o.translate(x,628);o.rotate(a);o.fillStyle='#4b3828';o.fillRect(-3,-190,6,196);if(f)flag(o,-2,-188,70,40,i%2?'#8c2a1f':'#2f5b45');else poly(o,[[-7,-188],[0,-222],[7,-188]],'#8d8a82');o.restore()});at(o,1310,626,1.4,q=>{q.fillStyle='#33261c';q.beginPath();q.arc(-22,-22,24,0,7);q.fill();q.fillStyle='#10100f';q.beginPath();q.arc(-22,-22,15,0,7);q.fill();limb(q,[[-40,-28,20],[42,-52,14]],'#3c4242')})},{...FRIO,lights:[]});pasto(c);mist(c,600,130,[150,170,170],.45,9);return c};
CAMADAS['lugar-rio']=()=>{const c=cv();longe(c,17);chao(c);rioAte(c);lit(c,o=>{line(o,[[900,640],[1130,590],[1380,646]],20,'#5c4330');[930,1000,1070,1140,1210,1280,1350].forEach(x=>{o.fillStyle='#46311f';o.fillRect(x-4,560+Math.abs(x-1140)*.2,8,64)});line(o,[[912,600],[1140,552],[1366,604]],7,'#6b4e36')},{...FRIO,lights:[]});seed(61);tree(c,1690,640,92,24,-1.65,1,'#0a1216');seed(3);grass(c,628,1100,36,x=>x>880&&x<1400?'rgba(0,0,0,0)':'#101b1d');return c};
CAMADAS['lugar-cerro']=()=>{const c=cv();seed(9);hills(c,545,20,3,4,'#1a2c33');jarau(c,1360,640,640,440,'#1b2a31',5);c.save();c.globalAlpha=.5;jarau(c,1450,640,420,330,'#101a20',8);c.restore();blob(c,[[1270,640],[1262,560],[1310,506],[1362,560],[1356,640]],'#06080a');glow(c,1312,600,190,'255,80,20',.6);mist(c,600,130,[140,170,175],.4,2);chao(c,625);pasto(c,1312,648);return c};
CAMADAS['lugar-campo']=()=>{const c=cv();longe(c,9);seed(31);tree(c,1560,622,110,32,-1.57,0,'#0a1216');chao(c);pasto(c);return c};
CAMADAS['capim-frio']=()=>{seed(16);const c=cv();grass(c,1010,1700,90,()=>R()<.15?'#1d3034':'#0b1316',{w:4.5,wind:.6});c.fillStyle=grad(c,[[0,'rgba(6,10,13,0)'],[.35,'rgba(6,10,13,.93)'],[1,'#06090c']],940,1080);c.fillRect(0,940,W,140);return c};
// chao onde a Ronda luta
CAMADAS['chao-batalha']=()=>{seed(6);const c=cv();hills(c,650,12,4,3,'#141012');seed(6);c.fillStyle=grad(c,[[0,'rgba(20,14,16,0)'],[.25,'rgba(12,8,10,.75)'],[1,'#0a0709']],640,1080);c.fillRect(0,660,W,420);grass(c,690,1500,44,()=>`rgb(${R(24,48)|0},${R(18,26)|0},22)`);grass(c,760,700,40,()=>R()<.25?'#3a2018':'#130c0e',{w:4});return c};
// viagem: chao em silhueta contra a lua
CAMADAS['viagem-chao']=()=>{seed(9);const c=cv();hills(c,800,16,3,5,'#0b0b12');c.fillStyle='#07070b';c.fillRect(0,850,W,230);seed(4);grass(c,830,1500,40,()=>'#08080d');return c};
CAMADAS['viagem-capim']=()=>{seed(24);const c=cv();grass(c,1000,1900,120,()=>R()<.1?'#15141c':'#040407',{w:5});c.fillStyle='#040407';c.fillRect(0,992,W,88);return c};

// pecas do acampamento, que aparecem conforme ele cresce
const noCampo=(f,x,y)=>()=>{const c=cv();lit(c,f,{amb:'#2c2532',lights:[{...LF,r:1150,c:'255,150,80',a:.75}],L:{...LF,cx:x,cy:y},rim:5,rimR:1300,rimA:.85});return c};
const barraca=(o,x,y,s,k=['#a2906e','#6f5f49','#17100e'])=>at(o,x,y,s,q=>{poly(q,[[-70,0],[-14,-96],[48,-104],[84,-4]],k[1]);poly(q,[[-14,-96],[-70,0],[22,0]],k[0]);poly(q,[[-30,0],[-14,-66],[-4,0]],k[2]);line(q,[[-14,-96],[-92,6]],2,'#8a7a5c');line(q,[[48,-104],[108,2]],2,'#8a7a5c')});
CAMADAS['campo-inicio']=noCampo(o=>{barraca(o,250,866,1.5);at(o,585,905,1,q=>{q.fillStyle='#5a3a22';q.fillRect(-62,-44,124,9);line(q,[[-48,-36],[-56,2]],7,'#4a2f1c');line(q,[[48,-36],[56,2]],7,'#4a2f1c');[[-34,-.2],[-14,.05],[8,.22]].forEach(([x,a])=>{q.save();q.translate(x,-48);q.rotate(a);q.fillStyle='#dcc690';q.fillRect(-9,-13,18,14);q.restore()});q.fillStyle='#7d2115';q.fillRect(28,-54,26,10);q.fillStyle='#e8d6a8';q.fillRect(30,-52,23,3)})},400,820);
CAMADAS['campo-barraca']=noCampo(o=>{barraca(o,90,850,1.75,['#8c3a2a','#5c2219','#17100e']);barraca(o,420,842,1.35)},300,800);
CAMADAS['campo-altar']=noCampo(o=>at(o,735,862,1.05,q=>{q.fillStyle='#6b6258';q.fillRect(-44,-34,88,36);q.fillStyle='#857a6c';q.fillRect(-52,-42,104,10);q.fillStyle='#7a5836';q.fillRect(-5,-134,10,92);q.fillRect(-27,-110,54,9);[-34,-20,24,36].forEach((x,i)=>{q.fillStyle='#e6d6ae';q.fillRect(x-3,-42-12-i*2,6,12+i*2)})}),735,800);
{const b=CAMADAS['campo-altar'];CAMADAS['campo-altar']=()=>{const c=b();[-34,-20,24,36].forEach((x,i)=>{const X=735+x*1.05,Y=862-(58+i*2)*1.05;glow(c,X,Y,34,'255,180,80',.9);c.fillStyle='#fff0c0';c.beginPath();c.ellipse(X,Y,2.4,5,0,0,7);c.fill()});return c}}
CAMADAS['campo-curral']=noCampo(o=>{[1560,1670,1780,1890].forEach(x=>{o.fillStyle='#5a3f28';o.fillRect(x-6,730,12,98)});[750,782].forEach(y=>line(o,[[1545,y],[1730,y+5],[1920,y-2]],8,'#6b4a30'))},1700,780);
CAMADAS['campo-paiol']=noCampo(o=>{[[1800,902,92,62],[1866,900,74,54],[1826,842,76,52]].forEach(([x,y,w,h])=>{o.fillStyle='#6b4a2c';o.fillRect(x-w/2,y-h,w,h);o.strokeStyle='#3a2616';o.lineWidth=5;o.strokeRect(x-w/2+3,y-h+3,w-6,h-6);line(o,[[x-w/2+6,y-h+6],[x+w/2-6,y-6]],4,'#3a2616')});blob(o,[[1722,902],[1716,868],[1726,842],[1758,842],[1768,868],[1762,902]],'#5a3a22');[856,886].forEach(y=>line(o,[[1717,y],[1766,y]],4,'#2a2420'))},1800,870);
CAMADAS['campo-cozinha']=noCampo(o=>at(o,1015,935,1,q=>{line(q,[[-52,4],[0,-108]],6,'#5a3f28');line(q,[[52,4],[0,-108]],6,'#5a3f28');line(q,[[4,8],[0,-108]],6,'#4a3220');line(q,[[0,-104],[0,-62]],2.4,'#8a8a86');blob(q,[[-27,-62],[27,-62],[30,-38],[16,-20],[-16,-20],[-30,-38]],'#2f2c2e');line(q,[[-29,-62],[29,-62]],5,'#4a4648')}),1015,880);
