"""Builds docs/index.html: the first app's interface, running on Firebase, with sign-in and 'Near you'.

Source: the first app's page (passed as argv[1]). The app's own script is kept as text and started
after sign-in, with a small layer (window.claude.use) that maps its storage calls onto Firebase.
"""
import re, sys, pathlib

src = pathlib.Path(sys.argv[1]).read_text()
out = pathlib.Path(__file__).resolve().parent.parent / "docs" / "index.html"

def rep(s, a, b, count=1):
    n = s.count(a)
    assert n == count, f"expected {count}x, found {n}: {a[:80]}"
    return s.replace(a, b)

# ---- split page and app script ----
i = src.rindex("<script>\n{")
j = src.rindex("</script>")
page, code, tail = src[:i], src[i + len("<script>"):j], src[j + len("</script>"):]

# ---- app script patches ----
code = rep(code, "const blob=id=>'/_blob/'+encodeURIComponent(id);", "const blob=id=>window.olwBlob(id);")
code = rep(code, "const APP_URL='https://claude.ai/artifact/RpDYeKvumpCijaR5wZ2CWR';", "const APP_URL='https://stesylopare4-coder.github.io/Our-little-world/';")
code = rep(code, "const open=id=>{$(id).hidden=false},", "const open=id=>{$(id).hidden=false;try{history.pushState({sheet:id},'')}catch(e){}},")
code = rep(code, "  try{await db.doc('chat/'+x.id).set({from:x.from,text:x.text,at:x.at,...(x.reply?{reply:x.reply}:{}),...(x.voice?{voice:x.voice}:{}),...(x.img?{img:x.img}:{})})}",
           "  db.doc('chatmeta/last').set({from:x.from,text:x.text,at:x.at,id:x.id}).catch(()=>{});\n  try{await db.doc('chat/'+x.id).set({from:x.from,text:x.text,at:x.at,...(x.reply?{reply:x.reply}:{}),...(x.voice?{voice:x.voice}:{}),...(x.img?{img:x.img}:{})})}")
code = code.replace("Sign in to Claude to", "Sign in to")
code = rep(code, "    if(!me)open('meSheet');\n", "")
# the first app's export belongs there only; the new app gets Import instead
e0=code.index("/* ================= EXPORT FOR THE NEW APP ================= */");e1=code.index("/* ---------- start ---------- */",e0)
code=code[:e0]+code[e1:]
# tell the other person (their phone shows these even when the app is closed)
N="window.olwNotify&&window.olwNotify"
code = rep(code, "await db.doc('photos/'+newId('p')).set(", N+"('photo','added a new photo 📸','#photos');await db.doc('photos/'+newId('p')).set(")
code = rep(code, "try{await db.doc('notes/'+newId('n')).set({text,from:who.note", "try{"+N+"('note','left you a love note 💌','#notes');await db.doc('notes/'+newId('n')).set({text,from:who.note")
code = rep(code, "try{await db.doc('pings/'+me).set", "try{"+N+"('heart','is thinking of you 💜','#home');await db.doc('pings/'+me).set")
code = rep(code, "try{await db.doc(`daily/${d}-${me}`).set", "try{"+N+"('daily','answered today’s question 💭','#home');await db.doc(`daily/${d}-${me}`).set")
code = rep(code, "try{await db.doc('moods/'+me).set({e:em,label:l", "try{"+N+"('mood',`is feeling ${l.toLowerCase()} ${em}`,'#home');await db.doc('moods/'+me).set({e:em,label:l")
code = rep(code, "try{await db.doc('envelopes/'+newId('e')).set(", "try{"+N+"('envelope','sealed a secret envelope for you ✉️','#notes');await db.doc('envelopes/'+newId('e')).set(")
code = rep(code, "  db.doc('chatmeta/last').set({from:x.from,text:x.text,at:x.at,id:x.id}).catch(()=>{});", "  db.doc('chatmeta/last').set({from:x.from,text:x.text,at:x.at,id:x.id}).catch(()=>{});"+N+"('chat',x.text,'#chat');")
for nm,fn in (('ttt','saveGame'),('dr','saveDr'),('cc','saveCc'),('ch','saveCh')):
    a="if(room)try{room.emit('%s',rest)}catch(e){}return db.doc("%nm
    code = rep(code, a, "if(room)try{room.emit('%s',rest)}catch(e){}window.olwGame&&window.olwGame('%s',rest);return db.doc("%(nm,nm))
# expose a refresh hook so photos re-draw once they've loaded, and let the back button close pop-ups
k = code.rstrip().rindex("}")
code = code[:k] + """
window.olwRefresh=()=>{for(const f of [renderTimeline,renderOTD,renderBucket,renderFirsts,applyTheme])try{f()}catch(e){}try{if(!$('themeSheet').hidden)renderThemeSheet()}catch(e){}};
addEventListener('popstate',()=>{document.querySelectorAll('.sheet:not([hidden])').forEach(s=>{s.hidden=true})});
""" + code[k:]

# ---- page patches ----
page = rep(page, '>Map</a>', '>Near</a>')
page = rep(page, '<section class="view" id="v-map" hidden>\n  <div class="head"><h2>Our love map</h2><button class="btn" id="addPlace">+ Add a place</button></div>',
           '<section class="view" id="v-map" hidden>\n  <!--NEAR-->\n  <div hidden aria-hidden="true">\n  <div class="head"><h2>Our love map</h2><button class="btn" id="addPlace">+ Add a place</button></div>')
page = rep(page, '  <div class="card" style="margin-top:14px"><h3>Our journey</h3><div class="plist" id="plist"></div></div>\n</section>',
           '  <div class="card" style="margin-top:14px"><h3>Our journey</h3><div class="plist" id="plist"></div></div>\n  </div>\n</section>')
x0=page.index('  <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">\n    <h3 style="font-size:20px;margin:0 0 4px">Moving to our Android app?</h3>')
x1=page.index('</div>',page.index('id="expStatus"'))+len('</div>')
page=page[:x0]+pathlib.Path(__file__).with_name("import.html").read_text()+page[x1:]
page = rep(page, '<div class="row"><button class="ghost" id="thReset">Back to lavender</button><button class="btn" data-close="themeSheet">Done</button></div>',
           '<div class="row"><button class="ghost" id="thReset">Back to lavender</button><button class="btn" data-close="themeSheet">Done</button></div>\n  <p class="hint" id="signedAs" style="margin:14px 0 4px"></p><button class="ghost" id="olwSignOut" style="width:100%">Sign out</button>')
page = rep(page, '<meta name="viewport" content="width=device-width,initial-scale=1">',
           '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<meta name="theme-color" content="#5b3c99">')
page = re.sub(r'<meta name="claude:search"[^>]*>\n', '', page)

near = pathlib.Path(__file__).with_name("near.html").read_text()
page = rep(page, "  <!--NEAR-->", near)

shell = pathlib.Path(__file__).with_name("shell.html").read_text()
shell = pathlib.Path(__file__).with_name("festive.html").read_text() + shell
html = page + shell.replace("/*APP_CODE*/", code.replace("</script", "<\\/script")) + tail
out.write_text(html)
print("wrote", out, len(html), "bytes")
