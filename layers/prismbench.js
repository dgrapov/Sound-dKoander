(function(){
"use strict";
var W=1280,H=720,TAU=Math.PI*2;
/* ===== BENCH ENGINE (verbatim) ===== */
var clamp=function(x,a,b){a=a===undefined?0:a;b=b===undefined?1:b;return x<a?a:x>b?b:x;};
var lerp=function(a,b,t){return a+(b-a)*t;};
var sm=function(x,a,b){var t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
function wl2rgb(l){var r=0,g=0,b=0;
  if(l<440){r=-(l-440)/60;b=1}else if(l<490){g=(l-440)/50;b=1}else if(l<510){g=1;b=-(l-510)/20}
  else if(l<580){r=(l-510)/70;g=1}else if(l<645){r=1;g=-(l-645)/65}else{r=1}
  var f=l<420?.3+.7*(l-380)/40:l>680?.3+.7*(750-l)/70:1;f=clamp(f,.15,1);
  return [Math.round(255*Math.pow(clamp(r*f),.8)),Math.round(255*Math.pow(clamp(g*f),.8)),Math.round(255*Math.pow(clamp(b*f),.8))];}
function col(c,a){return 'rgba('+c[0]+','+c[1]+','+c[2]+','+clamp(a).toFixed(3)+')';}
var TUN=432;
function lamOfPc(pc){var f=TUN*Math.pow(2,(pc-9)/12)*Math.pow(2,40)/1e12;while(f<400)f*=2;while(f>=800)f/=2;return 299792.458/f;}
var NOTE=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
function rngf(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function fmt(t){t=Math.max(0,t);var m=Math.floor(t/60),s=Math.floor(t%60);return m+':'+(s<10?'0':'')+s;}

/* ============================ THE BUS: the song as numbers ============================ */
/* v2: slower envelopes everywhere. The song still drives the light, but nothing snaps. */
function Bus(F){
  this.F=F;this.R=F.rows_data;this.hop=F.hop;this.n=F.rows;this.dur=F.duration;
  this.names=['kick','snare','hat','pluck','tick'];this.ev={};this.ptr={};
  for(var i=0;i<this.names.length;i++){var k=this.names[i];this.ev[k]=(F.events&&F.events[k])||[];this.ptr[k]=0;}
  this.sections=F.sections||[];this.meta=F.meta||{};
  this.s={rms:0,bass:0,mid:0,high:0,centroid:.3,flatness:0,perc:.5,tension:0,tickrate:0,gap:0,lam:600,val:0};
  this.world=new Float32Array(10);this.chroma=new Float32Array(12);this.pc=9;this.key=9;this.mode=-1;
  this.kickEnv=0;this.kickT=0;this.rate={kick:0,snare:0,hat:0,pluck:0,tick:0};this.last=0;this.t=0;this.drained={kick:0,snare:0,hat:0,pluck:0,tick:0};
  this.section=null;this.frac=0;this.cutAt=(F.meta&&F.meta.cut)||F.duration;
  this.rng={};var self=this;['tension','centroid','perc'].forEach(function(k){var a=Array.prototype.slice.call(self.R[k]).sort(function(x,y){return x-y;});
    var lo=a[Math.floor(a.length*.05)],hi=a[Math.floor(a.length*.95)];self.rng[k]=[lo,Math.max(hi,lo+.05)];});
}
Bus.prototype.seek=function(t){
  for(var i=0;i<this.names.length;i++){var k=this.names[i],a=this.ev[k],lo=0,hi=a.length;
    while(lo<hi){var m=(lo+hi)>>1;if(a[m]<=t)lo=m+1;else hi=m;}this.ptr[k]=lo;}
  this.last=t;
};
Bus.prototype.step=function(t,dt){
  var R=this.R,p=clamp(t/this.hop-.5,0,this.n-1),i0=Math.floor(p),i1=Math.min(this.n-1,i0+1),f=p-i0,ri=Math.round(p);
  var L=function(k){return R[k][i0]*(1-f)+R[k][i1]*f;};
  var rs=this.rng,RS=function(k){return clamp((L(k)-rs[k][0])/(rs[k][1]-rs[k][0]));};
  var raw={rms:L('rms'),bass:L('bass'),mid:L('mid'),high:L('high'),centroid:RS('centroid'),flatness:L('flatness'),perc:RS('perc'),tension:RS('tension'),tickrate:L('tickrate')};
  var s=this.s,ex=function(tau){return 1-Math.exp(-dt/tau);};
  for(var k in raw){var fast=(k==='rms'||k==='bass'||k==='high'||k==='mid'),tau=fast?(raw[k]>s[k]?.14:.9):.9;s[k]+=(raw[k]-s[k])*ex(tau);}
  s.gap+=(R.gap[ri]-s.gap)*ex(R.gap[ri]?.4:.7);s.lam+=(R.lam[ri]-s.lam)*ex(.7);
  this.pc=R.pc[ri];this.key=R.key[ri];this.mode=R.mode[ri];
  for(var j=0;j<10;j++)this.world[j]=R.world[i0*10+j]*(1-f)+R.world[i1*10+j]*f;
  for(var j2=0;j2<12;j2++)this.chroma[j2]=R.chroma[i0*12+j2]*(1-f)+R.chroma[i1*12+j2]*f;
  var okStep=(t>=this.last-1e-6&&t-this.last<.5);
  if(!okStep)this.seek(t);
  for(var q=0;q<this.names.length;q++){var nm=this.names[q],a=this.ev[nm],c=0;
    if(okStep){while(this.ptr[nm]<a.length&&a[this.ptr[nm]]<=t){c++;this.ptr[nm]++;}}
    this.drained[nm]=c;this.rate[nm]=this.rate[nm]*Math.exp(-dt/1.5)+c/1.5;}
  /* a kick is a slow swell now, not a jump: it nudges a target, and the envelope follows */
  this.kickT=this.drained.kick?Math.min(1,this.kickT+.3):this.kickT*Math.exp(-dt/.5);
  this.kickEnv+=(this.kickT-this.kickEnv)*ex(.25);
  var val=0,V=this.meta.valence||[];for(var v=0;v<V.length;v++)if(t>=V[v][0]&&t<V[v][1])val=V[v][2];
  s.val+=(val-s.val)*ex(.8);
  var sec=null;for(var z=0;z<this.sections.length;z++)if(t>=this.sections[z].start&&t<this.sections[z].end){sec=this.sections[z];break;}
  this.section=sec;this.frac=sec?(t-sec.start)/Math.max(.001,sec.end-sec.start):0;
  this.last=t;this.t=t;
};

/* the sound at one instant: ten bands, pitch class, colour */
var SNAPC={};
function snapAt(tt){var key=tt.toFixed(2);if(SNAPC[key])return SNAPC[key];var R=B.R,p=clamp(tt/B.hop-.5,0,B.n-1),i0=Math.floor(p),i1=Math.min(B.n-1,i0+1),f=p-i0,w=[],j;
  for(j=0;j<10;j++)w.push(R.world[i0*10+j]*(1-f)+R.world[i1*10+j]*f);var ri=Math.round(p);
  var o={w:w,pc:R.pc[ri],lam:R.lam[ri]};SNAPC[key]=o;return o;}
/* ============================ RAY TRACER ============================ */
function nIdx(l,boost,extra){var u=l/1000;return 1.5046+0.0042*4*boost/(u*u)+extra;}
function shapePts(kind,cx,cy,R,t){
  var L=[],i;
  for(i=0;i<kind;i++){var a=-Math.PI/2+i*TAU/kind;L.push([R*Math.cos(a),R*Math.sin(a)]);}
  var c=Math.cos(t),s=Math.sin(t);
  return L.map(function(q){return[cx+q[0]*c-q[1]*s,cy+q[0]*s+q[1]*c];});
}
function hitPoly(o,d,P,skip){var best=null,m=P.length;
  for(var i=0;i<m;i++){if(i===skip)continue;var a=P[i],b=P[(i+1)%m],ex=b[0]-a[0],ey=b[1]-a[1];
    var den=d[0]*ey-d[1]*ex;if(Math.abs(den)<1e-9)continue;
    var tt=((a[0]-o[0])*ey-(a[1]-o[1])*ex)/den,u=((a[0]-o[0])*d[1]-(a[1]-o[1])*d[0])/den;
    if(tt>1e-6&&u>=0&&u<=1&&(!best||tt<best.t)){var Ln=Math.hypot(ex,ey);best={t:tt,i:i,p:[o[0]+d[0]*tt,o[1]+d[1]*tt],n:[ey/Ln,-ex/Ln]};}}
  return best;}
function hitAny(o,d,G,sp,se){var best=null;for(var g=0;g<G.length;g++){var h=hitPoly(o,d,G[g],g===sp?se:-1);if(h&&(!best||h.t<best.t)){h.g=g;best=h;}}return best;}
function bend(d,nn,eta){var n=nn;if(d[0]*n[0]+d[1]*n[1]>0)n=[-n[0],-n[1]];var ci=-(d[0]*n[0]+d[1]*n[1]),k=1-eta*eta*(1-ci*ci);
  if(k<0)return{tir:true,d:[d[0]+2*ci*n[0],d[1]+2*ci*n[1]]};
  var c=eta*ci-Math.sqrt(k);return{tir:false,d:[eta*d[0]+c*n[0],eta*d[1]+c*n[1]]};}
function trace(o,d,G,n){var p=o,inside=-1,lg=-1,le=-1,b=0,pts=[o];
  for(var s=0;s<40;s++){
    var h;if(inside<0)h=hitAny(p,d,G,lg,le);else{h=hitPoly(p,d,G[inside],le);if(h)h.g=inside;}
    if(!h){pts.push([p[0]+d[0]*1600,p[1]+d[1]*1600]);return{pts:pts,b:b,esc:true};}
    pts.push(h.p);
    if(inside<0){var r=bend(d,h.n,1/n);d=r.d;if(!r.tir)inside=h.g;}
    else{var q=bend(d,h.n,n);d=q.d;if(q.tir)b++;else inside=-1;}
    p=h.p;lg=h.g;le=h.i;}
  return{pts:pts,b:b,esc:false};}
/* an escaped ray ends where it meets the screen (right) or the frame (top, bottom, left) */
var SCRX=1196;
function clipEnd(pts){var n=pts.length,a=pts[n-2],b=pts[n-1],dx=b[0]-a[0],dy=b[1]-a[1],t=1;
  if(dx>1e-9)t=Math.min(t,(SCRX-a[0])/dx);else if(dx<-1e-9)t=Math.min(t,(4-a[0])/dx);
  if(dy>1e-9)t=Math.min(t,(H-6-a[1])/dy);else if(dy<-1e-9)t=Math.min(t,(6-a[1])/dy);
  t=Math.max(0,Math.min(1,t));var e=[a[0]+dx*t,a[1]+dy*t],out=pts.slice(0,n-1);out.push(e);
  return{pts:out,end:e,screen:dx>1e-9&&Math.abs(e[0]-SCRX)<.6};}

/* ============================ THE BASE: triangular prisms that come together ============================
   Twelve equilateral triangles on one lattice: six around a centre (the hexagon wheel) and six on its edges
   (the points of a star). A shape is a set of triangles. Triangles in the set drift in and join; ones
   leaving drift out and fade. Joined triangles are one piece of glass (the union outline), so the ray
   passes through the composite, not through a stack of separate prisms. */
var PIECES=[],CEN=[],DIRV=[],SPIN=[],HV=[],kk;
for(kk=0;kk<6;kk++)HV.push([Math.cos(kk*Math.PI/3),Math.sin(kk*Math.PI/3)]);
for(kk=0;kk<6;kk++)PIECES.push([[0,0],HV[kk],HV[(kk+1)%6]]);
for(kk=0;kk<6;kk++){var pa=HV[kk],pb=HV[(kk+1)%6];PIECES.push([pa,[pa[0]+pb[0],pa[1]+pb[1]],pb]);}
PIECES.forEach(function(T,i){var c=[(T[0][0]+T[1][0]+T[2][0])/3,(T[0][1]+T[1][1]+T[2][1])/3],L=Math.hypot(c[0],c[1])||1;
  CEN.push(c);DIRV.push([c[0]/L,c[1]/L]);SPIN.push((i%2?-1:1)*(1.0+.33*(i%5)));});
var SHAPES={tri:[0],rhombus:[0,1],trapezoid:[0,1,2],bigtri:[0,1,5,6],bowtie:[0,3],propeller:[0,2,4],long:[0,1,2,3],hexagon:[0,1,2,3,4,5],star:[0,1,2,3,4,5,6,7,8,9,10,11]};
var SHAPEN={tri:'one triangle',rhombus:'two make a rhombus',trapezoid:'three make a trapezoid',bigtri:'four fold into a big triangle',bowtie:'two meet at a point (bow tie)',propeller:'three turn about one point',long:'four in a row',hexagon:'six make a hexagon',star:'twelve make a star'};
var APART=2.5,OUTL={};
function outlines(list){
  var key=list.join(',');if(OUTL[key])return OUTL[key];
  var vk=function(p){return Math.round(p[0]*1000)+','+Math.round(p[1]*1000);};
  var ek=function(p,q){var a=vk(p),b=vk(q);return a<b?a+'|'+b:b+'|'+a;};
  var comp=list.map(function(_,i){return i;});
  var find=function(i){while(comp[i]!==i){comp[i]=comp[comp[i]];i=comp[i];}return i;},owner={};
  list.forEach(function(pi,i){var T=PIECES[pi];for(var e=0;e<3;e++){var k2=ek(T[e],T[(e+1)%3]);if(owner[k2]!==undefined)comp[find(i)]=find(owner[k2]);else owner[k2]=i;}});
  var groups={};list.forEach(function(pi,i){var r=find(i);(groups[r]=groups[r]||[]).push(pi);});
  var loops=[];
  Object.keys(groups).forEach(function(r){var ps=groups[r],cnt={},dir=[];
    ps.forEach(function(pi){var T=PIECES[pi];for(var e=0;e<3;e++){var a=T[e],b=T[(e+1)%3],k2=ek(a,b);cnt[k2]=(cnt[k2]||0)+1;dir.push([a,b,k2]);}});
    var bd=dir.filter(function(x){return cnt[x[2]]===1;}),next={};
    bd.forEach(function(x){next[vk(x[0])]=x;});
    var start=bd[0],pts=[],cur=start,guard=0;
    do{pts.push(cur[0]);cur=next[vk(cur[1])];guard++;}while(cur&&cur!==start&&guard<80);
    var out=[];for(var i=0;i<pts.length;i++){var a=pts[(i+pts.length-1)%pts.length],b=pts[i],c=pts[(i+1)%pts.length];
      var cr=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(Math.abs(cr)>1e-6)out.push(b);}
    loops.push({pts:out,pieces:ps});});
  OUTL[key]=loops;return loops;}

var Base={th:0,J:new Float32Array(12),cs:[0,0],sLen:100,angS:-9*Math.PI/180,kind:'',set:[0],rank:{},cT:[0,0],sT:100,snapNext:true,info:{},
  setKind:function(kind){this.kind=kind;var set=SHAPES[kind]||[0],self=this;this.set=set;this.rank={};set.forEach(function(p,i){self.rank[p]=i;});
    var cx=0,cy=0;set.forEach(function(p){cx+=CEN[p][0];cy+=CEN[p][1];});cx/=set.length;cy/=set.length;this.cT=[cx,cy];
    var dm=.3;set.forEach(function(p){PIECES[p].forEach(function(v){dm=Math.max(dm,Math.hypot(v[0]-cx,v[1]-cy));});});this.sT=Math.min(100,128/dm);},
  snap:function(){this.snapNext=true;},
  draw:function(g,B,D,dt,alpha){
    var s=B.s,k,self=this,fx=D.fx||NOFX,gapv=Math.max(s.gap,fx.gap),story=(D.mode==='story'&&D.story),pace=story?1.7-1.3*D.E:1;this.path=null;
    if(D.shape!==this.kind)this.setKind(D.shape);
    if(this.snapNext){for(k=0;k<12;k++)this.J[k]=this.rank[k]!==undefined?1:0;this.cs=this.cT.slice();this.sLen=this.sT;this.snapNext=false;}
    var ex=function(tau){return 1-Math.exp(-dt/tau);};
    for(k=0;k<12;k++){var inSet=this.rank[k]!==undefined,tau=(inSet?(.8+.25*this.rank[k]):1.0)*pace;this.J[k]+=((inSet?1:0)-this.J[k])*ex(tau);}
    var sw=0,wx=0,wy=0;for(k=0;k<12;k++){sw+=this.J[k];wx+=this.J[k]*CEN[k][0];wy+=this.J[k]*CEN[k][1];}
    var wc=sw>.05?[wx/sw,wy/sw]:this.cT;
    this.cs[0]+=(wc[0]-this.cs[0])*ex(1.1*pace);this.cs[1]+=(wc[1]-this.cs[1])*ex(1.1*pace);
    this.sLen+=(this.sT*(1+.02*s.rms+.08*fx.burst)-this.sLen)*ex(story?.45:2.2);
    this.th+=dt*(2.0+2.5*s.bass)*(story?.5+3.2*D.E*D.E:1)*Math.PI/180;
    var angT=(-9-4*s.val-1.0*B.kickEnv+2.5*Math.sin(B.t*.21)-5*fx.val-3*fx.burst)*Math.PI/180;this.angS+=(angT-this.angS)*ex(story?.55:1.0);
    var ang=this.angS,X0=40,Y0=360,cx=330,cy=Y0+Math.tan(ang)*(cx-X0),d0=[Math.cos(ang),Math.sin(ang)];this.pc=[cx,cy];
    var ct=Math.cos(this.th),st=Math.sin(this.th),sL=this.sLen,csx=this.cs[0],csy=this.cs[1];
    var tf=function(p){var x=p[0]-csx,y=p[1]-csy;return[cx+sL*(x*ct-y*st),cy+sL*(x*st+y*ct)];};
    var ee=function(j){return j>.975?1:sm(j/.975,0,1);};
    var pv=function(kx,e){var T=PIECES[kx],c=CEN[kx],u=1-e,sp=u*SPIN[kx],cs_=Math.cos(sp),sn=Math.sin(sp),dv=DIRV[kx],off=u*APART;
      return T.map(function(v){var rx=v[0]-c[0],ry=v[1]-c[1];return tf([c[0]+dv[0]*off+rx*cs_-ry*sn,c[1]+dv[1]*off+rx*sn+ry*cs_]);});};
    var G=[],joined=[],loopsW=[],pcs=[];
    for(k=0;k<12;k++){var j=this.J[k],e=ee(j);if(j>.975)joined.push(k);else if(j>.02)G.push(pv(k,e));pcs.push({k:k,j:j,v:pv(k,e)});}
    if(joined.length){outlines(joined).forEach(function(L){var P=L.pts.map(tf);G.push(P);loopsW.push(P);});}
    this.info={joined:joined.length,glass:G.length,pieces:this.set.length};
    if(alpha<.03)return;
    g.save();g.globalAlpha=alpha;
    /* the pieces: ghosts far out, seams inside the joined glass */
    pcs.forEach(function(p){var a=p.j>.975?.16:(p.j>.02?.18+.3*p.j:.03+.12*p.j),v=p.v;
      g.beginPath();g.moveTo(v[0][0],v[0][1]);g.lineTo(v[1][0],v[1][1]);g.lineTo(v[2][0],v[2][1]);g.closePath();
      if(p.j>.02&&p.j<=.975){g.fillStyle='rgba(120,150,190,.06)';g.fill();}
      g.strokeStyle='rgba(170,195,225,'+a.toFixed(3)+')';g.lineWidth=1;g.stroke();});
    loopsW.forEach(function(P){g.beginPath();g.moveTo(P[0][0],P[0][1]);for(var j=1;j<P.length;j++)g.lineTo(P[j][0],P[j][1]);g.closePath();
      g.fillStyle='rgba(120,150,190,.07)';g.fill();g.strokeStyle='rgba(185,208,235,.55)';g.lineWidth=1.4;g.stroke();});
    var o=[X0,Y0],first=hitAny(o,d0,G,-1,-1);
    g.globalCompositeOperation='lighter';
    g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=2.2;g.beginPath();g.moveTo(o[0],o[1]);
    if(first)g.lineTo(first.p[0],first.p[1]);else g.lineTo(o[0]+d0[0]*1600,o[1]+d0[1]*1600);g.stroke();
    /* the screen: where the light finally goes */
    g.strokeStyle='rgba(140,160,190,.28)';g.lineWidth=1;g.beginPath();g.moveTo(SCRX,8);g.lineTo(SCRX,H-8);g.stroke();
    var land=0,ylo=1e9,yhi=-1e9,pitchTxt='';
    if(first){
      var boost=.6+.9*s.centroid+1.3*fx.burst,ex2=.12*s.perc,fade=1-gapv;
      var tw=trace(o,d0,G,1.52),pw=tw.esc?clipEnd(tw.pts).pts:tw.pts;
      g.strokeStyle='rgba(255,255,255,'+(.12+.78*gapv).toFixed(3)+')';g.lineWidth=2;g.beginPath();g.moveTo(pw[1][0],pw[1][1]);for(var a=2;a<pw.length;a++)g.lineTo(pw[a][0],pw[a][1]);g.stroke();
      if(fade>.02){g.lineWidth=1.4;
        for(var l=380;l<=700;l+=8){
          var wi=Math.min(9,Math.max(0,Math.floor((700-l)/32.01))),wv=B.world[wi];
          var al=(.10+.62*Math.pow(wv,1.4))*(.5+.5*s.rms)*fade;if(al<.02)continue;
          var tr=trace(o,d0,G,nIdx(l,boost,ex2)),pts=tr.esc?clipEnd(tr.pts):{pts:tr.pts,end:null,screen:false},c=wl2rgb(l),pp2=pts.pts;
          g.strokeStyle=col(c,al);g.beginPath();g.moveTo(pp2[1][0],pp2[1][1]);for(var j=2;j<pp2.length;j++)g.lineTo(pp2[j][0],pp2[j][1]);g.stroke();
          if(pts.screen){land++;ylo=Math.min(ylo,pts.end[1]);yhi=Math.max(yhi,pts.end[1]);g.fillStyle=col(c,Math.min(.95,al*1.6));g.fillRect(SCRX-1.5,pts.end[1]-1.5,6,3);}
          if(!tr.esc){var q=tr.pts[tr.pts.length-1],gt=g.createRadialGradient(q[0],q[1],0,q[0],q[1],9);gt.addColorStop(0,col(c,al*.9));gt.addColorStop(1,col(c,0));g.fillStyle=gt;g.fillRect(q[0]-9,q[1]-9,18,18);}}
        var lp=s.lam,tp=trace(o,d0,G,nIdx(lp,boost,ex2)),cp=wl2rgb(lp),tc=tp.esc?clipEnd(tp.pts):{pts:tp.pts,end:tp.pts[tp.pts.length-1],screen:false},pp=tc.pts;
        g.strokeStyle=col(cp,.95*fade);g.lineWidth=2.6;g.beginPath();g.moveTo(pp[1][0],pp[1][1]);for(var j3=2;j3<pp.length;j3++)g.lineTo(pp[j3][0],pp[j3][1]);g.stroke();
        var e2=tc.end,gr=g.createRadialGradient(e2[0],e2[1],0,e2[0],e2[1],tp.esc?22:30);gr.addColorStop(0,col(cp,.85*fade));gr.addColorStop(1,col(cp,0));g.fillStyle=gr;g.fillRect(e2[0]-30,e2[1]-30,60,60);
        this.path=pp;drawPhotons(g,pp,D,dt,cp);
        pitchTxt='pitch ray '+NOTE[B.pc]+' · '+s.lam.toFixed(0)+' nm · '+tp.b+' internal reflection'+(tp.b===1?'':'s')+' · '+(tp.esc?(tc.screen?'lands on the screen at y '+e2[1].toFixed(0):'leaves the frame'):'trapped in the glass (it glows there)');}
    }
    g.restore();
    D.label(16,44,this.kind+' · '+SHAPEN[this.kind]+(this.info.joined<this.set.length?' · coming together':' · joined'),'rgba(170,195,225,.9)');
    if(pitchTxt)D.label(16,H-16,pitchTxt+(land?'   |   '+land+' of 41 colours reach the screen, spread '+Math.round(yhi-ylo)+' px':''),'rgba(210,220,235,.8)');
  }};

/* ============================ THE EXTRAS: one instrument at a time ============================ */
var HARM=[0,12,19,24,28,31,34];
/* ---- caustics: a water plate rippled by bass, read as light on the floor ---- */
var GW=192,GH=108,FW=192,FH=108;
var caustics={name:'caustics',
  enter:function(){this.u=new Float32Array(GW*GH);this.v=new Float32Array(GW*GH);this.fl=new Float32Array(FW*FH*3);
    this.img=document.createElement('canvas');this.img.width=FW;this.img.height=FH;this.ig=this.img.getContext('2d');this.id=this.ig.createImageData(FW,FH);this.ph=0;this.r=rngf(7);},
  draw:function(g,B,D,dt){
    var s=B.s,u=this.u,v=this.v,i,x,y,k;
    this.ph+=dt*(.5+.9*(B.pc/11)+.5*s.centroid)*20;
    var c2=.22,damp=.9955-.012*(1-s.mid);
    for(k=0;k<2;k++){
      for(y=1;y<GH-1;y++){i=y*GW+1;for(x=1;x<GW-1;x++,i++){v[i]=(v[i]+c2*(u[i-1]+u[i+1]+u[i-GW]+u[i+GW]-4*u[i]))*damp;}}
      for(i=0;i<u.length;i++)u[i]+=v[i];
      for(x=0;x<GW;x++){u[x]*=.9;u[(GH-1)*GW+x]*=.9;}for(y=0;y<GH;y++){u[y*GW]*=.9;u[y*GW+GW-1]*=.9;}
      var A=.18*s.bass;
      for(var q=0;q<3;q++){var a=q*TAU/3+this.ph*.03,px=Math.round(GW/2+34*Math.cos(a)),py=Math.round(GH/2+20*Math.sin(a));u[py*GW+px]+=A*Math.sin(this.ph*(1+q*.18));}
    }
    for(var n=0;n<B.drained.kick;n++){var kx=8+Math.floor(this.r()*(GW-16)),ky=8+Math.floor(this.r()*(GH-16));
      for(var dy=-3;dy<=3;dy++)for(var dx=-3;dx<=3;dx++)u[(ky+dy)*GW+kx+dx]-=.4*Math.exp(-(dx*dx+dy*dy)/3);}
    if(s.high>.55&&this.r()<.08){var hx=4+Math.floor(this.r()*(GW-8)),hy=4+Math.floor(this.r()*(GH-8));u[hy*GW+hx]+=.1*s.high;}
    var fl=this.fl;fl.fill(0);var Dp=24+12*s.tension,disp=[.92,1,1.08];
    for(y=2;y<GH-2;y++)for(x=2;x<GW-2;x++){i=y*GW+x;var gx=(u[i+1]-u[i-1]+.5*(u[i+2]-u[i-2]))/3,gy=(u[i+GW]-u[i-GW]+.5*(u[i+2*GW]-u[i-2*GW]))/3;
      for(var c=0;c<3;c++){var fx=x+Dp*gx*disp[c],fy=y+Dp*gy*disp[c],ix=Math.floor(fx),iy=Math.floor(fy);
        if(ix<0||iy<0||ix>=FW-1||iy>=FH-1)continue;var wx=fx-ix,wy=fy-iy,b=(iy*FW+ix)*3+c;
        fl[b]+=(1-wx)*(1-wy);fl[b+3]+=wx*(1-wy);fl[b+FW*3]+=(1-wx)*wy;fl[b+FW*3+3]+=wx*wy;}}
    var lc=wl2rgb(s.lam),d=this.id.data,tint=[.7+.3*lc[0]/255,.7+.3*lc[1]/255,.7+.3*lc[2]/255];
    for(var p=0;p<FW*FH;p++){for(var c2b=0;c2b<3;c2b++){var val=1-Math.exp(-Math.max(0,fl[p*3+c2b]-1.15)*.7);d[p*4+c2b]=Math.min(255,val*255*tint[c2b]);}d[p*4+3]=255;}
    this.ig.putImageData(this.id,0,0);g.imageSmoothingEnabled=true;g.globalAlpha=.75;g.drawImage(this.img,0,0,W,H);g.globalAlpha=1;
  },
  how:'bass → ripple drive · pitch class → drive frequency · kick → a soft drop · mids → less damping · highs → fine ripples · tension → floor depth'};

/* ---- slit: the double-slit experiment as a real wave field, with a prism inside it and an observer ----
   The prism at the left splits white light; a narrow aperture lets one colour through, the colour of the pitch,
   so the pitch sets the wavelength of everything that follows. That wave reaches two slits. The field on the
   far side is the actual sum of two circular waves. Lows feed the lower slit, highs the upper one, so the song's
   balance sets how crisp the fringes are. The observer (director: 'brk', or a percussive jazz moment) learns which
   slit each photon used: the cross term disappears, the fringes fade into two plain humps. Ticks are single photons:
   each one is a wave until it lands, then one dot, with a small flash where it collapsed. */
var SBX=500,SLX=810,SSX=1112,SCY=360,GX0=500,GX1=1112,GY0=16,GY1=704,CELL=2,NB=120;
var slit={name:'slit',keepGap:true,
  enter:function(){this.ph=0;this.c=1;this.d=60;this.A1=.6;this.A2=.6;this.fly=[];this.dots=[];this.flash=[];this.hist=new Float32Array(NB);this.r=rngf(11);
    if(!this.fcv){this.gw=Math.ceil((GX1-GX0)/CELL);this.gh=Math.ceil((GY1-GY0)/CELL);this.fcv=document.createElement('canvas');this.fcv.width=this.gw;this.fcv.height=this.gh;this.fg=this.fcv.getContext('2d');this.fid=this.fg.createImageData(this.gw,this.gh);
      this.prof=new Float32Array(NB);this.w1=new Float32Array(NB);this.w2=new Float32Array(NB);this.cdf=new Float32Array(NB);}},
  draw:function(g,B,D,dt){
    var s=B.s,lam=s.lam,c=wl2rgb(lam),obs=D.observed,self=this,i,x,y;
    var dec=B.section&&B.section.name==='decay',hl=dec?4:16,kdec=Math.pow(.5,dt/hl),ex=function(t){return 1-Math.exp(-dt/t);};
    this.c+=((obs?0:1)-this.c)*ex(.9);var co=this.c;
    var lp=26*lam/550,k=TAU/lp;this.ph=(this.ph+dt*TAU*40/lp)%TAU;
    this.d+=((78+64*s.centroid)-this.d)*ex(1.2);var d=this.d,yu=SCY-d/2,yl=SCY+d/2,sw=12;
    this.A1+=((.3+.7*clamp(s.high*1.3+.25*s.mid))-this.A1)*ex(.8);this.A2+=((.3+.7*clamp(s.bass*1.2+.3*s.mid))-this.A2)*ex(.8);
    var A1=this.A1,A2=this.A2;
    /* the prism, inside the experiment: white light in from the lower left, dispersed, one colour let through */
    var PX=215,PY=SCY,PR=56,Gp=[shapePts(3,PX,PY,PR,0)],boost=1.3;
    if(this.tilt===undefined){var bt=0,be=1e9;for(var ta=-80;ta<=80;ta+=.5){var tr0=ta*Math.PI/180,dd0=[Math.cos(tr0),Math.sin(tr0)],o0=[PX-dd0[0]*190,PY-dd0[1]*190],r0=trace(o0,dd0,Gp,nIdx(550,boost,0));
      if(r0.esc&&r0.pts.length>=4){var a0=r0.pts[r0.pts.length-2],b0=r0.pts[r0.pts.length-1],ea=Math.atan2(b0[1]-a0[1],b0[0]-a0[0]);if(Math.abs(ea)<be&&b0[0]>a0[0]){be=Math.abs(ea);bt=tr0;}}}this.tilt=bt;}
    var tilt=this.tilt,o=[PX-Math.cos(tilt)*190,PY-Math.sin(tilt)*190],dd=[Math.cos(tilt),Math.sin(tilt)];
    var yAt=function(lm){var tr=trace(o,dd,Gp,nIdx(lm,boost,0)),pp=tr.pts;if(!tr.esc)return null;
      var a=pp[pp.length-2],b=pp[pp.length-1],dx=b[0]-a[0];if(dx<=1e-6)return null;return{y:a[1]+(b[1]-a[1])*(SBX-a[0])/dx,pts:pp};};
    var pr=yAt(lam),ys=pr?clamp(pr.y,SCY-110,SCY+110):SCY;
    var r01=Math.hypot(SLX-SBX,yu-ys),r02=Math.hypot(SLX-SBX,yl-ys),R0=110;
    var amp=function(Aj,r,x2){var ob=(x2-SLX)/r;return Aj*Math.sqrt(R0/Math.max(r,30))*(.25+.75*clamp(ob,0,1));};
    /* the wave field, stylised: crisp posterised fringe bands (the time-averaged pattern, so nothing flickers)
       plus thin travelling wave crests. Balance of lows/highs slides the fringes sideways and sets their contrast;
       the kick sharpens the band edges; the observer melts the bands into two plain fans. */
    var gw=this.gw,gh=this.gh,dat=this.fid.data,ph=this.ph,iv=1-co,sh=.03+.07*(1-Math.min(1,B.kickEnv)),
      dphi=(A1-A2)*1.6,amax=(A1+A2),nrm=1/Math.max(.04,amax*amax*.5);
    var ss=function(a,b,x){var t=(x-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t);};
    this.dphi=(this.dphi||0)+(dphi-(this.dphi||0))*ex(.7);var dp=this.dphi;
    for(var gy=0;gy<gh;gy++){y=GY0+gy*CELL+CELL/2;
      for(var gx=0;gx<gw;gx++){x=GX0+gx*CELL+CELL/2;var tone=0,crest=0;
        if(x<SLX){if(x>=SBX+4){var r0=Math.hypot(x-SBX,y-ys)+1;crest=ss(.90,.985,Math.cos(k*r0-ph))*Math.sqrt(R0/r0)*.55;}}
        else{var ra=Math.hypot(x-SLX,y-yu)+1,rb=Math.hypot(x-SLX,y-yl)+1,a1=amp(A1,ra,x),a2=amp(A2,rb,x),
          sq=a1*a1+a2*a2,cx=2*a1*a2*Math.cos(k*((r01+ra)-(r02+rb))+dp),
          fall=Math.pow(Math.min(1,sq*nrm*.9),.8)*.88,e=co*(sq+cx)/Math.max(sq+2*a1*a2,1e-6)+iv*sq/Math.max(sq+2*a1*a2,1e-6);
          tone=fall*(.95*ss(.86-sh,.86+sh,e)+.30*ss(.52-sh,.52+sh,e)*co+.30*iv);
          crest=(ss(.90,.985,Math.cos(k*ra-ph))*clamp(a1*1.4)+ss(.90,.985,Math.cos(k*rb-ph))*clamp(a2*1.4))*.42*(.4+.6*iv+.25*co);}
        var b=Math.min(1,tone+crest),p4=(gy*gw+gx)*4;dat[p4]=c[0]*b;dat[p4+1]=c[1]*b;dat[p4+2]=c[2]*b;dat[p4+3]=255;}}
    this.fg.putImageData(this.fid,0,0);
    g.save();g.imageSmoothingEnabled=true;g.globalAlpha=.9;g.drawImage(this.fcv,GX0,GY0,gw*CELL,gh*CELL);g.globalAlpha=1;
    /* time-averaged pattern on the screen, same model */
    var tot=0,i2;
    for(i=0;i<NB;i++){y=GY0+(i+.5)*(GY1-GY0)/NB;var ra2=Math.hypot(SSX-SLX,y-yu),rb2=Math.hypot(SSX-SLX,y-yl),a1=amp(A1,ra2,SSX),a2=amp(A2,rb2,SSX),
      cs=Math.cos(k*(r01+ra2)-k*(r02+rb2)),Ic=a1*a1+a2*a2+2*a1*a2*cs,Ii=a1*a1+a2*a2;
      this.prof[i]=.5*(co*Ic+iv*Ii);this.w1[i]=a1*a1;this.w2[i]=a2*a2;tot+=this.prof[i];this.cdf[i]=tot;}
    var pm=0;for(i=0;i<NB;i++)pm=Math.max(pm,this.prof[i]);
    /* photons: the ticks, plus a thin steady rain from the loudness */
    var nPh=B.drained.tick*(dec?8:4),mean=dt*(1.0+7*s.rms),L=Math.exp(-mean),pq=1,kq=0;do{kq++;pq*=Math.random();}while(pq>L&&kq<30);nPh+=kq-1;
    for(var n=0;n<nPh&&this.fly.length<300;n++){var tgt=Math.random()*tot,lo=0,hi=NB-1;while(lo<hi){var m=(lo+hi)>>1;if(this.cdf[m]<tgt)lo=m+1;else hi=m;}
      var ly=GY0+(lo+Math.random())*(GY1-GY0)/NB,share=this.w1[lo]/(this.w1[lo]+this.w2[lo]+1e-9);
      this.fly.push({y:ly,sl:Math.random()<share?-1:1,age:0,T:.32+.12*Math.random()});}
    /* barrier, selector, apertures */
    g.globalCompositeOperation='lighter';
    g.fillStyle='rgba(120,140,170,.30)';
    g.fillRect(SLX-3,GY0,6,yu-sw/2-GY0);g.fillRect(SLX-3,yu+sw/2,6,(yl-sw/2)-(yu+sw/2));g.fillRect(SLX-3,yl+sw/2,6,GY1-(yl+sw/2));
    g.fillRect(SBX-3,GY0,6,ys-3-GY0);g.fillRect(SBX-3,ys+3,6,GY1-(ys+3));
    /* the prism and its fan, up to the selector */
    g.strokeStyle='rgba(185,208,235,.6)';g.lineWidth=1.3;g.beginPath();var P0=Gp[0];g.moveTo(P0[0][0],P0[0][1]);g.lineTo(P0[1][0],P0[1][1]);g.lineTo(P0[2][0],P0[2][1]);g.closePath();g.fillStyle='rgba(120,150,190,.08)';g.fill();g.stroke();
    var fin=function(pts,bx){var a=pts[pts.length-2],b=pts[pts.length-1];if(b[0]<=a[0])return pts.slice(0,pts.length-1);var t=(bx-a[0])/(b[0]-a[0]),e=[bx,a[1]+(b[1]-a[1])*t],out=pts.slice(0,pts.length-1);out.push(e);return out;};
    g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2;g.beginPath();g.moveTo(o[0],o[1]);g.lineTo(PX-PR*.45,PY+PR*.05);g.stroke();
    g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(o[0],o[1],3.5,0,TAU);g.fill();
    for(var l=380;l<=700;l+=20){var yy=yAt(l);if(!yy||Math.abs(yy.y-SCY)>130)continue;var pts=fin(yy.pts,SBX),cl=wl2rgb(l);g.strokeStyle=col(cl,.16*(1-s.gap*.7));g.lineWidth=1.3;g.beginPath();g.moveTo(pts[1][0],pts[1][1]);for(var j=2;j<pts.length;j++)g.lineTo(pts[j][0],pts[j][1]);g.stroke();}
    if(pr){var pts2=fin(pr.pts,SBX);g.strokeStyle=col(c,.9);g.lineWidth=2.4;g.beginPath();g.moveTo(pts2[1][0],pts2[1][1]);for(var j4=2;j4<pts2.length;j4++)g.lineTo(pts2[j4][0],pts2[j4][1]);g.stroke();
      var gl=g.createRadialGradient(SBX,ys,0,SBX,ys,16);gl.addColorStop(0,col(c,.8));gl.addColorStop(1,col(c,0));g.fillStyle=gl;g.fillRect(SBX-16,ys-16,32,32);}
    /* the screen, its heat strip and the expected curve */
    g.strokeStyle='rgba(140,160,190,.4)';g.lineWidth=1;g.beginPath();g.moveTo(SSX,GY0);g.lineTo(SSX,GY1);g.stroke();
    var hm=1e-6;for(i=0;i<NB;i++){this.hist[i]*=kdec;hm=Math.max(hm,this.hist[i]);}
    for(i=0;i<NB;i++){var hy=GY0+i*(GY1-GY0)/NB;g.fillStyle=col(c,.85*Math.min(1,this.hist[i]/Math.max(2.5,hm)));g.fillRect(SSX+3,hy,12,(GY1-GY0)/NB+.6);}
    g.strokeStyle=col(c,.55);g.lineWidth=1.4;g.beginPath();for(i=0;i<NB;i++){var cx2=SSX+22+(this.prof[i]/Math.max(pm,1e-6))*96,cy2=GY0+(i+.5)*(GY1-GY0)/NB;if(i)g.lineTo(cx2,cy2);else g.moveTo(cx2,cy2);}g.stroke();
    /* photons in flight and landed dots */
    for(i=this.fly.length-1;i>=0;i--){var f=this.fly[i];f.age+=dt;var u=f.age/f.T;
      if(u>=1){this.dots.push({y:f.y,q:1,jx:Math.random()*5-1});this.hist[clamp(Math.floor((f.y-GY0)/((GY1-GY0)/NB)),0,NB-1)]+=1;this.flash.push({y:f.y,a:0});
        this.fly[i]=this.fly[this.fly.length-1];this.fly.pop();continue;}
      var fy=co>.5?(yu+yl)/2:(f.sl<0?yu:yl),px=lerp(SLX,SSX,u),py=lerp(fy,f.y,u);
      g.strokeStyle=col(c,.10+.08*(1-u));g.lineWidth=1;g.beginPath();
      if(co>.5){g.moveTo(SLX,yu);g.lineTo(SSX,f.y);g.moveTo(SLX,yl);g.lineTo(SSX,f.y);}else{g.moveTo(SLX,fy);g.lineTo(SSX,f.y);}g.stroke();
      g.fillStyle=col([255,255,255],.9);g.beginPath();g.arc(px,py,2.2,0,TAU);g.fill();}
    for(i=this.dots.length-1;i>=0;i--){var dt2=this.dots[i];dt2.q*=kdec;if(dt2.q<.03){this.dots[i]=this.dots[this.dots.length-1];this.dots.pop();continue;}
      g.fillStyle=col(c,.25+.6*dt2.q);g.fillRect(SSX+dt2.jx-1.2-(dt2.q>.9?0:0),dt2.y-1.2,2.6,2.6);}
    if(this.dots.length>2200)this.dots.splice(0,this.dots.length-2200);
    for(i=this.flash.length-1;i>=0;i--){var fa=this.flash[i];fa.a+=dt;if(fa.a>.4){this.flash.splice(i,1);continue;}
      g.strokeStyle=col([255,240,210],.6*(1-fa.a/.4));g.lineWidth=1.4;g.beginPath();g.arc(SSX,fa.y,3+fa.a*50,0,TAU);g.stroke();}
    /* the observer: appears at the slits when which-path is known */
    if(iv>.03){var oa=iv;g.strokeStyle='rgba(255,180,84,'+(.85*oa).toFixed(3)+')';g.lineWidth=1.6;
      [yu,yl].forEach(function(yy){g.beginPath();g.arc(SLX,yy,14+3*Math.sin(B.t*2),0,TAU);g.stroke();});
      var ox=SLX-86,oy=SCY;g.beginPath();g.ellipse(ox,oy,26,13,0,0,TAU);g.stroke();g.fillStyle='rgba(255,180,84,'+(.8*oa).toFixed(3)+')';g.beginPath();g.arc(ox,oy,5.5,0,TAU);g.fill();
      g.strokeStyle='rgba(255,180,84,'+(.28*oa).toFixed(3)+')';g.setLineDash([3,5]);g.beginPath();g.moveTo(ox+8,oy-4);g.lineTo(SLX-14,yu);g.moveTo(ox+8,oy+4);g.lineTo(SLX-14,yl);g.stroke();g.setLineDash([]);}
    g.restore();
    var vis=co*(2*Math.sqrt(A1*A2)/(A1+A2));
    D.label(60,H-76,iv>.5?'observer ON: which slit is known, so the two waves no longer add; the fringes fade into two humps':'observer OFF: the wave goes through both slits and interferes; the dark bands are where the two waves cancel',iv>.5?'rgba(255,180,84,.95)':'rgba(210,220,235,.85)');
    D.label(60,H-58,'the prism lets one colour through, the pitch: '+NOTE[B.pc]+' = '+lam.toFixed(0)+' nm sets the wavelength · slit gap '+d.toFixed(0)+' px (bright tone widens it)');
    D.label(60,H-40,'upper slit ← highs '+A1.toFixed(2)+' · lower slit ← lows '+A2.toFixed(2)+' · fringe visibility '+(vis*100).toFixed(0)+'%');
    D.label(60,H-22,'each tick is one photon: a wave until it lands, then one dot and a flash · '+(dec?'half-life 4 s while the ticks halve (the decay)':'half-life 16 s'));
  },
  how:'pitch → colour the prism lets through → wavelength · centroid → slit gap · highs → upper slit, bass → lower slit (their balance sets the fringe visibility) · every Geiger tick → one photon that lands as a dot and a flash · the observer (the break, or a percussive moment) removes the cross term · the decay section → the dots halve every half bar'};

/* ---- grating: slits at prime positions ---- */
var PR=[2,3,5,7,11,13,17,19,23,29,31,37,41,43,47,53,59,61];
var grating={name:'grating',
  enter:function(){this.n=3;this.fl=[];this.lastAdd=0;this.t0=0;},
  draw:function(g,B,D,dt){
    var s=B.s,c=wl2rgb(s.lam),CY=360,t=B.t;if(!this.t0)this.t0=t;
    if(this.n<PR.length&&(B.drained.pluck>0||t-this.lastAdd>3.5)){if(t-this.lastAdd>.35){this.n++;this.fl.push(t);this.lastAdd=t;}}
    var Pq=(46+30*s.centroid)*(s.lam/550),n=this.n,i,y;
    g.save();g.globalCompositeOperation='lighter';
    g.strokeStyle=col(c,.5);g.lineWidth=2;g.beginPath();g.moveTo(470,CY);g.lineTo(740,CY);g.stroke();
    g.strokeStyle='rgba(120,140,170,.35)';g.lineWidth=2;g.beginPath();g.moveTo(760,CY-190);g.lineTo(760,CY+190);g.stroke();
    for(i=0;i<n;i++){var yp=CY+(PR[i]-32)*5.2,age=t-(this.fl[i-3]||-99);g.strokeStyle=col([255,200,120],.9);g.lineWidth=age<1.2?5:3;g.beginPath();g.moveTo(752,yp);g.lineTo(768,yp);g.stroke();
      g.strokeStyle=col(c,.05);g.lineWidth=1;g.beginPath();g.moveTo(768,yp);g.lineTo(1000,CY+(PR[i]-32)*0.3);g.stroke();}
    var amp=(.25+.75*s.rms)*(1+.2*B.kickEnv),jit=s.high*.8;
    for(y=-250;y<=250;y+=2){var q=y/Pq,re=0,im=0;for(i=0;i<n;i++){var ph=TAU*PR[i]*q;re+=Math.cos(ph);im+=Math.sin(ph);}
      var I=(re*re+im*im)/(n*n);g.fillStyle=col(c,Math.pow(I,.8)*amp*.5);g.fillRect(1000+(Math.random()-.5)*jit,CY+y-1,230,2);}
    g.restore();
    D.label(740,CY+290,'slits at primes: '+PR.slice(0,n).join(' ')+' ('+n+')');
    D.label(740,CY+308,'principal peaks every '+Pq.toFixed(0)+' px · the satellites are the prime crystal');
  },
  how:'each onset adds the next prime slit · brightness → rms · brightness of tone (centroid) → fringe spacing · pitch → colour · kick → a soft swell · highs → a little shimmer'};
/* ---- etalon: Fabry-Perot rings, the harmonic series stacking up ---- */
var etalon={name:'etalon',
  enter:function(){this.ph=0;},
  draw:function(g,B,D,dt){
    var s=B.s;this.ph+=dt*(.12+.3*s.bass);
    var cx=930,cy=360,R0=250,thmax=.5,held=1-s.perc,Rr=.35+.55*held,lw=.8+7*(1-Rr);
    var K0=55+9*Math.sin(this.ph)+8*s.bass,N=D.stackN;
    g.save();g.globalCompositeOperation='lighter';
    for(var k=0;k<N;k++){var c=wl2rgb(lamOfPc((B.pc+HARM[k])%12)),K=K0+.37*k*(k+1),tilt=this.ph*(.35+.2*k)*(k%2?-1:1);
      var mmax=Math.floor(K),mmin=Math.ceil(K*Math.cos(thmax));
      for(var m=mmin;m<=mmax;m++){var r=R0*Math.acos(Math.min(1,m/K))/thmax;
        g.strokeStyle=col(c,(.25+.6*s.rms)*(1-.35*k/7)*Rr*(1-s.gap));g.lineWidth=lw;g.beginPath();g.ellipse(cx,cy,Math.max(.5,r),Math.max(.5,r*(k?.82:1)),tilt,0,TAU);g.stroke();}}
    g.restore();
    D.label(680,cy+290,'Fabry–Pérot rings · harmonic ring sets: '+N+' · finesse from held share '+(Rr*100).toFixed(0)+'%');
  },
  how:'held tones (1 − percussive share) → ring sharpness · bass → plate gap breathing, rings emerge from the centre · each half bar of the pinch adds a harmonic ring set, tilted and turning · pitch → colours'};
/* ---- polar: three polarizers ---- */
var polar={name:'polar',
  enter:function(){this.ins=0;},
  draw:function(g,B,D,dt){
    var s=B.s,c=wl2rgb(s.lam);this.ins+=(D.ins-this.ins)*(1-Math.exp(-dt/.9));
    var X=[720,900,1080],Y=360,a=this.ins*(Math.PI/4+.03*Math.sin(B.t*1.5)*s.high),I0=.35+.65*s.rms;
    var i1=.5,i2=.5*Math.cos(a)*Math.cos(a),i3=i2*Math.sin(a)*Math.sin(a);
    var segs=[[520,X[0],1,null],[X[0],X[1],i1,0],[X[1],X[2],i2,a],[X[2],1250,i3,Math.PI/2]];
    g.save();g.globalCompositeOperation='lighter';
    segs.forEach(function(sg){var al=Math.pow(sg[2],.55)*I0*(1-s.gap*.6);g.strokeStyle=col(c,al);g.lineWidth=5;g.beginPath();g.moveTo(sg[0],Y);g.lineTo(sg[1],Y);g.stroke();
      g.strokeStyle=col([255,255,255],al*.5);g.lineWidth=1.6;g.beginPath();g.moveTo(sg[0],Y);g.lineTo(sg[1],Y);g.stroke();
      if(sg[3]!==null){var mx=(sg[0]+sg[1])/2,ca=Math.sin(sg[3]),sa=Math.cos(sg[3]);g.strokeStyle=col([255,230,180],Math.min(.9,al+.15));g.lineWidth=1.6;g.beginPath();g.moveTo(mx-24*ca,Y-34-24*sa);g.lineTo(mx+24*ca,Y-34+24*sa);g.stroke();}});
    var axes=[0,a,Math.PI/2];
    for(var i=0;i<3;i++){g.strokeStyle=(i===1?'rgba(255,180,84,.8)':'rgba(150,170,200,.6)');g.lineWidth=1.4;g.strokeRect(X[i]-12,Y-100,24,200);
      for(var k=-3;k<=3;k++){g.beginPath();g.moveTo(X[i]-6*Math.cos(axes[i]),Y+k*22-6*Math.sin(axes[i]));g.lineTo(X[i]+6*Math.cos(axes[i]),Y+k*22+6*Math.sin(axes[i]));g.stroke();}}
    g.restore();
    D.label(640,Y+150,'two crossed filters block it all; turn a third between them to '+(a*180/Math.PI).toFixed(0)+'° and light returns');
    D.label(640,Y+170,'light through: '+(i3*100).toFixed(1)+'% (max 12.5%)',this.ins>.5?'rgba(255,180,84,.95)':'rgba(210,220,235,.85)');
  },
  how:'tension and the leg: the middle filter turns from 0° to 45° over the section · rms → beam brightness · highs → a little angle shake · Malus: I = ½cos²θ·sin²θ'};
/* ---- mirage: rays bend through a hot road ---- */
var mirage={name:'mirage',
  enter:function(){},
  draw:function(g,B,D,dt){
    var s=B.s,yg=565,h=70,A=.16+.10*s.rms+.08*s.bass,t=B.t,ls=[380,420,460,500,540,580,620,660,700],angs=[.10,.16,.22,.28,.34,.40,.46];
    g.save();g.globalCompositeOperation='lighter';g.lineWidth=1.1;
    for(var ai=0;ai<angs.length;ai++)for(var ci=0;ci<ls.length;ci++){
      var Ad=A*(1+.07*(ci-4)/4),c=wl2rgb(ls[ci]),wi=Math.min(9,Math.floor((700-ls[ci])/32.01)),al=(.15+.5*B.world[wi])*(.4+.6*s.rms)*(1-s.gap);
      var x=60,y=330,tx=Math.cos(angs[ai]),ty=Math.sin(angs[ai]);g.strokeStyle=col(c,al);g.beginPath();g.moveTo(x,y);
      for(var st=0;st<330;st++){var e=Math.exp(-(yg-y)/h),dn=-(Ad/h)*e,n=1-Ad*e,gy=dn,dot=gy*ty;
        tx+=(0-dot*tx)/n*4.8;ty+=(gy-dot*ty)/n*4.8;var L=Math.hypot(tx,ty);tx/=L;ty/=L;x+=tx*4.8;y+=ty*4.8;
        var yy=y+(y>470?Math.sin(x*.08+t*4)*1.5*s.high:0);g.lineTo(x,yy);if(y>=yg-1||x>W)break;}
      g.stroke();}
    var gr=g.createLinearGradient(0,yg-60,0,yg+60);gr.addColorStop(0,'rgba(255,170,90,0)');gr.addColorStop(.5,'rgba(255,170,90,'+(.03+.06*s.rms).toFixed(3)+')');gr.addColorStop(1,'rgba(255,170,90,0)');g.fillStyle=gr;g.fillRect(0,yg-60,W,120);
    g.restore();
    D.label(60,yg+80,'the road of glass: light bends away from the hot ground (graded index, exaggerated)');
  },
  how:'rms and bass → road heat (how hard the rays bend) · the ten world bands → ray brightness · highs → heat shimmer · gaps strip it'};
/* ---- hole: a bundle of light through a Schwarzschild black hole ---- */
var hole={name:'hole',
  enter:function(){
    var bs=[],base=5.196152;[.003,.01,.03,.07,.14,.26,.45,.75,1.2,1.9,2.9,4.3,6.5,10].forEach(function(d){bs.push(base+d);bs.push(-(base+d));});bs.push(3.4,-3.4,4.6,-4.6,5.05,-5.05);
    this.rays=bs.map(function(b){var sg=b<0?-1:1,bb=Math.abs(b),u=0,du=1/bb,ph=0,dp=.004,pts=[],acc=[0],lx=null,ly=null,len=0;
      var f=function(u_,du_){return[du_,-u_+3*u_*u_];};
      for(var i=0;i<4200;i++){var k1=f(u,du),k2=f(u+dp/2*k1[0],du+dp/2*k1[1]),k3=f(u+dp/2*k2[0],du+dp/2*k2[1]),k4=f(u+dp*k3[0],du+dp*k3[1]);
        u+=dp/6*(k1[0]+2*k2[0]+2*k3[0]+k4[0]);du+=dp/6*(k1[1]+2*k2[1]+2*k3[1]+k4[1]);ph+=dp;
        if(u>.5)break;if(i>5&&u<=0)break;if(ph>5.2*Math.PI)break;
        var r=1/Math.max(u,1e-6);if(r>60)continue;var X=-r*Math.cos(ph),Y=sg*r*Math.sin(ph);
        if(lx!==null){len+=Math.hypot(X-lx,Y-ly);}lx=X;ly=Y;pts.push([X,Y]);acc.push(len);}
      return{pts:pts,acc:acc,b:b,cap:u>.5};});
    this.pulses=[];this.i=0;},
  draw:function(g,B,D,dt){
    var s=B.s,sc=11.5*(1+.06*s.bass),cx=800,cy=360,self=this;
    for(var n=0;n<B.drained.kick;n++)if(this.pulses.length<10)this.pulses.push({age:0});
    g.save();g.globalCompositeOperation='lighter';g.lineWidth=1.2;
    this.rays.forEach(function(R,ri){var wl=380+(ri/self.rays.length)*320,c=wl2rgb(wl),wv=B.world[ri%10],al=(.16+.5*wv)*(.45+.55*s.rms)*(1-s.gap*.8);
      if(R.pts.length<2)return;g.strokeStyle=col(c,R.cap?al*.7:al);g.beginPath();g.moveTo(cx+R.pts[0][0]*sc,cy+R.pts[0][1]*sc);
      for(var i=1;i<R.pts.length;i++)g.lineTo(cx+R.pts[i][0]*sc,cy+R.pts[i][1]*sc);g.stroke();});
    for(var pi=this.pulses.length-1;pi>=0;pi--){var P=this.pulses[pi];P.age+=dt;if(P.age>7){this.pulses.splice(pi,1);continue;}
      var pos=P.age*300/sc;this.rays.forEach(function(R){var a=R.acc,lo=0,hi=a.length-1;if(pos>a[hi])return;while(lo<hi){var m=(lo+hi)>>1;if(a[m]<pos)lo=m+1;else hi=m;}
        var pt=R.pts[Math.min(lo,R.pts.length-1)];if(!pt)return;g.fillStyle=col([255,240,210],.85*(1-P.age/7));g.beginPath();g.arc(cx+pt[0]*sc,cy+pt[1]*sc,2.4,0,TAU);g.fill();});}
    var c=wl2rgb(s.lam),pr=3*sc,gr=g.createRadialGradient(cx,cy,2*sc,cx,cy,pr*1.5);gr.addColorStop(0,col(c,.0));gr.addColorStop(.45,col(c,.55*(1-s.gap)));gr.addColorStop(1,col(c,0));
    g.fillStyle=gr;g.beginPath();g.arc(cx,cy,pr*1.5,0,TAU);g.fill();g.restore();
    g.fillStyle='#000';g.beginPath();g.arc(cx,cy,2*sc,0,TAU);g.fill();
    D.label(470,cy+300,'a Schwarzschild null-geodesic bundle · horizon 2M · photon ring 3M · critical b = 5.196 M');
  },
  how:'bass → the mass breathes (scale, gently) · each kick launches a wavefront that bends round the hole · ten world bands → ray brightness · pitch → the photon ring colour · rays below b = 5.196 M are swallowed'};

/* ---- chladni v2: a living sand disc. No box, no square plate: a round, breathing membrane whose edge is a slow blob.
   The pitch picks the figure (n spokes, m rings); the sand flows to the still lines and slides along them like a living thing;
   a kick throws a ripple across the disc and shakes the sand loose, the held tone gathers it back. Ten petals round the rim are the ten bands. ---- */
var CHN=[[2,1],[3,1],[4,1],[3,2],[5,1],[4,2],[6,1],[5,2],[7,1],[4,3],[6,2],[8,1]];
var chladni={name:'chladni',
  enter:function(){this.N=2600;this.px=new Float32Array(this.N);this.py=new Float32Array(this.N);this.sg=new Float32Array(this.N);var r=rngf(5);
    for(var i=0;i<this.N;i++){var a=r()*TAU,q=Math.sqrt(r())*.95;this.px[i]=q*Math.cos(a);this.py[i]=q*Math.sin(a);this.sg[i]=r()<.5?-1:1;}
    this.r=rngf(9);this.nm=CHN[9];this.sh=.8;this.rip=[];this.ph=0;this.spin=0;},
  draw:function(g,B,D,dt){
    var s=B.s,CX=900,CY=382,R0=250,PI=Math.PI,nm=CHN[B.pc%12],c=wl2rgb(s.lam),i,r=this.r,t=B.t,n=nm[0],m=nm[1];
    if(nm!==this.nm){this.nm=nm;this.sh=Math.max(this.sh,.5);}
    var kk=B.drained.kick,sn_=B.drained.snare;this.sh=Math.min(1,this.sh+.5*kk+.2*sn_);this.sh*=Math.exp(-dt/.9);
    if(kk>0)this.rip.push({age:0});this.rip=this.rip.filter(function(q){q.age+=dt;return q.age<1.6;});
    this.ph+=dt*(.05+.25*s.mid);
    var breathe=1+.05*Math.sin(t*1.3)+.06*B.kickEnv,k1=Math.min(.45,dt*11*(1-.75*this.sh)),jit=.0006*(1+3*s.high)+.04*this.sh*dt*20,flow=dt*(.05+.22*s.mid)*(1-.8*this.sh);
    var blob=function(th){return 1+.07*Math.cos(3*th+.3*t)+.05*Math.cos(5*th-.2*t+1)+.03*Math.cos(7*th+.5*t);};
    for(i=0;i<this.N;i++){var x=this.px[i],y=this.py[i],rr=Math.max(.06,Math.sqrt(x*x+y*y)),th=Math.atan2(y,x),a1=n*th+this.ph,mr=m*PI*rr*breathe,
        cA=Math.cos(a1),sA=Math.sin(a1),cr=Math.cos(mr),sr=Math.sin(mr),f=cA*cr,fr=-cA*m*PI*breathe*sr,ft=-n*sA*cr/rr,
        fx=fr*Math.cos(th)-ft*Math.sin(th),fy=fr*Math.sin(th)+ft*Math.cos(th),gg=fx*fx+fy*fy+.06,st=clamp(f/gg,-.07,.07)*k1*9;
      var ox=x,oy=y;x-=st*fx;y-=st*fy;var gl=Math.sqrt(gg);x+=this.sg[i]*(-fy/gl)*flow;y+=this.sg[i]*(fx/gl)*flow;
      x+=(r()-.5)*jit;y+=(r()-.5)*jit;
      var r2=Math.sqrt(x*x+y*y),lim=blob(Math.atan2(y,x))*.95;if(r2>lim){x*=lim/r2;y*=lim/r2;}
      this.px[i]=x;this.py[i]=y;this.ox=this.ox||new Float32Array(this.N);this.oy=this.oy||new Float32Array(this.N);this.ox[i]=ox;this.oy[i]=oy;}
    g.save();g.globalCompositeOperation='lighter';
    /* the heart glow */
    var gr=g.createRadialGradient(CX,CY,0,CX,CY,R0*1.05);gr.addColorStop(0,col(c,.10+.14*s.rms));gr.addColorStop(1,col(c,0));g.fillStyle=gr;g.fillRect(CX-R0*1.3,CY-R0*1.3,R0*2.6,R0*2.6);
    /* the sand: short streaks, the faster it moves the longer they smear */
    g.lineCap='round';var cw=[Math.min(255,c[0]+60),Math.min(255,c[1]+60),Math.min(255,c[2]+60)];
    for(i=0;i<this.N;i++){var X=CX+this.px[i]*R0,Y=CY+this.py[i]*R0,Xo=CX+this.ox[i]*R0,Yo=CY+this.oy[i]*R0,rad=Math.sqrt(this.px[i]*this.px[i]+this.py[i]*this.py[i]);
      var sp=Math.abs(X-Xo)+Math.abs(Y-Yo),warm=i%7===0;
      g.strokeStyle=col(warm?cw:c,(.42+.4*(1-this.sh))*(1-.35*rad));g.lineWidth=1.1+1.6*this.sh*(i%3===0?1:.4)+(warm?.5:0);
      g.beginPath();g.moveTo(Xo,Yo);g.lineTo(X+.01,Y);g.stroke();}
    /* ripples from each kick: the edge wobbles the same way the disc does */
    this.rip.forEach(function(q){var rad=.1+q.age*.62,al=.5*Math.exp(-q.age*2.4);g.strokeStyle=col(cw,al);g.lineWidth=2.4*Math.exp(-q.age*1.6)+.6;g.beginPath();
      for(var j=0;j<=120;j++){var th=j/120*TAU,rr=R0*rad*(blob(th)*.92);var xx=CX+rr*Math.cos(th),yy=CY+rr*Math.sin(th);if(j)g.lineTo(xx,yy);else g.moveTo(xx,yy);}g.stroke();});
    /* the living edge, barely there */
    g.strokeStyle=col(c,.16+.2*B.kickEnv);g.lineWidth=1;g.beginPath();
    for(i=0;i<=160;i++){var th2=i/160*TAU,rr2=R0*blob(th2)*.97;var x2=CX+rr2*Math.cos(th2),y2=CY+rr2*Math.sin(th2);if(i)g.lineTo(x2,y2);else g.moveTo(x2,y2);}g.stroke();
    /* ten petals round the rim: the ten bands (low = red, high = violet), mirrored so the disc stays balanced */
    for(i=0;i<10;i++){var wv=B.world[i],cc=wl2rgb(700-i*32);[1,-1].forEach(function(sd){var th3=-PI/2+sd*(.28+i*.27),rr3=R0*blob(th3)*1.0+8,len=6+70*wv;
      g.strokeStyle=col(cc,.25+.55*wv);g.lineWidth=3.2;g.beginPath();g.moveTo(CX+rr3*Math.cos(th3),CY+rr3*Math.sin(th3));g.lineTo(CX+(rr3+len)*Math.cos(th3),CY+(rr3+len)*Math.sin(th3));g.stroke();});}
    g.restore();
    D.label(CX-R0,CY+R0+44,'sand disc · '+n+' spokes, '+m+' ring'+(m>1?'s':'')+' · pitch '+NOTE[B.pc],'rgba(210,220,235,.8)');
  },
  how:'a round, breathing membrane (its edge is a slow blob) · pitch class → the figure: n spokes and m rings · the sand flows to the still lines and slides along them · a kick throws a ripple and shakes it loose, the held tone gathers it back · mids → how fast the figure turns and the sand flows · highs → jitter · ten petals round the rim = the ten bands, red (low) to violet (high) · colour = pitch'};
var EXTRAS={chladni:chladni,caustics:caustics,slit:slit,grating:grating,etalon:etalon,polar:polar,mirage:mirage,hole:hole};
var BASEHOW='triangular prisms: the score decides which come together (one → rhombus → trapezoid → hexagon → star) · they drift in slowly and join into one glass; the white beam is traced through the union · centroid → dispersion · percussive share → index (more trapped light) · ten world bands → ray brightness, red (low) to violet · strongest pitch class → the bold pitch ray (Hz × 2⁴⁰) · the low-end pulse leaving → colours subtract to white · valence (oh no / oh wow) → beam tilt · every envelope is slow, so nothing snaps';


/* ============================ PHOTONS: every word and every tick rides the beam ============================ */
function drawPhotons(g,path,D,dt,c){
  var P=D.photons;if(!P||!P.length||!path)return;
  var L=[0],i;for(i=1;i<path.length;i++)L.push(L[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));var tot=L[L.length-1]||1;
  for(i=P.length-1;i>=0;i--){var p=P[i];p.age+=dt;var u=p.age/p.T;if(u>=1){P[i]=P[P.length-1];P.pop();continue;}
    if(u<0)continue;var d=Math.pow(u,.85)*tot,j=1;while(j<L.length-1&&L[j]<d)j++;var f=(d-L[j-1])/Math.max(1e-6,L[j]-L[j-1]),x=path[j-1][0]+(path[j][0]-path[j-1][0])*f,y=path[j-1][1]+(path[j][1]-path[j-1][1])*f;
    var r=p.big?7:2.6,a=p.big?.95:.8,gr=g.createRadialGradient(x,y,0,x,y,r*2.6);gr.addColorStop(0,col(p.big?c:[255,255,255],a));gr.addColorStop(1,col(c,0));g.fillStyle=gr;g.fillRect(x-r*2.6,y-r*2.6,r*5.2,r*5.2);
    g.fillStyle='rgba(255,255,255,'+a.toFixed(2)+')';g.beginPath();g.arc(x,y,r*.45,0,TAU);g.fill();}
}
/* ============================ THE TALE: the lyrics as a score ============================
   Each row: [section, phrase (normalised words), fallback fraction of the section, effects].
   The phrase is searched in the timing file's words; if it was not heard, the fallback fraction is used.
   Effects: shape (quantised to the next beat), extra, burst (colours open wide), flash, gap (colour drains to white),
   val (beam tilt: oh no / oh wow), hum, column, ghost (afterimage), obs (the observer), pulses (a burst on every beat). */
var CHAP={intro:'the tick',v1:'the gate',hook:'oh no · oh wow',v2:'the wild thing',dub:'the wire',v3:'the throw',pinch:'the column',brk:'the bar',v4:'the road',decay:'the half','return':'the cup'};
var CHAPN={intro:'I',v1:'II',hook:'III',v2:'IV',dub:'V',v3:'VI',pinch:'VII',brk:'VIII',v4:'IX',decay:'X','return':'XI'};
var ENERGY={intro:[.08,.16],v1:[.24,.42],hook:[.5,.58],v2:[.44,.62],dub:[.36,.3],v3:[.66,.86],pinch:[.86,1],brk:[0,0],v4:[.34,.46],decay:[.32,0],'return':[.12,.16]};
var TALE=[
 ['intro','',0,{shape:'tri',extra:'-',why:'the tick: one prism, white light, one photon at a time'}],
 ['intro','half',.55,{gap:.55,dur:2.5,burst:.3,why:'"half": the colour halves toward white'}],
 ['v1','',0,{shape:'tri',extra:'-',why:'the gate: one prism'}],
 ['v1','gate swings wide',.02,{burst:.9,why:'"the gate swings wide": the colours open'}],
 ['v1','gas tube struck',.12,{burst:.6,why:'"a gas tube struck": the lane lights up'}],
 ['v1','but he pours them tea',.28,{extra:'caustics',why:'"tea ... the rings stand still like sand on a plate": the water plate ripples'}],
 ['v1','sand on a plate',.4,{extra:'chladni',burst:.6,why:'"the rings stand still like the sand on a plate when the bow string sings": a Chladni plate, the sand on the nodal lines'}],
 ['v1','told twice',.52,{shape:'rhombus',burst:.7,why:'"told twice": a second prism joins'}],
 ['v1','the third time round',.64,{shape:'trapezoid',burst:.8,why:'"the third time round": a third prism, a thief in the tale'}],
 ['v1','he wont say yes',.74,{gap:.55,dur:3.5,why:'"he won\'t say yes": the colour withholds'}],
 ['v1','throws it wide',.84,{burst:1,flash:.22,why:'"throws it wide": the lane throws the glow wide'}],
 ['v1','the dark keeps half',.89,{gap:.7,dur:3,why:'"the dark keeps half": half the colour goes out'}],
 ['v1','rain on tin',.95,{shape:'tri',extra:'-',why:'"ticks like rain on tin": one prism, every tick a photon'}],
 ['hook','',0,{shape:'bowtie',extra:'-',why:'the crowd: two prisms at one point'}],
 ['hook','oh no',.04,{val:-1,vd:3.2,gap:.5,dur:3,why:'"oh no": the beam tilts down, the colour contracts'}],
 ['hook','oh wow',.45,{val:1,vd:3.4,burst:1,flash:.3,why:'"oh wow": the beam tilts up, the colours burst'}],
 ['hook','half',.86,{gap:.4,dur:2,why:'"half"'}],
 ['v2','',0,{shape:'rhombus',extra:'-',why:'the wild thing: two prisms'}],
 ['v2','wild thing walks in',.02,{burst:1,why:'"a wild thing walks in": the colours burst'}],
 ['v2','fiddle wakes up',.14,{burst:.6,pulses:.5,pd:5,extra:'chladni',why:'"the fiddle wakes up": a pulse on every beat, and the plate that makes the sound visible'}],
 ['v2','flame goes gold',.28,{val:.6,vd:5,burst:.5,why:'"the flame goes gold": a warm tilt'}],
 ['v2','horse from the stars',.42,{shape:'trapezoid',burst:.8,why:'"a horse from the stars": a third prism'}],
 ['v2','louder they say it',.62,{gap:.5,dur:4,why:'"the louder they say it the less it\'s found": the colour drains'}],
 ['v2','boy rides out',.72,{shape:'long',burst:.6,why:'"the boy rides out where the road thins": four prisms in a row'}],
 ['v2','dust hangs charged',.84,{extra:'grating',why:'"dust ... in a crystal row": slits at prime positions'}],
 ['v2','rinses the cups',.96,{shape:'rhombus',extra:'-',why:'"he rinses the cups and sets them in line": calm, two prisms'}],
 ['dub','',0,{shape:'bigtri',extra:'-',why:'the deep voice: four prisms fold into one'}],
 ['dub','signal and noise',.03,{burst:.6,why:'"signal and noise"'}],
 ['dub','every mouth is a wire',.12,{extra:'etalon',why:'"every wire has a voice": rings of resonance'}],
 ['dub','the charge rearranged',.38,{extra:'polar',burst:.5,why:'"the charge rearranged": crossed filters change the light'}],
 ['dub','little machine',.52,{shape:'propeller',extra:'-',why:'"a little machine learns its way through the maze": three prisms turn'}],
 ['dub','switches itself off',.64,{gap:.9,dur:4,obs:5,why:'"a box with one switch that switches itself off": the colour switches off; a watcher appears'}],
 ['dub','a coin that was never shown',.84,{extra:'hole',why:'"a coin that was never shown": the dark object nothing returns from'}],
 ['dub','walks home alone',.97,{extra:'-',gap:.4,dur:3,why:'"the meaning walks home alone": one beam, subtracted'}],
 ['v3','',0,{shape:'propeller',extra:'polar',why:'the throw: three prisms turn, three crossed filters'}],
 ['v3','the bone goes down',.04,{burst:1.2,flash:.35,why:'"the bone goes down": the throw'}],
 ['v3','lane comes running',.14,{shape:'bigtri',burst:.9,why:'"the lane comes running"'}],
 ['v3','stamping starts',.26,{pulses:1,pd:9,extra:'caustics',why:'"the stamping starts": a pulse on every beat, the floor ripples'}],
 ['v3','a thousand rooms',.4,{shape:'hexagon',burst:.9,why:'"a thousand rooms in one small room": six prisms pack into one'}],
 ['v3','everyones sure',.52,{burst:.8,extra:'-',why:'"everyone\'s sure and the sure gets loud"'}],
 ['v3','the rumour runs',.64,{shape:'propeller',pulses:.8,pd:8,why:'"the rumour runs faster than the boy": the turn speeds up'}],
 ['v3','like a flare',.8,{flash:1,burst:1.4,why:'"the sure goes up like a flare": white'}],
 ['v3','its gone',.84,{gap:1,dur:3.5,why:'"and it\'s gone": blackout'}],
 ['v3','green ghost',.88,{ghost:5.5,why:'"a green ghost on the eye": the afterimage, the complement of the colour'}],
 ['v3','he sits by the bed',.95,{shape:'tri',extra:'-',hum:'sec',why:'"he sits by the bed and he hums": one prism, a slow breathing ring'}],
 ['pinch','',0,{shape:'hexagon',extra:'etalon',pulses:.9,pd:'sec',why:'the pinch: six prisms, rings stack, a pulse on every beat'}],
 ['pinch','a man cut in the rock',.1,{burst:.9,why:'"a man cut in the rock": the first hit'}],
 ['pinch','the sky stood on him',.45,{shape:'star',column:'sec',burst:1.1,why:'"the sky stood on him like a column": twelve prisms, a column of light'}],
 ['pinch','the lane climbs',.62,{burst:1.3,flash:.25,why:'"the lane climbs": the peak builds'}],
 ['pinch','he goes low',.8,{gap:.6,dur:2.5,burst:1.4,why:'"he goes low": the colour is crushed to white at the top of the climb'}],
 ['brk','',0,{flash:1,shape:'tri',extra:'-',gap:1,dur:'sec',obs:'sec',hum:'sec',why:'the bar with no beat: white, then nothing; the man alone, watched'}],
 ['v4','',0,{shape:'tri',extra:'-',why:'half-time: one prism, the colour returns slowly'}],
 ['v4','the drums come up the road',.04,{extra:'mirage',shape:'hexagon',burst:.8,why:'"the drums come up the road": the road of glass; six prisms'}],
 ['v4','one by one',.24,{burst:.6,pulses:.5,pd:4,why:'"they take them one by one": a soft pulse each'}],
 ['v4','every door goes shut',.5,{gap:.65,dur:3,why:'"every door goes shut": the colour drains'}],
 ['v4','he takes his coat down',.68,{shape:'tri',extra:'-',why:'"he takes his coat down": one prism again'}],
 ['v4','he hums what they cried',.82,{hum:'sec',burst:.7,why:'"he hums what they cried": the slow ring, the warm peak'}],
 ['decay','',0,{shape:'tri',extra:'slit',gap:.85,rise:11,dur:'sec',why:'the decay: the experiment, one photon per tick, the colour lets go'}],
 ['return','',0,{shape:'rhombus',extra:'-',burst:.8,why:'the first beat again: the colours return'}],
 ['return','gate swings wide',.05,{burst:.7,why:'"the gate swings wide": again, smaller'}],
 ['return','the cup is warm',.2,{hum:8,why:'"the cup is warm": the slow ring'}],
 ['return','and nobody',.92,{gap:.8,dur:5,why:'"and nobody": the light drains; the beat cuts'}]
];
function nrm(x){return String(x).toLowerCase().replace(/[^a-z0-9 ]/g,'').trim();}
function resolveTale(F,T){
  var secs=F.sections,words=T.words||[],toks=words.map(function(w){return nrm(w.text);}),beats=T.beats||[];
  var S={shapes:[],extras:[],ev:{burst:[],flash:[],gap:[],val:[],hum:[],col:[],ghost:[],obs:[],pulse:[]},log:[],found:0,total:0,beats:beats,words:words,lines:T.lines||[],lw:{}};
  words.forEach(function(w,i){(S.lw[w.line]=S.lw[w.line]||[]).push(w);});
  var lastT={},nextBeat=function(t){for(var i=0;i<beats.length;i++)if(beats[i]>=t-.001)return beats[i]-t<.75?beats[i]:t;return t;};
  TALE.forEach(function(r){
    var sec=null;for(var i=0;i<secs.length;i++)if(secs[i].name===r[0]){sec=secs[i];break;}if(!sec)return;
    var s0=sec.start,s1=sec.end,ph=r[1]?r[1].split(' '):[],t=null,from=Math.max(s0,lastT[r[0]]||s0),heard=false;
    if(ph.length){for(var a=0;a+ph.length<=toks.length;a++){if(words[a].start<from)continue;if(words[a].start>=s1)break;var ok=true;for(var b=0;b<ph.length;b++)if(toks[a+b]!==ph[b]){ok=false;break;}if(ok){t=words[a].start;heard=true;break;}}
      S.total++;if(heard)S.found++;if(t===null)t=Math.max(from+.05,s0+r[2]*(s1-s0));}
    else t=s0;
    lastT[r[0]]=t;var fx=r[3],dv=function(v,def){return v==='sec'?Math.max(.5,s1-t):(v===undefined?def:v);};
    if(fx.shape)S.shapes.push({t:nextBeat(t),name:fx.shape,why:fx.why});
    if(fx.extra!==undefined)S.extras.push({t:t,name:fx.extra==='-'?null:fx.extra,why:fx.why});
    if(fx.burst)S.ev.burst.push({t:t,k:fx.burst});
    if(fx.flash)S.ev.flash.push({t:t,k:fx.flash});
    if(fx.gap!==undefined)S.ev.gap.push({t:t,k:fx.gap,dur:dv(fx.dur,3),rise:fx.rise||.5});
    if(fx.val)S.ev.val.push({t:t,v:fx.val,dur:dv(fx.vd,3)});
    if(fx.hum)S.ev.hum.push({t:t,dur:dv(fx.hum,8)});
    if(fx.column)S.ev.col.push({t:t,dur:dv(fx.column,6)});
    if(fx.ghost)S.ev.ghost.push({t:t,dur:dv(fx.ghost,5)});
    if(fx.obs)S.ev.obs.push({t:t,dur:dv(fx.obs,5)});
    if(fx.pulses)S.ev.pulse.push({t:t,k:fx.pulses,dur:dv(fx.pd,6)});
    S.log.push({t:t,txt:(heard||!ph.length?'':'(timed by fraction) ')+fx.why});
  });
  var by=function(a,b){return a.t-b.t;};S.shapes.sort(by);S.extras.sort(by);S.log.sort(by);
  return S;}
var NOFX={rings:[],burst:0,ringAge:9,ringK:0,flash:0,gap:0,val:0,hum:0,col:0,ghost:0,obs:0};
function envIO(a,rise,dur,fall){return a<0?0:sm(a,0,rise)*(1-sm(a,dur,dur+fall));}
function secAt(B,t){for(var i=0;i<B.sections.length;i++)if(t>=B.sections[i].start&&t<B.sections[i].end)return B.sections[i];return null;}
function energyAt(B,t){var sc=secAt(B,t);return sc&&ENERGY[sc.name]?lerp(ENERGY[sc.name][0],ENERGY[sc.name][1],(t-sc.start)/Math.max(.001,sc.end-sc.start)):0;}
function overlay(g,B,D,dt){
  var fx=D.fx;if(!fx||D.mode!=='story')return;var pc=Base.pc||[330,360],c=wl2rgb(B.s.lam),t=B.t;
  g.save();g.globalCompositeOperation='lighter';
  (fx.rings||[]).forEach(function(rg){var sn=snapAt(rg.tt),c2=wl2rgb(sn.lam),age=rg.age,R0=40+640*(1-Math.exp(-age*2.1)),
      al=.62*Math.min(1.2,rg.k)*Math.exp(-age*1.5),amp=(16+40*rg.k)*Math.exp(-age*.8),nl=3+sn.pc,i,j,th,r,x,y;
    [1,.8].forEach(function(sc,pass){g.strokeStyle=pass?col([255,255,255],al*.5):col(c2,al);g.lineWidth=pass?1:1.6+2.4*Math.min(1,rg.k);g.beginPath();
      for(i=0;i<=200;i++){th=i/200*TAU;r=R0+amp*.8*Math.cos(nl*th+age*.6);
        for(j=0;j<10;j++)r+=amp*sn.w[j]*.9*Math.cos((j+2)*th+j*1.3-(j%2?1:-1)*age*.5);
        r*=sc;x=pc[0]+r*Math.cos(th);y=pc[1]+r*Math.sin(th);if(i)g.lineTo(x,y);else g.moveTo(x,y);}
      g.stroke();});});
  if(fx.col>.02){var w=6+40*fx.col,gr=g.createLinearGradient(pc[0]-w,0,pc[0]+w,0);gr.addColorStop(0,col(c,0));gr.addColorStop(.5,col(c,.32*fx.col));gr.addColorStop(1,col(c,0));g.fillStyle=gr;g.fillRect(pc[0]-w,0,2*w,H);
    g.fillStyle='rgba(255,255,255,'+(.6*fx.col).toFixed(3)+')';g.fillRect(pc[0]-1,0,2,H);}
  if(fx.hum>.02){for(var q=0;q<3;q++){var ph=(t*.42+q/3)%1,rr=26+110*ph;g.strokeStyle=col(c,.42*fx.hum*(1-ph));g.lineWidth=1.8;g.beginPath();g.arc(pc[0],pc[1],rr,0,TAU);g.stroke();}
    g.fillStyle=col([255,240,215],.5*fx.hum*(.6+.4*Math.sin(t*TAU*.42)));g.beginPath();g.arc(pc[0],pc[1],4.5,0,TAU);g.fill();}
  if(fx.ghost>.02){var cc=[255-c[0],255-c[1],255-c[2]],gg=g.createRadialGradient(SCRX-30,360,0,SCRX-30,360,170);gg.addColorStop(0,col(cc,.26*fx.ghost));gg.addColorStop(.6,col(cc,.10*fx.ghost));gg.addColorStop(1,col(cc,0));g.fillStyle=gg;g.fillRect(SCRX-210,150,420,420);g.strokeStyle=col(cc,.35*fx.ghost);g.lineWidth=1.2;g.beginPath();g.arc(SCRX-30,360,70+18*Math.sin(t*1.3),0,TAU);g.stroke();}
  if(fx.flash>.01){g.fillStyle='rgba(255,255,255,'+Math.min(.7,.55*fx.flash).toFixed(3)+')';g.fillRect(0,0,W,H);}
  g.restore();}
function drawStory(h,B,D){
  var S=D.story;if(!S||D.mode!=='story')return;var t=B.t,dur=B.cutAt||F.duration;
  var x0=770,x1=1262,y0=14,y1=46,N=140,i,e,x,y;
  h.save();h.lineWidth=1;h.strokeStyle='rgba(118,132,154,.6)';h.beginPath();
  for(i=0;i<=N;i++){e=energyAt(B,i/N*dur);x=x0+(x1-x0)*i/N;y=y1-(y1-y0)*e;if(i)h.lineTo(x,y);else h.moveTo(x,y);}h.stroke();
  h.strokeStyle='rgba(255,180,84,.95)';h.lineWidth=1.6;h.beginPath();var nn=Math.floor(N*Math.min(1,t/dur));for(i=0;i<=nn;i++){e=energyAt(B,i/N*dur);x=x0+(x1-x0)*i/N;y=y1-(y1-y0)*e;if(i)h.lineTo(x,y);else h.moveTo(x,y);}h.stroke();
  B.sections.forEach(function(sc){var xx=x0+(x1-x0)*sc.start/dur;h.strokeStyle='rgba(118,132,154,.35)';h.beginPath();h.moveTo(xx,y1);h.lineTo(xx,y1+4);h.stroke();});
  var px=x0+(x1-x0)*Math.min(1,t/dur);h.fillStyle='rgba(255,180,84,1)';h.beginPath();h.arc(px,y1-(y1-y0)*energyAt(B,t),3.2,0,TAU);h.fill();
  h.font='11px ui-monospace,monospace';h.fillStyle='rgba(118,132,154,.9)';h.textAlign='right';h.fillText('the journey: intensity of the tale',x1,y1+16);h.textAlign='left';
  /* the lyric line, the sung word lit */
  var li=-1;for(i=0;i<S.lines.length;i++){if(S.lines[i].start<=t+.05)li=i;else break;}
  var ws0=S.lw[li]||[],unheard=ws0.length>0&&ws0.every(function(w){return w.guess;})&&S.lines[li]&&S.lines[li].text.length>14;
  if(li>=0&&!unheard&&t<S.lines[li].end+1.2){
    /* the words are sand on the same plate: they ride the bass as a wave, the sung word swells and takes the pitch colour,
       a kick shakes its letters, a held word spreads its letters (the tone being held), sung words settle and sink like sand. */
    var ws=ws0,fs=24,sB=B.s,pcol=wl2rgb(sB.lam),sp=function(k){var v=Math.sin(k*127.1+311.7)*43758.5453;return v-Math.floor(v);};
    h.font=fs+'px ui-monospace,monospace';var tw=0;ws.forEach(function(w){tw+=h.measureText(w.text+' ').width;});
    if(tw>1100){fs=Math.floor(fs*1100/tw);h.font=fs+'px ui-monospace,monospace';tw=0;ws.forEach(function(w){tw+=h.measureText(w.text+' ').width;});}
    var xx=W/2-tw/2,amp=2.5+9*sB.bass,base=98,sg=h.measureText(" ").width*1.8,widx=0;
    ws.forEach(function(w,wi){var cur=t>=w.start&&t<w.end+.18,done=t>=w.end+.18,ww=h.measureText(w.text).width,cx=xx+ww/2;
      var dur=Math.max(.15,w.end-w.start),held=cur?Math.min(1,dur/1.2):0,prog=cur?clamp((t-w.start)/dur):(done?1:0),
          sinkT=done?clamp((t-w.end-.18)/2.2):0,sc=cur?1.08+.22*Math.sin(Math.PI*Math.min(1,prog+.1)):1;
      var wy=base+amp*Math.sin(cx*.018-t*2.3)-(cur?10:0)+(done?7*sinkT:0);
      h.save();h.translate(cx,wy);h.scale(sc,sc);
      var lx=-ww/2,ns=w.text.length,spread=cur?(2.5+9*held)*Math.sin(Math.PI*Math.min(1,prog)):0;
      if(cur){h.shadowColor=col(pcol,.9);h.shadowBlur=14+14*B.kickEnv;}
      for(var k=0;k<ns;k++){var ch=w.text.charAt(k),cw=h.measureText(ch).width,off=(k-(ns-1)/2)*spread,
          jx=cur?(sp(k+Math.floor(t*24))-.5)*5*B.kickEnv:0,jy=cur?(sp(k*3+Math.floor(t*24))-.5)*5*B.kickEnv:(done?(sp(k+wi)-.5)*3*sinkT:0);
        h.fillStyle=cur?col([Math.min(255,pcol[0]+90),Math.min(255,pcol[1]+90),Math.min(255,pcol[2]+90)],1):
          (done?col([168-.35*(168-pcol[0]),184-.35*(184-pcol[1]),204-.35*(204-pcol[2])],.85-.35*sinkT):'rgba(96,110,130,'+(.55+.25*Math.sin(t*1.7+wi)).toFixed(2)+')');
        h.fillText(ch,lx+off+jx,jy);lx+=cw;}
      h.restore();xx+=ww+sg;});
    /* a hairline under the line, drawn as the same wave: the plate the words sit on */
    h.strokeStyle=col(pcol,.22);h.lineWidth=1;h.beginPath();for(var q=0;q<=80;q++){var qx=W/2-tw/2+tw*q/80,qy=base+14+amp*Math.sin(qx*.018-t*2.3);if(q)h.lineTo(qx,qy);else h.moveTo(qx,qy);}h.stroke();}
  h.restore();}

/* ============================ THE DIRECTOR ============================ */
var SCORE={
  intro:{sh:[[0,1,'tri','one triangular prism: white light in, nothing to subtract yet']],cues:[[0,1,null,'the bell: one prism, white light, nothing to subtract yet']]},
  v1:{sh:[[0,.5,'tri','one prism, the morning'],[.5,1,'rhombus','a second prism drifts in and joins: two triangles make a rhombus']],cues:[[0,1,'caustics','the gate and the morning: bass and held chords ripple a water plate; the caustic is the ripple read as light']]},
  hook:{sh:[[0,1,'bowtie','the crowd splits the colour: two prisms meet at one point, oh no tilts the beam one way, oh wow the other']],cues:[[0,1,null,'the crowd splits the colour: oh no tilts the beam one way, oh wow the other; no extra layer']]},
  v2:{sh:[[0,.5,'rhombus','the horse: two prisms joined'],[.5,1,'trapezoid','a third joins: the trapezoid']],cues:[[0,.5,null,'the horse: a second glass, nothing else'],[.5,1,'grating','the prime arpeggio begins: one slit per onset, at prime positions']]},
  dub:{sh:[[0,1,'bigtri','four prisms fold into one big triangle: the deep voice']],cues:[[0,1,'hole','the deep voice: the signal falls through a black hole and comes out the other side']]},
  v3:{sh:[[0,1,'propeller','three prisms turn about one point, one for each filter']],cues:[[0,1,'polar','the leg: three crossed filters; the bad turn, a third filter between, and light returns']]},
  pinch:{sh:[[0,.5,'hexagon','six prisms come together: the hexagon'],[.5,1,'star','the hexagon grows its six points: a star']],cues:[[0,1,'etalon','the pinch: the harmonic series stacks up one ring set per half bar, each turning']]},
  brk:{sh:[[0,1,'tri','the man: one prism, white only']],cues:[[0,1,null,'the one bar with no beat: the man, white only']]},
  v4:{sh:[[0,1,'hexagon','the army: six, fitted edge to edge']],cues:[[0,1,'mirage','the army: the road of glass, rays bending off the hot ground']]},
  decay:{sh:[[0,1,'tri','the experiment has its own prism now']],cues:[[0,1,'slit','the decay: photons arrive one tick at a time, the pattern halving as the ticks thin']]},
  'return':{sh:[[0,1,'tri','one prism, white beam, cut dead mid-line']],cues:[[0,1,null,'the return: one prism, white beam, cut dead mid-line']]}
};
var JAZZ_ORDER=['tri','rhombus','trapezoid','bigtri','hexagon','star'];
function Director(B,mode,seed){
  this.B=B;this.mode=mode;this.r=rngf(seed);this.stack=[];this.cur=null;this.shape='tri';this.lastShape=-99;this.holdUntil=0;this.last={};this.prevSec=null;this.gapPrev=false;
  this.fx=NOFX;this.E=.1;this.story=null;this.photons=[];this.sLast=-9;this.sp=0;this.sn=0;this.stackN=1;this.insT=0;this.ins=0;this.observed=false;this.lastHear=-9;this.lastDecide=-9;this.cutDone=false;this.logs=[];this.labels=[];this.onlog=null;this.why='';this.lastCue='';
}
Director.prototype.label=function(x,y,txt,c){this.labels.push([x,y,txt,c||'rgba(118,132,154,.95)']);};
Director.prototype.log=function(kind,txt){var e={t:this.B.t,kind:kind,txt:txt};this.logs.push(e);if(this.logs.length>400)this.logs.shift();if(this.onlog)this.onlog(e);};
Director.prototype.setShape=function(shape,why){if(shape===this.shape)return;this.shape=shape;this.lastShape=this.B.t;
  this.log('director','prisms → '+shape+' ('+SHAPES[shape].length+' triangle'+(SHAPES[shape].length>1?'s':'')+': '+SHAPEN[shape]+')  — '+why);};
Director.prototype.setExtra=function(name,why){
  if(name===this.cur)return;var t=this.B.t;
  this.stack.forEach(function(e){e.target=0;});
  if(name){var I=EXTRAS[name];I.enter();I.cv=I.cv||(function(){var c=document.createElement('canvas');c.width=W;c.height=H;return c;})();I.g=I.cv.getContext('2d');I.g.clearRect(0,0,W,H);
    this.stack.push({name:name,env:0,target:1});this.last[name]=t;this.log('director','+ '+name+'  — '+why);this.log('map',name+': '+I.how);}
  else this.log('director','− '+(this.cur||'extra')+'  — '+why);
  this.cur=name;this.why=why;this.holdUntil=t+20;
};
Director.prototype.affinity=function(){var B=this.B,s=B.s,t=B.t,a={};
  a.chladni=.6*(1-s.perc)*(1-s.tension)+.2*s.mid;a.caustics=.55*s.bass+.45*(1-s.perc);a.slit=.55*Math.min(1,s.tickrate/5)+.45*(1-s.rms);a.grating=.5*Math.min(1,B.rate.pluck/4)+.5*s.centroid;
  a.etalon=(1-s.perc)*(.35+.65*s.tension);a.polar=s.tension*(.4+.6*s.mid);a.mirage=(1-s.high)*s.bass*(1-s.tension)*1.2;a.hole=s.bass*(1-s.centroid)*(1-s.high)*1.4;
  for(var k in a){a[k]+=.10*(this.r()-.5)-.5*Math.exp(-(t-(this.last[k]===undefined?-999:this.last[k]))/25)+(k===this.cur?.15:0);}
  return a;};

Director.prototype.tale=function(t){
  var S=this.story,ev=S.ev,fx={rings:[],burst:0,ringAge:9,ringK:0,flash:0,gap:0,val:0,hum:0,col:0,ghost:0,obs:0},i,a,e,bt=S.beats;
  var rings=[];var hit=function(tt,k){a=t-tt;if(a>=0&&a<3){e=k*Math.exp(-a/.42);if(e>fx.burst)fx.burst=e;if(k>=.4&&a<2.6)rings.push({tt:tt,k:k,age:a});if(k>=.5&&a<fx.ringAge){fx.ringAge=a;fx.ringK=k;}}};
  ev.burst.forEach(function(b){hit(b.t,b.k);});
  ev.pulse.forEach(function(p){if(t<p.t||t>=p.t+p.dur+.5)return;var lo=0,hi=bt.length;while(lo<hi){var m=(lo+hi)>>1;if(bt[m]<=t)lo=m+1;else hi=m;}var b=bt[lo-1];if(b!==undefined&&b>=p.t&&b<p.t+p.dur)hit(b,p.k);});
  ev.flash.forEach(function(f){a=t-f.t;if(a>=0&&a<1.2){e=f.k*Math.min(1,a/.04)*Math.exp(-a/.22);if(e>fx.flash)fx.flash=e;}});
  ev.gap.forEach(function(g){e=g.k*envIO(t-g.t,g.rise,g.dur,1.2);if(e>fx.gap)fx.gap=e;});
  ev.val.forEach(function(v){fx.val+=v.v*envIO(t-v.t,.4,v.dur,1);});fx.val=clamp(fx.val,-1,1);
  ev.hum.forEach(function(h){e=envIO(t-h.t,1.5,h.dur,2);if(e>fx.hum)fx.hum=e;});
  ev.col.forEach(function(h){e=envIO(t-h.t,.8,h.dur,.4);if(e>fx.col)fx.col=e;});
  ev.ghost.forEach(function(h){e=envIO(t-h.t,.3,h.dur,2.5);if(e>fx.ghost)fx.ghost=e;});
  ev.obs.forEach(function(h){e=envIO(t-h.t,.4,h.dur,1);if(e>fx.obs)fx.obs=e;});
  rings.sort(function(x,y){return x.age-y.age;});fx.rings=rings.slice(0,4);
  return fx;};
Director.prototype.storyStep=function(t,dt){
  var S=this.story,B=this.B,i,sh=null,ex=null;
  for(i=0;i<S.shapes.length&&S.shapes[i].t<=t;i++)sh=S.shapes[i];
  for(i=0;i<S.extras.length&&S.extras[i].t<=t;i++)ex=S.extras[i];
  if(sh)this.setShape(sh.name,sh.why);
  var want=ex?ex.name:null;if(want!==this.cur)this.setExtra(want,ex?ex.why:'nothing');
  var fx=this.tale(t);
  /* a snare lifts a high-energy moment a little; nothing else reacts quickly */
  if(dt>.01){this.sn=Math.max(this.sn*Math.exp(-dt/.35),B.drained.snare&&this.E>.55?.5*this.E:0);}
  if(this.sn*.6>fx.burst)fx.burst=this.sn*.6;
  this.fx=fx;
  var en=energyAt(B,t);this.E=dt<.01?en:this.E+(en-this.E)*(1-Math.exp(-dt/.7));
  var fwd=(t>=this.sLast-1e-6&&t-this.sLast<.6),W_=S.words;
  if(!fwd){var c=0;while(c<S.log.length&&S.log[c].t<=t)c++;this.sp=c;this.photons.length=0;}
  else{while(this.sp<S.log.length&&S.log[this.sp].t<=t){this.log('director','story · '+S.log[this.sp].txt);this.sp++;}
    var n=0;for(i=0;i<W_.length&&n<6;i++){var ws=W_[i].start;if(ws>this.sLast&&ws<=t){this.photons.push({age:0,T:.9,big:true});n++;}else if(ws>t)break;}
    if(B.drained.tick){var tk=Math.min(4,B.drained.tick);for(i=0;i<tk;i++)this.photons.push({age:-i*.07,T:.7,big:false});}
    if(this.photons.length>80)this.photons.splice(0,this.photons.length-80);}
  this.sLast=t;};
Director.prototype.update=function(t,dt){
  var B=this.B,s=B.s,sec=B.section,name=sec?sec.name:null,self=this;
  var gapNow=s.gap>.55;if(gapNow!==this.gapPrev){this.gapPrev=gapNow;this.log('!!',gapNow?'subtract: the low-end pulse left. Colours and extras fade, the white beam stays':'the pulse returns. The colours come back');}
  if(t>=B.cutAt-.02){if(!this.cutDone){this.cutDone=true;this.log('!!','cut dead mid-line. Black.');}}else this.cutDone=false;
  var plan=name?SCORE[name]:null;
  if(this.mode==='story'&&this.story){this.storyStep(t,dt);if(name!==this.prevSec){this.prevSec=name;this.log('director','chapter '+(CHAPN[name]||'')+' · '+(CHAP[name]||name)+' · intensity '+energyAt(B,t).toFixed(2));}}
  else if(this.mode!=='jazz'&&plan){
    this.fx=NOFX;
    if(name!==this.prevSec){this.prevSec=name;this.log('director','section '+name+' · '+plan.cues[0][3].split(':')[0]);}
    var want=null,why='';for(var i=0;i<plan.cues.length;i++){var c=plan.cues[i];if(B.frac>=c[0]&&B.frac<c[1]+1e-9){want=c[2];why=c[3];break;}}
    var shp=plan.sh[0][2],swhy=plan.sh[0][3];for(var q=0;q<plan.sh.length;q++){var z=plan.sh[q];if(B.frac>=z[0]&&B.frac<z[1]+1e-9){shp=z[2];swhy=z[3];break;}}
    this.setShape(shp,swhy);
    if(this.mode==='subtractor'){if(B.frac>.4||s.rms<.3){if(want)why='subtracted: '+why;want=null;}}
    if(want!==this.cur)this.setExtra(want,why||'nothing earns the stage here');
  }else if(this.mode==='jazz'||!plan){
    this.fx=NOFX;
    if(name!==this.prevSec){this.prevSec=name;}
    if(t-this.lastDecide>1){this.lastDecide=t;
      var idx=Math.min(5,Math.floor(clamp(s.tension*1.1)*6)),cur=JAZZ_ORDER.indexOf(this.shape);
      if(JAZZ_ORDER[idx]!==this.shape&&t-this.lastShape>8){var nx=cur<0?idx:cur+(idx>cur?1:-1);this.setShape(JAZZ_ORDER[nx],'tension '+s.tension.toFixed(2)+' asks for '+JAZZ_ORDER[idx]+', one step at a time');}
      var aff=this.affinity(),best=null,bv=.32,rank=[];for(var k in aff)rank.push([k,aff[k]]);rank.sort(function(a,b){return b[1]-a[1];});
      if(rank[0][1]>bv)best=rank[0][0];
      if(best!==this.cur&&t>=this.holdUntil){var tx=rank.slice(0,3).map(function(x){return x[0]+' '+x[1].toFixed(2);}).join(' · ');
        this.setExtra(best,best?('affinity wins: '+tx):('nothing earns the stage ('+tx+')'));}
      else if(best===null&&this.cur&&t>=this.holdUntil)this.setExtra(null,'nothing earns the stage');}
  }
  this.observed=(name==='brk')||(this.mode==='jazz'&&s.perc>.7)||!!this.forceObs||(this.mode==='story'&&this.fx.obs>.5);
  this.stackN=(name==='pinch')?Math.min(7,1+Math.floor(B.frac*8)):(this.mode==='jazz'?1+Math.floor(s.tension*4):1);
  if(this.mode==='jazz'){if(s.tension>.58)this.insT=1;else if(s.tension<.42)this.insT=0;this.ins+=(this.insT-this.ins)*(1-Math.exp(-dt/.8));}
  else this.ins=name==='v3'?sm(B.frac,.45,.62):0;
  this.stack.forEach(function(e){e.env+=(e.target-e.env)*(1-Math.exp(-dt/1.2));});
  this.stack=this.stack.filter(function(e){return e.target>0||e.env>.01;});
  if(t-this.lastHear>4){this.lastHear=t;var tex=s.gap>.55?'empty':(s.perc>.6?'struck':(s.perc<.35?'held':'walking'));
    this.log('hear',tex+' · '+NOTE[B.key]+' '+(B.mode>0?'major':'minor')+' · bright '+s.centroid.toFixed(2)+' · tension '+s.tension.toFixed(2)+' · pitch '+NOTE[B.pc]+' = '+s.lam.toFixed(0)+' nm → '+(this.cur?('staying with '+this.cur):'base prisms only'));}
};

/* ===== END BENCH ENGINE ===== */

/* ===================== splice wrapper (the live tool's side) =====================
   Everything above is the Bench v3 engine, copied unchanged: bus, ray tracer, prisms, the eight fields,
   the tale and the director. Below is only what the Bench's page did for it: two canvases, the clock, the timing. */
var cv=null,hcv=null,g=null,hud=null,F=null,B=null,D=null,seed=137,lastT=-9,tkey='',vis=true,hudMode=0,wasOn=false,under=0.6;
function mk(id,blend){var c=document.createElement('canvas');c.id=id;c.width=W;c.height=H;
  c.style.cssText='position:fixed;pointer-events:none;'+(blend?'mix-blend-mode:screen;':'');
  var f=document.getElementById('forms');(f?f.parentNode:document.body).insertBefore(c,f||null);return c;}
function fit(){var vw=window.innerWidth,vh=window.innerHeight,s=Math.min(vw/W,vh/H),w=W*s,h=H*s;
  [cv,hcv].forEach(function(c){if(!c)return;c.style.width=w+'px';c.style.height=h+'px';c.style.left=((vw-w)/2)+'px';c.style.top=((vh-h)/2)+'px';});}
function setup(){cv=mk('prismbench',true);hcv=mk('prismhud',false);g=cv.getContext('2d');hud=hcv.getContext('2d');fit();window.addEventListener('resize',fit);
  window.addEventListener('keydown',function(e){if(e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
    if(e.key==='o'||e.key==='O'){hudMode=(hudMode+1)%3;}if(e.key==='p'||e.key==='P'){vis=!vis;}});}
function build(){F=window.CYM_FEATURES;TUN=F.tuning||432;B=new Bus(F);D=new Director(B,'story',seed);B.seek(0);tkey='';lastT=-9;}
function reseek(t){t=clamp(t,0,F.duration);B.seek(t);B.step(t,.016);
  D.sLast=-9;D.stack=[];D.cur=null;D.prevSec=null;D.holdUntil=0;D.lastDecide=-9;D.lastShape=-99;D.setExtra(null,'seek');D.stack=[];D.update(t,.016);
  if(D.cur){var st=D.stack.find(function(e){return e.name===D.cur;});if(st)st.env=1;}Base.snap();
  g.fillStyle='#04060a';g.fillRect(0,0,W,H);}

/* The song's own layers (particles, forms, the GL song form) sit behind the journey: dimmed, and held back most in the middle where the prisms work.
   prism.under = GL song form opacity, prism.bg = particles and 2D forms opacity, prism.calm = how much of the centre they keep (0 to 1). */
var DEM=['gl','stage','physics','forms'];
function demure(cfg){DEM.forEach(function(id){var e=document.getElementById(id);if(!e)return;
  if(!cfg){e.style.opacity='';e.style.webkitMaskImage=e.style.maskImage='';return;}
  var o=id==='gl'?(cfg.under!=null?cfg.under:.35):(cfg.bg!=null?cfg.bg:.5),c=cfg.calm!=null?cfg.calm:.22,CC=window.CymClimax,rl=CC?CC.rel:0,vd=CC?CC.void:0;o=(o+(1-o)*rl)*(1-vd);c=c+(1-c)*rl;var m='radial-gradient(ellipse 62% 66% at 50% 50%,rgba(0,0,0,'+c+') 0%,rgba(0,0,0,'+c+') 38%,#000 100%)';
  e.style.opacity=String(o);e.style.webkitMaskImage=e.style.maskImage=m;});}
function tick(info){
  var C=window.LVC;if(!C)return;var pk=C.pack&&C.pack();var on=!!(pk&&pk.prism&&window.CYM_FEATURES&&vis);
  var gl=document.getElementById('gl');
  if(!on){if(cv){cv.style.display='none';hcv.style.display='none';}if(wasOn)demure(null);wasOn=false;return;}
  if(!cv)setup();if(!B)build();
  cv.style.display='';hcv.style.display=hudMode?'':'none';under=pk.prism.under!=null?pk.prism.under:.6;
  demure(pk.prism);wasOn=true;
  var T=C.timing&&C.timing();
  if(T&&T.words){var k=T.words.length+'|'+(T.sections||[]).length;if(k!==tkey){tkey=k;D.story=resolveTale(F,T);D.log('director','timing loaded: '+T.words.length+' words; '+D.story.found+' of '+D.story.total+' story phrases found in the sung words');reseek(info.t);}}
  var t=Math.min(info.t,B.cutAt-.001),dt=info.dt||.016,pl=!!info.playing;
  if(Math.abs(t-lastT)>1.5||dt>.25){reseek(t);}lastT=t;
  B.step(t,pl?dt:.0001);D.update(t,pl?dt:.0001);D.labels.length=0;
  var s=B.s,cut=info.t>=B.cutAt-.02;
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';
  if(cut){g.fillStyle='#000';g.fillRect(0,0,W,H);}
  else{
    g.fillStyle='rgba(3,5,9,'+(.26-.10*s.rms).toFixed(3)+')';g.fillRect(0,0,W,H);
    var z=1+.010*s.tension,still=(D.cur==='hole'||D.cur==='slit');g.translate(W/2,H/2);g.scale(still?1:z,still?1:z);g.translate(-W/2,-H/2);
    var dim=1;D.stack.forEach(function(e){if(e.name==='hole')dim=Math.min(dim,1-.65*e.env);if(e.name==='slit')dim=Math.min(dim,1-e.env);});
    Base.draw(g,B,D,pl?dt:.0001,dim);
    D.stack.forEach(function(e){var I=EXTRAS[e.name];I.g.clearRect(0,0,W,H);I.g.globalCompositeOperation='source-over';I.draw(I.g,B,D,pl?dt:.0001);
      g.save();g.globalCompositeOperation='lighter';g.globalAlpha=clamp(e.env*(EXTRAS[e.name].keepGap?1:(1-.85*Math.max(s.gap,D.fx.gap))));g.drawImage(I.cv,0,0);g.restore();});
    g.setTransform(1,0,0,1,0,0);overlay(g,B,D,pl?dt:.0001);
    D.label(16,24,(B.section?(CHAPN[B.section.name]||'')+' · '+(CHAP[B.section.name]||B.section.name):'')+'  ·  '+(D.cur||'prisms'));
  }
  hud.clearRect(0,0,W,H);hud.save();if(hudMode===1){hud.beginPath();hud.rect(W*.5,0,W*.5-170,96);hud.clip();}hud.font='12px ui-monospace,monospace';if(hudMode===2)D.labels.forEach(function(L){hud.fillStyle=L[3];hud.fillText(L[2],L[0],L[1]);});drawStory(hud,B,D);hud.restore();
}
window.VizPrism={state:function(){return B?{t:B.t,sec:B.section&&B.section.name,shape:D.shape,cur:D.cur,stack:D.stack.map(function(e){return e.name;}),E:D.E,fx:D.fx,info:Base.info}:null;},
  logs:function(){return D?D.logs:[];},story:function(){return D&&D.story;},on:function(){return vis;}};
function wire(){if(!window.LVC||!LVC.onFrame)return setTimeout(wire,100);LVC.onFrame(tick);}wire();
})();
