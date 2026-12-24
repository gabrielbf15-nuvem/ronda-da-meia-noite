// Mesa com o mapa da campanha. Caminhos, marcos e miniaturas sao desenhados ao vivo pela tela.
CAMADAS.mapa=function (){seed(21);const c=cv();
 // mesa
 const wd=pix(480,270,(x,y)=>{const pl=Math.floor(y*7+.2),n=fbm(x*3+pl*7,y*46,4),g=Math.sin((x*2+n*3+pl)*6)*.05,e=ss(0,.04,(y*7+.2)%1)*ss(1,.96,(y*7+.2)%1),k=(.5+n*.6+g)*(.35+.65*e);return[74*k,45*k,30*k]});c.imageSmoothingQuality='high';c.drawImage(wd,0,0,W,H);
 const MW=1500,MH=1060,ht=(u,v)=>{let h=fbm(u*4.2+2,v*3.4+6,3);h=1-Math.abs(h*2-1);h=h*h*.42;const m=(a,b,r,k)=>k*Math.exp(-((u-a)**2+(v-b)**2)/(r*r));return h+m(.87,.24,.11,.7)+m(.1,.18,.12,.3)+m(.55,.06,.12,.3)+m(.92,.86,.13,.32)};
 const rv=v=>.62+.07*Math.sin(v*7+1)+.03*Math.sin(v*17);
 const m=cv(MW,MH);m.imageSmoothingQuality='high';m.drawImage(pix(750,530,(u,v)=>{const e=.004,h=ht(u,v),sx=(ht(u+e,v)-h)/e,sy=(ht(u,v+e)-h)/e,sh=cl(.86-(sx*.7+sy*.9)*.062,.45,1.2);const n=fbm(u*9,v*7,5),f=fbm(u*60,v*50,3);const ed=Math.min(u*1.41,v,(1-u)*1.41,1-v)+(fbm(u*14,v*14,4)-.5)*.045;const b=ss(.0,.13,ed),k=sh*(.84+(n-.5)*.42+(f-.5)*.14);const rd=Math.abs(u-rv(v))*1.41,r=ss(.017,.011,rd),rb=ss(.026,.018,rd)-r;let q=[230*k,203*k,150*k];q=[mix(q[0]*.36,q[0],b),mix(q[1]*.24,q[1],b),mix(q[2]*.15,q[2],b)];q=[mix(q[0],104*sh,r*.85),mix(q[1],128*sh,r*.85),mix(q[2],126*sh,r*.85)].map(z=>z*(1-rb*.5));return[...q,255*ss(.004,.012,ed)]}),0,0,MW,MH);
 m.strokeStyle='rgba(70,38,20,.6)';m.lineWidth=3;m.strokeRect(62,62,MW-124,MH-124);m.lineWidth=1.3;m.strokeRect(72,72,MW-144,MH-144);
 // rosa dos ventos
 m.save();m.translate(200,235);m.strokeStyle='#5a2e18';m.lineWidth=1.6;[58,50].forEach(r=>{m.beginPath();m.arc(0,0,r,0,7);m.stroke()});for(let i=0;i<8;i++){m.save();m.rotate(i*Math.PI/4);const r=i%2?46:84;poly(m,[[0,-r],[9,-12],[0,0]],'#5a2e18');poly(m,[[0,-r],[-9,-12],[0,0]],'#cfae76');m.restore()}m.restore();
 const N={est:[.17,.72],vila:[.35,.66],mata:[.53,.83],igr:[.51,.52],cem:[.74,.64],acf:[.26,.42],bat:[.45,.225],pas:[.655,.36],cer:[.87,.33]};
 // perspectiva
 const cx=770,y0=120,y1=1035,w0=1070,w1=1480,z=w=>1/w,pr=(u,v)=>{const w=1/mix(z(w0),z(w1),v),t=(w-w0)/(w1-w0);return[cx+(u-.5)*w,mix(y0,y1,t),w/w1]};
 const sh=cv(),d=cv();d.imageSmoothingQuality='high';for(let y=y0;y<y1;y++){const t=(y-y0)/(y1-y0),w=mix(w0,w1,t),v=(z(w0)-z(w))/(z(w0)-z(w1)),v2=(z(w0)-z(mix(w0,w1,(y+1-y0)/(y1-y0))))/(z(w0)-z(w1));d.drawImage(m.canvas,0,v*MH,MW,Math.max(.5,(v2-v)*MH),cx-w/2,y,w,1.6)}
 sh.drawImage(d.canvas,0,0);sh.globalCompositeOperation='source-in';sh.fillStyle='#000';sh.fillRect(0,0,W,H);c.save();c.globalAlpha=.75;c.filter='blur(16px)';c.drawImage(sh.canvas,8,20);c.restore();c.drawImage(d.canvas,0,0);
 const L={x:90,y:210};
 const stand=(u,v,s,f,o={})=>{const [x,y,k]=pr(u,v),q=cv();at(q,x,y,s*k,f);const g=cv();g.save();g.transform(1,0,-.75,.34,0,0);g.translate(y*.75,y/.34-y);g.drawImage(q.canvas,0,0);g.restore();g.globalCompositeOperation='source-in';g.fillStyle='#2a1008';g.fillRect(0,0,W,H);c.save();c.globalAlpha=.42;c.filter='blur(3px)';
  c.translate(2*x,0);c.scale(-1,1);c.restore();c.save();c.globalAlpha=.42;c.filter='blur(2.5px)';c.translate(x,y);c.transform(1,0,-.9,-.0,0,0);c.restore();
  c.save();c.globalAlpha=.4;c.filter='blur(2.5px)';c.translate(x,y);c.transform(1,0,-1.1,.32,0,0);c.translate(-x,-y);const b=cv();b.drawImage(q.canvas,0,0);b.globalCompositeOperation='source-in';b.fillStyle='#2a1008';b.fillRect(0,0,W,H);c.drawImage(b.canvas,0,0);c.restore();
  lit(c,o1=>o1.drawImage(q.canvas,0,0),{amb:o.amb??'#b9a89a',lights:[{x:L.x,y:L.y,r:1500,c:'255,190,110',a:.5}],L:{...L,cx:x,cy:y-40},rimC:'255,205,130',rim:2,rimA:o.rimA??.7,rimR:2200,blur:.5})};
 const copa=(o,x,y,r,k)=>{o.fillStyle='#4a2f1c';o.fillRect(x-3,y-r*.8,6,r*.8);blob(o,[[x-r,y-r],[x-r*.7,y-r*1.7],[x,y-r*2.05],[x+r*.75,y-r*1.65],[x+r,y-r],[x+r*.4,y-r*.62],[x-r*.5,y-r*.62]],k);blob(o,[[x-r*.8,y-r*1.15],[x-r*.5,y-r*1.65],[x,y-r*1.85],[x-.1*r,y-r*1.2]],'rgba(255,230,150,.16)')};
 const cz=(o,x,y,h)=>{o.fillStyle='#6b6258';o.fillRect(x-2.6,y-h,5.2,h);o.fillRect(x-h*.3,y-h*.78,h*.6,5)};
 // ordem de tras p/ frente
 stand(.87,.265,.95,o=>{jarau(o,0,0,150,150,'#5b463c',4,3);o.save();o.globalAlpha=.4;jarau(o,24,0,95,118,'#2f201c',8,3);o.restore();blob(o,[[-9,0],[-12,-22],[0,-33],[12,-22],[9,0]],'#140a0a');glow(o,0,-12,38,'255,90,20',.8)},{amb:'#a8938a'});
 stand(.45,.16,.95,o=>{[[-46,-.1],[-15,.16],[22,-.2],[50,.12]].forEach(([x,a],i)=>{o.save();o.translate(x,0);o.rotate(a);o.fillStyle='#6b4a30';o.fillRect(-2,-82,4,82);i%2?flag(o,-1,-80,30,20,'#2f6b4a'):flag(o,-1,-80,30,20,'#b3261a');o.restore()});blob(o,[[-26,0],[-22,-14],[0,-20],[20,-13],[26,0]],'#4a3a30')});
 stand(.588,.345,.95,o=>{line(o,[[-62,0],[0,-24],[62,0]],11,'#6b4a30');[-44,-22,0,22,44].forEach(x=>{o.fillStyle='#4a2f1c';o.fillRect(x-2,-42+Math.abs(x)*.42,4,34)});line(o,[[-56,-20],[0,-42],[56,-20]],4,'#8a6440')});
 stand(.26,.35,1,o=>{[[-44,1],[36,1.15]].forEach(([x,s])=>{poly(o,[[x-32*s,0],[x,-56*s],[x+32*s,0]],'#c9b48a');poly(o,[[x-9*s,0],[x,-34*s],[x+9*s,0]],'#3a2418');poly(o,[[x,-56*s],[x+32*s,0],[x+18*s,0]],'#9d8560')});o.fillStyle='#6b4a30';o.fillRect(-6,-104,4,104);flag(o,-4,-102,38,22,'#b3261a')});
 stand(.5,.46,.92,o=>{ // igreja em ruinas: sem telhado, torre partida, cruz torta, entulho
 poly(o,[[-58,0],[-58,-34],[-52,-46],[-46,-40],[-40,-60],[-31,-52],[-24,-66],[-14,-46],[-6,-52],[2,-30],[10,-36],[22,-30],[22,0]],'#b3a48e');poly(o,[[-58,0],[-58,-34],[-52,-46],[-49,-42],[-50,0]],'#8c7d69');
 line(o,[[-42,-58],[-18,-84]],4,'#4a2f1c');line(o,[[-26,-64],[-4,-78]],3.4,'#4a2f1c');line(o,[[0,-32],[16,-60]],3.4,'#4a2f1c');
 poly(o,[[20,0],[20,-88],[27,-96],[31,-84],[37,-102],[43,-80],[46,-70],[52,-58],[52,0]],'#c4b59c');poly(o,[[43,0],[43,-80],[46,-70],[52,-58],[52,0]],'#94846e');
 o.save();o.translate(27,-94);o.rotate(-.42);o.fillStyle='#3a2c24';o.fillRect(-2,-30,4,32);o.fillRect(-9,-23,18,4);o.restore();
 o.fillStyle='#21140f';o.fillRect(-28,-28,17,28);o.beginPath();o.arc(-19.5,-28,8.5,0,7);o.fill();blob(o,[[28,-66],[36,-72],[42,-60],[38,-48],[30,-50]],'#21140f');poly(o,[[-48,-30],[-42,-36],[-37,-26],[-43,-18]],'#21140f');
 line(o,[[24,-40],[31,-30],[28,-18],[34,-4]],1.6,'#4a3a2e');line(o,[[-6,-48],[-3,-32],[-8,-18]],1.6,'#4a3a2e');
 [[60,0,9],[70,1,6],[-66,1,7],[4,2,8],[16,3,6],[82,0,4]].forEach(([x,y,r])=>blob(o,[[x-r,y],[x-r*.6,y-r*.9],[x+r*.4,y-r],[x+r,y]],'#9c8d78'));});
 stand(.12,.63,.34,o=>house(o));stand(.205,.62,1,o=>{seed(8);tree(o,0,0,24,7,-1.57,1,'#4a3020')});
 stand(.342,.583,1,o=>[[-66,.19],[0,.23],[64,.19]].forEach(([x,s],i)=>{o.save();o.translate(x,i==1?6:0);o.scale(s,s);house(o);o.restore()}));
 stand(.745,.575,1,o=>{[[-52,40],[-24,50],[8,38],[38,54],[60,34]].forEach(([x,h],i)=>i%2?cz(o,x,0,h):(o.fillStyle='#857a6c',o.fillRect(x-10,-h*.62,20,h*.62),o.beginPath(),o.arc(x,-h*.62,10,0,7),o.fill()));seed(5);tree(o,84,0,22,6,-1.57,1,'#3a241a')});
 seed(14);const ts=[];for(let i=0;i<34;i++)ts.push([.53+R(-.095,.095),.785+R(-.055,.03)]);ts.sort((a,b)=>a[1]-b[1]);const ks=['#4c5a34','#3c4a2e','#5d6538'];stand(.53,.79,1,o=>ts.filter(t=>t[0]<.7).forEach((t,i)=>copa(o,(t[0]-.53)*1400,(t[1]-.79)*620,R(15,24),ks[i%3])),{});
 console.log(JSON.stringify(Object.fromEntries(Object.entries(N).map(([k,v])=>[k,pr(...v).map(x=>+x.toFixed(2))]))));
 finish(c,{vig:.6,grain:6});
 // vela
 glow(c,L.x,L.y,900,'255,150,60',.33);[[L.x,L.y+20,40,150]].forEach(([x,y,w,h])=>{c.fillStyle='#6b4a22';c.beginPath();c.ellipse(x,y+h,86,26,0,0,7);c.fill();c.fillStyle='#8f6a34';c.beginPath();c.ellipse(x,y+h-7,78,21,0,0,7);c.fill();const g=c.createLinearGradient(x-w/2,0,x+w/2,0);g.addColorStop(0,'#c99f62');g.addColorStop(.5,'#fff0c4');g.addColorStop(1,'#b98a4c');c.fillStyle=g;c.fillRect(x-w/2,y,w,h-8);c.beginPath();c.ellipse(x,y+h-8,w/2,9,0,0,7);c.fill();c.fillStyle='#fff3c8';c.beginPath();c.ellipse(x,y,w/2,8,0,0,7);c.fill();blob(c,[[x-20,y+2],[x-14,y+46],[x-22,y+58],[x-27,y+40]],'#f0d49a');line(c,[[x,y],[x+1,y-13]],3,'#2a1a10');glow(c,x,y-34,120,'255,190,90',.6)});
return c};
