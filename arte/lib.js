const W=1920,H=1080;
let _s=7;const seed=n=>{_s=n};const R=(a=1,b)=>{_s=(_s*1664525+1013904223)>>>0;const r=_s/4294967296;return b===undefined?r*a:a+r*(b-a)};
const P=new Uint8Array(512);{seed(42);const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=R(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)P[i]=p[i&255]}
const vn=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),f=x-X,g=y-Y,u=f*f*(3-2*f),v=g*g*(3-2*g),h=(a,b)=>P[P[a&255]+(b&255)]/255;return (h(X,Y)*(1-u)+h(X+1,Y)*u)*(1-v)+(h(X,Y+1)*(1-u)+h(X+1,Y+1)*u)*v};
const fbm=(x,y,o=5)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*vn(x,y);t+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+9.7}return s/t};
const cv=(w=W,h=H)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')};
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const pix=(w,h,f)=>{const c=cv(w,h),d=c.createImageData(w,h);for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const r=f(x/w,y/h);d.data[i]=r[0];d.data[i+1]=r[1];d.data[i+2]=r[2];d.data[i+3]=r[3]??255}c.putImageData(d,0,0);return c.canvas};
const grad=(c,stops,y0=0,y1=H)=>{const g=c.createLinearGradient(0,y0,0,y1);stops.forEach(([o,k])=>g.addColorStop(o,k));return g};
const glow=(c,x,y,r,col,a=1,op='lighter')=>{c.save();c.globalCompositeOperation=op;c.globalAlpha=a;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},1)`);g.addColorStop(.25,`rgba(${col},.5)`);g.addColorStop(.55,`rgba(${col},.14)`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()};
// closed smooth curve
const spl=(c,p,t=.5,closed=true)=>{const n=p.length,q=i=>closed?p[(i+n)%n]:p[cl(i,0,n-1)];c.moveTo(...p[0]);for(let i=0;i<(closed?n:n-1);i++){const a=q(i-1),b=q(i),d=q(i+1),e=q(i+2),k=t/3*2*.5;c.bezierCurveTo(b[0]+(d[0]-a[0])*k,b[1]+(d[1]-a[1])*k,d[0]-(e[0]-b[0])*k,d[1]-(e[1]-b[1])*k,d[0],d[1])}if(closed)c.closePath()};
const blob=(c,p,f,t)=>{c.beginPath();spl(c,p,t??1);if(f)c.fillStyle=f;c.fill()};
const poly=(c,p,f)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.closePath();if(f)c.fillStyle=f;c.fill()};
const line=(c,p,w,f,t=1)=>{c.beginPath();spl(c,p,t,false);c.lineWidth=w;c.lineCap='round';c.lineJoin='round';if(f)c.strokeStyle=f;c.stroke()};
// tapered limb: points [x,y,width]
const limb=(c,p,f)=>{const m=[];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];for(let k=0;k<14;k++){const t=k/14,s=t*t*(3-2*t);m.push([mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],s)])}}m.push(p[p.length-1]);const L=[],Q=[];m.forEach((q,i)=>{const a=m[Math.max(0,i-2)],b=m[Math.min(m.length-1,i+2)];let dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;L.push([q[0]-dy/l*q[2]/2,q[1]+dx/l*q[2]/2]);Q.unshift([q[0]+dy/l*q[2]/2,q[1]-dx/l*q[2]/2])});poly(c,[...L,...Q],f);c.beginPath();c.arc(m[0][0],m[0][1],m[0][2]/2,0,7);c.fill()};
// draw layer lit from a point, with rim light
function lit(dst,draw,{amb='#141018',lights=[],rim=5,rimC='255,150,60',rimA=1,rimR=900,L=null,blur=.7}){
 const a=cv();draw(a);const m=a.canvas;const o=cv();o.drawImage(m,0,0);
 const s=cv();s.fillStyle=amb;s.fillRect(0,0,W,H);lights.forEach(l=>glow(s,l.x,l.y,l.r,l.c,l.a??1));
 o.globalCompositeOperation='multiply';o.drawImage(s.canvas,0,0);o.globalCompositeOperation='destination-in';o.drawImage(m,0,0);
 dst.drawImage(o.canvas,0,0);
 if(L){const r=cv();r.drawImage(m,0,0);r.globalCompositeOperation='source-in';const g=r.createRadialGradient(L.x,L.y,0,L.x,L.y,rimR);g.addColorStop(0,`rgba(${rimC},1)`);g.addColorStop(.5,`rgba(${rimC},.75)`);g.addColorStop(1,`rgba(${rimC},0)`);r.fillStyle=g;r.fillRect(0,0,W,H);
 r.globalCompositeOperation='destination-out';const cx=L.cx??W/2,cy=L.cy??700;let dx=cx-L.x,dy=cy-L.y,l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;r.drawImage(m,dx*rim,dy*rim);
 dst.save();dst.globalCompositeOperation='lighter';dst.globalAlpha=rimA;dst.filter=`blur(${blur}px)`;dst.drawImage(r.canvas,0,0);dst.restore()}
}
const at=(c,x,y,s,f,flip)=>{c.save();c.translate(x,y);c.scale(flip?-s:s,s);f(c);c.restore()};
// clouds
const clouds=(c,{sc=[3,6],off=0,lo=.45,hi=.8,col=[40,60,90],a=1,y0=0,y1=1,op='source-over'})=>{const w=480,h=270;const i=pix(w,h,(x,y)=>{const q=fbm(x*sc[0]+off,y*sc[1]+off*.7,3)*1.6;const n=fbm(x*sc[0]+q+off,y*sc[1]+q*.6,6);const v=ss(lo,hi,n)*ss(0,.25,(y-y0)/(y1-y0))*ss(0,.3,(y1-y)/(y1-y0));return[...col,255*v*a]});c.save();c.globalCompositeOperation=op;c.imageSmoothingQuality='high';c.drawImage(i,0,0,W,H);c.restore()};
const stars=(c,n,ymax,a=.8)=>{for(let i=0;i<n;i++){const y=R()**1.3*ymax,s=R(.5,1.7);c.fillStyle=`rgba(${R()<.2?'255,220,180':'205,220,255'},${R(.15,a)*(1-y/ymax*.7)})`;c.beginPath();c.arc(R(W),y,s,0,7);c.fill()}};
const moon=(c,x,y,r,tint=[238,222,184])=>{glow(c,x,y,r*3.4,'150,140,120',.38);const im=pix(r*2|0,r*2|0,(u,v)=>{const dx=u*2-1,dy=v*2-1,d=Math.hypot(dx,dy);let n=fbm(u*3+3,v*3+8,6),k=.98-ss(.48,.72,n)*.3-ss(.6,1,d)*.16+(fbm(u*14,v*14,3)-.5)*.14;return[tint[0]*k,tint[1]*k,tint[2]*k,255*ss(1,.985,d)]});c.drawImage(im,x-r,y-r)};
const hills=(c,y,amp,f,off,col)=>{c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=4)c.lineTo(x,y+(fbm(x/W*f+off,off,4)-.5)*amp*2);c.lineTo(W,H);c.fillStyle=col;c.fill()};
const jarau=(c,x,y,w,h,col,s=3,B=40)=>{c.beginPath();c.moveTo(x-w,y+B);for(let i=0;i<=300;i++){const t=i/300,u=Math.abs(t*2-1);let e=1-ss(.18,1,u)**.8;e=cl(e*1.04)*(.9+.1*(1-u));e+=(fbm(t*26+s,s,4)-.5)*.17*ss(1,.7,u);c.lineTo(x-w+2*w*t,y-h*(B<9?Math.max(e,0):e))}c.lineTo(x+w,y+B);c.fillStyle=col;c.fill()};
const grass=(c,y,n,h,col,o={})=>{for(let i=0;i<n;i++){const x=R(-20,W+20),k=h*R(.35,1)*(.6+.8*fbm(x/170,y/50,2)),b=(o.wind??.35)*k*R(.3,1.3),w=R(1.2,o.w??3.6),yy=y+R(-6,14)+(o.f?o.f(x):0);c.fillStyle=typeof col=='function'?col(x,yy):col;c.beginPath();c.moveTo(x-w,yy);c.quadraticCurveTo(x+b*.15,yy-k*.6,x+b,yy-k);c.quadraticCurveTo(x+b*.25+w,yy-k*.5,x+w,yy);c.fill();if(R()<(o.seed??.04)){c.beginPath();c.ellipse(x+b,yy-k,2,7,.4,0,7);c.fill()}}};
const tree=(c,x,y,l,w,a=-Math.PI/2,d=0,col='#05060a')=>{const n=[x+Math.cos(a)*l,y+Math.sin(a)*l],mx=(x+n[0])/2+R(-.09,.09)*l,my=(y+n[1])/2+R(-.09,.09)*l;c.strokeStyle=col;c.lineCap='round';c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mx,my,...n);c.stroke();if(d>7||w<.5)return;const k=d<1?3:R()<.3?3:2;for(let i=0;i<k;i++)tree(c,n[0],n[1],l*R(.66,.87),w*.67,a+(i-(k-1)/2)*R(.5,.85)+R(-.16,.16)-Math.cos(a)*.03,d+1,col)};
// flame per pixel, pointing up, base at (x,y)
const flame=(c,x,y,w,h,{sd=1,rot=0,lean=0,a=1,rag=1}={})=>{const pw=220,ph=300;const im=pix(pw,ph,(u,v)=>{const t=1-v;let X=(u-.5)*2;X+=(fbm(u*3+sd,v*3.2+sd*3,4)-.5)*1.5*rag*ss(.05,.8,t)+(fbm(u*9+sd,v*8+sd,3)-.5)*.42*t;const wd=.62*Math.pow(cl(1-t),.75)*(.35+.65*ss(0,.2,t))+.02;let d=1-Math.abs(X)/wd;d-=ss(.45,1,t)*(fbm(u*7+sd*2,v*6+5,4))*1.25;d=cl(d*1.5)*ss(0,.07,t);const hot=cl(d*(1.12-t*.72));const e=ss(0,.35,d);return[255,cl(62+hot*185,0,240)|0,cl((hot-.55)*2.2)*165+18|0,255*e*ss(1,.72,t)]});c.save();c.translate(x,y);c.rotate(rot);c.transform(1,0,lean,1,0,0);c.globalAlpha=a;c.imageSmoothingQuality='high';c.filter='blur(1.1px)';c.drawImage(im,-w/2,-h,w,h);c.globalCompositeOperation='lighter';c.filter=`blur(${w*.07}px)`;c.globalAlpha=a*.3;c.drawImage(im,-w/2,-h,w,h);c.restore()};
const sparks=(c,x,y,n,sx,sy,dx=0)=>{for(let i=0;i<n;i++){const t=R()**1.5,px=x+(R()-.5)*sx*(.15+t)+dx*t,py=y-t*sy,s=R(1,3.1)*(1-t*.55);glow(c,px,py,s*7,'255,120,30',.5);c.fillStyle=`rgba(255,${200-t*70|0},${120-t*70|0},${1-t*.6})`;c.beginPath();c.ellipse(px,py,s*.8,s*R(.9,2),R(-.6,.6),0,7);c.fill()}};
const finish=(c,{vig=.75,grain=16}={})=>{const g=c.createRadialGradient(W/2,H*.52,H*.42,W/2,H*.52,W*.62);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(2,2,6,${vig})`);c.fillStyle=g;c.fillRect(0,0,W,H);const d=c.getImageData(0,0,W,H),b=d.data;for(let i=0;i<b.length;i+=4){const n=(R()-.5)*grain;b[i]+=n;b[i+1]+=n;b[i+2]+=n}c.putImageData(d,0,0)};
const eyes=(c,x,y,s,col='255,120,30')=>{[-1,1].forEach(k=>{glow(c,x+k*s*1.5,y,s*5,col,.6);c.fillStyle='#ffe2a0';c.beginPath();c.ellipse(x+k*s*1.5,y,s*.8,s*.42,k*.25,0,7);c.fill()})};
const mist=(c,y,h,col,a,off=0)=>{const i=pix(480,60,(x,v)=>{const n=fbm(x*7+off,v*1.6+off,5);return[...col,255*a*ss(.3,.8,n)*Math.sin(v*Math.PI)**1.3]});c.drawImage(i,0,y-h/2,W,h)};
