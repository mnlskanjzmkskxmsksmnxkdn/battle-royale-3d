const express=require('express');
const http=require('http');
const {Server}=require('socket.io');
const crypto=require('crypto');
const app=express(),server=http.createServer(app);
const io=new Server(server,{cors:{origin:true,methods:['GET','POST']},pingInterval:25000,pingTimeout:20000,maxHttpBufferSize:1e5});
const PORT=process.env.PORT||3000,MAX_PLAYERS=20,rooms=new Map();
const cleanName=v=>String(v||'Jogador').replace(/[<>]/g,'').trim().slice(0,18)||'Jogador';
const validCode=v=>/^[A-Z0-9]{6}$/.test(String(v||'').toUpperCase());
const makeCode=()=>{const c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<6;i++)s+=c[crypto.randomInt(c.length)];return s};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(Number(n))?Number(n):0));
function players(code){const r=rooms.get(code);return r?[...r.players.values()].map(p=>({...p})):[]}
function roomCount(code){const r=rooms.get(code);if(r)io.to(code).emit('room-count',{count:r.players.size,alive:[...r.players.values()].filter(p=>p.alive).length,started:r.started})}
function leave(s){const code=s.data.room;if(!code)return;const r=rooms.get(code);s.leave(code);s.data.room=null;if(!r)return;r.players.delete(s.id);s.to(code).emit('player-left',s.id);if(!r.players.size)rooms.delete(code);else roomCount(code)}
function join(s,code,name,ack){const r=rooms.get(code);if(!r)return ack?.({ok:false,error:'Sala não encontrada.'});if(r.players.size>=MAX_PLAYERS)return ack?.({ok:false,error:'Sala cheia.'});leave(s);const p={id:s.id,name:cleanName(name),x:0,z:0,yaw:0,hp:100,alive:true,team:r.mode==='teams'?( [...r.players.values()].filter(q=>q.team===0).length <= [...r.players.values()].filter(q=>q.team===1).length ? 0 : 1):r.players.size%2,mode:r.mode};r.players.set(s.id,p);s.join(code);s.data.room=code;s.emit('room-joined',{code,players:players(code),started:r.started});s.to(code).emit('player-joined',p);roomCount(code);ack?.({ok:true,code})}
app.use(express.static('public',{extensions:['html']}));app.get('/health',(_q,res)=>res.json({ok:true,service:'battle-royale-multiplayer',rooms:rooms.size}));
io.on('connection',s=>{
 s.on('create-room',(d={},ack)=>{let c=makeCode();while(rooms.has(c))c=makeCode();rooms.set(c,{players:new Map(),started:false,mode:'solo',createdAt:Date.now()});join(s,c,d.name,ack)});
 s.on('join-room',(d={},ack)=>{const c=String(d.code||'').toUpperCase();if(!validCode(c))return ack?.({ok:false,error:'Código inválido.'});join(s,c,d.name,ack)});
 s.on('leave-room',()=>leave(s));
 s.on('set-match-mode',(d={},ack)=>{const c=s.data.room,r=rooms.get(c);if(!r)return ack?.({ok:false,error:'Entre em uma sala.'});if(r.started)return ack?.({ok:false,error:'A partida já começou.'});r.mode=d.mode==='teams'?'teams':'solo';for(const [i,p] of [...r.players.values()].entries()){p.mode=r.mode;p.team=r.mode==='teams'?i%2:-1}io.to(c).emit('room-mode',{mode:r.mode});ack?.({ok:true,mode:r.mode})});
 s.on('revive-player',(d={},ack)=>{const c=s.data.room,r=rooms.get(c),a=r&&r.players.get(s.id),b=r&&r.players.get(String(d.target||''));if(!r||!r.started||!a||!b||r.mode!=='teams'||a.team!==b.team||b.alive||Math.hypot(a.x-b.x,a.z-b.z)>4)return ack?.({ok:false,error:'Não é possível reviver agora.'});b.hp=40;b.alive=true;io.to(c).emit('player-revived',{id:b.id,hp:b.hp});roomCount(c);ack?.({ok:true})});
 s.on('start-match',(_d,ack)=>{const c=s.data.room,r=rooms.get(c);if(!r)return ack?.({ok:false,error:'Entre em uma sala.'});if(r.players.size<2)return ack?.({ok:false,error:'São necessários pelo menos 2 jogadores.'});r.started=true;for(const p of r.players.values()){p.hp=100;p.alive=true}io.to(c).emit('match-started',{players:players(c)});roomCount(c);ack?.({ok:true})});
 s.on('player-state',st=>{const c=s.data.room,r=rooms.get(c),p=r&&r.players.get(s.id);if(!p)return;p.x=clamp(st.x,-250,250);p.z=clamp(st.z,-250,250);p.yaw=clamp(st.yaw,-1000,1000);p.hp=clamp(st.hp,0,100);p.alive=!!st.alive;if(p.hp<=0)p.alive=false;s.to(c).volatile.emit('player-update',{...p})});
 s.on('player-shot',shot=>{const c=s.data.room,r=rooms.get(c),a=r&&r.players.get(s.id);if(!r||!r.started||!a||!a.alive)return;const now=Date.now();if(now-(a.lastShot||0)<120)return;a.lastShot=now;const yaw=clamp(shot.yaw,-20,20),fx=-Math.sin(yaw),fz=-Math.cos(yaw);let best=null,bestD=1e9;for(const b of r.players.values()){if(b.id===a.id||!b.alive||b.team===a.team&&shot.mode==='teams')continue;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d<1||d>95)continue;const along=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);if(along>0&&side<Math.max(1.6,along*.035)&&d<bestD){best=b;bestD=d}}if(best){const damage=clamp(shot.damage,8,45);best.hp=Math.max(0,best.hp-damage);if(best.hp===0)best.alive=false;io.to(c).emit('player-damaged',{target:best.id,by:a.id,hp:best.hp,alive:best.alive,damage});roomCount(c);if(!best.alive){const alive=[...r.players.values()].filter(p=>p.alive);if(alive.length<=1){r.started=false;io.to(c).emit('match-ended',{winner:alive[0]||null})}}}});
 s.on('disconnect',()=>leave(s));
});
server.listen(PORT,'0.0.0.0',()=>console.log('BR multiplayer on '+PORT));
