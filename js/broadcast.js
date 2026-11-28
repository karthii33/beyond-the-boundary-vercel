/* Beyond the Boundary: TV broadcast layer
   Ball physics (fixed 240 Hz), the director's camera rig, on-screen graphics and pitch effects.
   Plain functions on window.BTB; the scene in index.html calls them. Nothing here touches the scene until asked. */
(function(){
var BTB = window.BTB = window.BTB || {};

/* ---------------- BALL PHYSICS ----------------
   0.156 kg, 72 mm ball. Gravity, air drag F = 1/2 rho Cd A v^2, late swing, bounce with restitution,
   pitch friction and seam movement. Every path is integrated once at 240 Hz when the ball is bowled or hit
   and stored as samples, so it moves identically on every device whatever the frame rate. */
var DT = 1/240, R = .036, G = 9.81, KD = .5*1.2*.45*.0041/.156;
function Path(){ this.t=[]; this.x=[]; this.y=[]; this.z=[]; this.events=[]; }
Path.prototype.push=function(t,x,y,z){ this.t.push(t); this.x.push(x); this.y.push(y); this.z.push(z); };
Path.prototype.end=function(){ return this.t[this.t.length-1]; };
Path.prototype.at=function(t,out){
  var T=this.t, n=T.length; if(!n) return null;
  if(t<=T[0]) return out.set(this.x[0],this.y[0],this.z[0]);
  if(t>=T[n-1]) return out.set(this.x[n-1],this.y[n-1],this.z[n-1]);
  var i=Math.min(n-2,Math.floor((t-T[0])/DT)); while(i>0&&T[i]>t) i--; while(i<n-2&&T[i+1]<t) i++;
  var u=(t-T[i])/(T[i+1]-T[i]);
  return out.set(this.x[i]+(this.x[i+1]-this.x[i])*u, this.y[i]+(this.y[i+1]-this.y[i])*u, this.z[i]+(this.z[i+1]-this.z[i])*u);
};
Path.prototype.vel=function(t,out){ var a=this.at(t-DT,{set:function(x,y,z){this.x=x;this.y=y;this.z=z;return this;}}), b=this.at(t+DT,{set:function(x,y,z){this.x=x;this.y=y;this.z=z;return this;}}); return out.set((b.x-a.x)/(2*DT),(b.y-a.y)/(2*DT),(b.z-a.z)/(2*DT)); };

// one integration step: drag, gravity and (before the bounce) a sideways swing force that grows through the flight
function step(s){
  var v=Math.sqrt(s.vx*s.vx+s.vy*s.vy+s.vz*s.vz), sw=s.swing&&!s.bounced ? s.swing*Math.min(2,(s.t/s.T)*2) : 0;
  var ax=-KD*v*s.vx+sw, ay=-KD*v*s.vy-G, az=-KD*v*s.vz;
  if(s.onGround){ // rolling on the grass: rolling resistance, no bounce
    var hv=Math.sqrt(s.vx*s.vx+s.vz*s.vz); ay=0; s.vy=0; s.y=R;
    if(hv>1e-3){ var f=Math.min(hv/DT,s.roll); ax-=f*s.vx/hv; az-=f*s.vz/hv; }
  }
  s.vx+=ax*DT; s.vy+=ay*DT; s.vz+=az*DT;
  s.x+=s.vx*DT; s.y+=s.vy*DT; s.z+=s.vz*DT; s.t+=DT;
  if(s.onGround) return;
  if(s.y<=R && s.vy<0){
    s.y=R;
    if(!s.bounced || s.ground){ // pitch or outfield contact
      var e=s.bounced? s.eGround : s.ePitch, keep=s.bounced? .93 : s.keep;
      s.vy=-s.vy*e; s.vx*=keep; s.vz*=keep;
      if(!s.bounced && s.seam){ var a=s.seam*Math.PI/180, c=Math.cos(a), sn=Math.sin(a), nx=s.vx*c-s.vz*sn, nz=s.vx*sn+s.vz*c; s.vx=nx; s.vz=nz; }
      if(!s.bounced){ s.bounced=1; s.bounceAt={t:s.t,x:s.x,z:s.z}; }
      if(Math.abs(s.vy)<.6){ s.vy=0; s.onGround=1; }
    }
  }
}
// a delivery from the release point, solved so it pitches on the chosen spot, recorded until it reaches stopZ
BTB.bowl = function(o){ // o: {from:{x,y,z}, pitch:{x,z}, speed, swing (m/s^2, + towards +x), seam (deg), stopZ}
  var dz=o.pitch.z-o.from.z, T=Math.abs(dz)/(o.speed*.96), aimX=o.pitch.x, vy=0;
  function launch(vy,aimX,seam){
    var hx=aimX-o.from.x, hd=Math.sqrt(hx*hx+dz*dz), hs=Math.sqrt(Math.max(1,o.speed*o.speed-vy*vy));
    return {x:o.from.x,y:o.from.y,z:o.from.z,vx:hx/hd*hs,vy:vy,vz:dz/hd*hs,t:0,T:T,swing:o.swing||0,seam:seam,ePitch:o.ePitch||.55,keep:o.keep||.88,bounced:0};
  }
  function land(vy,aimX){ var s=launch(vy,aimX,0); while(!s.bounced && s.t<3) step(s); T=s.bounced?s.bounceAt.t:T; return s.bounced?s.bounceAt:{t:3,x:s.x,z:s.z+99}; }
  // aim: bisect the downward launch speed for length (further with a higher launch), then correct the line for swing
  for(var pass=0; pass<3; pass++){
    var lo=-20, hi=4;
    for(var it=0; it<26; it++){ var mid=(lo+hi)/2, b=land(mid,aimX); if(b.z<o.pitch.z) lo=mid; else hi=mid; }
    vy=(lo+hi)/2; var bb=land(vy,aimX); aimX+=o.pitch.x-bb.x; if(Math.abs(o.pitch.x-bb.x)<.005) break;
  }
  var p=new Path(), st=launch(vy,aimX,o.seam||0);
  p.push(0,st.x,st.y,st.z);
  while(st.z<o.stopZ && st.t<2.2){ step(st); p.push(st.t,st.x,st.y,st.z); }
  p.bounce=st.bounceAt; p.speed=o.speed; return p;
};
// the ball after the bat (or a throw): launched with a speed and angle, bounces and rolls out on the grass
BTB.hit = function(o){ // o: {from, dir:{x,z}, speed, launch (deg), roll (m/s^2), maxT}
  var a=o.launch*Math.PI/180, n=Math.sqrt(o.dir.x*o.dir.x+o.dir.z*o.dir.z);
  var s={x:o.from.x,y:Math.max(R,o.from.y),z:o.from.z,vx:o.dir.x/n*o.speed*Math.cos(a),vy:o.speed*Math.sin(a),vz:o.dir.z/n*o.speed*Math.cos(a),t:0,T:1,bounced:1,ground:1,eGround:.32,roll:o.roll||2.6};
  var p=new Path(); p.push(0,s.x,s.y,s.z);
  while(s.t<(o.maxT||5)){ step(s); p.push(s.t,s.x,s.y,s.z); if(s.onGround && s.vx*s.vx+s.vz*s.vz<.04) break; }
  return p;
};
// the first moment a fielder (running at speed v after a reaction delay) can reach the ball
BTB.intercept = function(path,fx,fz,v,react){
  for(var i=0;i<path.t.length;i+=3){ var t=path.t[i], dx=path.x[i]-fx, dz=path.z[i]-fz;
    if(path.y[i]<.9 && Math.sqrt(dx*dx+dz*dz) <= Math.max(0,(t-react))*v+.6) return {i:i,t:t,x:path.x[i],z:path.z[i]}; }
  var n=path.t.length-1; return {i:n,t:path.t[n]+.3,x:path.x[n],z:path.z[n]};
};

/* ---------------- THE DIRECTOR ----------------
   Named broadcast cameras and the cut list for each ball. Telephoto from far away is what makes TV cricket look real:
   the main end-on camera sits ~85 m behind the bowler, 13.5 m up, with a 4.6 degree lens. */
BTB.CAMS = {
  main:   {pos:[.3,13.5,-78],  look:[0,.95,7.6],  fov:4.6, near:2,  wobble:.00035},   // end-on, behind the bowler
  square: {pos:[-62,6.2,4.5],  look:[-.1,.9,8.4],   fov:7.5, near:2,  wobble:.0003},    // square-leg side-on (replays), clear of the umpire
  spider: {fov:38, near:.5, wobble:.0001},                                             // on wires over the square
  close:  {pos:[24,1.75,3.6],  look:[-.3,1.25,8.75],  fov:7.5, near:2,  wobble:.0016},    // boundary close-up on the batter (point side)
  follow: {pos:[-3,24,74],     fov:15, near:1,  wobble:.0003}                            // pavilion roof, chases the ball
};
var REPLAY_RATE=.25, REPLAY_FROM=-.8, REPLAY_TO=.35;
BTB.REPLAY_LEN=(REPLAY_TO-REPLAY_FROM)/REPLAY_RATE;
// which camera, and whether we're in the replay, at play time tau (ti = moment of bat on ball, kind = shot)
BTB.shot = function(tau,ti,kind){
  if(tau<0) return {cam:'spider'};
  if(tau<2.6) return {cam:'spider'};
  if(tau<3.6) return {cam:'close'};
  if(!ti || tau<ti+.55) return {cam:'main'};
  if(kind==='leave'){ if(tau<ti+2.6) return {cam:'close'}; }
  else if(tau<ti+3.8) return {cam:'follow'};
  var r0=ti+4.0;
  if(tau<r0) return {cam:kind==='leave'?'spider':'follow', wipe:r0};
  if(tau<r0+BTB.REPLAY_LEN) return {cam:'square', replay:ti+REPLAY_FROM+(tau-r0)*REPLAY_RATE, replayEnd:r0+BTB.REPLAY_LEN};
  return {cam:'spider'};
};

/* ---------------- ON-SCREEN GRAPHICS ---------------- */
BTB.overlay = function(){
  var css=document.createElement('style');
  css.textContent=
  '.btb-gfx{position:fixed;z-index:6;pointer-events:none;font-family:"Barlow Condensed","Arial Narrow",sans-serif;text-transform:uppercase}'+
  '.btb-speed{top:calc(84px + env(safe-area-inset-top,0px));right:max(16px,env(safe-area-inset-right,0px));display:flex;align-items:stretch;transform:translateX(130%);transition:transform .45s cubic-bezier(.2,.8,.2,1);box-shadow:0 10px 30px rgba(0,0,0,.45)}'+
  '.btb-speed.on{transform:none}'+
  '.btb-speed b{background:#d4af5a;color:#14110a;font:700 12px/1 "Barlow Condensed",sans-serif;letter-spacing:.18em;padding:10px 10px;display:flex;align-items:center}'+
  '.btb-speed span{background:rgba(6,18,13,.92);color:#f3ead6;font:800 26px/1 "Big Shoulders Display",Impact,sans-serif;padding:8px 14px;letter-spacing:.02em}'+
  '.btb-speed small{font:600 13px/1 "Barlow Condensed",sans-serif;margin-left:4px;color:#d4af5a;letter-spacing:.1em}'+
  '.btb-replay{top:calc(84px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);background:rgba(6,18,13,.88);color:#f3ead6;border:1px solid rgba(212,175,90,.6);padding:6px 14px;font:700 13px/1 "Barlow Condensed",sans-serif;letter-spacing:.32em;opacity:0;transition:opacity .25s}'+
  '.btb-replay.on{opacity:1}.btb-replay i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#e2453a;margin-right:8px;vertical-align:1px;animation:btbBlink 1s steps(2) infinite}'+
  '@keyframes btbBlink{50%{opacity:0}}'+
  '.btb-wipe{inset:0;z-index:7;background:linear-gradient(100deg,transparent 0 30%,#f3ead6 30% 70%,transparent 70%);transform:translateX(-140%);display:flex;align-items:center;justify-content:center}'+
  '.btb-wipe em{font:900 44px/1 "Big Shoulders Display",Impact,sans-serif;font-style:normal;color:#0c2a1e;letter-spacing:.06em}'+
  '.btb-wipe.go{animation:btbWipe .55s cubic-bezier(.6,0,.3,1) forwards}'+
  '@keyframes btbWipe{from{transform:translateX(-140%)}to{transform:translateX(140%)}}'+
  '@media (max-width:760px){.btb-speed span{font-size:20px}.btb-speed{top:calc(70px + env(safe-area-inset-top,0px))}.btb-replay{top:calc(70px + env(safe-area-inset-top,0px))}}'+
  '@media (prefers-reduced-motion:reduce){.btb-wipe{display:none}}';
  document.head.appendChild(css);
  function el(cls,html){ var d=document.createElement('div'); d.className='btb-gfx '+cls; d.innerHTML=html; d.setAttribute('aria-hidden','true'); document.body.appendChild(d); return d; }
  var sp=el('btb-speed','<b>SPEED</b><span>0.0<small>km/h</small></span>'), rp=el('btb-replay','<i></i>Replay'), wp=el('btb-wipe','<em>BTB</em>');
  var spT=null;
  return {
    speed:function(kmh){ sp.querySelector('span').innerHTML=kmh.toFixed(1)+'<small>km/h</small>'; sp.classList.add('on'); clearTimeout(spT); spT=setTimeout(function(){ sp.classList.remove('on'); },2600); },
    replay:function(on){ rp.classList.toggle('on',!!on); },
    wipe:function(){ wp.classList.remove('go'); void wp.offsetWidth; wp.classList.add('go'); },
    hide:function(){ sp.classList.remove('on'); rp.classList.remove('on'); }
  };
};

/* ---------------- PITCH EFFECTS: dust puffs and scuff marks ---------------- */
BTB.pitchFX = function(THREE,scene){
  function tex(draw){ var c=document.createElement('canvas'); c.width=c.height=64; draw(c.getContext('2d')); var t=new THREE.CanvasTexture(c); return t; }
  var dustTex=tex(function(g){ var gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(214,190,140,.75)'); gr.addColorStop(.6,'rgba(200,175,125,.3)'); gr.addColorStop(1,'rgba(200,175,125,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); });
  var scuffTex=tex(function(g){ var gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(95,70,40,.55)'); gr.addColorStop(1,'rgba(95,70,40,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); });
  var puffs=[], i;
  for(i=0;i<14;i++){ var s=new THREE.Sprite(new THREE.SpriteMaterial({map:dustTex,transparent:true,depthWrite:false,opacity:0})); s.visible=false; scene.add(s); puffs.push({s:s,life:0}); }
  var scuffs=[], next=0, sg=new THREE.PlaneGeometry(.22,.16);
  for(i=0;i<10;i++){ var m=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({map:scuffTex,transparent:true,depthWrite:false,opacity:0,polygonOffset:true,polygonOffsetFactor:-3})); m.rotation.x=-Math.PI/2; m.position.y=.024; scene.add(m); scuffs.push(m); }
  return {
    puff:function(x,z,n){ for(var k=0,c=0;k<puffs.length && c<(n||6);k++){ var p=puffs[k]; if(p.life>0) continue; c++;
        p.life=1; p.s.visible=true; p.s.position.set(x+(Math.random()-.5)*.1,.06,z+(Math.random()-.5)*.1);
        p.vx=(Math.random()-.5)*.6; p.vy=.25+Math.random()*.35; p.vz=(Math.random()-.2)*.8; p.s.scale.setScalar(.08); } },
    scuff:function(x,z){ var m=scuffs[next++%scuffs.length]; m.position.x=x; m.position.z=z; m.rotation.z=Math.random()*3; m.material.opacity=.55; },
    update:function(dt){ for(var k=0;k<puffs.length;k++){ var p=puffs[k]; if(p.life<=0) continue;
        p.life-=dt*1.25; p.s.position.x+=p.vx*dt; p.s.position.y+=p.vy*dt; p.s.position.z+=p.vz*dt; p.vy*=.96;
        p.s.scale.setScalar(.08+(1-p.life)*.55); p.s.material.opacity=Math.max(0,p.life)*.7; if(p.life<=0) p.s.visible=false; } }
  };
};

/* ---------------- THE BALL: red leather with a stitched seam on its equator ---------------- */
BTB.ballTexture = function(THREE){
  var c=document.createElement('canvas'); c.width=256; c.height=128; var g=c.getContext('2d');
  var gr=g.createLinearGradient(0,0,0,128); gr.addColorStop(0,'#8e1712'); gr.addColorStop(.5,'#b8221a'); gr.addColorStop(1,'#8e1712'); g.fillStyle=gr; g.fillRect(0,0,256,128);
  for(var k=0;k<900;k++){ g.fillStyle='rgba(0,0,0,'+(Math.random()*.12)+')'; g.fillRect(Math.random()*256,Math.random()*128,2,2); }
  g.fillStyle='#7a120e'; g.fillRect(0,58,256,12);
  g.fillStyle='#efe2c8'; for(var x=0;x<256;x+=6){ g.fillRect(x,57,3,2); g.fillRect(x+3,69,3,2); }
  var t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; return t;
};
})();
