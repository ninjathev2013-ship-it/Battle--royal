import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const socket = io();
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87c7e8);
scene.fog = new THREE.Fog(0x87c7e8, 55, 125);
const camera = new THREE.PerspectiveCamera(70, innerWidth/innerHeight, 0.1, 250);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x536b45,2));
const sun = new THREE.DirectionalLight(0xffffff,2);
sun.position.set(25,40,15); scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(110,110),new THREE.MeshStandardMaterial({color:0x4c8c45}));
ground.rotation.x=-Math.PI/2; scene.add(ground);
scene.add(new THREE.GridHelper(110,44,0x355f32,0x65945a));
for(let i=0;i<22;i++){
 const h=1.5+Math.random()*3;
 const box=new THREE.Mesh(new THREE.BoxGeometry(2+Math.random()*2,h,2+Math.random()*2),new THREE.MeshStandardMaterial({color:i%2?0x88745a:0x647b53}));
 box.position.set((Math.random()-.5)*80,h/2,(Math.random()-.5)*80); scene.add(box);
}
const zone=new THREE.Mesh(new THREE.CylinderGeometry(46,46,.12,64,1,true),new THREE.MeshBasicMaterial({color:0x36b9ff,wireframe:true}));
zone.position.y=.1; scene.add(zone);
function makePlayer(color=0x2563eb){
 const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.9,4,8),new THREE.MeshStandardMaterial({color}));
 body.position.y=1.15; g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),new THREE.MeshStandardMaterial({color:0xffd2ad}));
 head.position.y=2.05; g.add(head); return g;
}
let myId=null;
const me=makePlayer(); scene.add(me);
const others=new Map();
const keys={};
addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
let joyX=0,joyY=0,pointer=null;
const pad=document.getElementById('joystick'), stick=document.getElementById('stick');
function joy(e){
 const r=pad.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
 let x=e.clientX-cx,y=e.clientY-cy,l=Math.hypot(x,y),m=38;
 if(l>m){x=x/l*m;y=y/l*m;}
 joyX=x/m;joyY=y/m;stick.style.transform=`translate(${x}px,${y}px)`;
}
pad.addEventListener('pointerdown',e=>{pointer=e.pointerId;pad.setPointerCapture(pointer);joy(e);});
pad.addEventListener('pointermove',e=>{if(e.pointerId===pointer)joy(e);});
function reset(){pointer=null;joyX=0;joyY=0;stick.style.transform='translate(0,0)';}
pad.addEventListener('pointerup',reset);pad.addEventListener('pointercancel',reset);
function addOther(id,p){
 if(id===myId||others.has(id))return;
 const obj=makePlayer(p.color||0xd94848);obj.position.set(p.x||0,0,p.z||0);scene.add(obj);others.set(id,obj);
 document.getElementById('count').textContent=others.size+1;
}
socket.on('init',d=>{myId=d.id;for(const [id,p] of Object.entries(d.players))addOther(id,p);document.getElementById('status').textContent='Online';});
socket.on('playerJoined',p=>addOther(p.id,p));
socket.on('playerMoved',p=>{const o=others.get(p.id);if(o)o.position.set(p.x,0,p.z);});
socket.on('playerLeft',id=>{const o=others.get(id);if(o)scene.remove(o);others.delete(id);document.getElementById('count').textContent=others.size+1;});
socket.on('playerHealth',p=>{if(p.id===myId){document.getElementById('health').textContent=p.health;if(p.health<=0)document.getElementById('message').classList.remove('hidden');}});
function nearest(){let id=null,best=Infinity;for(const [k,o] of others){const d=me.position.distanceTo(o.position);if(d<best){best=d;id=k;}}return best<=16?id:null;}
document.getElementById('fire').addEventListener('pointerdown',()=>{const id=nearest();if(id)socket.emit('shoot',id);});
const clock=new THREE.Clock();let last=0;
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);
 let f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joyY;
 let s=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joyX;
 const len=Math.hypot(f,s);if(len>1){f/=len;s/=len;}
 me.position.x=THREE.MathUtils.clamp(me.position.x+s*9*dt,-48,48);
 me.position.z=THREE.MathUtils.clamp(me.position.z-f*9*dt,-48,48);
 camera.position.lerp(new THREE.Vector3(me.position.x,8,me.position.z+12),.12);
 camera.lookAt(me.position.x,1,me.position.z);
 if(myId&&performance.now()-last>80){socket.emit('move',{x:me.position.x,z:me.position.z});last=performance.now();}
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
