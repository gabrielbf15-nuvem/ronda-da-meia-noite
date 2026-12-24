// Textura das cartas e retrato do Tomas
function cardTex(b,k){seed(3);const w=600,h=800,im=pix(w,h,(x,y)=>{const a=Math.atan2(y-.38,(x-.5)*.75),d=Math.hypot((x-.5)*.75,y-.38);const ray=ss(.93,1,Math.abs(Math.cos(a*22+vn(a*5,3)*.6)))*ss(.2,.42,d)*.33;const n=fbm(x*6,y*7,5),f=vn(x*170,y*16);let t=ray+ss(.8,1,f)*.16;const v=1.1-ss(.2,.75,d)*.38+(n-.5)*.34;return[mix(b[0]*v,k[0],t),mix(b[1]*v,k[1],t),mix(b[2]*v,k[2],t)]});return im.getContext('2d')}
function tomas(c,x,y,s){const a=o=>{o.save();o.translate(x,y);o.scale(s,s);
 // ombros / poncho
 blob(o,[[-300,40],[-285,-70],[-190,-135],[-80,-165],[80,-165],[190,-135],[285,-70],[300,40]],'#3a2a2c',.8);
 for(const [d,k,w] of[[0,'#8c2a1f',26],[34,'#c99a4a',7],[52,'#8c2a1f',10]]){o.strokeStyle=k;o.lineWidth=w;o.beginPath();o.moveTo(-285,-40+d);o.quadraticCurveTo(-120,-90+d,-10,30+d);o.moveTo(285,-40+d);o.quadraticCurveTo(120,-90+d,10,30+d);o.stroke()}
 poly(o,[[-66,-200],[66,-200],[92,-138],[0,-40],[-92,-138]],'#6d4028');
 blob(o,[[-104,-160],[-50,-138],[0,-128],[50,-138],[104,-160],[96,-112],[30,-72],[0,-58],[-30,-72],[-96,-112]],'#a5261a',.8);poly(o,[[-16,-82],[16,-82],[44,18],[6,-14],[-34,24]],'#8c1f16');
 // rosto
 const face=[[-92,-440],[-97,-370],[-88,-300],[-62,-226],[-24,-190],[24,-190],[62,-226],[88,-300],[97,-370],[92,-440]];
 poly(o,face,'#a9683f');o.save();o.beginPath();face.forEach((p,i)=>i?o.lineTo(...p):o.moveTo(...p));o.clip();
 poly(o,[[-120,-460],[-8,-460],[-14,-360],[-30,-312],[-4,-300],[-10,-180],[-120,-180]],'#6b3c26');poly(o,[[40,-330],[88,-352],[92,-290],[56,-262]],'#c0804f');poly(o,[[-120,-460],[120,-460],[120,-412],[0,-398],[-120,-412]],'#4a281c');
 o.restore();
 poly(o,[[-97,-385],[-112,-392],[-108,-335],[-92,-318]],'#5a3120');poly(o,[[97,-385],[112,-392],[108,-335],[92,-318]],'#a9683f');
 // nariz
 poly(o,[[-10,-372],[10,-372],[18,-310],[24,-296],[0,-286],[-24,-296],[-16,-312]],'#8a5233');poly(o,[[2,-372],[12,-370],[24,-298],[2,-290]],'#c98a58');
 // olhos
 [-1,1].forEach(k=>{poly(o,[[k*20,-366],[k*42,-376],[k*68,-368],[k*46,-356]],'#efe2c4');o.fillStyle='#3a1c10';o.beginPath();o.arc(k*44,-367,8.6,0,7);o.fill();o.fillStyle='#ffc36a';o.beginPath();o.arc(k*44+3,-370,2.4,0,7);o.fill();line(o,[[k*18,-367],[k*42,-378],[k*70,-368]],4.5,'#1d100c');poly(o,[[k*12,-384],[k*30,-397],[k*76,-396],[k*82,-384],[k*36,-385]],'#170d0b');line(o,[[k*24,-348],[k*46,-345],[k*64,-352]],2,'#5a3120')});
 line(o,[[52,-342],[62,-318],[60,-300]],3,'#7d4630');
 // barba
 poly(o,[[-94,-345],[-80,-300],[-46,-284],[0,-277],[46,-284],[80,-300],[94,-345],[88,-262],[62,-198],[26,-160],[0,-152],[-26,-160],[-62,-198],[-88,-262]],'#1b1110');poly(o,[[0,-277],[46,-284],[80,-300],[94,-345],[88,-262],[62,-198],[40,-176],[52,-240]],'#35201a');
 blob(o,[[-26,-250],[0,-256],[26,-250],[0,-240]],'#8a4636');o.strokeStyle='rgba(120,80,60,.5)';o.lineWidth=1.6;seed(2);for(let i=0;i<70;i++){const u=R(-68,68),v=R(-236,-180);if(Math.abs(u)>-v-150)continue;o.beginPath();o.moveTo(u,v);o.lineTo(u*.93,v+R(10,26));o.stroke()}
 // chapeu
 o.fillStyle='#1c171c';o.beginPath();o.moveTo(-108,-430);o.bezierCurveTo(-112,-540,-96,-580,-50,-582);o.quadraticCurveTo(0,-564,50,-582);o.bezierCurveTo(96,-580,112,-540,108,-430);o.fill();poly(o,[[20,-574],[50,-582],[84,-572],[108,-520],[108,-440],[60,-440]],'#2c242a');o.fillStyle='#7a2a1c';o.beginPath();o.moveTo(-110,-462);o.quadraticCurveTo(0,-444,110,-462);o.lineTo(110,-428);o.quadraticCurveTo(0,-412,-110,-428);o.fill();
 o.fillStyle='#231c21';o.beginPath();o.moveTo(-250,-440);o.bezierCurveTo(-130,-470,-110,-424,0,-420);o.bezierCurveTo(110,-424,130,-470,250,-440);o.bezierCurveTo(170,-386,70,-392,0,-392);o.bezierCurveTo(-70,-392,-170,-386,-250,-440);o.fill();o.restore()};
 lit(c,a,{amb:'#9a9aa6',lights:[{x:x+330,y:y-330,r:560,c:'255,170,90',a:.55}],L:{x:x+600,y:y-420,cx:x,cy:y-300},rimC:'255,165,80',rim:6,rimA:.95,rimR:1000,blur:.8});}

CAMADAS.carta=()=>cardTex([222,200,150],[70,45,25]);CAMADAS['carta-escura']=()=>cardTex([38,27,28],[190,165,120]);
CAMADAS.tomas=()=>{const c=cv();tomas(c,330,1080,1.35);return recorte(c)};
