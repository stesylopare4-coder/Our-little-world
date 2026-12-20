/* ================= CHESS (with a coach) ================= */
/*ENGINE*/
const GLY={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'},glyph=c=>GLY[CH.type(c)]+'\uFE0E';
let chTutorial=true,chRes=[],chg=null,chSel=-1,chPendingPromo=null,lch=null,lchSel=-1,lchCover=false;
const chStats=()=>{const w={Stesyl:0,Nigel:0};let d=0;for(const x of chRes){if(x.winner==='draw')d++;else if(w[x.winner]!=null)w[x.winner]++}return{w,d}};
function renderChScore(){const st=chStats(),h=`<div><b>${st.w.Stesyl}</b><small>Stesyl wins</small></div><div><b>${st.d}</b><small>Draws</small></div><div><b>${st.w.Nigel}</b><small>Nigel wins</small></div>`;$('chScore').innerHTML=h;if($('chScore2'))$('chScore2').innerHTML=h}
function renderTutBar(){$('chTut').innerHTML=chTutorial?`<span>🎓 Tutorial is on: the coach helps you</span><span style="display:flex;gap:6px"><button class="ghost" data-chl="1">Lesson</button><button class="x" data-tut="off">Turn off</button></span>`
  :`<span>🎓 Tutorial is off</span><span style="display:flex;gap:6px"><button class="ghost" data-chl="1">Lesson</button><button class="ghost" data-tut="on">Turn on</button></span>`}
async function setTutorial(on){chTutorial=on;renderTutBar();renderCh();if(LR.ch)LR.ch();try{if(db)await db.doc('config/chess').set({tutorial:on})}catch(e){}}
$('chTut').addEventListener('click',e=>{const t=e.target.closest('[data-tut]'),l=e.target.closest('[data-chl]');if(t)setTutorial(t.dataset.tut==='on');if(l)openLesson(0)});
/* ---- lesson ---- */
const LESSON=[
 {t:'Welcome to chess ♟︎',p:'Each of you has 16 pieces: a King, a Queen, 2 Rooks, 2 Bishops, 2 Knights and 8 Pawns. White moves first, then you take turns. The goal: trap the other King so it can’t escape. That’s called <b>checkmate</b>.',fen:CH.START},
 {t:'The King ♚',p:CH.HOW.k,piece:'k'},{t:'The Queen ♛',p:CH.HOW.q,piece:'q'},{t:'The Rook ♜',p:CH.HOW.r,piece:'r'},
 {t:'The Bishop ♝',p:CH.HOW.b,piece:'b'},{t:'The Knight ♞',p:CH.HOW.n,piece:'n'},{t:'The Pawn ♟︎',p:CH.HOW.p,piece:'p'},
 {t:'Capturing',p:'You capture by moving onto a square where an enemy piece stands. It’s removed from the board. Pieces have rough values: Pawn 1 · Knight 3 · Bishop 3 · Rook 5 · Queen 9. Try not to give away valuable pieces for cheap ones!'},
 {t:'Check and checkmate',p:'When a King is attacked it’s in <b>check</b>, and its player must fix it straight away: move the King, block the attack, or capture the attacker. If there’s no way out, it’s <b>checkmate</b> and the game is over. If a player can’t move at all but isn’t in check, it’s a draw (<b>stalemate</b>).',fen:'6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1',mark:['a8']},
 {t:'Castling 🏰',p:'Once per game, your King can move two squares towards a Rook, and the Rook jumps to the other side of him. It keeps your King safe. Allowed only if neither piece has moved yet, the squares between are empty, and the King isn’t in check or passing through an attacked square.',fen:'8/8/8/8/8/8/8/R3K2R w KQ - 0 1',castle:true},
 {t:'Two special pawn rules',p:'<b>Promotion:</b> a pawn that reaches the far side turns into a Queen (or Rook, Bishop or Knight). <b>En passant:</b> if a pawn moves two squares and lands right beside your pawn, you may capture it as if it had moved one, but only on your very next move.'},
 {t:'Three golden tips 🌟',p:'1. Control the centre with your pawns (e4, d4). 2. Bring out your Knights and Bishops early. 3. Castle to keep your King safe. And before every move, ask: “Is anything of mine under attack?” The coach will help you with this during games.'}];
let lsI=0;
function miniBoard(sl){let p;
  if(sl.piece){const B=Array(64).fill(''),c=sl.piece==='p'?CH.fromAlg('e2'):CH.fromAlg('d4');B[c]=sl.piece.toUpperCase();if(sl.piece==='p'){B[CH.fromAlg('d3')]='p';B[CH.fromAlg('f3')]='p'}
    p={board:B,turn:'w',cas:'',ep:-1,hm:0,fm:1};const tos=new Set(CH.pseudo(p).filter(m=>m.from===c).map(m=>m.to));
    return cells(p,tos,new Set(CH.pseudo(p).filter(m=>m.from===c&&m.cap).map(m=>m.to)))}
  if(sl.fen){p=CH.parse(sl.fen);const tos=new Set(sl.castle?[CH.fromAlg('g1'),CH.fromAlg('c1')]:(sl.mark||[]).map(CH.fromAlg));return cells(p,tos,new Set())}
  return ''}
function cells(p,tos,caps){let h='<div class="mini">';for(let r=7;r>=0;r--)for(let f=0;f<8;f++){const i=r*8+f,c=p.board[i];
  h+=`<span class="${(r+f)%2===0?'d':''}${caps.has(i)?' x':''}">${c?`<b class="pc ${CH.color(c)}" style="color:${CH.color(c)==='w'?'#fff':'#1b1326'};text-shadow:${CH.color(c)==='w'?'0 0 2px #2a1840,0 0 1px #2a1840':'none'}">${glyph(c)}</b>`:tos.has(i)?'<i></i>':''}</span>`}return h+'</div>'}
function openLesson(i){lsI=i;renderLesson();open('chLesson')}
function renderLesson(){const sl=LESSON[lsI];$('lsBody').innerHTML=`<h3 id="lsH">${sl.t}</h3>${miniBoard(sl)}<p>${sl.p}</p>`;$('lsCount').textContent=`${lsI+1} / ${LESSON.length}`;$('lsPrev').disabled=lsI===0;$('lsNext').textContent=lsI===LESSON.length-1?'Let’s play!':'Next ›'}
$('lsPrev').onclick=()=>{if(lsI>0){lsI--;renderLesson()}};
$('lsNext').onclick=()=>{if(lsI<LESSON.length-1){lsI++;renderLesson()}else close('chLesson')};
/* ---- board ---- */
function boardHtml(pos,persp,sel,legal,last,attr){
  const froms=new Set(legal.map(m=>m.from)),tos=sel>=0?legal.filter(m=>m.from===sel):[],chk=CH.inCheck(pos,pos.turn)?CH.kingSq(pos,pos.turn):-1,L=new Set(last?[last.from,last.to]:[]);let h=`<div class="chb">`;
  for(let k=0;k<64;k++){const r=persp==='w'?7-(k>>3):k>>3,f=persp==='w'?k%8:7-k%8,i=r*8+f,c=pos.board[i],t=tos.find(m=>m.to===i);
    h+=`<button class="${(r+f)%2===0?'d':''}${i===sel?' sel':''}${L.has(i)?' last':''}${i===chk?' chk':''}${froms.has(i)?' can':''}" data-${attr}="${i}" ${froms.has(i)||t?'':'tabindex="-1"'} aria-label="${CH.alg(i)}${c?' '+(CH.color(c)==='w'?'white':'black')+' '+CH.NAME[CH.type(c)]:''}">`+
      (c?`<span class="pc ${CH.color(c)}">${glyph(c)}</span>`:'')+(t?(c?'<span class="ring"></span>':'<span class="dot"></span>'):'')+
      ((persp==='w'?r===0:r===7)?`<span class="co f">${'abcdefgh'[f]}</span>`:'')+((persp==='w'?f===0:f===7)?`<span class="co r">${r+1}</span>`:'')+'</button>'}
  return h+'</div>'}
function coachHtml(pos,sel,lastExplain,nameOf,canAct,who){
  if(!chTutorial)return '';let h='<div class="coach"><b class="h">🎓 Coach</b>';
  for(const x of lastExplain||[])h+=`<p>${esc(x)}</p>`;
  if(canAct){if(sel>=0){const c=pos.board[sel];h+=`<p><b>${CH.NAME[CH.type(c)]}:</b> ${esc(CH.HOW[CH.type(c)])} The dots show where it can go; a ring means you can capture.</p>`}
    else{for(const x of CH.advise(pos,nameOf))h+=`<p>${esc(x)}</p>`;if(pos.fm===1&&pos.turn==='w')h+=`<p>White moves first. Tap one of your glowing pieces to see where it can go. A good first move is a centre pawn (e2→e4 or d2→d4).</p>`;else h+=`<p>Tap a glowing piece to learn how it moves.</p>`}
    h+=`<div class="row" style="margin-top:6px"><button class="ghost" data-hint="${who}">💡 Hint</button></div>`}
  return h+'</div>'}
function promoPick(color,cb){$('prBtns').innerHTML=['q','r','b','n'].map(t=>`<button data-pr="${t}"><span style="color:${color==='w'?'#fff':'#1b1326'};text-shadow:${color==='w'?'0 0 2px #2a1840,0 0 1px #2a1840':'none'}">${GLY[t]}\uFE0E</span></button>`).join('');open('chPromo');chPendingPromo=cb}
$('prBtns').addEventListener('click',e=>{const b=e.target.closest('[data-pr]');if(!b||!chPendingPromo)return;const cb=chPendingPromo;chPendingPromo=null;close('chPromo');cb(b.dataset.pr)});
const resultText=(w,reason,pov)=>w==='draw'?`It’s a draw 🤝 (${reason})`:`${w===pov?'You win':w+' wins'}! 🎉 (${reason})`;
function afterHtml(){return chTutorial?`<div class="after"><b>How are you feeling about chess?</b><div class="row"><button class="pink" data-tut="keep">Keep the tutorial for the next game</button><button class="ghost" data-tut="off">We’re okay, end the tutorial</button></div></div>`
  :`<div class="after"><span class="hint">Want the coach back? </span><button class="x" data-tut="on">Turn the tutorial on</button></div>`}
/* ---- online ---- */
const chName=c=>chg?(c==='w'?chg.white:other2(chg.white)):'';
function validCh(d){return d&&typeof d==='object'&&['invite','playing','over','declined','cancelled'].includes(d.state)&&(!d.fen||typeof d.fen==='string'&&d.fen.length<100)&&(!d.white||NAMES.includes(d.white))&&(!d.inviter||NAMES.includes(d.inviter))&&(!d.winner||d.winner==='draw'||NAMES.includes(d.winner))&&Number.isFinite(+d.seq||0)}
const saveCh=g=>{const{id,...rest}=g;if(room)try{room.emit('ch',rest)}catch(e){}return db.doc('games/chess').set(rest)};
function takeCh(d){if(!validCh(d))return;if(chg&&(+d.seq||0)<=(+chg.seq||0))return;const prev=chg;chg={...d};onCh(prev)}
function onCh(prev){renderCh();const g=chg;if(!g||!me)return;
  if(g.state==='invite'&&g.inviter!==me&&g.gid!==localGet('olw-chinv')&&Date.now()-g.at<864e5){localSet('olw-chinv',g.gid);banner(`${g.inviter} challenged you to chess! ♟️`)}
  if(g.state==='over'&&prev&&prev.state==='playing'&&prev.gid===g.gid){if(g.winner===me){floatHearts();banner('You won at chess! 🎉')}else banner(g.winner==='draw'?'Chess: it’s a draw 🤝':`${g.winner} wins at chess!`)}}
function startCh(white){const g={seq:(+(chg&&chg.seq)||0)+1,state:'playing',gid:newId('h'),fen:CH.START,keys:[],moves:[],white,turn:white,winner:'',reason:'',last:null,coach:[],inviter:me,at:Date.now()};chg=g;chSel=-1;onCh(null);return saveCh(g)}
async function chPlay(m){const g=chg,pos=CH.parse(g.fen),nameOf=c=>c==='w'?g.white:other2(g.white),n=CH.make(pos,m),keys=[...(g.keys||[]),CH.key(pos)].slice(-120);
  const st=CH.status(n,keys),x={...g,seq:(+g.seq||0)+1,fen:CH.fen(n),keys,moves:[...(g.moves||[]),CH.san(pos,m)].slice(-300),turn:partner(),last:{from:m.from,to:m.to},coach:CH.explain(pos,m,nameOf),at:Date.now()};
  if(st.over){x.state='over';x.winner=st.result==='draw'?'draw':nameOf(st.result);x.reason=st.reason}
  chSel=-1;const prev=chg;chg=x;onCh(prev);
  try{await saveCh(x);if(x.state==='over')await db.doc('chesswins/'+x.gid).set({winner:x.winner,at:Date.now()})}catch(e){status('That move didn’t save. Check your connection.')}}
function renderCh(){const el=$('chBox');if(!el)return;renderTutBar();
  if(!me){el.innerHTML='<button class="btn" id="chWho" style="width:100%">Tell the app who you are first</button>';return}
  const P=partner(),g=chg;
  if(!g||['declined','cancelled'].includes(g.state)||(g.state==='invite'&&Date.now()-g.at>864e5)){
    el.innerHTML=(g&&g.state==='declined'&&g.inviter===me?`<p class="tttSub">${P} said not now. Try again later 💜</p>`:'')+(chTutorial?`<div class="coach"><b class="h">🎓 New to chess?</b><p>Start with the quick lesson. It takes about 2 minutes and shows how every piece moves.</p><div class="row"><button class="ghost" data-chl="1">Start the lesson</button></div></div>`:'')+
      `<button class="pink" id="chInvite" style="width:100%;min-height:56px;font-size:18px">Challenge ${P} to chess</button><p class="hint" style="text-align:center">You’ll play white and move first. ${P} gets an alert.</p>`;return}
  if(g.state==='invite'){el.innerHTML=g.inviter===me?`<p class="tttMsg">Waiting for ${P}…</p>${waBtn(`♟️ ${me} challenged you to chess in our app! Tap to play:`,`Nudge ${P} on WhatsApp`)}<div class="row"><button class="ghost" id="chCancel">Cancel challenge</button></div>`
      :`<p class="tttMsg">${esc(g.inviter)} challenged you to chess!</p><div class="row"><button class="ghost" id="chDecline">Not now</button><button class="pink" id="chAccept">Let’s play</button></div>`;return}
  const pos=CH.parse(g.fen),myCol=g.white===me?'w':'b',over=g.state==='over',mine=!over&&g.turn===me,legal=mine?CH.legal(pos):[],nameOf=c=>c==='w'?g.white:other2(g.white);
  let msg=over?resultText(g.winner,g.reason,me):mine?(CH.inCheck(pos,myCol)?'Your move: you’re in check!':'Your move'):`${P}’s move`;
  el.innerHTML=`<p class="tttMsg">${msg}</p><p class="tttSub">You play ${myCol==='w'?'white ♔':'black ♚'} · ${P} plays ${myCol==='w'?'black':'white'}</p>`+boardHtml(pos,myCol,chSel,legal,g.last,'cq')+
    (over?'':coachHtml(pos,chSel,g.coach,nameOf,mine,'on'))+
    (over?`<div class="row"><button class="pink" id="chAgain">Play again</button></div>`+afterHtml():(!mine?`<div class="row">${waBtn(`😏 Your move in chess, ${P}! Tap to play:`,`Remind ${P} on WhatsApp`)}</div>`:'')+`<div class="row"><button class="x" id="chDraw">Agree a draw</button><button class="x" id="chResign">Give up</button><button class="x" id="chQuit">End (doesn’t count)</button></div>`)+
    ((g.moves||[]).length?`<details><summary>Moves so far</summary><p class="moves">${g.moves.map((s,i)=>(i%2===0?`<b>${i/2+1}.</b> `:'')+esc(s)).join(' ')}</p></details>`:'');
}
$('chBox').addEventListener('click',async e=>{
  const q=e.target.closest('[data-cq]'),id=e.target.id,hint=e.target.closest('[data-hint]'),tut=e.target.closest('[data-tut]');
  if(tut){if(tut.dataset.tut==='keep'){banner('The coach will stay with you 🎓');return}setTutorial(tut.dataset.tut==='on');return}
  if(e.target.closest('[data-chl]')){openLesson(0);return}
  if(hint&&chg){const pos=CH.parse(chg.fen),m=CH.best(pos,2);if(m){chSel=m.from;renderCh();const box=$('chBox').querySelector('.coach');if(box)box.insertAdjacentHTML('beforeend',`<p>💡 Try moving your ${CH.NAME[CH.type(m.piece)]} from ${CH.alg(m.from)} to ${CH.alg(m.to)}${m.cap?`, capturing a ${CH.NAME[CH.type(m.cap)]}`:''}.</p>`)}return}
  if(q){const g=chg;if(!g||g.state!=='playing'||g.turn!==me)return;const pos=CH.parse(g.fen),i=+q.dataset.cq,legal=CH.legal(pos);
    const ms=chSel>=0?legal.filter(m=>m.from===chSel&&m.to===i):[];
    if(ms.length){if(ms.length>1)promoPick(pos.turn,t=>chPlay(ms.find(m=>CH.type(m.promo)===t)));else chPlay(ms[0]);return}
    chSel=legal.some(m=>m.from===i)?(chSel===i?-1:i):-1;renderCh();return}
  if(id==='chWho'){open('meSheet');return}
  if(!need()||!needMe())return;
  try{
    if(id==='chInvite'){const g={seq:(+(chg&&chg.seq)||0)+1,state:'invite',gid:newId('h'),inviter:me,at:Date.now()};chg=g;renderCh();await saveCh(g)}
    if(id==='chCancel'||id==='chDecline'){chg={...chg,state:id==='chCancel'?'cancelled':'declined',seq:(+chg.seq||0)+1,at:Date.now()};onCh(null);await saveCh(chg)}
    if(id==='chAccept')await startCh(chg.inviter);
    if(id==='chAgain')await startCh(chg.white===me?partner():me);
    const fin=async(winner,reason)=>{const x={...chg,seq:(+chg.seq||0)+1,state:winner==null?'cancelled':'over',winner:winner||'',reason:reason||'',at:Date.now()};chg=x;onCh(null);await saveCh(x);if(x.state==='over')await db.doc('chesswins/'+x.gid).set({winner:x.winner,at:Date.now()})};
    if(id==='chResign')ask(`Give up this game? It counts as a win for ${partner()}.`,()=>fin(partner(),'resigned'));
    if(id==='chDraw')ask('Agree a draw? Do this only if you’ve both agreed.',()=>fin('draw','agreed'));
    if(id==='chQuit')ask('End this game? It won’t count.',()=>fin(null));
  }catch(err){status('Couldn’t reach the game. Check your connection.')}
});
/* ---- offline (one phone) ---- */
function lchNew(white){lch={fen:CH.START,keys:[],moves:[],white,last:null,coach:[],winner:'',reason:''};lchSel=-1;lchCover=false;LR.ch()}
LR.ch=()=>{const el=$('chLocal');if(!el)return;renderTutBar();
  if(!lch){el.innerHTML=(chTutorial?`<div class="coach"><b class="h">🎓 New to chess?</b><p>Start with the quick lesson. It takes about 2 minutes.</p><div class="row"><button class="ghost" data-chl="1">Start the lesson</button></div></div>`:'')+
    `<p class="tttSub">Play together on this phone. The board turns for whoever’s move it is.</p><div class="row"><button class="pink" data-lchs="Stesyl">Stesyl plays white</button><button class="pink" data-lchs="Nigel">Nigel plays white</button></div><p class="localNote">White moves first. Works without internet once the app is open.</p>`;return}
  const pos=CH.parse(lch.fen),nameOf=c=>c==='w'?lch.white:other2(lch.white),over=!!lch.winner,turnName=nameOf(pos.turn),legal=over?[]:CH.legal(pos);
  const persp=over?(lch.white===me?'w':'b'):pos.turn;
  el.innerHTML=`<p class="tttMsg">${over?resultText(lch.winner,lch.reason,''):`${turnName}’s move${CH.inCheck(pos,pos.turn)?' (in check!)':''}`}</p><p class="tttSub">${lch.white} is white · ${other2(lch.white)} is black</p>`+boardHtml(pos,persp,lchSel,legal,lch.last,'lq')+
    (over?'':coachHtml(pos,lchSel,lch.coach,nameOf,true,'off'))+
    (over?`<div class="row"><button class="pink" data-lchs="${other2(lch.white)}">Play again</button></div>`+afterHtml():`<div class="row"><button class="x" data-lchr>${turnName} gives up</button><button class="x" data-lchq>End (doesn’t count)</button></div>`)+
    (lch.moves.length?`<details><summary>Moves so far</summary><p class="moves">${lch.moves.map((s,i)=>(i%2===0?`<b>${i/2+1}.</b> `:'')+esc(s)).join(' ')}</p></details>`:'');
};
function lchPlay(m){const pos=CH.parse(lch.fen),nameOf=c=>c==='w'?lch.white:other2(lch.white),n=CH.make(pos,m);lch.keys=[...lch.keys,CH.key(pos)].slice(-120);
  lch.coach=CH.explain(pos,m,nameOf);lch.moves=[...lch.moves,CH.san(pos,m)];lch.fen=CH.fen(n);lch.last={from:m.from,to:m.to};lchSel=-1;
  const st=CH.status(n,lch.keys);if(st.over){lch.winner=st.result==='draw'?'draw':nameOf(st.result);lch.reason=st.reason;if(lch.winner!=='draw')floatHearts(8);saveRes('chesswins',{winner:lch.winner})}LR.ch()}
$('chLocal').addEventListener('click',e=>{const s=e.target.closest('[data-lchs]'),q=e.target.closest('[data-lq]'),hint=e.target.closest('[data-hint]'),tut=e.target.closest('[data-tut]');
  if(tut){if(tut.dataset.tut==='keep'){banner('The coach will stay with you 🎓');return}setTutorial(tut.dataset.tut==='on');return}
  if(e.target.closest('[data-chl]')){openLesson(0);return}
  if(s){lchNew(s.dataset.lchs);return}
  if(e.target.closest('[data-lchq]')){lch=null;LR.ch();return}
  if(e.target.closest('[data-lchr]')&&lch){const pos=CH.parse(lch.fen),nameOf=c=>c==='w'?lch.white:other2(lch.white);lch.winner=nameOf(pos.turn==='w'?'b':'w');lch.reason='resigned';saveRes('chesswins',{winner:lch.winner});LR.ch();return}
  if(!lch||lch.winner)return;const pos=CH.parse(lch.fen);
  if(hint){const m=CH.best(pos,2);if(m){lchSel=m.from;LR.ch();const box=$('chLocal').querySelector('.coach');if(box)box.insertAdjacentHTML('beforeend',`<p>💡 Try moving the ${CH.NAME[CH.type(m.piece)]} from ${CH.alg(m.from)} to ${CH.alg(m.to)}${m.cap?`, capturing a ${CH.NAME[CH.type(m.cap)]}`:''}.</p>`)}return}
  if(q){const i=+q.dataset.lq,legal=CH.legal(pos),ms=lchSel>=0?legal.filter(m=>m.from===lchSel&&m.to===i):[];
    if(ms.length){if(ms.length>1)promoPick(pos.turn,t=>lchPlay(ms.find(m=>CH.type(m.promo)===t)));else lchPlay(ms[0]);return}
    lchSel=legal.some(m=>m.from===i)?(lchSel===i?-1:i):-1;LR.ch()}});

/* ---------- start ---------- */