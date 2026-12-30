/*F2JS*/
/* ================= MORE FEATURES: chat photos & camera, calls, watch together, reasons, make-up, wrapped ================= */
const ICONS={
  mic:'<svg class="ic" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7"/></svg>',
  clip:'<svg class="ic" viewBox="0 0 24 24"><path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/></svg>',
  phone:'<svg class="ic" viewBox="0 0 24 24"><path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  video:'<svg class="ic" viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/></svg>',
  hang:'<svg class="ic" viewBox="0 0 24 24" style="transform:rotate(135deg)"><path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  micOff:'<svg class="ic" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 4l16 16"/></svg>',
  camOff:'<svg class="ic" viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3zM3 3l18 18"/></svg>',
  flip:'<svg class="ic" viewBox="0 0 24 24"><path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><path d="M9 13a3 3 0 0 1 5-2.2M15 13a3 3 0 0 1-5 2.2"/></svg>',
  spk:'<svg class="ic" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>'};
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const NAgo=()=>window.AndroidApp||null;
function speaker(on){if(!call)return;call.speaker=!!on;const NA=NAgo();try{NA&&NA.setSpeaker&&NA.setSpeaker(!!on)}catch(e){}}

/* ---------- chat photos (gallery, in-app camera, view once) ---------- */
const imgCache={},imgLoading={};
function chatImg(iid){if(imgCache[iid])return imgCache[iid];
  if(!imgLoading[iid]&&db){imgLoading[iid]=1;db.doc('blobs/'+iid).get().then(s=>{const d=s.exists&&s.data().d;if(d){imgCache[iid]=d;document.querySelectorAll(`img[data-iid="${CSS.escape(iid)}"]`).forEach(i=>i.src=d)}else imgLoading[iid]=0}).catch(()=>{imgLoading[iid]=0})}
  return 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'}
function imgHtml(x){const g=x.img,mine=x.from===me;
  if(g.once){const used=!!x.opened;
    if(mine)return `<span class="once used"><span class="oc">1</span>${used?'Opened':'View once photo'}</span>`;
    return used?`<span class="once used"><span class="oc">1</span>Opened</span>`:`<button type="button" class="once" data-once="${esc(x.id)}"><span class="oc">1</span>Photo · tap to view once</button>`}
  return `<img class="cimg" data-iid="${esc(g.iid)}" data-img="${esc(g.iid)}" src="${chatImg(g.iid)}" alt="Photo from ${esc(x.from)}" style="aspect-ratio:${g.w&&g.h?g.w+'/'+g.h:'4/3'}">`}
let prevBlob=null;
function openPreview(blob){prevBlob=blob;const u=URL.createObjectURL(blob);$('prevImg').src=u;$('prevTo').textContent=partner();$('prevOnce').setAttribute('aria-pressed','false');$('prevLayer').hidden=false}
$('prevBack').onclick=()=>{$('prevLayer').hidden=true;prevBlob=null};
$('prevOnce').onclick=()=>{const b=$('prevOnce');b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true')};
async function smallJpeg(blob){let src;try{src=await createImageBitmap(blob)}catch(e){src=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(blob)})}
  const W=src.width||src.naturalWidth,H=src.height||src.naturalHeight;let max=1280,q=.72,url='',w=0,h=0;
  for(let k=0;k<6;k++){const s=Math.min(1,max/Math.max(W,H));w=Math.round(W*s);h=Math.round(H*s);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(src,0,0,w,h);url=c.toDataURL('image/jpeg',q);if(url.length<420000)break;max=Math.round(max*.82);q=Math.max(.5,q-.06)}
  return {url,w,h}}
$('prevSend').onclick=async()=>{if(!prevBlob)return;if(!db){status('Not connected yet. Try again in a moment.');return}if(!me){needMe();return}
  const once=$('prevOnce').getAttribute('aria-pressed')==='true',b=$('prevSend');b.disabled=true;b.textContent='Sending…';
  try{const {url,w,h}=await smallJpeg(prevBlob);const iid=newId('b');imgCache[iid]=url;
    $('prevLayer').hidden=true;prevBlob=null;
    db.doc('blobs/'+iid).set({d:url,at:Date.now(),by:me}).catch(()=>status('The photo didn’t upload. Check your connection.'));
    sendChat(once?'📷 View once photo':'📷 Photo',{iid,w,h,once})}
  catch(e){status('Couldn’t prepare that photo. Try another one.')}
  b.disabled=false;b.textContent='Send ➤'};
$('cGal').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(f){camStop();openPreview(f)}});
let camStream=null,camFace='environment';
async function camStart(){if(!need()||!needMe())return;$('camLayer').hidden=false;$('camMsg').textContent='';
  try{camStop(true);camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:camFace},width:{ideal:1280},height:{ideal:960}},audio:false});$('camVid').srcObject=camStream;$('camVid').style.transform=camFace==='user'?'scaleX(-1)':''}
  catch(e){$('camMsg').textContent=NAgo()&&!NAgo().version?'Update the app to use the camera':'Allow the camera to take photos';}}
function camStop(keep){try{camStream&&camStream.getTracks().forEach(t=>t.stop())}catch(e){}camStream=null;if(!keep)$('camLayer').hidden=true}
$('camClose').onclick=()=>camStop();$('camFlip').onclick=()=>{camFace=camFace==='user'?'environment':'user';camStart()};
$('camGal').onclick=()=>$('cGal').click();
$('camShot').onclick=()=>{const v=$('camVid');if(!v.videoWidth)return;const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;const g=c.getContext('2d');
  if(camFace==='user'){g.translate(c.width,0);g.scale(-1,1)}g.drawImage(v,0,0);vib(30);c.toBlob(b=>{if(b){camStop();openPreview(b)}},'image/jpeg',.9)};
function openViewer(src,info){$('viewImg').src=src;$('viewInfo').textContent=info||'';$('viewLayer').hidden=false}
let viewOnceMsg=null;
$('viewClose').onclick=()=>{$('viewLayer').hidden=true;$('viewImg').src='';
  if(viewOnceMsg){const x=chat.find(m=>m.id===viewOnceMsg);viewOnceMsg=null;if(x&&!x.opened){x.opened=true;saveMsg({...x});const iid=x.img&&x.img.iid;if(iid&&db)db.doc('blobs/'+iid).delete().catch(()=>{});delete imgCache[iid];renderChat()}}};
async function openOnce(id){const x=chat.find(m=>m.id===id);if(!x||!x.img||x.opened||x.from===me)return;
  let d=imgCache[x.img.iid];if(!d){try{const s=await db.doc('blobs/'+x.img.iid).get();d=s.exists&&s.data().d}catch(e){}}
  if(!d){banner('This photo isn’t available any more');return}viewOnceMsg=id;openViewer(d,'View once · it disappears when you close it')}

/* ---------- voice and video calls (WebRTC, signalling through the database) ---------- */
const STUN={urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']};
const PUBLIC_TURN={urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443','turn:openrelay.metered.ca:443?transport=tcp'],username:'openrelayproject',credential:'openrelayproject'};let turnCfg=null,turnAt=0,turnErr='';
let call=null,iceCfg={iceServers:[STUN,PUBLIC_TURN]},ringT=null,ringCtx=null,ringOsc=null;
function tone(kind){toneStop();if(kind==='in'){const NA=NAgo();if(NA&&NA.ringStart){try{NA.ringStart();return}catch(e){}}}try{ringCtx=ringCtx||new (window.AudioContext||window.webkitAudioContext)();const ctx=ringCtx;const beep=()=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=kind==='in'?740:440;g.gain.value=0;o.connect(g);g.connect(ctx.destination);const t=ctx.currentTime;
    g.gain.setTargetAtTime(.15,t,.02);g.gain.setTargetAtTime(0,t+(kind==='in'?.35:1),.05);if(kind==='in'){g.gain.setTargetAtTime(.15,t+.5,.02);g.gain.setTargetAtTime(0,t+.85,.05)}o.start(t);o.stop(t+1.4)};
    beep();ringOsc=setInterval(()=>{beep();if(kind==='in')vib([400,200,400])},kind==='in'?2000:3000)}catch(e){}}
function toneStop(){clearInterval(ringOsc);ringOsc=null;const NA=NAgo();try{NA&&NA.ringStop&&NA.ringStop()}catch(e){}}
function callUI(){const L=$('callLayer');if(!call){L.hidden=true;return}L.hidden=false;const P=call.peer;$('callAv').textContent=P[0];$('callWho').textContent=P;
  L.classList.toggle('vid',call.type==='video');L.classList.toggle('live',call.state==='live');
  $('callSt').textContent=call.state==='ringing-in'?(call.type==='video'?'Incoming video call…':'Incoming voice call…'):call.state==='ringing-out'?(call.ringing?'Ringing…':'Calling…'):call.state==='connecting'?'Connecting…':call.state==='live'?fmtDur((Date.now()-call.t0)/1000):call.msg||'';
  $('callRemote').hidden=!(call.type==='video'&&call.state==='live');$('callLocal').hidden=!(call.local&&call.local.getVideoTracks().length);
  const B=[];if(call.state==='ringing-in')B.push(`<button class="cb end" data-cb="decline" aria-label="Decline">${ICONS.hang}</button>`,`<button class="cb ok" data-cb="accept" aria-label="Answer">${call.type==='video'?ICONS.video:ICONS.phone}</button>`);
  else{B.push(`<button class="cb" data-cb="mute" aria-pressed="${!!call.muted}" aria-label="Mute">${call.muted?ICONS.micOff:ICONS.mic}</button>`);
    if(call.type!=='video'&&call.state==='live')B.push(`<button class="cb" data-cb="tovideo" aria-label="Switch to video call">${ICONS.video}</button>`);
    if(call.type==='video'&&call.state==='live'&&!(call.local&&call.local.getVideoTracks().length))B.push(`<button class="cb" data-cb="tovideo" aria-label="Turn on my camera" style="background:#2fbf71">${ICONS.video}</button>`);
    const NAs=NAgo();if(NAs&&NAs.setSpeaker&&call.state!=='ringing-in')B.push(`<button class="cb" data-cb="spk" aria-pressed="${!!call.speaker}" aria-label="Speaker">${ICONS.spk}</button>`);
    if(call.local&&call.local.getVideoTracks().length)B.push(`<button class="cb" data-cb="cam" aria-pressed="${!!call.camOff}" aria-label="Camera off">${call.camOff?ICONS.camOff:ICONS.video}</button>`,`<button class="cb" data-cb="flip" aria-label="Switch camera">${ICONS.flip}</button>`);
    B.push(`<button class="cb end" data-cb="end" aria-label="End call">${ICONS.hang}</button>`)}
  $('callBtns').innerHTML=B.join('')}
setInterval(()=>{if(call&&call.state==='live')$('callSt').textContent=fmtDur((Date.now()-call.t0)/1000)},1000);
async function getMedia(type,face){return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:type==='video'?{facingMode:face||'user',width:{ideal:960},height:{ideal:720}}:false})}
function newPc(){const pc=new RTCPeerConnection(iceCfg);
  pc.onicecandidate=e=>{if(e.candidate&&call&&db)db.doc('callice/'+newId('i')).set({callId:call.id,from:me,c:JSON.parse(JSON.stringify(e.candidate.toJSON())),at:Date.now()}).catch(()=>{})};
  pc.ontrack=e=>{const st=e.streams[0];if(!st)return;const v=$('callRemote'),a=$('callAudio');v.onplaying=a.onplaying=()=>{$('callTap').hidden=true};if(v.srcObject!==st){v.srcObject=st}v.play().catch(()=>{$('callTap').hidden=false});if(e.track.kind==='video'&&call&&call.type!=='video'){call.type='video';if(!call.speaker)speaker(true);callUI()}};
  pc.onconnectionstatechange=()=>{if(!call)return;const s=pc.connectionState;
    if(s==='connected'){if(call.state!=='live'){call.state='live';call.t0=Date.now();toneStop();callUI()}}
    else if(s==='disconnected'){$('callSt').textContent='Reconnecting…'}
    else if(s==='failed'){call.failed=true;endCall(false,'Couldn’t connect. The network may be blocking calls.')}};
  return pc}
function listenIce(){if(!call||!db)return;const seen=new Set();call.unIce=db.collection('callice').where('callId','==',call.id).onSnapshot(s=>{s.docs.forEach(d=>{const x=d.data();if(!x||x.from===me||seen.has(d.id)||!call||!call.pc)return;seen.add(d.id);
  const add=()=>call.pc.addIceCandidate(new RTCIceCandidate(x.c)).catch(()=>{});if(call.pc.remoteDescription)add();else(call.pendIce=call.pendIce||[]).push(add)})},()=>{})}
function flushIce(){const l=(call&&call.pendIce)||[];call.pendIce=[];l.forEach(f=>f())}
async function renegotiate(){if(!call||!call.pc)return;call.negSeq=(call.negSeq||0)+1;const o=await call.pc.createOffer();await call.pc.setLocalDescription(o);
  call.negWait=call.negSeq;await db.doc('calls/current').set({neg:{seq:call.negSeq,by:me,offer:{type:o.type,sdp:o.sdp}}},{merge:true}).catch(()=>{})}
async function toVideo(){if(!call||!call.pc||call.state!=='live')return;if(call.local&&call.local.getVideoTracks().length)return;
  try{const s2=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:960},height:{ideal:720}}});const vt=s2.getVideoTracks()[0];call.local.addTrack(vt);call.pc.addTrack(vt,call.local);
    call.type='video';if(!call.speaker)speaker(true);$('callLocal').srcObject=call.local;$('callLocal').style.transform='scaleX(-1)';callUI();await renegotiate()}catch(e){banner('Allow the camera to switch to video')}}
async function onNeg(d){if(!call||!call.pc)return;
  if(d.neg&&d.neg.by!==me&&d.neg.seq>(call.negSeen||0)){call.negSeen=d.neg.seq;try{await call.pc.setRemoteDescription(new RTCSessionDescription(d.neg.offer));const a=await call.pc.createAnswer();await call.pc.setLocalDescription(a);
    await db.doc('calls/current').set({negAns:{seq:d.neg.seq,by:me,answer:{type:a.type,sdp:a.sdp}}},{merge:true})}catch(e){}}
  if(d.negAns&&d.negAns.by!==me&&call.negWait&&d.negAns.seq===call.negWait){call.negWait=0;try{await call.pc.setRemoteDescription(new RTCSessionDescription(d.negAns.answer))}catch(e){}}}
function logCall(c){if(!c||c.role!=='out'||c.logged||!db||!me)return;c.logged=true;const kind=c.type==='video'?'video':'voice',dur=c.t0?Math.round((Date.now()-c.t0)/1000):0;
  const st=c.t0?'done':(c.failed||c.answered)?'failed':c.declined?'declined':'missed',icon=c.type==='video'?'🎥':'📞';
  const text=st==='done'?`${icon} ${kind==='video'?'Video':'Voice'} call · ${fmtDur(dur)}`:st==='declined'?`📵 Declined ${kind} call`:st==='failed'?`${icon} Call couldn’t connect`:`📵 Missed ${kind} call`;
  const id=newId('c'),x={from:me,text,at:Date.now(),call:{type:c.type==='video'?'video':'audio',st,dur}};chatIn({id,...x});db.doc('chat/'+id).set(x).catch(()=>{})}
function callLogHtml(x){const c=x.call,mine=x.from===me,kind=c.type==='video'?'video':'voice',K=kind==='video'?'Video':'Voice';
  const t=mine?(c.st==='done'?`${K} call · ${fmtDur(c.dur)}`:c.st==='declined'?`${K} call · Declined`:c.st==='failed'?'Call couldn’t connect':`${K} call · No answer`)
    :(c.st==='done'?`${K} call · ${fmtDur(c.dur)}`:c.st==='declined'?`You declined a ${kind} call`:`Missed ${kind} call`);
  const red=!mine&&c.st!=='done'&&c.st!=='declined';
  return `<span class="clog${red?' miss':''}">${c.type==='video'?ICONS.video:ICONS.phone}<span>${esc(t)}</span></span>`}
async function refreshTurn(force){if(turnCfg&&turnCfg.user&&turnCfg.pass){const u=turnCfg.user,c=turnCfg.pass,h='free.expressturn.com';
    iceCfg={iceServers:[STUN,{urls:[`turn:${h}:3478?transport=udp`,`turn:${h}:3478?transport=tcp`,`turn:${h}:80?transport=tcp`,`turns:${h}:443?transport=tcp`],username:u,credential:c},PUBLIC_TURN]};turnAt=Date.now();turnErr='';renderTurnBox();return}
  if(!turnCfg||!turnCfg.key||!turnCfg.app)return;if(!force&&Date.now()-turnAt<30*60e3)return;
  try{const app=String(turnCfg.app).toLowerCase().replace(/^https?:\/\//,'').replace(/\.metered\.live.*$/,'').replace(/[^a-z0-9-]/g,'');
    const r=await fetch(`https://${app}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(turnCfg.key)}`,{cache:'no-store'});
    if(!r.ok)throw new Error('HTTP '+r.status);const list=await r.json();if(!Array.isArray(list)||!list.length)throw new Error('empty');
    iceCfg={iceServers:[STUN,PUBLIC_TURN,...list.filter(x=>x&&x.urls)]};turnAt=Date.now();turnErr=''}catch(e){turnErr=String(e.message||e)}
  renderTurnBox()}
function renderTurnBox(){const el=$('turnState');if(!el)return;el.textContent=turnCfg&&turnCfg.user?'✓ Saved. Calls will use the relay.':!turnCfg||!turnCfg.key?'Not set up yet: calls may not connect on mobile data.':turnErr?`Saved, but it didn’t work (${turnErr}). Check the app name and key.`:turnAt?'✓ Call relay is working':'Saved. Checking…'}
if($('turnSave'))$('turnSave').onclick=async()=>{const user=$('turnUser').value.trim(),pass=$('turnPass').value.trim();if(!user||!pass){banner('Fill in both boxes');return}if(!need())return;
  try{await db.doc('config/turn').set({user,pass,at:Date.now(),by:me});$('turnPass').value='';banner('Saved for both phones ✓')}catch(e){status('Couldn’t save that.')}};
async function startCall(type){if(call||!need()||!needMe())return;if(!window.RTCPeerConnection){banner('Calls don’t work on this phone');return}
  const NA=NAgo();if(NA&&!NA.version){banner('Please update the app to make calls');return}
  call={id:newId('call'),type,peer:partner(),role:'out',state:'ringing-out'};callUI();await refreshTurn();
  try{call.local=await getMedia(type);}catch(e){call.msg=type==='video'?'Allow the camera and microphone to call':'Allow the microphone to call';call.state='ended';callUI();setTimeout(()=>{call=null;callUI()},2500);return}
  if(type==='video'){$('callLocal').srcObject=call.local;$('callLocal').hidden=false}speaker(type==='video');
  const pc=call.pc=newPc();call.local.getTracks().forEach(t=>pc.addTrack(t,call.local));listenIce();
  const off=await pc.createOffer();await pc.setLocalDescription(off);
  try{await db.doc('calls/current').set({id:call.id,from:me,to:call.peer,type,state:'ringing',offer:{type:off.type,sdp:off.sdp},at:Date.now()})}catch(e){endCall(false,'Couldn’t start the call');return}
  tone('out');callUI();if(window.olwNotify)try{window.olwNotify('call',`${type==='video'?'🎥':'📞'} ${me} is calling you. Open the app to answer`,'#chat')}catch(e){}
  clearTimeout(ringT);ringT=setTimeout(()=>{if(call&&call.state==='ringing-out'){db.doc('calls/current').set({state:'missed'},{merge:true}).catch(()=>{});if(window.olwNotify)try{window.olwNotify('call',`📵 Missed ${type==='video'?'video':'voice'} call from ${me}`,'#chat')}catch(e){}endCall(true,'No answer')}},45000)}
async function acceptCall(){if(!call||call.state!=='ringing-in')return;toneStop();call.state='connecting';callUI();await refreshTurn();
  const cid=call.id;setTimeout(()=>{if(call&&call.id===cid&&call.state==='connecting'){call.failed=true;endCall(false,'Couldn’t connect. The network may be blocking calls.')}},30000);
  const withTimeout=(p,ms)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),ms))]);
  try{call.local=await withTimeout(getMedia(call.type),20000)}catch(e){try{if(call.type==='video'){call.local=await getMedia('audio');call.type='audio'}else throw e}catch(e2){declineCall('Allow the microphone to answer');return}}
  if(call.type==='video'){$('callLocal').srcObject=call.local;$('callLocal').hidden=false}speaker(call.type==='video');
  const pc=call.pc=newPc();call.local.getTracks().forEach(t=>pc.addTrack(t,call.local));listenIce();
  await pc.setRemoteDescription(new RTCSessionDescription(call.offer));flushIce();const ans=await pc.createAnswer();await pc.setLocalDescription(ans);
  try{await db.doc('calls/current').set({state:'accepted',answer:{type:ans.type,sdp:ans.sdp},answeredAt:Date.now()},{merge:true})}catch(e){endCall(false,'Couldn’t answer');return}callUI()}
function declineCall(msg){if(!call)return;db.doc('calls/current').set({state:'declined'},{merge:true}).catch(()=>{});endCall(true,msg||'')}
function endCall(silent,msg){toneStop();clearTimeout(ringT);if(!call)return;const c=call;logCall(c);try{const NA=NAgo();NA&&NA.callEnded&&NA.callEnded()}catch(e){}
  if(!silent)db&&db.doc('calls/current').set({state:'ended'},{merge:true}).catch(()=>{});
  try{c.unIce&&c.unIce()}catch(e){}try{c.local&&c.local.getTracks().forEach(t=>t.stop())}catch(e){}try{c.pc&&c.pc.close()}catch(e){}
  $('callRemote').srcObject=null;$('callLocal').srcObject=null;$('callTap').hidden=true;
  if(msg){c.state='ended';c.msg=msg;call=c;callUI();setTimeout(()=>{if(call===c){call=null;callUI()}},2600)}else{call=null;callUI()}}
function onCallDoc(d){if(!d||!me)return;
  if(call&&d.id===call.id){
    if(call.role==='out'&&d.state==='accepted'&&d.answer&&call.pc&&!call.pc.currentRemoteDescription){clearTimeout(ringT);toneStop();call.answered=true;call.state='connecting';callUI();call.pc.setRemoteDescription(new RTCSessionDescription(d.answer)).then(flushIce).catch(()=>{})}
    if(call.role==='out'&&d.ringingAt&&!call.ringing&&call.state==='ringing-out'){call.ringing=true;callUI()}
    onNeg(d);
    if(d.state==='declined'&&call.role==='out'){call.declined=true;endCall(true,`${call.peer} can’t talk right now`)}
    if(d.state==='ended'||d.state==='missed'&&call.role==='in')endCall(true,call.state==='live'?'Call ended':call.state==='connecting'?'Couldn’t connect. The network may be blocking calls.':'Missed call');
    return}
  if(!call&&d.state==='ringing'&&d.to===me&&NAMES.includes(d.from)&&Date.now()-(+d.at||0)<50000){
    call={id:d.id,type:d.type==='video'?'video':'audio',peer:d.from,role:'in',state:'ringing-in',offer:d.offer};tone('in');callUI();db.doc('calls/current').set({ringingAt:Date.now()},{merge:true}).catch(()=>{});
    setTimeout(()=>{if(call&&call.id===d.id&&call.state==='ringing-in')endCall(true,'Missed call')},Math.max(1000,50000-(Date.now()-d.at)))}}
$('callBtns').addEventListener('click',async e=>{const b=e.target.closest('[data-cb]');if(!b||!call)return;const k=b.dataset.cb;
  if(k==='accept')acceptCall();if(k==='tovideo')toVideo();
  if(k==='spk'){speaker(!call.speaker);callUI()}if(k==='decline')declineCall();if(k==='end')endCall(false,'Call ended');
  if(k==='mute'&&call.local){call.muted=!call.muted;call.local.getAudioTracks().forEach(t=>t.enabled=!call.muted);callUI()}
  if(k==='cam'&&call.local){call.camOff=!call.camOff;call.local.getVideoTracks().forEach(t=>t.enabled=!call.camOff);callUI()}
  if(k==='flip'&&call.local&&call.pc){call.face=call.face==='environment'?'user':'environment';try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:call.face}});const nt=s.getVideoTracks()[0];
    const snd=call.pc.getSenders().find(x=>x.track&&x.track.kind==='video');if(snd)await snd.replaceTrack(nt);call.local.getVideoTracks().forEach(t=>{t.stop();call.local.removeTrack(t)});call.local.addTrack(nt);$('callLocal').srcObject=call.local;$('callLocal').style.transform=call.face==='user'?'scaleX(-1)':''}catch(err){}}});
$('callTap').onclick=()=>{$('callTap').hidden=true;$('callRemote').play().catch(()=>{});$('callAudio').play().catch(()=>{})};

/* ---------- watch together (synced YouTube) + watchlist ---------- */
let wl=[],wnow=null,yt=null,ytReady=false,ytVid='',wIgnore=0,wSeq=0;
const ytId=u=>{u=String(u||'').trim();const m=u.match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);return m?m[1]:/^[\w-]{11}$/.test(u)?u:''};
function loadYT(){if(window.YT&&window.YT.Player){ytReady=true;return Promise.resolve()}return new Promise(res=>{const p=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{ytReady=true;p&&p();res()};if(!document.getElementById('ytApi')){const s=document.createElement('script');s.id='ytApi';s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s)}})}
function renderWatch(){const el=$('watchBox');if(!el)return;const P=partner()||'your love';
  const todo=wl.filter(x=>x.status!=='done').sort((a,b)=>a.at-b.at),done=wl.filter(x=>x.status==='done').sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  $('wlTodo').innerHTML=todo.length?todo.map(x=>`<li><span>${esc(x.title)}<small>Added by ${esc(x.by||'')}</small></span><button class="pink" data-wdone="${esc(x.id)}">✓ Watched</button><button class="x" data-wdel="${esc(x.id)}" aria-label="Remove ${esc(x.title)}">✕</button></li>`).join(''):`<li class="wlEmpty">Nothing here yet. Add a movie or series you both want to see.</li>`;
  $('wlDone').innerHTML=done.length?done.map(x=>`<li><span>${esc(x.title)}<small>Watched ${x.doneAt?esc(fmtShort(new Date(x.doneAt))):''}</small></span><button class="ghost" data-wback="${esc(x.id)}" aria-label="Move ${esc(x.title)} back to yet to watch">↩</button><button class="x" data-wdel="${esc(x.id)}" aria-label="Remove ${esc(x.title)}">✕</button></li>`).join(''):`<li class="wlEmpty">Movies you finish will show up here.</li>`;
  $('wlTodoN').textContent=todo.length;$('wlDoneN').textContent=done.length;
  const w=wnow&&wnow.vid?wnow:null;$('wNow').textContent=w?`${w.by===me?'You':w.by} started ${w.title?`“${w.title}”`:'a video'} ${ago(w.at0||w.at)}`:`Paste a YouTube link and you’ll both watch it at the same time.`;
  $('wInvite').hidden=!w;$('wStop').hidden=!w;$('ytWrap').hidden=!w;if(w&&!$('v-play').hidden&&!$('g-watch').hidden)ensurePlayer(w)}
async function ensurePlayer(w){await loadYT();if(!w||!w.vid)return;
  if(!yt){ytVid=w.vid;yt=new YT.Player('ytPlayer',{videoId:w.vid,playerVars:{playsinline:1,rel:0,modestbranding:1},events:{onReady:()=>applyWatch(),onStateChange:onYtState}});return}
  if(ytVid!==w.vid){ytVid=w.vid;wIgnore=Date.now()+1500;yt.loadVideoById(w.vid,w.t||0);if(w.state!=='playing')setTimeout(()=>{try{yt.pauseVideo()}catch(e){}},700)}else applyWatch()}
function applyWatch(){if(!yt||!wnow||!yt.getPlayerState||wnow.by===me&&wnow.seq<=wSeq)return;const w=wnow,target=(w.t||0)+(w.state==='playing'?(Date.now()-w.at)/1000:0),cur=yt.getCurrentTime?yt.getCurrentTime():0;
  wIgnore=Date.now()+1200;if(Math.abs(cur-target)>1.5)yt.seekTo(target,true);const st=yt.getPlayerState();if(w.state==='playing'&&st!==1)yt.playVideo();if(w.state!=='playing'&&st===1)yt.pauseVideo()}
function onYtState(e){if(Date.now()<wIgnore||!db||!me||!wnow)return;const s=e.data;if(s!==1&&s!==2)return;const t=yt.getCurrentTime();let title='';try{title=(yt.getVideoData()||{}).title||''}catch(x){}
  wSeq=(+wnow.seq||0)+1;wnow={...wnow,state:s===1?'playing':'paused',t,at:Date.now(),by:me,seq:wSeq,title:wnow.title||title};db.doc('watch/now').set(wnow).catch(()=>{})}
$('wGo').onclick=async()=>{const id=ytId($('wUrl').value);if(!id){banner('Paste a YouTube link, like youtube.com/watch?v=…');return}if(!need()||!needMe())return;
  wSeq=(+(wnow&&wnow.seq)||0)+1;wnow={vid:id,state:'paused',t:0,at:Date.now(),at0:Date.now(),by:me,seq:wSeq,title:''};$('wUrl').value='';try{await db.doc('watch/now').set(wnow)}catch(e){}renderWatch();
  setTimeout(()=>{try{const t=(yt&&yt.getVideoData&&yt.getVideoData().title)||'';if(t&&wnow&&wnow.vid===id){wnow.title=t;db.doc('watch/now').set({title:t},{merge:true}).catch(()=>{})}}catch(e){}},3000)};
$('wInvite').onclick=()=>{if(!wnow)return;if(window.olwNotify)try{window.olwNotify('watch',`🎬 ${me} wants to watch ${wnow.title?`“${wnow.title}”`:'something'} with you. Open Play → Watch together`,'#play')}catch(e){}banner(`Invite sent to ${partner()} 🍿`)};
$('wStop').onclick=()=>{if(!db)return;ask('Stop watching for both of you?',async()=>{try{yt&&yt.stopVideo&&yt.stopVideo()}catch(e){}wnow=null;await db.doc('watch/now').set({vid:'',at:Date.now(),by:me}).catch(()=>{});renderWatch()})};
$('wlAdd').onclick=async()=>{const t=$('wlText').value.trim().slice(0,120);if(!t||!need()||!needMe())return;$('wlText').value='';const id=newId('w');wl.push({id,title:t,status:'todo',by:me,at:Date.now()});renderWatch();try{await db.doc('watchlist/'+id).set({title:t,status:'todo',by:me,at:Date.now()})}catch(e){status('Couldn’t save that.')}};
$('wlText').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('wlAdd').click()}});
$('wlBox').addEventListener('click',async e=>{const d=e.target.closest('[data-wdone],[data-wback],[data-wdel]');if(!d||!db)return;
  const id=d.dataset.wdone||d.dataset.wback||d.dataset.wdel,x=wl.find(w=>w.id===id);if(!x)return;const{id:_,...rest}=x;
  if(d.dataset.wdone){Object.assign(x,{status:'done',doneAt:Date.now()});renderWatch();floatHearts(5);await db.doc('watchlist/'+id).set({...rest,status:'done',doneAt:Date.now(),doneBy:me}).catch(()=>{})}
  if(d.dataset.wback){Object.assign(x,{status:'todo',doneAt:0});renderWatch();await db.doc('watchlist/'+id).set({...rest,status:'todo',doneAt:0}).catch(()=>{})}
  if(d.dataset.wdel)ask(`Remove “${x.title}”?`,async()=>{wl=wl.filter(w=>w.id!==id);renderWatch();await db.doc('watchlist/'+id).delete().catch(()=>{})})});

/* ---------- 365 reasons ---------- */
let reasons=[];
function renderReasons(){const P=partner()||'them',t=ymd(todayD());
  const mineW=reasons.filter(r=>r.from===me),forMe=reasons.filter(r=>me&&r.to===me),waiting=mineW.filter(r=>!r.shownOn).length;
  if($('rsCount'))$('rsCount').textContent=me?`You’ve written ${mineW.length} reason${mineW.length===1?'':'s'} for ${P}${mineW.length?` · ${waiting} still waiting to be revealed`:''}`:'';
  let today=forMe.find(r=>r.shownOn===t);
  if(!today&&me&&db){const next=forMe.filter(r=>!r.shownOn).sort((a,b)=>a.at-b.at)[0];if(next){next.shownOn=t;today=next;const{id,...rest}=next;db.doc('reasons/'+id).set(rest).catch(()=>{})}}
  const card=$('reasonToday');if(card){card.hidden=!me||!forMe.length;if(today)card.innerHTML=`<h3 style="margin:0">💌 Today’s reason ${esc(today.from)} loves you</h3><p class="rq">“${esc(today.text)}”</p><button class="ghost" data-goto-reasons style="min-height:40px">See all reasons</button>`;
    else if(forMe.length)card.innerHTML=`<h3 style="margin:0">💌 Reasons ${esc(P)} loves you</h3><p class="muted" style="margin:6px 0">You’ve seen them all so far. ${esc(P)} can add more any time 💜</p><button class="ghost" data-goto-reasons style="min-height:40px">See all reasons</button>`}
  const past=forMe.filter(r=>r.shownOn).sort((a,b)=>b.shownOn.localeCompare(a.shownOn));
  if($('rsPast'))$('rsPast').innerHTML=past.length?past.map(r=>`<li><span>${esc(r.text)}<small>${esc(fmtShort(parseYmd(r.shownOn)))}</small></span></li>`).join(''):`<li class="wlEmpty">Reasons ${esc(P)} writes for you will appear here, one each morning.</li>`}
$('rsAdd').onclick=async()=>{const t=$('rsText').value.trim().slice(0,300);if(!t||!need()||!needMe())return;$('rsText').value='';const id=newId('r'),r={from:me,to:partner(),text:t,at:Date.now()};reasons.push({id,...r});renderReasons();
  try{await db.doc('reasons/'+id).set(r);banner('Saved. It’ll be revealed on a morning soon 💌')}catch(e){status('Couldn’t save that.')}};
document.addEventListener('click',e=>{if(e.target.closest('[data-goto-reasons]')){location.hash='#notes';setTimeout(()=>{const c=$('rsCard');c&&c.scrollIntoView({block:'start',behavior:'smooth'})},300)}});

/* ---------- make-up button & "need a little space" ---------- */
let hugs={},spaces={},hugSeen=+localGet('olw-hug')||0;
function renderMakeup(){if(!$('mkBox'))return;const P=partner()||'them',myS=spaces[me],theirS=me&&spaces[partner()];
  $('mkSpace').textContent=myS&&myS.on?'☀️ I’m okay now':'🌙 I need a little space';
  const ban=$('spaceBan');ban.hidden=!(theirS&&theirS.on);if(theirS&&theirS.on)ban.textContent=`🌙 ${P} needs a little space right now (since ${ago(theirS.at)}). Give ${P==='Nigel'?'him':'her'} a moment 💜`;
  $('mkMine').hidden=!(myS&&myS.on);
  const cn=$('chatSpace');if(cn){cn.hidden=!(theirS&&theirS.on);cn.textContent=`🌙 ${P} needs a little space right now`}}
function showHug(from,back){$('hugH').textContent=back?`${from} hugged you back 🤗`:`${from} is sorry 🙏`;$('hugP').textContent=back?'All good between you two 💜':`and sends you the biggest hug`;
  $('hugBtns').innerHTML=back?`<button data-hug="close">💜</button>`:`<button data-hug="back">Hug back 🤗</button><button class="g" data-hug="close">Close</button>`;$('hugLayer').hidden=false;vib([60,80,60,80,200]);floatHearts(10)}
$('hugBtns').addEventListener('click',async e=>{const b=e.target.closest('[data-hug]');if(!b)return;$('hugLayer').hidden=true;
  if(b.dataset.hug==='back'&&db&&me){try{await db.doc('hugs/'+me).set({to:partner(),at:Date.now(),back:true})}catch(x){}if(window.olwNotify)try{window.olwNotify('hug',`🤗 ${me} hugged you back`,'#home')}catch(x){}banner('Hug sent 🤗')}});
$('mkSorry').onclick=async()=>{if(!need()||!needMe())return;try{await db.doc('hugs/'+me).set({to:partner(),at:Date.now(),back:false});floatHearts(6);banner(`${partner()} will get your hug 🤗`);
  if(window.olwNotify)window.olwNotify('hug',`🙏 ${me} is sorry and sends you a big hug 🤗`,'#home')}catch(e){status('Couldn’t send it. Check your connection.')}};
$('mkSpace').onclick=async()=>{if(!need()||!needMe())return;const on=!(spaces[me]&&spaces[me].on);spaces[me]={on,at:Date.now()};renderMakeup();
  try{await db.doc('space/'+me).set({on,at:Date.now()});if(window.olwNotify)window.olwNotify('space',on?`🌙 ${me} needs a little space right now`:`☀️ ${me} is okay now 💜`,'#home')}catch(e){}};

/* ---------- Our year, wrapped ---------- */
const wrapYear=()=>{const d=new Date();return d.getMonth()===0?d.getFullYear()-1:d.getFullYear()};
const wrapOn=()=>{const d=new Date(),m=d.getMonth()+1,dd=d.getDate();return m===12&&dd>=26||m===1&&dd<=15};
function wrapStats(all){const Y=wrapYear(),y0=new Date(Y,0,1).getTime(),y1=new Date(Y+1,0,1).getTime(),inY=t=>t>=y0&&t<y1,N=['Stesyl','Nigel'];
  const msgs=(all||chat).filter(m=>inY(+m.at||0)&&!m.deleted&&!m.call),by={Stesyl:0,Nigel:0};msgs.forEach(m=>by[m.from]=(by[m.from]||0)+1);
  const emo={};msgs.forEach(m=>{(String(m.text).match(/\p{Extended_Pictographic}/gu)||[]).forEach(e=>{if(e!=='📷'&&e!=='🎤')emo[e]=(emo[e]||0)+1})});const topE=Object.entries(emo).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]);
  const days={};msgs.forEach(m=>{const k=ymd(new Date(m.at));days[k]=(days[k]||0)+1});const busy=Object.entries(days).sort((a,b)=>b[1]-a[1])[0];
  const voice=msgs.filter(m=>m.voice).length,pics=msgs.filter(m=>m.img).length;
  const nY=notes.filter(n=>inY(+n.created||0)),nBy={Stesyl:0,Nigel:0};nY.forEach(n=>nBy[n.from]=(nBy[n.from]||0)+1);
  const ph=photos.filter(p=>String(p.date||'').startsWith(String(Y))).length;
  const games=[...tttRes,...drRes,...ccRes,...chRes].filter(g=>inY(+g.at||0)),gw={Stesyl:0,Nigel:0};let draws=0;games.forEach(g=>g.winner==='draw'?draws++:gw[g.winner]!=null&&gw[g.winner]++);
  const hearts={};for(const n of N)hearts[n]=(pingDocs[n]&&pingDocs[n].count)||0;
  const dq=daily.filter(x=>String(x.date).startsWith(String(Y))).length,bk=bucket.filter(b=>b.done).length;
  const start=new Date(2025,2,13).getTime(),endT=Math.min(Date.now(),y1-1),daysTog=Math.floor((endT-start)/864e5);
  return {Y,msgs:msgs.length,by,topE,busy,voice,pics,notes:nY.length,nBy,ph,games:games.length,gw,draws,hearts,dq,bk,daysTog,songs:songs.length,firsts:firsts.length}}
const WBG=['linear-gradient(160deg,#5b3c99,#2a1840)','linear-gradient(160deg,#e2557f,#7a1d4a)','linear-gradient(160deg,#1f7a4d,#0b3a24)','linear-gradient(160deg,#c9932a,#6b4a10)','linear-gradient(160deg,#3a6ad6,#1a2d66)','linear-gradient(160deg,#8a5cc9,#e2557f)','linear-gradient(160deg,#111,#3a2a55)'];
let wrapI=0,wrapT=null,wrapSlides=[];
function wrapBuild(all){const s=wrapStats(all),P=s.by,lead=(a,b)=>a===b?'It’s a tie 😄':a>b?'Stesyl':'Nigel',W=[];
  W.push(`<div class="k">Our little world</div><h2>${s.Y}, wrapped 🎁</h2><p>A look back at your year together, Stesyl &amp; Nigel.</p><p style="opacity:.8">Tap to continue →</p>`);
  W.push(`<div class="k">Together</div><div class="num" data-count="${s.daysTog}">0</div><h2>days of us</h2><p>Since 13 March 2025, and still counting 💜</p>`);
  if(s.msgs)W.push(`<div class="k">Chat</div><div class="num" data-count="${s.msgs}">0</div><h2>messages this year</h2><div class="vs"><div><b>${P.Stesyl}</b>from Stesyl</div><div><b>${P.Nigel}</b>from Nigel</div></div><p>${P.Stesyl===P.Nigel?'Perfectly balanced 😄':`${lead(P.Stesyl,P.Nigel)} was the chattiest 😄`}</p>`);
  if(s.topE.length)W.push(`<div class="k">Your emoji</div><div class="emo">${s.topE.join(' ')}</div><h2>Your most-used emoji</h2><p>That says a lot about you two 😏</p>`);
  if(s.busy)W.push(`<div class="k">Chattiest day</div><h2>${esc(fmtLong(parseYmd(s.busy[0])))}</h2><p>You sent each other <b>${s.busy[1]}</b> messages that day. Something special happened 👀</p>`);
  if(s.voice||s.pics)W.push(`<div class="k">Voices &amp; pictures</div><div class="vs"><div><b>${s.voice}</b>voice notes 🎤</div><div><b>${s.pics}</b>photos in chat 📷</div></div><p>Hearing each other is the best 💜</p>`);
  W.push(`<div class="k">Notes jar</div><div class="num" data-count="${s.notes}">0</div><h2>little notes</h2><div class="vs"><div><b>${s.nBy.Stesyl}</b>from Stesyl</div><div><b>${s.nBy.Nigel}</b>from Nigel</div></div>`);
  if(s.ph)W.push(`<div class="k">Memories</div><div class="num" data-count="${s.ph}">0</div><h2>photos saved</h2><p>Every one of them a little piece of your story 📸</p>`);
  if(s.games)W.push(`<div class="k">Game night</div><div class="num" data-count="${s.games}">0</div><h2>games played</h2><div class="vs"><div><b>${s.gw.Stesyl}</b>Stesyl wins</div><div><b>${s.gw.Nigel}</b>Nigel wins</div></div><p>🏆 Champion of ${s.Y}: <b>${lead(s.gw.Stesyl,s.gw.Nigel)}</b>${s.draws?` · ${s.draws} draws`:''}</p>`);
  W.push(`<div class="k">Hearts</div><div class="vs"><div><b>${s.hearts.Stesyl}</b>hearts from Stesyl 💜</div><div><b>${s.hearts.Nigel}</b>hearts from Nigel 💚</div></div><p>So much thinking of each other.</p>`);
  if(s.dq||s.bk||s.songs||s.firsts)W.push(`<div class="k">And also…</div>${s.dq?`<p>💬 <b>${s.dq}</b> daily questions answered</p>`:''}${s.bk?`<p>✅ <b>${s.bk}</b> bucket-list dreams done</p>`:''}${s.songs?`<p>🎵 <b>${s.songs}</b> songs in your playlist</p>`:''}${s.firsts?`<p>✨ <b>${s.firsts}</b> firsts remembered</p>`:''}`);
  W.push(`<div class="k">Here’s to ${s.Y+1}</div><h2>More laughs, more adventures, more us 💜</h2><p>Thank you for a beautiful ${s.Y}, Stesyl &amp; Nigel.</p><p style="font-size:44px;margin-top:10px">🥂✨</p>`);
  wrapSlides=W}
function wrapShow(i){wrapI=Math.max(0,Math.min(wrapSlides.length-1,i));const st=$('wrapStage');
  let fl='';for(let k=0;k<7;k++)fl+=`<span class="fl" style="left:${(k*14+5)%100}%;animation-delay:-${k*1.3}s">${['💜','✨','💚','🎉','⭐','💕','🥂'][k]}</span>`;
  st.innerHTML=`<div class="slide" style="background:${WBG[wrapI%WBG.length]}">${fl}${wrapSlides[wrapI]}</div>`;
  $('wrapBars').innerHTML=wrapSlides.map((_,k)=>`<i><b style="width:${k<wrapI?100:0}%"></b></i>`).join('');
  const bar=$('wrapBars').children[wrapI].firstChild;requestAnimationFrame(()=>{bar.style.transition='width 6s linear';bar.style.width='100%'});
  st.querySelectorAll('[data-count]').forEach(n=>{const to=+n.dataset.count,t0=performance.now();const tick=t=>{const p=Math.min(1,(t-t0)/1200);n.textContent=Math.round(to*(1-Math.pow(1-p,3))).toLocaleString();if(p<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)});
  clearTimeout(wrapT);wrapT=setTimeout(()=>{if(wrapI<wrapSlides.length-1)wrapShow(wrapI+1)},6000)}
async function openWrap(){let all=null;try{const q=await db.collection('chat').get();all=q.docs.map(d=>({id:d.id,...d.data()})).filter(m=>NAMES.includes(m.from))}catch(e){}wrapBuild(all);$('wrapLayer').hidden=false;wrapShow(0);try{localSet('olw-wrap-'+wrapYear(),'1')}catch(e){}renderWrapCard()}
$('wrapX').onclick=e=>{e.stopPropagation();clearTimeout(wrapT);$('wrapLayer').hidden=true};
$('wrapLayer').addEventListener('click',e=>{if(e.target.closest('#wrapX'))return;const x=e.clientX/window.innerWidth;if(x<.3)wrapShow(wrapI-1);else if(wrapI<wrapSlides.length-1)wrapShow(wrapI+1);else{clearTimeout(wrapT);$('wrapLayer').hidden=true}});
function renderWrapCard(){const c=$('wrapCard');if(!c)return;c.hidden=!wrapOn();const Y=wrapYear(),seen=localGet('olw-wrap-'+Y);c.innerHTML=`<span class="ei" aria-hidden="true">🎁</span><span><b>Our ${Y}, wrapped</b><small>${seen?'Watch it again':'Your year together in a little story. Tap to watch'}</small></span>`}
$('wrapCard').onclick=openWrap;if($('wrapAgain'))$('wrapAgain').onclick=()=>{close('themeSheet');openWrap()};


/* ---------- Guess the player ---------- */
/*GTPDATA*/
let gtpUsed=[],gtpScores=[],gtpCh={},gtpG=null;
const gtpFind=n=>GTP.find(p=>p[0]===n);
function gtpPick(){let pool=GTP.filter(p=>!gtpUsed.includes(p[0]));let fresh=false;if(!pool.length){pool=GTP.slice();fresh=true;gtpUsed=[]}
  const p=pool[Math.floor(Math.random()*pool.length)];gtpUsed.push(p[0]);if(db)db.doc('gtp/state').set({used:gtpUsed.slice(-400)}).catch(()=>{});return{p,fresh}}
function gtpOptions(p){const same=GTP.filter(q=>q[0]!==p[0]&&q[1]===p[1]),sameG=same.filter(q=>q[2]===p[2]),others=GTP.filter(q=>q[0]!==p[0]);
  const pickFrom=(arr,n,ex)=>{const a=arr.filter(q=>!ex.includes(q[0]));const out=[];while(out.length<n&&a.length){out.push(a.splice(Math.floor(Math.random()*a.length),1)[0][0])}return out};
  let o=pickFrom(sameG,2,[]);o=o.concat(pickFrom(same,3-o.length,o));o=o.concat(pickFrom(others,3-o.length,o));
  const all=[p[0],...o];for(let i=all.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[all[i],all[j]]=[all[j],all[i]]}return all}
function gtpStart(name,ch){let p,fresh=false;if(name){p=gtpFind(name)}if(!p){const r=gtpPick();p=r.p;fresh=r.fresh}
  gtpG={p,shown:1,pts:6,wrong:[],opts:gtpOptions(p),done:false,ch:ch||null};renderGtp();if(fresh)banner('You’ve seen every player! Starting a fresh round ⚽')}
function renderGtpScore(){const el=$('gtpScore');if(!el)return;const t={Stesyl:{p:0,g:0},Nigel:{p:0,g:0}};gtpScores.forEach(x=>{if(t[x.by]){t[x.by].p+=+x.pts||0;t[x.by].g++}});
  el.innerHTML=`<div><b>${t.Stesyl.p}</b><small>Stesyl · ${t.Stesyl.g} played</small></div><div><b>${t.Nigel.p}</b><small>Nigel · ${t.Nigel.g} played</small></div>`}
function renderGtpCh(){const el=$('gtpCh');if(!el)return;const c=me&&gtpCh[me];
  el.innerHTML=c&&!c.done&&(!gtpG||!gtpG.ch)?`<div class="gtpCh"><b>🎯 ${esc(c.from)} challenged you!</b><div>${esc(c.from)} guessed this mystery player and got <b>${c.pts}</b> point${c.pts===1?'':'s'}. Can you beat that?</div><button data-gtp="takech">Take the challenge</button></div>`:''}
function renderGtp(){const el=$('gtpGame');if(!el)return;renderGtpScore();renderGtpCh();
  if(!gtpG){el.innerHTML=`<p class="muted" style="margin-top:0">Read the clues and pick the right footballer. Guess early for more points: 6 points for the first clue, minus 1 for each extra clue or wrong pick.</p><button class="pink" data-gtp="new" style="width:100%;min-height:54px;font-size:17px">⚽ Start a new player</button>`;return}
  const g=gtpG,cl=g.p[3].slice(0,g.shown);
  let h=`<p class="hint" style="margin:0 0 6px">${g.ch?`🎯 Challenge from ${esc(g.ch.from)} · `:''}Clue ${g.shown} of 6 · worth <b>${Math.max(g.pts,1)}</b> point${g.pts===1?'':'s'}</p><ul class="gtpClues">${cl.map((c,i)=>`<li class="${i===cl.length-1&&!g.done?'new':''}"><b>Clue ${i+1}</b>${esc(c)}</li>`).join('')}</ul>`;
  h+=`<div class="gtpOpts">${g.opts.map(o=>`<button data-gtpo="${esc(o)}" class="${g.wrong.includes(o)?'no':''}${g.done&&o===g.p[0]?' yes':''}" ${g.done||g.wrong.includes(o)?'disabled':''}>${esc(o)}</button>`).join('')}</div>`;
  if(!g.done)h+=`<div class="row"><button class="ghost" data-gtp="clue" ${g.shown>=6?'disabled':''}>💡 Another clue (−1)</button><button class="x" data-gtp="giveup">Show me</button></div>`;
  else{h+=`<div class="gtpRes"><h4>${g.won?'✅ Correct!':'It was…'}</h4><p style="font-size:20px;font-weight:800;margin:0">${esc(g.p[0])}</p><p class="muted">${g.won?`+${g.final} point${g.final===1?'':'s'} for you`:'No points this time'}</p>`;
    if(g.ch)h+=`<p style="font-weight:800">${g.final>g.ch.pts?`You beat ${esc(g.ch.from)}! 🏆`:g.final===g.ch.pts?'It’s a tie! 🤝':`${esc(g.ch.from)} wins this one 😄`}</p>`;
    h+=`</div><div class="row"><button class="pink" data-gtp="new">Next player ⚽</button>${g.ch?'':`<button class="ghost" data-gtp="send">🎯 Challenge ${esc(partner()||'')}</button>`}</div>`}
  el.innerHTML=h}
function gtpFinish(won){const g=gtpG;g.done=true;g.won=won;g.final=won?Math.max(1,g.pts):0;if(won){floatHearts(6);vib(40)}
  if(db&&me){db.doc('gtpscores/'+newId('g')).set({by:me,pts:g.final,p:g.p[0],at:Date.now(),ch:!!g.ch}).catch(()=>{});
    if(g.ch){db.doc('gtpch/'+me).set({...g.ch,done:true,theirPts:g.final}).catch(()=>{});if(window.olwNotify)try{window.olwNotify('game',`🎯 ${me} got ${g.final} point${g.final===1?'':'s'} on your Guess the player challenge (you got ${g.ch.pts})`,'#play')}catch(e){}}}
  renderGtp()}
$('gtpBox').addEventListener('click',e=>{const b=e.target.closest('[data-gtp],[data-gtpo]');if(!b)return;
  if(b.dataset.gtpo&&gtpG&&!gtpG.done){const o=b.dataset.gtpo;if(o===gtpG.p[0])gtpFinish(true);else{gtpG.wrong.push(o);gtpG.pts--;vib(80);if(gtpG.shown<6)gtpG.shown++;if(gtpG.wrong.length>=3||gtpG.pts<=0)gtpFinish(false);else renderGtp()}return}
  const k=b.dataset.gtp;
  if(k==='new')gtpStart();
  if(k==='clue'&&gtpG&&gtpG.shown<6){gtpG.shown++;gtpG.pts--;renderGtp()}
  if(k==='giveup'&&gtpG)gtpFinish(false);
  if(k==='takech'){const c=gtpCh[me];if(c)gtpStart(c.p,c)}
  if(k==='send'&&gtpG&&db&&me){const P=partner();db.doc('gtpch/'+P).set({p:gtpG.p[0],from:me,pts:gtpG.final,at:Date.now(),done:false}).then(()=>{banner(`Challenge sent to ${P} 🎯`);if(window.olwNotify)try{window.olwNotify('game',`🎯 ${me} challenged you to Guess the player. Can you beat ${gtpG.final} point${gtpG.final===1?'':'s'}?`,'#play')}catch(e){}}).catch(()=>{})}});
$('fbSw').addEventListener('click',e=>{const b=e.target.closest('[data-fbv]');if(!b)return;const g=b.dataset.fbv==='guess';
  $('fbSw').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('fbBox').hidden=g;$('gtpBox').hidden=!g;if(g)renderGtp()});

/* ---------- Match day mode (FC Barcelona) ---------- */
const TEAM='FC Barcelona';let mdGames=[],mdTick=null;
const short=n=>String(n).replace(/^FC |^CF |^RC |^RCD |^Real Club |\s(CF|FC)$/g,'').replace('Espanyol Barcelona','Espanyol').replace('Real Madrid CF','Real Madrid');
async function mdLoad(){try{const r=await fetch('football/fixtures.json',{cache:'no-store'});if(!r.ok)return;const d=await r.json();mdGames=(d.games||[]).filter(g=>g.h===TEAM||g.a===TEAM)}catch(e){}
  try{const r=await fetch('football/comps.json',{cache:'no-store'});if(r.ok){const d=await r.json();for(const c of d.comps||[])for(const g of c.games||[])if((g.h===TEAM||g.a===TEAM)&&/T/.test(g.t||'')&&!mdGames.some(x=>x.t===g.t&&x.h===g.h))mdGames.push({...g,lg:c.n})}}catch(e){}
  mdRender()}
function mdRender(){const el=$('mdCard');if(!el)return;const now=Date.now(),today=ymd(new Date());
  const todayG=mdGames.filter(g=>ymd(new Date(g.t))===today).sort((a,b)=>a.t.localeCompare(b.t))[0];
  const last=mdGames.filter(g=>g.s==='final'&&now-new Date(g.t).getTime()<40*3600e3&&now>new Date(g.t).getTime()).sort((a,b)=>b.t.localeCompare(a.t))[0];
  document.body.classList.toggle('matchday',!!todayG);
  if(todayG&&!(todayG.s==='final'&&last===todayG)){const ko=new Date(todayG.t).getTime(),home=todayG.h===TEAM,opp=short(home?todayG.a:todayG.h),left=ko-now;
    let line;if(left>0){const h=Math.floor(left/3600e3),m=Math.floor(left%3600e3/60e3);line=`<div class="cd">${h?`${h}h `:''}${m}m</div><p>to kick-off at ${new Date(ko).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</p>`}
    else if(now-ko<2.2*3600e3)line=`<div class="cd">🔴 Playing now</div><p>Come back for the result after the morning update 💙❤️</p>`;else line=`<div class="cd">Full time</div><p>The score arrives with the morning update.</p>`;
    el.innerHTML=`<div class="k">⚽ Match day · ${esc(todayG.lg||'')}</div><h3>${home?'Barça':esc(opp)} vs ${home?esc(opp):'Barça'}</h3>${line}<p>${home?'At home':'Away'} · Força Barça! 💙❤️</p>`;el.hidden=false;return}
  if(last){const k='olw-md-'+last.t;if(localGet(k+'-x')){el.hidden=true;return}const home=last.h===TEAM,us=home?last.hs:last.as,them=home?last.as:last.hs,opp=short(home?last.a:last.h);
    const res=us>them?'won':us<them?'lost':'drew';
    el.innerHTML=`<button class="x" data-mdx="${esc(k)}" aria-label="Hide">✕</button><div class="k">Full time · ${esc(last.lg||'')}</div><h3>${res==='won'?'🎉 Barça won!':res==='lost'?'😢 Barça lost':'🤝 A draw'}</h3><div class="cd">${us} – ${them}</div><p>vs ${esc(opp)} · ${res==='won'?'Visca el Barça! 💙❤️':res==='lost'?'We go again next time 💪':'A point is a point.'}</p>`;el.hidden=false;
    if(res==='won'&&!localGet(k)){localSet(k,'1');mdConfetti()}return}
  el.hidden=true}
function mdConfetti(){const w=document.createElement('div');w.className='mdConf';let h='';for(let i=0;i<60;i++)h+=`<i style="left:${Math.random()*100}%;background:${['#004D98','#A50044','#ffd84d','#fff'][i%4]};--dx:${Math.round(Math.random()*120-60)}px;--rot:${Math.round(360+Math.random()*720)}deg;animation-duration:${(3+Math.random()*3).toFixed(1)}s;animation-delay:${(Math.random()*1.2).toFixed(2)}s"></i>`;w.innerHTML=h;document.body.appendChild(w);setTimeout(()=>w.remove(),7500)}
$('mdCard').addEventListener('click',e=>{const x=e.target.closest('[data-mdx]');if(x){localSet(x.dataset.mdx+'-x','1');$('mdCard').hidden=true}});

/* ---------- chat buttons ---------- */
$('attachBtn').onclick=camStart;$('callA').onclick=()=>startCall('audio');$('callV').onclick=()=>startCall('video');
$('chatList').addEventListener('click',e=>{const o=e.target.closest('[data-once]');if(o){e.stopImmediatePropagation();openOnce(o.dataset.once);return}
  const im=e.target.closest('[data-img]');if(im){e.stopImmediatePropagation();const d=imgCache[im.dataset.img];if(d)openViewer(d,'')}},true);

/* ---------- f2: subscriptions ---------- */
function startF2(sub){
  db.doc('config/turn').onSnapshot(s=>{const d=s.exists?s.data():null;turnCfg=d&&d.user&&d.pass?{user:String(d.user),pass:String(d.pass)}:d&&d.key&&d.app?{key:String(d.key),app:String(d.app)}:null;if($('turnUser')&&d&&d.user)$('turnUser').value=d.user;turnAt=0;turnErr='';renderTurnBox();refreshTurn(true)},()=>{});
  db.doc('calls/current').onSnapshot(s=>{if(s.exists)onCallDoc(s.data())},()=>{});
  sub('watchlist',l=>{wl=l.filter(x=>x.title);renderWatch()});
  db.doc('watch/now').onSnapshot(s=>{const d=s.exists?s.data():null;if(!d||!d.vid){wnow=null;try{yt&&yt.stopVideo&&yt.stopVideo()}catch(e){}renderWatch();return}
    if(wnow&&d.by===me&&(+d.seq||0)<=wSeq&&d.vid===wnow.vid){wnow={...wnow,title:d.title||wnow.title};renderWatch();return}wnow=d;renderWatch()},()=>{});
  sub('reasons',l=>{reasons=l.filter(r=>r.text&&NAMES.includes(r.from));renderReasons()});
  sub('hugs',l=>{for(const h of l){hugs[h.id]=h;if(me&&h.to===me&&h.id!==me&&+h.at>hugSeen&&Date.now()-h.at<3*864e5){hugSeen=+h.at;localSet('olw-hug',String(hugSeen));showHug(h.id,!!h.back)}}});
  sub('space',l=>{spaces={};for(const x of l)if(NAMES.includes(x.id))spaces[x.id]={on:!!x.on,at:+x.at||0};renderMakeup()});
  renderWrapCard();renderMakeup();
  sub('gtpscores',l=>{gtpScores=l.filter(x=>NAMES.includes(x.by));renderGtpScore()});
  db.doc('gtp/state').onSnapshot(s=>{const d=s.exists?s.data():null;if(d&&Array.isArray(d.used))gtpUsed=d.used.filter(n=>typeof n==='string')},()=>{});
  sub('gtpch',l=>{gtpCh={};for(const x of l)if(NAMES.includes(x.id)&&gtpFind(x.p))gtpCh[x.id]=x;renderGtpCh()});
  mdLoad();setInterval(mdLoad,30*60e3);setInterval(mdRender,30e3);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){renderReasons();renderWrapCard()}});
}
/*F2JS-END*/
