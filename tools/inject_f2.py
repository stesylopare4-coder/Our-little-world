"""Insert the f2 features into the app source. Safe to run again: it replaces earlier insertions."""
import re, sys, pathlib
T = pathlib.Path(__file__).parent
p = pathlib.Path(sys.argv[1]); s = p.read_text()

def strip(s, a, b):
    return re.sub(re.escape(a) + r'.*?' + re.escape(b) + r'\n?', '', s, flags=re.S)

for a, b in [('/*F2CSS*/', '/*F2CSS-END*/'), ('<!--F2LAYERS-->', '<!--F2LAYERS-END-->'), ('/*F2JS*/', '/*F2JS-END*/'),
             ('<!--F2HOME-->', '<!--F2HOME-END-->'), ('<!--F2NOTES-->', '<!--F2NOTES-END-->'), ('<!--F2PLAY-->', '<!--F2PLAY-END-->'),
             ('<!--F2TAB-->', '<!--F2TAB-END-->'), ('<!--F2HOME2-->', '<!--F2HOME2-END-->'), ('<!--F2TURN-->', '<!--F2TURN-END-->'), ('<!--F2LIST-->', '<!--F2LIST-END-->'), ('<!--F2FB-->', '<!--F2FB-END-->'), ('<!--F2FB2-->', '<!--F2FB2-END-->'), ('<!--F2MD-->', '<!--F2MD-END-->')]:
    s = strip(s, a, b)

def ins_before(anchor, text):
    global s
    assert s.count(anchor) == 1, anchor
    s = s.replace(anchor, text + anchor)

def ins_after(anchor, text):
    global s
    assert s.count(anchor) == 1, anchor
    s = s.replace(anchor, anchor + text)

css = (T / 'f2.css').read_text()
ins_before('</style>\n<button id="msgToast"', css)
ins_before('<div class="sheet" id="msgMenu" hidden', (T / 'f2.html').read_text())
ins_before('/* ================= EXPORT FOR THE NEW APP ================= */', (T / 'f2.js').read_text().replace('/*GTPDATA*/', (T / 'gtp_players.js').read_text()))

home = '''<!--F2HOME-->
  <div class="spaceBan" id="spaceBan" hidden></div>
  <button type="button" class="wrapCard" id="wrapCard" hidden></button>
<!--F2HOME-END-->
'''
ins_after('<button type="button" class="envAlert" id="envAlert" hidden></button>\n', home)
m=re.search(r'(<section class="view" id="v-home">.*?</header>\n)',s,re.S);assert m
s=s[:m.end()]+'<!--F2HOME2-->\n  <div class="card reasonCard" id="reasonToday" hidden></div>\n<!--F2HOME2-END-->\n'+s[m.end():]

notes = '''<!--F2NOTES-->
  <div class="card" id="rsCard">
    <h3>💌 365 reasons</h3>
    <p class="muted" style="margin-top:0">Write reasons you love each other. One is revealed to the other each morning.</p>
    <textarea id="rsText" maxlength="300" placeholder="One reason I love you…" style="min-height:80px"></textarea>
    <div class="row"><button class="pink" id="rsAdd">Add reason 💌</button></div>
    <p class="hint" id="rsCount"></p>
    <details><summary>Reasons I’ve received</summary><ul class="wl" id="rsPast"></ul></details>
  </div>
  <div class="card" id="mkBox">
    <h3>🙏 Making up</h3>
    <p class="muted" style="margin-top:0">After a disagreement, send a hug, or let your love know you need a little time.</p>
    <div class="mkRow"><button class="pink" id="mkSorry">🙏 I’m sorry</button><button class="ghost" id="mkSpace">🌙 I need a little space</button></div>
    <p class="hint" id="mkMine" hidden>You’re having a little break. Tap ☀️ when you’re ready, and your love will know.</p>
  </div>
<!--F2NOTES-END-->
'''
m = re.search(r'<section class="view" id="v-notes" hidden>\n', s); assert m
s = s[:m.end()] + notes + s[m.end():]

tab = '<!--F2TAB-->\n    <button role="tab" data-g="watch" aria-selected="false">Watch together 🍿</button>\n<!--F2TAB-END-->\n'
ins_before('    <button role="tab" data-g="spin" aria-selected="false">Date spinner</button>', tab)
play = '''<!--F2PLAY-->
  <div class="game card" id="g-watch" hidden>
    <h3>Watch together 🍿</h3>
    <div id="watchBox">
      <p class="hint" id="wNow" style="margin-top:0"></p>
      <div class="row" style="margin-top:0"><input id="wUrl" type="text" inputmode="url" placeholder="Paste a YouTube link" aria-label="YouTube link" style="flex:1"><button class="pink" id="wGo">Play</button></div>
      <div id="ytWrap" hidden><div class="ytBox"><div id="ytPlayer"></div></div>
        <div class="row" style="margin-top:0"><button class="ghost" id="wInvite">📣 Invite to watch</button><button class="x" id="wStop">Stop</button></div>
        <p class="hint">Play, pause or skip and it happens on both phones.</p></div>
      <p class="hint">Your movies &amp; series list is in the <a href="#bucket">List</a> tab 🎬</p>
    </div>
  </div>
<!--F2PLAY-END-->
'''
lst = '''<!--F2LIST-->
  <div class="card" id="wlBox">
    <h3>🎬 Movies &amp; series</h3>
    <h3 style="font-size:19px;margin:8px 0 4px">Yet to watch (<span id="wlTodoN">0</span>)</h3>
    <div class="row" style="margin-top:0"><input type="text" id="wlText" maxlength="120" placeholder="Add a movie or series…" aria-label="Movie or series to watch" style="flex:1"><button class="pink" id="wlAdd">Add</button></div>
    <ul class="wl" id="wlTodo"></ul>
    <h3 style="font-size:19px;margin:18px 0 4px">✅ Already watched (<span id="wlDoneN">0</span>)</h3>
    <ul class="wl" id="wlDone"></ul>
  </div>
<!--F2LIST-END-->
'''
m=re.search(r'<section class="view" id="v-bucket" hidden>\n',s);assert m
ins_before('  <div class="game card" id="g-spin" hidden>', play)
ins_after('<section class="view" id="v-bucket" hidden>\n  <div class="head"><h2>Our lists</h2></div>\n', lst)
turn = '''<!--F2TURN-->
  <details style="margin-top:12px"><summary>📞 Call connection</summary>
    <p class="hint">A free relay that helps calls connect on mobile data. Sign up free at expressturn.com, then copy your TURN username and password from the dashboard here. It's saved for both phones.</p>
    <label for="turnUser">TURN username</label><input type="text" id="turnUser" placeholder="Paste the username" autocomplete="off" autocapitalize="off">
    <label for="turnPass">TURN password</label><input id="turnPass" type="password" placeholder="Paste the password" autocomplete="off">
    <div class="row"><button class="pink" id="turnSave">Save</button></div>
    <p class="hint" id="turnState"></p>
  </details>
<!--F2TURN-END-->
'''
ins_after('<div class="row" style="margin-top:6px"><button class="ghost" id="wrapAgain">🎁 Our year, wrapped</button></div>\n', turn)
fbsw = '''<!--F2FB-->
    <div class="seg2" id="fbSw" role="group" aria-label="Football"><button data-fbv="stats" aria-pressed="true">📊 Matches &amp; stats</button><button data-fbv="guess" aria-pressed="false">🕵️ Guess the player</button></div>
<!--F2FB-END-->
'''
ins_after('    <h3 id="fbTitle">Football corner</h3>\n', fbsw)
gbox = '''<!--F2FB2-->
    <div id="gtpBox" hidden><div class="gtpScore" id="gtpScore"></div><div id="gtpCh"></div><div id="gtpGame"></div></div>
<!--F2FB2-END-->
'''
ins_after('    <div id="fbBox"><p class="muted">Loading fixtures…</p></div>\n', gbox)
md = '''<!--F2MD-->
  <div class="mdCard" id="mdCard" hidden></div>
<!--F2MD-END-->
'''
ins_after('<button type="button" class="envAlert" id="envAlert" hidden></button>\n', md)
p.write_text(s)
print('ok')
