(()=>{
  const button=document.getElementById('startGameBtn');
  if(!button) return;
  button.type='button';
  button.style.cssText+=';position:fixed!important;left:5vw!important;bottom:6vh!important;z-index:2147483647!important;pointer-events:auto!important;cursor:pointer!important';
  button.addEventListener('click',function(event){
    event.preventDefault();
    event.stopImmediatePropagation();
    const lobby=document.getElementById('lobbyGate');
    if(lobby) lobby.style.display='none';
    const old=document.getElementById('fallbackGame'); if(old) old.remove();
    const root=document.createElement('div'); root.id='fallbackGame';
    root.innerHTML='<canvas id="fallbackCanvas"></canvas><div id="fallbackHud"><b>TACTICAL OPS · TRAINING</b><span>WASD bewegen · Maus zielen · Linksklick schießen · R Neustart</span><strong id="fallbackStats">GESUNDHEIT 100 · ELIMINIERUNGEN 0</strong></div><div id="fallbackHint">TRAININGSMODUS</div>';
    document.body.appendChild(root);
    const css=document.createElement('style');
    css.textContent='#fallbackGame{position:fixed;inset:0;z-index:2147483000;background:#9a835d}#fallbackCanvas{width:100%;height:100%;display:block;cursor:crosshair}#fallbackHud{position:absolute;top:0;left:0;right:0;padding:15px 20px;background:#101719eF;color:#f0e5d0;display:flex;gap:22px;align-items:center;font: bold 12px Arial}#fallbackHud span{font-weight:normal;color:#c6c7b9}#fallbackHud strong{margin-left:auto;color:#e5bf7c}#fallbackHint{position:absolute;bottom:12px;left:50%;transform:translateX(-50%);background:#101719dd;color:#f0d7a8;padding:9px 14px;font:11px Arial}@media(max-width:650px){#fallbackHud{gap:7px;padding:10px;font-size:10px;flex-wrap:wrap}#fallbackHud span{order:3;width:100%}}';
    document.head.appendChild(css);
    const canvas=document.getElementById('fallbackCanvas'),ctx=canvas.getContext('2d'),stats=document.getElementById('fallbackStats');
    if(!ctx){root.innerHTML='<div style="padding:40px;color:white">Dein Browser konnte die Spielfläche nicht starten. Bitte Edge oder Chrome verwenden.</div>';return;}
    let health=100,kills=0,keys={},mouse={x:innerWidth/2,y:innerHeight/2},last=performance.now(),shotAt=0,alive=true;
    const player={x:0,y:0,a:0,speed:230};
    const bots=Array.from({length:8},(_,i)=>({x:Math.cos(i*Math.PI/4)*360,y:Math.sin(i*Math.PI/4)*360,hp:100}));
    function resize(){const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.floor(innerWidth*d);canvas.height=Math.floor(innerHeight*d);ctx.setTransform(d,0,0,d,0,0)}
    resize();window.addEventListener('resize',resize);
    window.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyR'){health=100;player.x=0;player.y=0;bots.forEach((b,i)=>{b.hp=100;b.x=Math.cos(i*Math.PI/4)*360;b.y=Math.sin(i*Math.PI/4)*360});alive=true}});
    window.addEventListener('keyup',e=>keys[e.code]=false);
    canvas.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY});
    canvas.addEventListener('mousedown',e=>{if(e.button!==0||!alive)return;const a=Math.atan2(mouse.y-innerHeight/2,mouse.x-innerWidth/2);let target=null,best=540;for(const b of bots){if(b.hp<=0)continue;const d=Math.hypot(b.x-player.x,b.y-player.y),ba=Math.atan2(b.y-player.y,b.x-player.x),diff=Math.atan2(Math.sin(ba-a),Math.cos(ba-a));if(Math.abs(diff)<.16&&d<best){best=d;target=b}}if(target){target.hp-=50;if(target.hp<=0)kills++}shotAt=performance.now()});
    function frame(now){if(!root.isConnected)return;const dt=Math.min((now-last)/1000,.04);last=now;
      const dx=(keys.KeyD?1:0)-(keys.KeyA?1:0),dy=(keys.KeyS?1:0)-(keys.KeyW?1:0),len=Math.hypot(dx,dy)||1;
      if(alive){player.x+=dx/len*player.speed*dt;player.y+=dy/len*player.speed*dt;
        for(const b of bots){if(b.hp<=0)continue;const a=Math.atan2(player.y-b.y,player.x-b.x);b.x+=Math.cos(a)*38*dt;b.y+=Math.sin(a)*38*dt;if(Math.hypot(b.x-player.x,b.y-player.y)<24)health=Math.max(0,health-12*dt)}
        if(health<=0)alive=false;
      }
      ctx.clearRect(0,0,innerWidth,innerHeight);ctx.fillStyle='#9a835d';ctx.fillRect(0,0,innerWidth,innerHeight);
      ctx.save();ctx.translate(innerWidth/2-player.x,innerHeight/2-player.y);ctx.strokeStyle='#b8a27a';ctx.lineWidth=2;
      for(let x=-1200;x<=1200;x+=100){ctx.beginPath();ctx.moveTo(x,-1200);ctx.lineTo(x,1200);ctx.stroke()}for(let y=-1200;y<=1200;y+=100){ctx.beginPath();ctx.moveTo(-1200,y);ctx.lineTo(1200,y);ctx.stroke()}
      for(let i=0;i<20;i++){const x=Math.sin(i*91)*700,y=Math.cos(i*47)*700;ctx.fillStyle='#75694f';ctx.fillRect(x-25,y-18,50,36)}
      bots.forEach(b=>{if(b.hp<=0)return;ctx.fillStyle='#733e32';ctx.beginPath();ctx.arc(b.x,b.y,15,0,Math.PI*2);ctx.fill();ctx.fillStyle='#282a24';ctx.fillRect(b.x-15,b.y-25,30,5);ctx.fillStyle='#b6b16d';ctx.fillRect(b.x-15,b.y-25,30*b.hp/100,5)});
      ctx.fillStyle='#303c35';ctx.beginPath();ctx.arc(player.x,player.y,16,0,Math.PI*2);ctx.fill();ctx.fillStyle='#171d1a';ctx.fillRect(player.x+7,player.y-4,30,8);ctx.restore();
      ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(innerWidth/2-9,innerHeight/2);ctx.lineTo(innerWidth/2+9,innerHeight/2);ctx.moveTo(innerWidth/2,innerHeight/2-9);ctx.lineTo(innerWidth/2,innerHeight/2+9);ctx.stroke();
      stats.textContent='GESUNDHEIT '+Math.ceil(health)+' · ELIMINIERUNGEN '+kills+' · GEGNER '+bots.filter(b=>b.hp>0).length;
      if(!alive){ctx.fillStyle='#101719dd';ctx.fillRect(0,0,innerWidth,innerHeight);ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 28px Arial';ctx.fillText('AUSGESCHALTET – R ZUM NEUSTART',innerWidth/2,innerHeight/2)}
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  },{capture:true});
})();