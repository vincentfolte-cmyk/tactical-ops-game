import * as THREE from 'three';
const $=id=>document.getElementById(id);
let scene,camera,renderer,clock,player,weaponGroup,keys={},yaw=0,pitch=0,locked=false,paused=false,gameOver=false,gameStarted=false,gameInitialized=false,worldObjects=[],botObjects=[],previewPlatform;
let hp=100,lives=5,syringes=5,ammo=30,reserve=120,weaponIndex=0,shots=0,hits=0,remaining=600,score={blue:0,red:0},zones=[],bots=[],bullets=[],reloading=false,healing=false,respawnTimer=0,level=1,xp=0,muzzleFlash,muzzleLight;
const weapons=[{name:'M4A1',mag:30,reserve:120,damage:34,rate:140},{name:'AK-12',mag:30,reserve:120,damage:38,rate:170},{name:'DMR',mag:12,reserve:60,damage:70,rate:420}];
const material=(color,rough=.9)=>new THREE.MeshStandardMaterial({color,roughness:rough});
function box(x,y,z,sx,sy,sz,color){let m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
function init(){
 if(gameInitialized)return;gameInitialized=true;
 scene=new THREE.Scene();scene.background=new THREE.Color(0xb7a17e);scene.fog=new THREE.Fog(0xb7a17e,45,190);
 camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,350);
 renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;document.body.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xdce5ee,0x806344,2));let sun=new THREE.DirectionalLight(0xffe0b0,2.2);sun.position.set(-35,60,30);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
 clock=new THREE.Clock();buildWorld();worldObjects=scene.children.filter(o=>!o.isLight);buildPlayer();spawnBots();botObjects=bots.map(b=>b);worldObjects.forEach(o=>o.visible=false);botObjects.forEach(o=>o.visible=false);scene.fog=null;scene.background=new THREE.Color(0x171d1d);player.position.set(0,0,0);player.rotation.y=0;camera.fov=38;camera.position.set(0,1.35,-4.7);camera.lookAt(0,1.03,0);camera.updateProjectionMatrix();previewPlatform=new THREE.Group();const platformBase=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.22,.16,48),material(0x55584c));platformBase.position.y=-.12;platformBase.receiveShadow=true;previewPlatform.add(platformBase);const ring=new THREE.Mesh(new THREE.TorusGeometry(1.12,.025,8,64),new THREE.MeshStandardMaterial({color:0xb4874b,metalness:.45,roughness:.5}));ring.rotation.x=Math.PI/2;ring.position.y=-.025;previewPlatform.add(ring);scene.add(previewPlatform);window.addEventListener('resize',resize);document.addEventListener('pointerlockchange',()=>locked=document.pointerLockElement===renderer.domElement);
 renderer.domElement.addEventListener('click',()=>{if(!paused&&!gameOver)renderer.domElement.requestPointerLock()});
 document.addEventListener('mousemove',e=>{if(locked&&!paused){yaw-=e.movementX*.0022;pitch=Math.max(-.9,Math.min(.8,pitch-e.movementY*.0022))}});
 document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape')togglePause();if(e.code==='KeyR')reload();if(e.code==='KeyH')heal();if(e.code==='KeyE')captureNearest();if(e.code==='Digit1')switchWeapon(0);if(e.code==='Digit2')switchWeapon(1);if(e.code==='Digit3')switchWeapon(2)});
 document.addEventListener('keyup',e=>keys[e.code]=false);document.addEventListener('mousedown',e=>{if(e.button===0&&locked&&!paused)fire()});
 animate();
}
function buildWorld(){
 let ground=new THREE.Mesh(new THREE.PlaneGeometry(230,230),material(0x9a8058));ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;scene.add(ground);
 // low rocky ridges on horizon
 for(let i=0;i<38;i++){let a=i/38*Math.PI*2,r=92+Math.random()*15,h=5+Math.random()*12;let rock=new THREE.Mesh(new THREE.DodecahedronGeometry(5+Math.random()*7,0),material(i%2?0x88765d:0x9a896f));rock.position.set(Math.cos(a)*r,h/3,Math.sin(a)*r);rock.scale.y=.5+Math.random();scene.add(rock)}
 // fenced compound
 for(let i=-1;i<=1;i++){for(let j=0;j<20;j++){let x=i*58,z=-58+j*6;box(x,2,z,.25,4,.25,0x50534d);let wire=box(x,3.8,z,.3,.12,.3,0x77786e)}}
 for(let side of [-1,1])for(let j=0;j<20;j++){let z=side*58,x=-58+j*6;box(x,2,z,.25,4,.25,0x50534d)}
 for(let j=0;j<20;j++){let x=-58+j*6;box(x,2,-58,.25,4,.25,0x50534d)}
 // buildings, interiors suggested via open fronts
 building(-24,-20,22,12,16,0x77776d);building(23,-22,24,14,18,0x827c6b);building(-25,24,18,10,14,0x716f64);building(25,25,20,12,15,0x827d70);
 // crates, barrels, sandbags
 for(let i=0;i<38;i++){let x=(Math.random()-.5)*95,z=(Math.random()-.5)*95;if(Math.abs(x)<12&&Math.abs(z)<12)continue;if(Math.random()<.55){let c=box(x,.65,z,1.3,1.3,1.3,0x786044);c.rotation.y=Math.random()*2}else{let b=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,1.2,12),material(0x625e4e));b.position.set(x,.6,z);scene.add(b)}}
 // watch towers
 for(let x of [-52,52])for(let z of [-52,52]){box(x,4,z,1,8,1,0x625e52);box(x,8.5,z,5,1,5,0x625e52)}
 // spawn huts
 for(let z of [-43,43]){box(0,1.8,z,13,3.6,8,0x6e6c60);box(0,3.8,z,14,.4,9,0x484b46)}
 zones=[zone('A',-31,0),zone('B',0,-2),zone('C',31,0)];
}
function building(x,z,w,d,h,c){box(x,h/2,z,w,h,d,c);box(x,h+.25,z,w+.8,.5,d+.8,0x55574f); // facade dark doorway
 box(x,1.2,z+d/2+.03,2.4,2.4,.15,0x292c29);for(let wx of [-w*.32,w*.32])box(x+wx,h*.65,z+d/2+.05,2.4,2,.15,0x343b3a);
 // side stair-like access
 for(let n=0;n<5;n++)box(x+w/2+1+n*.55,n*.35,z,1,.35,4,0x69675b);
}
function zone(name,x,z){let g=new THREE.Group();let ring=new THREE.Mesh(new THREE.RingGeometry(3.2,3.6,48),new THREE.MeshBasicMaterial({color:0xe6d4ad,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.04;g.add(ring);let post=box(x,1,z,.2,2,.2,0x454943);post.material=material(0x454943);let flag=new THREE.Mesh(new THREE.BoxGeometry(1.2,.7,.08),material(0x9a4f36));flag.position.set(x+.65,1.55,z);g.add(flag);g.position.set(x,0,z);scene.add(g);return{name,x,z,progress:0,owner:'neutral',group:g,flag}}
function addPart(parent,geometry,mat,x,y,z,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geometry,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function buildPlayer(){
 player=new THREE.Group();
 const playerVisual=new THREE.Group();playerVisual.position.x=0;player.add(playerVisual);
 const cloth=material(0x887b5e),clothLight=material(0x9a8b69),darkCloth=material(0x4c4a3e),web=material(0x353a32),armor=material(0x484b40),metal=material(0x252a29,.48),rubber=material(0x242622),glass=material(0x263b3b,.22);
 const ellipsoid=(parent,x,y,z,sx,sy,sz,mat)=>{let m=addPart(parent,new THREE.SphereGeometry(1,18,14),mat,x,y,z);m.scale.set(sx,sy,sz);return m};
 // Natural human proportions with layered uniform and tactical equipment
 addPart(playerVisual,new THREE.CapsuleGeometry(.29,.66,8,16),cloth,0,1.12,0);
 ellipsoid(playerVisual,0,1.48,0,.37,.27,.23,cloth);
 addPart(playerVisual,new THREE.CylinderGeometry(.115,.14,.18,16),darkCloth,0,1.69,0);
 // Fully covered head, balaclava, helmet and goggles
 ellipsoid(playerVisual,0,1.91,-.015,.205,.27,.19,darkCloth);
 ellipsoid(playerVisual,0,1.79,-.105,.18,.105,.115,cloth);
 ellipsoid(playerVisual,0,2.105,.005,.255,.17,.225,clothLight);
 addPart(playerVisual,new THREE.BoxGeometry(.52,.045,.42),web,0,2.045,-.005);
 addPart(playerVisual,new THREE.BoxGeometry(.42,.095,.045),metal,0,1.99,-.181);
 for(const x of [-.105,.105]){ellipsoid(playerVisual,x,1.99,-.205,.09,.052,.025,glass);addPart(playerVisual,new THREE.BoxGeometry(.018,.11,.025),metal,x,1.99,-.2)}
 addPart(playerVisual,new THREE.BoxGeometry(.12,.08,.08),darkCloth,0,1.86,-.18);
 // Contoured plate carrier, straps, magazine pouches and webbing
 ellipsoid(playerVisual,0,1.27,-.015,.355,.39,.245,armor);
 addPart(playerVisual,new THREE.BoxGeometry(.48,.39,.055),darkCloth,0,1.29,-.238);
 for(let i=0;i<3;i++){let x=-.17+i*.17;addPart(playerVisual,new THREE.BoxGeometry(.125,.22,.11),web,x,1.13,-.31);addPart(playerVisual,new THREE.BoxGeometry(.1,.045,.018),metal,x,1.25,-.371)}
 for(const x of [-.27,.27]){addPart(playerVisual,new THREE.BoxGeometry(.105,.5,.12),darkCloth,x,1.48,-.075,0,0,x<0?-.12:.12);ellipsoid(playerVisual,x,1.53,-.01,.14,.15,.14,cloth)}
 // Backpack, radio, belt and side pouches
 addPart(playerVisual,new THREE.BoxGeometry(.39,.55,.2),darkCloth,0,1.28,.235);
 addPart(playerVisual,new THREE.BoxGeometry(.32,.16,.22),web,0,1.04,.245);
 addPart(playerVisual,new THREE.BoxGeometry(.13,.25,.09),web,-.39,1.43,.04);
 addPart(playerVisual,new THREE.BoxGeometry(.08,.14,.035),metal,-.39,1.47,-.012);
 addPart(playerVisual,new THREE.BoxGeometry(.59,.13,.31),web,0,.88,0);
 // Arms with visible shoulder, elbow and gloved hand shapes, posed around rifle
 for(const side of [-1,1]){
  addPart(playerVisual,new THREE.CapsuleGeometry(.115,.34,6,12),cloth,side*.405,1.34,-.045,0,0,-side*.28);
  ellipsoid(playerVisual,side*.49,1.16,-.13,.13,.13,.13,darkCloth);
  addPart(playerVisual,new THREE.CapsuleGeometry(.105,.34,6,12),cloth,side*.405,1.03,-.28,-.48,0,-side*.1);
  ellipsoid(playerVisual,side*.37,.84,-.43,.105,.09,.12,rubber);
  addPart(playerVisual,new THREE.BoxGeometry(.18,.12,.19),rubber,side*.37,.83,-.47);
  addPart(playerVisual,new THREE.BoxGeometry(.16,.19,.13),web,side*.34,.83,.005);
 }
 // Separate trouser legs, knee pads, lower legs and boots
 for(const side of [-1,1]){
  addPart(playerVisual,new THREE.CapsuleGeometry(.155,.39,7,12),cloth,side*.19,.57,.015,0,0,-side*.035);
  ellipsoid(playerVisual,side*.19,.34,-.015,.16,.16,.16,darkCloth);
  addPart(playerVisual,new THREE.BoxGeometry(.22,.22,.09),armor,side*.19,.34,-.13);
  addPart(playerVisual,new THREE.CapsuleGeometry(.125,.34,7,12),cloth,side*.19,.17,.015);
  addPart(playerVisual,new THREE.BoxGeometry(.23,.13,.38),rubber,side*.19,.075,-.075);
  addPart(playerVisual,new THREE.BoxGeometry(.235,.035,.39),metal,side*.19,.025,-.075);
 }
 for(const side of [-1,1]){addPart(playerVisual,new THREE.BoxGeometry(.055,.11,.025),web,side*.34,1.55,-.16);addPart(playerVisual,new THREE.BoxGeometry(.075,.055,.025),metal,side*.34,1.57,-.18)}
 scene.add(player);player.position.set(0,0,42);
 // Detailed M4-style first-person weapon assembly, built from separate receiver, handguard, stock and fittings.
 weaponGroup=new THREE.Group();
 const wmat=material(0x252a28,.42),edge=material(0x414640,.55),black=material(0x141817,.38),weaponGlass=material(0x243b3a,.2);
 addPart(weaponGroup,new THREE.BoxGeometry(.19,.17,.66),wmat,.34,-.29,-.62);
 addPart(weaponGroup,new THREE.BoxGeometry(.16,.13,.48),edge,.34,-.285,-1.08);
 addPart(weaponGroup,new THREE.BoxGeometry(.13,.19,.27),wmat,.34,-.29,-.27);
 addPart(weaponGroup,new THREE.BoxGeometry(.12,.31,.16),black,.34,-.48,-.48,-.18);
 addPart(weaponGroup,new THREE.BoxGeometry(.12,.13,.42),wmat,.34,-.27,-.18);
 addPart(weaponGroup,new THREE.BoxGeometry(.16,.13,.37),black,.34,-.28,-1.35);
 addPart(weaponGroup,new THREE.CylinderGeometry(.035,.035,.62,12),black,.34,-.25,-1.78,Math.PI/2);
 addPart(weaponGroup,new THREE.CylinderGeometry(.055,.055,.09,12),edge,.34,-.25,-2.08,Math.PI/2);
 // handguard rail segments and ventilation slots
 for(let i=0;i<7;i++)addPart(weaponGroup,new THREE.BoxGeometry(.22,.035,.045),edge,.34,-.185,-.91-i*.105);
 for(let i=0;i<5;i++)addPart(weaponGroup,new THREE.BoxGeometry(.025,.025,.06),black,.445,-.29,-.75-i*.085);
 // optic, mount, front sight, magazine and trigger guard
 addPart(weaponGroup,new THREE.BoxGeometry(.13,.055,.22),black,.34,-.175,-.64);
 addPart(weaponGroup,new THREE.CylinderGeometry(.065,.065,.22,16),wmat,.34,-.095,-.66,Math.PI/2);
 addPart(weaponGroup,new THREE.CylinderGeometry(.048,.048,.025,16),weaponGlass,.34,-.095,-.78,Math.PI/2);
 addPart(weaponGroup,new THREE.BoxGeometry(.045,.15,.045),black,.34,-.16,-1.55);
 addPart(weaponGroup,new THREE.BoxGeometry(.13,.32,.17),wmat,.34,-.51,-.53,-.13);
 addPart(weaponGroup,new THREE.BoxGeometry(.18,.045,.18),edge,.34,-.67,-.5);
 addPart(weaponGroup,new THREE.TorusGeometry(.09,.018,6,14,Math.PI),black,.34,-.36,-.35,Math.PI/2);
 weaponGroup.position.set(0,1.45,-.05);playerVisual.add(weaponGroup);scene.add(camera);camera.position.set(0,2.4,0);muzzleFlash=new THREE.Group();muzzleFlash.position.set(.34,-.25,-2.13);weaponGroup.add(muzzleFlash);const flashCore=new THREE.Mesh(new THREE.SphereGeometry(.105,12,10),new THREE.MeshBasicMaterial({color:0xfff1a6,toneMapped:false,depthWrite:false}));flashCore.scale.set(.9,.9,2.4);muzzleFlash.add(flashCore);const flashGlow=new THREE.Mesh(new THREE.SphereGeometry(.18,12,10),new THREE.MeshBasicMaterial({color:0xff8a16,transparent:true,opacity:.9,toneMapped:false,depthWrite:false}));flashGlow.scale.set(1,1,2.8);muzzleFlash.add(flashGlow);for(let i=0;i<4;i++){const spike=new THREE.Mesh(new THREE.ConeGeometry(.075,.48,8),new THREE.MeshBasicMaterial({color:0xffc044,toneMapped:false,depthWrite:false}));spike.rotation.x=Math.PI/2;spike.rotation.z=i*Math.PI/2;spike.position.z=-.23;muzzleFlash.add(spike)}muzzleFlash.visible=false;muzzleLight=new THREE.PointLight(0xff8a20,0,6);muzzleLight.position.set(0,0,-.12);weaponGroup.add(muzzleLight);
}
function spawnBots(){for(let i=0;i<8;i++){let group=new THREE.Group();const uniform=material(i<4?0x74634e:0x59604f),vest=material(0x41433a),mask=material(0x292d2a);addPart(group,new THREE.CapsuleGeometry(.38,.78,6,10),uniform,0,1.02,0);addPart(group,new THREE.SphereGeometry(.24,14,12),mask,0,1.78,0);addPart(group,new THREE.SphereGeometry(.27,14,10,0,Math.PI*2,0,Math.PI*.55),uniform,0,1.9,0);addPart(group,new THREE.BoxGeometry(.48,.1,.4),vest,0,1.98,0);addPart(group,new THREE.BoxGeometry(.72,.58,.35),vest,0,1.15,-.04);for(const x of [-.48,.48])addPart(group,new THREE.CapsuleGeometry(.12,.45,4,8),uniform,x,1.18,0);for(const x of [-.18,.18]){addPart(group,new THREE.CapsuleGeometry(.15,.56,4,8),uniform,x,.43,0);addPart(group,new THREE.BoxGeometry(.23,.16,.32),mask,x,.1,-.04)}group.position.set((Math.random()-.5)*70,0,(Math.random()-.5)*65);group.userData={hp:100,team:i<4?'red':'blue',cool:Math.random()*2,dir:new THREE.Vector3(Math.random()-.5,0,Math.random()-.5).normalize()};scene.add(group);bots.push(group)}}
function switchWeapon(i){weaponIndex=i;ammo=weapons[i].mag;reserve=weapons[i].reserve;$('weaponName').textContent=weapons[i].name;ui()}
function fire(){if(ammo<=0||reloading||healing)return toast('Magazin leer – R zum Nachladen');ammo--;shots++;if(muzzleFlash){muzzleFlash.visible=true;muzzleLight.intensity=5.5;clearTimeout(muzzleFlash.timer);muzzleFlash.timer=setTimeout(()=>{muzzleFlash.visible=false;muzzleLight.intensity=0},115)}let origin=camera.getWorldPosition(new THREE.Vector3()),dir=new THREE.Vector3();camera.getWorldDirection(dir);let ray=new THREE.Raycaster(origin,dir,0,90);let targets=bots.filter(b=>b.userData.hp>0);let hitsArr=ray.intersectObjects(targets,true);let end=hitsArr.length?hitsArr[0].point.clone():origin.clone().add(dir.clone().multiplyScalar(90));let muzzle=new THREE.Vector3();muzzleFlash.getWorldPosition(muzzle);let travelDir=end.clone().sub(muzzle).normalize();let tracerMat=new THREE.MeshBasicMaterial({color:0xfff0a0,toneMapped:false});let tracer=new THREE.Mesh(new THREE.SphereGeometry(.085,10,8),tracerMat);let trailMat=new THREE.LineBasicMaterial({color:0xff9b28,transparent:true,opacity:1,toneMapped:false});let trailGeo=new THREE.BufferGeometry().setFromPoints([muzzle.clone(),muzzle.clone()]);let trail=new THREE.Line(trailGeo,trailMat);scene.add(tracer,trail);tracer.position.copy(muzzle);bullets.push({mesh:tracer,line:trail,start:muzzle.clone(),end,dir:travelDir,travel:0,speed:260,life:.6});if(hitsArr.length){let bot=hitsArr[0].object;while(bot.parent&&bot.parent!==scene&&!bot.userData.hp)bot=bot.parent;if(bot&&bot.userData&&typeof bot.userData.hp==='number'){bot.userData.hp-=weapons[weaponIndex].damage;hits++;if(bot.userData.hp<=0){xp+=15;toast('Ziel ausgeschaltet +15 XP');bot.position.set(1000,0,1000);setTimeout(()=>{bot.position.set((Math.random()-.5)*80,0,(Math.random()-.5)*75);bot.userData.hp=100},5000)}}}ui()}
function reload(){if(reloading||ammo===weapons[weaponIndex].mag||reserve<=0||paused)return;reloading=true;toast('Nachladen…');setTimeout(()=>{let n=Math.min(weapons[weaponIndex].mag-ammo,reserve);ammo+=n;reserve-=n;reloading=false;ui()},1400)}
function heal(){if(healing||syringes<=0||hp>=100||paused)return toast('Keine Spritze nötig/verfügbar');healing=true;toast('Spritze – 2 Sekunden (H zum Abbrechen)');let t=0;let interval=setInterval(()=>{t+=.1;if(keys.KeyH&&t>.15){clearInterval(interval);healing=false;toast('Abgebrochen – Spritze behalten')}},100);setTimeout(()=>{clearInterval(interval);if(healing){hp=Math.min(100,hp+33);syringes--;healing=false;ui();toast('Heilung abgeschlossen')}},2000)}
function captureNearest(){let nearest=zones.map(z=>({...z,d:Math.hypot(player.position.x-z.x,player.position.z-z.z)})).sort((a,b)=>a.d-b.d)[0];if(nearest.d>7)return toast('Näher an einen Kontrollpunkt gehen');let z=zones.find(a=>a.name===nearest.name);z.progress=Math.min(100,z.progress+20);if(z.progress>=100){z.owner='blue';z.flag.material=material(0x4775a9);xp+=10;toast('Kontrollpunkt '+z.name+' gesichert')}else toast(z.name+': '+z.progress+'%');$('captureText').textContent=zones.map(z=>z.name+': '+(z.owner==='neutral'?z.progress+'%':z.owner==='blue'?'EIGEN':'FEIND')).join('   ');ui()}
function botAI(dt){for(let b of bots){if(b.userData.hp<=0)continue;let toPlayer=new THREE.Vector3().subVectors(player.position,b.position);let dist=toPlayer.length();if(b.userData.team==='red'){if(dist<32){b.lookAt(player.position.x,0,player.position.z);b.position.add(toPlayer.normalize().multiplyScalar(dt*(dist>9?2.1:.25)));b.userData.cool-=dt;if(dist<24&&b.userData.cool<=0){b.userData.cool=1.8+Math.random();if(Math.random()<.25){hp=Math.max(0,hp-7);$('hitflash').style.opacity='.22';setTimeout(()=>$('hitflash').style.opacity='0',100);ui();if(hp<=0)die()}}}else{b.position.add(b.userData.dir.clone().multiplyScalar(dt*1.1));if(Math.random()<.01)b.userData.dir.set(Math.random()-.5,0,Math.random()-.5).normalize()}}else{let close=b.position.distanceTo(player.position);if(close>6)b.position.add(toPlayer.normalize().multiplyScalar(dt*1.3))}}}
function die(){if(gameOver)return;lives--;ui();if(lives<=0){gameOver=true;toast('Keine Leben mehr – Runde beendet');$('death').classList.remove('hidden');$('respawnText').textContent='Du kannst nur noch zuschauen.';return}respawnTimer=10;$('death').classList.remove('hidden');let iv=setInterval(()=>{respawnTimer--; $('respawnText').textContent='Respawn in '+respawnTimer+' Sekunden';if(respawnTimer<=0){clearInterval(iv);hp=75;syringes=5;player.position.set(0,0,42);$('death').classList.add('hidden');ui()}},1000)}
function updatePlayer(dt){let forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),v=new THREE.Vector3();if(keys.KeyW)v.add(forward);if(keys.KeyS)v.sub(forward);if(keys.KeyD)v.add(right);if(keys.KeyA)v.sub(right);if(v.lengthSq()){v.normalize().multiplyScalar(dt*(keys.ShiftLeft?9:5));player.position.add(v)}player.position.x=THREE.MathUtils.clamp(player.position.x,-54,54);player.position.z=THREE.MathUtils.clamp(player.position.z,-54,54);if(keys.Space&&player.position.y===0)player.userData.vy=5;if(player.userData.vy){player.position.y+=player.userData.vy*dt;player.userData.vy-=14*dt;if(player.position.y<0){player.position.y=0;player.userData.vy=0}}let camOffset=new THREE.Vector3(2.9,1.95,1.5).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);camera.position.copy(player.position).add(camOffset);let cameraForward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));let cameraRight=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));let lookTarget=player.position.clone().add(cameraForward.multiplyScalar(.55)).add(cameraRight.multiplyScalar(2.65));lookTarget.y+=1.35;camera.lookAt(lookTarget);camera.rotateX(pitch);player.rotation.y=yaw;const moving=!!(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD);const run=keys.ShiftLeft&&moving;const bob=moving?Math.sin(performance.now()*(run?0.018:0.012))*(run?.035:.018):0;weaponGroup.position.y=1.45+bob;weaponGroup.rotation.x=moving?Math.sin(performance.now()*(run?0.018:0.012))*(run?.018:.009):0}
function ui(){$('health').textContent=hp;$('healthbar').style.width=hp+'%';$('syringes').textContent=syringes;$('lives').textContent=lives;$('ammo').textContent=ammo;$('reserve').textContent='/ '+reserve;$('level').textContent=level+Math.floor(xp/100)}
function toast(t){$('toast').textContent=t;clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').textContent='',1900)}
function togglePause(){if(gameOver)return;paused=!paused;$('pause').classList.toggle('hidden',!paused);if(paused&&document.pointerLockElement)document.exitPointerLock();else if(!paused)renderer.domElement.requestPointerLock()}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
function animate(){requestAnimationFrame(animate);let dt=Math.min(clock.getDelta(),.04);if(!gameStarted&&player){player.rotation.y=Math.sin(performance.now()*.00035)*.16;}for(let i=bullets.length-1;i>=0;i--){let b=bullets[i];b.travel+=b.speed*dt;let p=b.start.clone().add(b.dir.clone().multiplyScalar(Math.min(b.travel,b.start.distanceTo(b.end))));b.mesh.position.copy(p);let tail=p.clone().add(b.dir.clone().multiplyScalar(-1.15));b.line.geometry.setFromPoints([tail,p]);b.life-=dt;if(b.life<=0||b.travel>=b.start.distanceTo(b.end)){scene.remove(b.mesh,b.line);b.mesh.geometry.dispose();b.mesh.material.dispose();b.line.geometry.dispose();b.line.material.dispose();bullets.splice(i,1)}}if(gameStarted&&!paused&&!gameOver){remaining-=dt;if(remaining<=0){remaining=0;gameOver=true;toast('Runde beendet');}updatePlayer(dt);botAI(dt);for(let z of zones){let enemies=bots.some(b=>b.userData.team==='red'&&b.userData.hp>0&&Math.hypot(b.position.x-z.x,b.position.z-z.z)<5);if(enemies&&z.owner==='blue'){z.owner='neutral';z.progress=0;z.flag.material=material(0x9a4f36)}}$('timer').textContent=Math.floor(remaining/60)+':'+String(Math.floor(remaining%60)).padStart(2,'0')}renderer.render(scene,camera)}
function startGame(){try{if(!gameInitialized)init();if(!renderer||!player)throw new Error('3D-Spiel konnte nicht initialisiert werden. Bitte Seite neu laden.');gameStarted=true;worldObjects.forEach(o=>o.visible=true);botObjects.forEach(o=>o.visible=true);if(previewPlatform)previewPlatform.visible=false;scene.fog=new THREE.Fog(0xb7a17e,45,190);scene.background=new THREE.Color(0xb7a17e);camera.fov=72;camera.updateProjectionMatrix();player.position.set(0,0,42);yaw=0;pitch=0;$('lobbyGate').classList.add('hidden');$('gameUI').classList.remove('hidden')}catch(e){console.error('Spielstart fehlgeschlagen:',e);$('authMessage').textContent='Spiel konnte nicht gestartet werden. Bitte Seite neu laden. Fehler: '+(e.message||e)}}
$('startGameBtn').addEventListener('click',startGame);
function setLobbyPlayer(name){$('lobbyPlayer').textContent=name?'Angemeldet als '+name+'. Du bist in der Lobby.':'Du spielst als Gast. Ein Konto ist optional.'}
function safeStorageGet(key){try{return window.localStorage.getItem(key)}catch(e){return null}}
function safeStorageSet(key,value){try{window.localStorage.setItem(key,value)}catch(e){}}
async function api(path,method='GET',body){let token=safeStorageGet('tac_token');let r=await fetch('/api'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});let d=await r.json();if(!r.ok)throw Error(d.detail||'Serverfehler');return d}
$('registerBtn').onclick=async()=>{try{let d=await api('/register','POST',{email:$('regEmail').value,password:$('regPass').value});$('authMessage').textContent=d.message||'Anfrage verarbeitet.'}catch(e){$('authMessage').textContent=e.message}};
$('verifyBtn').onclick=async()=>{try{let d=await api('/verify','POST',{email:$('regEmail').value,code:$('code').value,username:$('username').value});safeStorageSet('tac_token',d.token);setLobbyPlayer(d.username);$('authMessage').textContent='Konto bestätigt. Du bist jetzt in der Lobby.'}catch(e){$('authMessage').textContent=e.message}};
$('loginBtn').onclick=async()=>{try{let d=await api('/login','POST',{email:$('loginEmail').value,password:$('loginPass').value});safeStorageSet('tac_token',d.token);setLobbyPlayer(d.username);$('authMessage').textContent='Erfolgreich angemeldet. Du bist in der Lobby.'}catch(e){$('authMessage').textContent=e.message}};
$('pauseBtn').onclick=togglePause;$('resumeBtn').onclick=togglePause;
const savedToken=safeStorageGet('tac_token');if(savedToken)api('/me').then(d=>setLobbyPlayer(d.username)).catch(()=>{try{localStorage.removeItem('tac_token')}catch(e){}});
try{init();window.__tacGameReady=true}catch(e){gameInitialized=false;window.__tacGameReady=false;console.error('3D-Vorschau konnte nicht geladen werden:',e);$('authMessage').textContent='3D-Vorschau konnte nicht geladen werden: '+(e.message||e)+'. Beim Start wird der Trainingsmodus als Ersatz geladen.'}
