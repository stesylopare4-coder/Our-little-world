/* Chess rules for Our little world: legal moves, check/checkmate/stalemate, draws, notation, and a small coach. */
const CH={
  START:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  NAME:{p:'Pawn',n:'Knight',b:'Bishop',r:'Rook',q:'Queen',k:'King'},
  VAL:{p:1,n:3,b:3,r:5,q:9,k:0},
  sq:(f,r)=>r*8+f, file:s=>s%8, rank:s=>s>>3,
  alg:s=>'abcdefgh'[s%8]+((s>>3)+1),
  fromAlg:a=>(a.charCodeAt(0)-97)+(+a[1]-1)*8,
  color:p=>!p?'':p===p.toUpperCase()?'w':'b',
  type:p=>p?p.toLowerCase():'',
  parse(fen){const[b,turn,cas,ep,hm,fm]=fen.split(' ');const board=Array(64).fill('');let r=7,f=0;
    for(const c of b){if(c==='/'){r--;f=0}else if(/\d/.test(c))f+=+c;else{board[r*8+f]=c;f++}}
    return{board,turn,cas:cas==='-'?'':cas,ep:ep==='-'?-1:CH.fromAlg(ep),hm:+hm||0,fm:+fm||1}},
  fen(p){let s='';for(let r=7;r>=0;r--){let e=0;for(let f=0;f<8;f++){const c=p.board[r*8+f];if(!c)e++;else{if(e){s+=e;e=0}s+=c}}if(e)s+=e;if(r)s+='/'}
    return `${s} ${p.turn} ${p.cas||'-'} ${p.ep<0?'-':CH.alg(p.ep)} ${p.hm} ${p.fm}`},
  key:p=>CH.fen(p).split(' ').slice(0,4).join(' '),
  DN:[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]],
  DK:[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],
  DB:[[1,1],[1,-1],[-1,1],[-1,-1]], DR:[[1,0],[-1,0],[0,1],[0,-1]],
  attacked(p,s,by){const B=p.board,f=s%8,r=s>>3,up=x=>by==='w'?x.toUpperCase():x;
    const pr=by==='w'?r-1:r+1;if(pr>=0&&pr<8)for(const df of[-1,1]){const ff=f+df;if(ff>=0&&ff<8&&B[pr*8+ff]===up('p'))return true}
    for(const[df,dr]of CH.DN){const ff=f+df,rr=r+dr;if(ff>=0&&ff<8&&rr>=0&&rr<8&&B[rr*8+ff]===up('n'))return true}
    for(const[df,dr]of CH.DK){const ff=f+df,rr=r+dr;if(ff>=0&&ff<8&&rr>=0&&rr<8&&B[rr*8+ff]===up('k'))return true}
    for(const[dirs,ps]of[[CH.DB,['b','q']],[CH.DR,['r','q']]])for(const[df,dr]of dirs){let ff=f+df,rr=r+dr;
      while(ff>=0&&ff<8&&rr>=0&&rr<8){const c=B[rr*8+ff];if(c){if(CH.color(c)===by&&ps.includes(CH.type(c)))return true;break}ff+=df;rr+=dr}}
    return false},
  kingSq:(p,c)=>p.board.indexOf(c==='w'?'K':'k'),
  inCheck:(p,c)=>CH.attacked(p,CH.kingSq(p,c),c==='w'?'b':'w'),
  pseudo(p){const B=p.board,me=p.turn,out=[],add=(from,to,flag,promo)=>out.push({from,to,piece:B[from],cap:flag==='ep'?(me==='w'?'p':'P'):B[to],flag:flag||'',promo:promo||''});
    for(let s=0;s<64;s++){const c=B[s];if(!c||CH.color(c)!==me)continue;const t=CH.type(c),f=s%8,r=s>>3;
      if(t==='p'){const d=me==='w'?1:-1,start=me==='w'?1:6,last=me==='w'?7:0,r1=r+d;
        const push=(to,flag)=>{if((to>>3)===last)for(const q of['q','r','b','n'])add(s,to,flag,me==='w'?q.toUpperCase():q);else add(s,to,flag)};
        if(r1>=0&&r1<8&&!B[r1*8+f]){push(r1*8+f);if(r===start&&!B[(r+2*d)*8+f])add(s,(r+2*d)*8+f,'double')}
        for(const df of[-1,1]){const ff=f+df;if(ff<0||ff>7||r1<0||r1>7)continue;const to=r1*8+ff;
          if(B[to]&&CH.color(B[to])!==me)push(to);else if(to===p.ep)add(s,to,'ep')}}
      else if(t==='n'||t==='k'){for(const[df,dr]of t==='n'?CH.DN:CH.DK){const ff=f+df,rr=r+dr;if(ff<0||ff>7||rr<0||rr>7)continue;const to=rr*8+ff;if(!B[to]||CH.color(B[to])!==me)add(s,to)}
        if(t==='k'){const opp=me==='w'?'b':'w',row=me==='w'?0:7,K=me==='w'?'K':'k',Q=me==='w'?'Q':'q';
          if(s===row*8+4&&!CH.attacked(p,s,opp)){
            if(p.cas.includes(K)&&!B[row*8+5]&&!B[row*8+6]&&B[row*8+7]===(me==='w'?'R':'r')&&!CH.attacked(p,row*8+5,opp)&&!CH.attacked(p,row*8+6,opp))add(s,row*8+6,'castleK');
            if(p.cas.includes(Q)&&!B[row*8+3]&&!B[row*8+2]&&!B[row*8+1]&&B[row*8]===(me==='w'?'R':'r')&&!CH.attacked(p,row*8+3,opp)&&!CH.attacked(p,row*8+2,opp))add(s,row*8+2,'castleQ')}}}
      else{for(const[df,dr]of t==='b'?CH.DB:t==='r'?CH.DR:CH.DB.concat(CH.DR)){let ff=f+df,rr=r+dr;
        while(ff>=0&&ff<8&&rr>=0&&rr<8){const to=rr*8+ff;if(B[to]){if(CH.color(B[to])!==me)add(s,to);break}add(s,to);ff+=df;rr+=dr}}}}
    return out},
  make(p,m){const B=p.board.slice(),me=p.turn,opp=me==='w'?'b':'w';let cas=p.cas;
    B[m.to]=m.promo||B[m.from];B[m.from]='';
    if(m.flag==='ep')B[m.to+(me==='w'?-8:8)]='';
    if(m.flag==='castleK'){const r=me==='w'?0:7;B[r*8+5]=B[r*8+7];B[r*8+7]=''}
    if(m.flag==='castleQ'){const r=me==='w'?0:7;B[r*8+3]=B[r*8];B[r*8]=''}
    const t=CH.type(m.piece);if(t==='k')cas=cas.replace(me==='w'?/[KQ]/g:/[kq]/g,'');
    for(const[s,c]of[[0,'Q'],[7,'K'],[56,'q'],[63,'k']])if(m.from===s||m.to===s)cas=cas.replace(c,'');
    return{board:B,turn:opp,cas,ep:m.flag==='double'?(m.from+m.to)/2:-1,hm:(t==='p'||m.cap)?0:p.hm+1,fm:p.fm+(me==='b'?1:0)}},
  legal(p){return CH.pseudo(p).filter(m=>!CH.inCheck(CH.make(p,m),p.turn))},
  insufficient(p){const pcs=p.board.filter(Boolean).map(c=>c.toLowerCase());if(pcs.some(x=>'pqr'.includes(x)))return false;const minors=pcs.filter(x=>x==='n'||x==='b');return minors.length<=1},
  /* status given the position and the list of earlier position keys */
  status(p,keys=[]){const L=CH.legal(p);
    if(!L.length)return CH.inCheck(p,p.turn)?{over:true,result:p.turn==='w'?'b':'w',reason:'checkmate'}:{over:true,result:'draw',reason:'stalemate'};
    if(p.hm>=100)return{over:true,result:'draw',reason:'50 moves without a capture or pawn move'};
    if(CH.insufficient(p))return{over:true,result:'draw',reason:'not enough pieces left to checkmate'};
    const k=CH.key(p);if(keys.filter(x=>x===k).length>=2)return{over:true,result:'draw',reason:'the same position three times'};
    return{over:false,check:CH.inCheck(p,p.turn)}},
  san(p,m){if(m.flag==='castleK')return 'O-O'+CH.checkMark(p,m);if(m.flag==='castleQ')return 'O-O-O'+CH.checkMark(p,m);
    const t=CH.type(m.piece);let s='';
    if(t!=='p'){s=t.toUpperCase();const others=CH.legal(p).filter(x=>x.to===m.to&&x.from!==m.from&&x.piece===m.piece);
      if(others.length){const sf=others.some(x=>x.from%8===m.from%8),sr=others.some(x=>(x.from>>3)===(m.from>>3));s+=!sf?'abcdefgh'[m.from%8]:!sr?((m.from>>3)+1):CH.alg(m.from)}}
    if(m.cap){if(t==='p')s+='abcdefgh'[m.from%8];s+='x'}
    s+=CH.alg(m.to);if(m.promo)s+='='+m.promo.toUpperCase();return s+CH.checkMark(p,m)},
  checkMark(p,m){const n=CH.make(p,m);if(!CH.inCheck(n,n.turn))return '';return CH.legal(n).length?'+':'#'},
  uci:m=>CH.alg(m.from)+CH.alg(m.to)+(m.promo?m.promo.toLowerCase():''),
  fromUci(p,u){return CH.legal(p).find(m=>CH.uci(m)===u)||null},
  perft(p,d){if(!d)return 1;let n=0;for(const m of CH.legal(p))n+=CH.perft(CH.make(p,m),d-1);return n},
  /* ---- a small brain for hints and warnings ---- */
  PST_N:[-5,-4,-3,-3,-3,-3,-4,-5,-4,-2,0,0,0,0,-2,-4,-3,0,1,1.5,1.5,1,0,-3,-3,.5,1.5,2,2,1.5,.5,-3,-3,0,1.5,2,2,1.5,0,-3,-3,.5,1,1.5,1.5,1,.5,-3,-4,-2,0,.5,.5,0,-2,-4,-5,-4,-3,-3,-3,-3,-4,-5],
  evalPos(p){let s=0;for(let i=0;i<64;i++){const c=p.board[i];if(!c)continue;const w=CH.color(c)==='w'?1:-1,t=CH.type(c);let v=CH.VAL[t]*10;
      if(t==='n'||t==='b'){v+=CH.PST_N[i]*.6;const back=w>0?(i>>3)===0:(i>>3)===7;if(back&&p.fm<16)v-=1.2}
      if(t==='p'){const adv=w>0?(i>>3)-1:6-(i>>3),f=i%8;v+=f>=2&&f<=5?adv*(f===3||f===4?.9:.4):(p.fm<14?-adv*.4:adv*.2)}
      if(t==='q'&&p.fm<8){const home=w>0?i===3:i===59;if(!home)v-=1.5}
      if(t==='k'&&p.fm<30){const home=w>0?(i>>3)===0:(i>>3)===7;v+=home&&(i%8===6||i%8===2)?1.5:home?0:-1.5}
      s+=w*v}
    return p.turn==='w'?s:-s},
  search(p,d,a,b){const L=CH.legal(p);if(!L.length)return CH.inCheck(p,p.turn)?-1000-d:0;if(!d)return CH.evalPos(p);
    L.sort((x,y)=>(y.cap?CH.VAL[CH.type(y.cap)]:0)-(x.cap?CH.VAL[CH.type(x.cap)]:0));
    let best=-1e9;for(const m of L){const v=-CH.search(CH.make(p,m),d-1,-b,-Math.max(a,best));if(v>best)best=v;if(best>=b)break}return best},
  best(p,depth=2){let best=null,bv=-1e9;const L=CH.legal(p);
    for(const m of L){const v=-CH.search(CH.make(p,m),depth,-1e9,1e9)+(Math.random()*.15);if(v>bv){bv=v;best=m}}return best},
  /* pieces of colour c that the opponent can win: attacked and either undefended or attacked by something cheaper */
  hanging(p,c){const out=[],opp=c==='w'?'b':'w';const q={...p,turn:opp,ep:-1};const caps=CH.pseudo(q).filter(m=>m.cap&&CH.type(m.cap)!=='k'&&!CH.inCheck(CH.make(q,m),opp));
    for(const m of caps){const v=CH.VAL[CH.type(m.cap)],a=CH.VAL[CH.type(m.piece)];const after=CH.make(q,m);
      const defended=CH.attacked(after,m.to,c);if(!defended||a<v)if(!out.some(o=>o.sq===m.to))out.push({sq:m.to,piece:m.cap,by:m.piece,from:m.from})}
    return out.sort((x,y)=>CH.VAL[CH.type(y.piece)]-CH.VAL[CH.type(x.piece)])},
  HOW:{p:'Pawns move one square straight forward (two on their very first move) but capture one square diagonally forward. They never move backwards. A pawn that reaches the far side becomes a Queen (or another piece you choose).',
       n:'The Knight moves in an L-shape: two squares one way, then one square to the side. It’s the only piece that can jump over others.',
       b:'The Bishop moves any number of squares diagonally. Each bishop stays on its own colour for the whole game.',
       r:'The Rook moves any number of squares in a straight line, up, down or sideways. Rooks are strong on open files and the 7th row.',
       q:'The Queen is the most powerful piece: she moves any number of squares in any straight line or diagonal. Keep her safe; she’s worth 9.',
       k:'The King moves one square in any direction. He can never move into check. Keep him safe, usually by castling early.'},
  /* coach: what to say after move m was played from position p (by p.turn) */
  explain(p,m,nameOf){const n=CH.make(p,m),me=p.turn,opp=n.turn,who=nameOf(me),them=nameOf(opp),out=[];
    const t=CH.type(m.piece),PN=CH.NAME[t];
    if(m.flag==='castleK'||m.flag==='castleQ')out.push(`🏰 Castling! ${who}’s King moved two squares and the Rook jumped over to protect it. It’s a great way to make the King safe.`);
    else if(m.flag==='ep')out.push(`✨ En passant! A pawn that moves two squares can be captured as if it had moved only one, but only straight away.`);
    else if(m.cap)out.push(`⚔️ ${who}’s ${PN} captured a ${CH.NAME[CH.type(m.cap)]} (worth ${CH.VAL[CH.type(m.cap)]}).`);
    if(m.promo)out.push(`👑 Promotion! The pawn reached the last row and became a ${CH.NAME[CH.type(m.promo)]}.`);
    const L=CH.legal(n);
    if(CH.inCheck(n,opp))out.push(L.length?`⚠️ Check! ${them}’s King is under attack. ${them} must get out of check: move the King, block the attack, or capture the attacker.`:`🏆 Checkmate! ${them}’s King is attacked and can’t escape. ${who} wins!`);
    else if(!L.length)out.push(`🤝 Stalemate: ${them} has no legal move but isn’t in check, so it’s a draw.`);
    const hang=CH.hanging(n,me).filter(h=>h.sq===m.to||CH.VAL[CH.type(h.piece)]>=3)[0];
    if(hang&&L.length)out.push(`👀 Careful: ${who}’s ${CH.NAME[CH.type(hang.piece)]} on ${CH.alg(hang.sq)} can be captured by the ${CH.NAME[CH.type(hang.by)]} on ${CH.alg(hang.from)}.`);
    if(!out.length&&p.fm<=6){
      if(t==='p'&&[3,4].includes(m.to%8)&&[3,4].includes(m.to>>3))out.push(`👍 Good start: pawns in the middle control the centre of the board.`);
      else if((t==='n'||t==='b')&&((me==='w'&&(m.from>>3)===0)||(me==='b'&&(m.from>>3)===7)))out.push(`👍 Nice: bringing out Knights and Bishops early (“developing”) gets your army into the game.`);
      else if(t==='q'&&p.fm<=3)out.push(`💡 Tip: moving the Queen out very early can make her a target. Bring out Knights and Bishops first.`);}
    return out},
  /* coach: what to warn the player about before they move */
  advise(p,nameOf){const me=p.turn,out=[];
    if(CH.inCheck(p,me))out.push(`⚠️ ${nameOf(me)}, you’re in check! Only moves that save your King are allowed: the glowing pieces can help.`);
    const h=CH.hanging(p,me)[0];if(h&&!CH.inCheck(p,me))out.push(`👀 Watch out: your ${CH.NAME[CH.type(h.piece)]} on ${CH.alg(h.sq)} is in danger from the ${CH.NAME[CH.type(h.by)]} on ${CH.alg(h.from)}.`);
    const opp=me==='w'?'b':'w',wins=CH.hanging({...p},opp)[0];
    if(wins&&!out.length)out.push(`🎯 Opportunity: you can win their ${CH.NAME[CH.type(wins.piece)]} on ${CH.alg(wins.sq)}. Can you find the capture?`);
    return out}
};
if(typeof module!=='undefined')module.exports=CH;
