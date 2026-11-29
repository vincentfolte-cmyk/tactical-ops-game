(()=> {
  const button=document.getElementById('startGameBtn');
  if(!button)return;
  let running=false;
  document.addEventListener('click',(event)=>{
    if(event.target!==button&&!button.contains(event.target))return;
    event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
    if(running)return;
    running=true;
    const lobby=document.getElementById('lobbyGate');
    if(lobby)lobby.classList.add('hidden');
    const old=document.getElementById('fallbackGame');
    if(old)old.remove();
    const root=document.createElement('div');root.id='fallbackGame';
    root.innerHTML='<canvas id="fallbackCanvas"></canvas><div id="fallbackHud"><b>TACTICAL OPS · TRAINING</b><span>WASD bewegen · Maus zielen · Linksklick schießen · R Neustart</span><strong id="fallbackStats">GESUNDHEIT 100 · GEGNER 8</strong></div><div id="fallbackHint">TRAININGSMODUS – 3D-ENGINE NICHT ERREICHBAR</div>';
    document.body.appendChild(root);
    const style=document.createElement('style');style.textContent='#fallbackGame{position:fixed;inset:0;z-index:25;background:#a28b64}#fallbackCanvas{display:block;width:100%;height:100%;cursor:crosshair}#fallbackHud{position:absolute;top:0;left:0;right:0;padding:16px 22px;background:#101719dd;color:#f0e5d0;display:flex;gap:24px;align-items:center;font:12px Arial;letter-spacing:1px}#fallbackHud span{color:#c6c7b9}#fallbackHud strong{margin-left:auto;color:#e5bf7c}#fallbackHint{position:absolute;bottom:12px;left:50%;transform:translateX(-50%);background:#101719dd;color:#f0d7a8;padding:9px 14px;font:11px Arial;letter-spacing:1px;white-space:nowrap}@media(max-width:650px){#fallbackHud{gap:8px;padding:10px;font-size:9px;flex-wrap:wrap}#fallbackHud span{order:3;width:100%}#fallbackHud strong{margin-left:auto}#fallbackHint{font-size:8px}}';document.head.appendChild(style);
    const canvas=document.getElementById('fallbackCanvas'),ctx=canvas.getContext('2d'),stats=document.getElementById('fallbackStats');
    let w=0,h=0,health=100,score=0,keys={},mouse={x:innerWidth/2,y:innerHeight/2},shots=[],last=performance.now(),lastShot=0;
    const player={x:0,y:0,a:0,speed:210};
    const bots=Array.from({length:8},(_,i)=>({x:Math.cos(i*Math.PI/4)*340,y:Math.sin(i*Math.PI/4)*340,hp:100,phase:Math.random()*6}));
    const resize=()=>{w=canvas.width=innerWidth*devicePixelRatio;h=canvas.height=innerHeight*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)};
    resize();addEventListener('resize',resize);
    addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyR'){health=100;player.x=0;player.y=0;bots.forEach((b,i)=>{b.hp=100;b.x=Math.cos(i*Math.PI/4)*340;b.y=Math.sin(i*Math.PI/4)*340})}});
    addEventListener('keyup',e=>keys[e.code]=false);
    canvas.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY});
    canvas.addEventListener('mousedown',e=>{if(e.button===0)shoot()});
    function shoot(){const dx=mouse.x-innerWidth/2,dy=mouse.y-innerHeight/2;player.a=Math.atan2(dy,dx);const range=520;let target=null,best=range;for(const b of bots){if(b.hp<=0)continue;const d=Math.hypot(b.x-player.x,b.y-player.y),a=Math.atan2(b.y-player.y,b.x-player.x),diff=Math.atan2(Math.sin(a-player.a),Math.cos(a-player.a));if(Math.abs(diff)<.12&&d<best){best=d;target=b}}if(target){target.hp-=50;if(target.hp<=0)score++}shots.push({x:player.x,y:player.y,a:player.a,t:.12})}
    function frame(now){if(!running)return;const dt=Math.min((now-last)/1000,.04);last=now;
      let dx=(keys.KeyD?1:0)-(keys.KeyA?1:0),dy=(keys.KeyS?1:0)-(keys.KeyW?1:0),len=Math.hypot(dx,dy)||1;player.x+=dx/len*player.speed*dt;player.y+=dy/len*player.speed*dt;player.a=Math.atan2(mouse.y-innerHeight/2,mouse.x-innerWidth/2);
      for(const b of bots){if(b.hp<=0)continue;const a=Math.atan2(player.y-b.y,player.x-b.x);b.x+=Math.cos(a)*42*dt;b.y+=Math.sin(a)*42*dt;if(Math.hypot(b.x-player.x,b.y-player.y)<24){health=Math.max(0,health-10*dt)}}
      if(keys.Space&&now-lastShot>180){shoot();lastShot=now}shots.forEach(s=>s.t-=dt);shots=shots.filter(s=>s.t>0);
      ctx.clearRect(0,0,innerWidth,innerHeight);ctx.fillStyle='#9a835d';ctx.fillRect(0,0,innerWidth,innerHeight);
      const ox=innerWidth/2-player.x,oy=innerHeight/2-player.y;
      ctx.save();ctx.translate(ox,oy);
      ctx.strokeStyle='#b8a27a';ctx.lineWidth=2;for(let x=-1000;x<=1000;x+=100){ctx.beginPath();ctx.moveTo(x,-1000);ctx.lineTo(x,1000);ctx.stroke()}for(let y=-1000;y<=1000;y+=100){ctx.beginPath();ctx.moveTo(-1000,y);ctx.lineTo(1000,y);ctx.stroke()}
      for(let i=0;i<18;i++){const x=Math.sin(i*91)*700,y=Math.cos(i*47)*700;ctx.fillStyle='#75694f';ctx.fillRect(x-25,y-18,50,36);ctx.strokeStyle='#c2a779';ctx.strokeRect(x-25,y-18,50,36)}
      bots.forEach(b=>{if(b.hp<=0)return;ctx.fillStyle='#733e32';ctx.beginPath();ctx.arc(b.x,b.y,13,0,Math.PI*2);ctx.fill();ctx.fillStyle='#292a24';ctx.fillRect(b.x-14,b.y-23,28,4);ctx.fillStyle='#b6b16d';ctx.fillRect(b.x-14,b.y-23,28*b.hp/100,4)});
      ctx.rotate(player.a);ctx.fillStyle='#303c35';ctx.beginPath();ctx.arc(player.x,player.y,15,0,Math.PI*2);ctx.fill();ctx.fillStyle='#171d1a';ctx.fillRect(player.x+4,player.y-4,25,8);ctx.restore();
      ctx.fillStyle='#fff2c9';ctx.font='bold 14px Arial';ctx.fillText('A',innerWidth*.22,innerHeight*.28);ctx.fillText('B',innerWidth*.5,innerHeight*.18);ctx.fillText('C',innerWidth*.78,innerHeight*.28);
      stats.textContent='GESUNDHEIT '+Math.ceil(health)+' · ELIMINIERUNGEN '+score+' · GEGNER '+bots.filter(b=>b.hp>0).length;
      if(health<=0){ctx.fillStyle='#151a1ad9';ctx.fillRect(0,0,innerWidth,innerHeight);ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 30px Arial';ctx.fillText('AUSGESCHALTET – R ZUM NEUSTART',innerWidth/2,innerHeight/2);ctx.textAlign='left'}
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame);
  },true);
})();