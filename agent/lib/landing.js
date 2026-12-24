/* Imperative Logik der Landingpage (Chat, Demo, Wochenplan, FAQ-Suche, Rechner, Branchenwahl).
   Läuft nur im Browser; wird von components/LandingEffects.jsx gestartet. */

export const NICHES = [
  { k: 'werkstatt', e: '🚗', l: 'Werkstatt' },
  { k: 'zahnarzt', e: '🦷', l: 'Zahnarzt' },
  { k: 'beauty', e: '✂️', l: 'Beauty' },
  { k: 'restaurant', e: '🍽️', l: 'Restaurant' },
];

export function nicheFromUrl() {
  if (typeof window === 'undefined') return 'werkstatt';
  const k = new URLSearchParams(window.location.search).get('branche');
  return NICHES.some((n) => n.k === k) ? k : 'werkstatt';
}

let api = null;
/** Branche wechseln (Farben, Texte, Chat, Wochenplan). */
export function applyNiche(k) { if (api) api.apply(k); }

const TH={
werkstatt:{e:'🚗',c:['#0F2A22','#17392E','#CDF56A'],pill:'FÜR KFZ-WERKSTÄTTEN',h:['Mehr Werkstatt-Termine.','Auch nach Feierabend.'],sub:'Der KI-Assistent für Ihre Website, der Kundenanfragen beantwortet und Termine direkt in Ihren Kalender einträgt.',tk:['Termine buchen','TÜV & AU','Preisauskünfte','Reifenwechsel','SMS-Erinnerungen','Rückfragen klären','DSGVO-konform'],bn:'Autohaus Schmidt',nm:'Max',top:['Ölwechsel Preis','TÜV / AU','Reifenwechsel'],pr:/preis|kost|öl|wie viel/,pa:'Ein Ölwechsel inkl. Filter startet bei 79 € und dauert ca. 30 Minuten. Soll ich einen Termin buchen?',q:'Gerne! Welche Fahrzeugmarke fahren Sie?',op:['VW','Ford','Hyundai','Andere'],sl:['Mo 08:30','Di 10:00','Mi 14:30'],ok:'Termin bestätigt',sv:['TÜV · AU','Öl-Check','Reifen','Service','Klima'],rh:[8,10,12,14,16],mp:'Wenn der Meister unter dem Auto liegt, antwortet Ihr Assistent – freundlich, sofort, rund um die Uhr.',hm:[23,47],hs:[['Haben Sie morgen früh noch einen TÜV-Termin?','Ja! Morgen um 08:30 ist noch frei. Soll ich ihn für Sie buchen?','Morgen · 08:30 · TÜV / AU'],['Was kostet ein Reifenwechsel bei Ihnen?','Ein Reifenwechsel inkl. Wuchten startet bei 49 €. Morgen um 10:00 ist noch ein Termin frei. Passt das?','Morgen · 10:00 · Reifenwechsel']]},
zahnarzt:{e:'🦷',c:['#0B2545','#13315C','#8FE3F5'],pill:'FÜR ZAHNARZTPRAXEN',h:['Volle Praxis.','Ohne Telefonstress.'],sub:'Der KI-Assistent für Ihre Praxis-Website, der Patientenfragen beantwortet und Termine direkt in Ihren Kalender einträgt.',tk:['Termine buchen','Kontrolle & Prophylaxe','Preisauskünfte','Zahnreinigung','Recall-Erinnerungen','Notfall-Anfragen','DSGVO-konform'],bn:'Zahnarztpraxis Dr. Weber',nm:'Lena',top:['Preis Zahnreinigung','Kontrolltermin','Notfall'],pr:/preis|kost|reinigung/,pa:'Eine professionelle Zahnreinigung kostet ab 89 € und dauert ca. 45 Minuten. Soll ich einen Termin buchen?',q:'Gerne! Wie sind Sie versichert?',op:['Gesetzlich','Privat','Selbstzahler'],sl:['Mo 09:00','Di 11:30','Do 15:00'],ok:'Termin bestätigt',sv:['Check-up','Prophyl.','Notfall','Politur','Beratung'],rh:[8,10,12,14,16],mp:'Wenn Sie gerade am Behandlungsstuhl stehen, antwortet Ihr Assistent – freundlich, sofort, rund um die Uhr.',hm:[6,58],hs:[['Ich habe starke Zahnschmerzen. Gibt es heute noch einen Termin?','Das tut mir leid! Heute um 17:30 ist ein Notfalltermin frei. Soll ich ihn buchen?','Heute · 17:30 · Notfall'],['Kann ich nächste Woche zur Zahnreinigung kommen?','Gerne! Am Dienstag um 11:30 ist ein Termin frei. Soll ich ihn buchen?','Di · 11:30 · Zahnreinigung']]},
beauty:{e:'✂️',c:['#3B1235','#512048','#F7C6E0'],pill:'FÜR FRISEURE & BEAUTY',h:['Volle Stühle.','Ohne Rückruf-Chaos.'],sub:'Der KI-Assistent für Ihre Salon-Website, der Fragen beantwortet und Termine bucht – auch wenn Sie gerade Kundschaft haben.',tk:['Online-Termine','Haarschnitt','Preisauskünfte','Färben & Strähnen','Brautstyling','SMS-Erinnerungen','DSGVO-konform'],bn:'Salon Mia',nm:'Mia',top:['Preis Haarschnitt','Färben & Strähnen','Brautstyling'],pr:/preis|kost|haarschnitt/,pa:'Ein Haarschnitt inkl. Waschen und Föhnen kostet ab 49 € und dauert ca. 45 Minuten. Soll ich einen Termin buchen?',q:'Gerne! Bei wem möchten Sie buchen?',op:['Egal','Anna','Mia','Jonas'],sl:['Di 10:00','Mi 13:30','Fr 16:00'],ok:'Termin bestätigt',sv:['Schnitt','Färben','Tönung','Braut','Nägel'],rh:[9,11,13,15,17],mp:'Wenn Sie gerade Farbe auftragen, antwortet Ihr Assistent – freundlich, sofort, rund um die Uhr.',hm:[22,31],hs:[['Habt ihr am Samstag noch einen Termin zum Färben?','Ja! Samstag um 11:00 ist noch frei. Soll ich ihn für Sie buchen?','Sa · 11:00 · Färben'],['Ich brauche einen Haarschnitt vor der Hochzeit.','Wie schön! Freitag um 16:00 ist noch ein Termin frei. Soll ich buchen?','Fr · 16:00 · Haarschnitt']]},
restaurant:{e:'🍽️',c:['#3A1D0F','#512A16','#FFD27A'],pill:'FÜR RESTAURANTS & CAFÉS',h:['Volle Tische.','Auch mitten im Service.'],sub:'Der KI-Assistent für Ihre Website, der Gästefragen beantwortet und Reservierungen direkt in Ihren Kalender einträgt.',tk:['Tischreservierung','Menü & Preise','Gruppen & Events','Allergene','Öffnungszeiten','Rückfragen klären','DSGVO-konform'],bn:'Restaurant Rheinblick',nm:'Paul',top:['Menü & Preise','Öffnungszeiten','Gruppenreservierung'],pr:/preis|kost|menü|öffnung/,pa:'Unser Drei-Gänge-Menü startet bei 38 € pro Person, vegetarisch inklusive. Soll ich einen Tisch reservieren?',q:'Gerne! Für wie viele Personen?',op:['2','4','6','8+'],sl:['Fr 18:30','Fr 20:00','Sa 19:00'],ok:'Reservierung bestätigt',sv:['Tisch · 2','Tisch · 4','Tisch · 6','Event','Tisch · 4'],rh:[12,14,18,19,20],mp:'Wenn die Küche auf Hochtouren läuft, antwortet Ihr Assistent – freundlich, sofort, rund um die Uhr.',hm:[23,12],hs:[['Haben Sie am Freitag einen Tisch für 4 Personen?','Ja! Freitag um 19:30 ist ein Tisch frei. Soll ich reservieren?','Fr · 19:30 · 4 Personen'],['Gibt es bei Ihnen vegetarische Gerichte?','Ja, mehrere! Samstag um 19:00 ist noch ein Tisch frei. Soll ich reservieren?','Sa · 19:00 · 2 Personen']]}};

const FAQ=[
['Wie installiere ich das Widget?','Wir senden Ihnen eine Zeile Code für WordPress, Wix oder Jimdo – oder installieren es kostenlos für Sie. Meist dauert das rund 15 Minuten.','skript einbinden website homepage cms einrichten'],
['Wie schnell bin ich live?','In der Regel in drei Tagen: Kennenlernen, Training und Test, dann Go-live. Die technische Einbindung selbst dauert nur wenige Minuten.','dauer zeit start einrichtung onboarding'],
['Was passiert mit den Kundendaten?','Alle Daten liegen auf Servern in Frankfurt gemäß DSGVO. Es erfolgt keine Weitergabe an Dritte.','datenschutz dsgvo hetzner server sicherheit speicherung'],
['Bekomme ich einen AV-Vertrag?','Ja, der Auftragsverarbeitungsvertrag (AVV) ist in jedem Tarif inklusive.','avv auftragsverarbeitung vertrag datenschutz rechtlich'],
['Kann ich jederzeit kündigen?','Ja, monatlich und ohne Strafgebühr. Es gibt keine Mindestvertragslaufzeit.','kündigung vertrag laufzeit abo bindung'],
['Was kostet der Einstieg?','Ab €89 pro Monat (Starter). Pro kostet €149, Business €299. Die ersten 14 Tage testen Sie kostenlos.','preis preise kosten tarif starter pro business gebühr'],
['Gibt es versteckte Kosten?','Nein. Keine Einrichtungsgebühr, keine Mindestlaufzeit, keine versteckten Kosten.','einrichtungsgebühr zusatzkosten abrechnung'],
['Gibt es eine Testphase?','Ja, 14 Tage kostenlos und unverbindlich.','test testen probe gratis kostenlos demo'],
['Funktioniert das mit meinem Kalender?','Google Calendar ist im Starter enthalten. Outlook- und CRM-Anbindungen sind auf Anfrage möglich. Angeboten werden nur freie Slots – Doppelbuchungen sind ausgeschlossen.','google outlook crm termine sync doppelbuchung'],
['Was, wenn der Assistent einen Fehler macht?','Er arbeitet strikt nach Ihren Regeln und bucht nur freie Slots aus Ihrem Kalender. Bei unklaren Anfragen notiert er die Kontaktdaten und schickt Ihnen eine Zusammenfassung.','bot fehler falsch regeln kontrolle übergabe'],
['Wie bringe ich dem Assistenten mein Wissen bei?','Sie laden Dateien oder Links hoch oder tippen Ihre Regeln einfach ein: Leistungen, Preise, Öffnungszeiten. Wir helfen beim Einrichten.','training wissen preise öffnungszeiten faq dokumente'],
['Für welche Branchen eignet sich das?','Für alle terminbasierten Betriebe: Werkstätten, Zahnarztpraxen, Friseure und Beauty-Salons, Restaurants und mehr.','branche werkstatt zahnarzt friseur restaurant praxis salon'],
['Erinnert der Assistent meine Kunden?','Ja. Bestätigungen gehen per E-Mail raus, SMS-Erinnerungen sind im Pro-Tarif enthalten. Das senkt Terminausfälle.','sms erinnerung email no-show ausfall bestätigung'],
['In welchen Sprachen antwortet er?','Standardmäßig auf Deutsch. Auf Wunsch antwortet er auch in weiteren Sprachen, zum Beispiel Englisch.','sprache englisch mehrsprachig'],
['Wer betreut mich?','Wir sitzen in Karlsruhe und richten alles persönlich mit Ihnen ein. Starter nutzt E-Mail-Support, Business hat einen persönlichen Ansprechpartner.','support hilfe kontakt karlsruhe ansprechpartner'],
['Ersetzt der Assistent mein Team?','Nein, er entlastet es. Routinefragen und Terminbuchungen übernimmt die KI, Ihr Team kümmert sich um Kunden vor Ort.','mitarbeiter personal empfang telefon ersatz']];

export function initLanding(initialKey = 'werkstatt') {
const $=q=>document.querySelector(q),$$=q=>document.querySelectorAll(q),wait=ms=>new Promise(r=>setTimeout(r,ms));
const offs=[],timers=[];
const on=(t,e,f,o)=>{t.addEventListener(e,f,o);offs.push(()=>t.removeEventListener(e,f,o))};
document.documentElement.classList.add('js');

/* ===== Chat-Zustandsmodell =====
 CH.mode:  idle    – echter Chat, nur Begrüßung, keine Demo aktiv
           demo    – Simulation (scroll-gesteuert) liegt über dem Chat, das echte Gespräch bleibt unberührt
           adopted – Besucher hat die Demo übernommen: sichtbarer Verlauf wurde ins echte Gespräch übernommen
           live    – Besucher hat selbst geschrieben: Gespräch gehört ihm, Demo schreibt nie wieder hinein */
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Telefon, Tablet, Touch: statische Demo ohne Scroll-Pinning (muss zum CSS-Block „compact“ passen) */
const COMPACT=matchMedia('(max-width:1024px), (hover:none) and (pointer:coarse)');
const CH={views:[],n:0,mode:'idle',done:false,s:{n:0},T:null,tl:[]};
var PT=0,PS=0,draf=0,dmode=null;
const owned=()=>CH.mode=='adopted'||CH.mode=='live';
const vEach=f=>CH.views.forEach(f);
const scrl=v=>v.M.scrollTo({top:v.M.scrollHeight,behavior:RM?'auto':'smooth'});
function setMode(m){CH.mode=m;if(ready){demo();render(PS)}}
function add(c,x,html){CH.n++;vEach(v=>{const d=document.createElement('div');d.className='m '+c;if(html)d.innerHTML=html;else d.textContent=x;v.M.insertBefore(d,v.tp||null);scrl(v)})}
function typ(on){vEach(v=>{if(on&&!v.tp){const d=document.createElement('div');d.className='m b t';d.innerHTML='<i></i><i></i><i></i>';v.M.appendChild(d);v.tp=d;scrl(v)}else if(!on&&v.tp){v.tp.remove();v.tp=null}})}
function opts(a){vEach(v=>{v.Q.innerHTML='';a.forEach(x=>{const b=document.createElement('button');b.type='button';b.textContent=x;b.onclick=()=>say(x);v.Q.appendChild(b)})})}
function rep(t){const T=CH.T,s=CH.s,l=t.toLowerCase();
 if(/neuer/.test(l)){s.n=0;return['Gerne! Wobei kann ich helfen?',T.top]}
 if(s.n==0&&(l==T.top[0].toLowerCase()||T.pr.test(l)))return[T.pa,['Ja, Termin buchen']];
 if(s.n==0&&(T.top.some(x=>x.toLowerCase()==l)||/termin|buchen|reserv|tisch|\bja\b/.test(l))){s.n=1;return[T.q,T.op]}
 if(s.n==1){s.n=2;s.c=t;return['Danke! Diese Zeiten sind frei:',T.sl]}
 if(s.n==2){s.n=3;s.t=t;return[t+' ist vorgemerkt. Wie lauten Ihr Name und Ihre E-Mail für die Bestätigung?',[]]}
 if(s.n==3){s.n=4;return['Vielen Dank! Die Bestätigung ist per E-Mail unterwegs ✓',['Neuer Termin']]}
 return['Ich helfe bei Terminen, Preisen und Leistungen. Was darf es sein?',T.top]}
const bkHTML=t=>'<div class="bk"><div class="bi"><svg class="si" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg></div><div><b>'+CH.T.ok+'</b><small>'+t+' · '+CH.T.bn+'</small></div></div>';
async function respond(t){typ(true);await wait(900);typ(false);const before=CH.s.n,r=rep(t);
 if(before==3&&CH.s.n==4){CH.done=true;add('b',null,bkHTML(CH.s.t));await wait(450)}
 add('b',r[0]);opts(r[1])}
async function say(t){if(CH.mode=='demo')adopt(PS);setMode('live');add('u',t);opts([]);await respond(t)}
function resetChat(greet){const T=CH.T;CH.s={n:0};CH.n=0;CH.done=false;CH.mode='idle';
 vEach(v=>{v.M.innerHTML='';v.tp=null;v.Q.innerHTML='';v.I.value='';v.I.placeholder='Nachricht schreiben…'});
 if(greet){add('b','Hallo! Ich bin '+T.nm+', KI-Assistent von '+T.bn+'. Wie kann ich helfen?');opts(T.top)}}
/* Skript der Simulation: eine Zeitleiste (0–1). Szenen: 0–⅓ Besucher & Begrüßung · ⅓–⅔ Antwort & Fragen · ⅔–1 Buchung */
function buildTL(T){const NAME='Anna Becker, anna.becker@beispiel.de',Ja='Ja, Termin buchen',c=T.op[0],sl=T.sl[0];
 return[
 {k:'b',t:.10,x:'Hallo! Ich bin '+T.nm+', KI-Assistent von '+T.bn+'. Wie kann ich helfen?',st:{n:0,opts:T.top}},
 {k:'c',t:.17,x:T.top,tap:.25,un:.28},
 {k:'u',t:.28,x:T.top[0]},
 {k:'b',t:.33,x:T.pa,st:{n:0,opts:[Ja]}},
 {k:'c',t:.37,x:[Ja],tap:.42,un:.45},
 {k:'u',t:.45,x:Ja},
 {k:'b',t:.49,x:T.q,st:{n:1,opts:T.op}},
 {k:'c',t:.52,x:T.op,tap:.56,un:.59},
 {k:'u',t:.59,x:c},
 {k:'b',t:.63,x:'Danke! Diese Zeiten sind frei:',st:{n:2,c,opts:T.sl}},
 {k:'c',t:.68,x:T.sl,tap:.72,un:.75},
 {k:'u',t:.75,x:sl},
 {k:'b',t:.79,x:sl+' ist vorgemerkt. Wie lauten Ihr Name und Ihre E-Mail für die Bestätigung?',st:{n:3,c,t:sl,opts:[]}},
 {k:'u',t:.86,x:NAME,type:[.80,.86]},
 {k:'k',t:.90,t2:.93,x:'Vielen Dank! Die Bestätigung ist per E-Mail unterwegs ✓',st:{n:4,c,t:sl,opts:['Neuer Termin']}}]}
/* Übernahme: sichtbarer Demo-Verlauf wird zum echten Gespräch – nichts verschwindet */
function adopt(p){vEach(v=>{v.M.innerHTML='';v.tp=null;v.Q.innerHTML='';v.I.value=''});CH.n=0;
 let st={n:0,opts:CH.T.top},pend=null;
 CH.tl.forEach(o=>{if(o.k=='c'||p<o.t)return;
  if(o.k=='k'){add('b',null,bkHTML(st.t));add('b',o.x);st=o.st;pend=null}
  else{add(o.k=='u'?'u':'b',o.x);if(o.st)st=o.st;pend=o.k=='u'?o.x:null}});
 CH.s={n:st.n,c:st.c,t:st.t};CH.done=st.n==4;
 if(pend){opts([]);respond(pend)}else opts(st.opts)}
function mkLayer(v,T){const L=document.createElement('div');L.className='dmo';
 L.innerHTML='<div class="dml"></div><div class="ci dmi"><div class="fi" role="button" tabindex="0" aria-label="Nachricht schreiben"></div><span class="fs">➤</span></div>';v.el.appendChild(L);
 const M=L.querySelector('.dml'),fi=L.querySelector('.fi'),E=[];
 const take=()=>{if(CH.mode=='demo'){adopt(PS);setMode('adopted')}v.I.focus()};fi.onclick=take;fi.onkeydown=e=>{if(e.key=='Enter')take()};
 const mkc=(k,o)=>{const d=document.createElement('div');
  if(k=='c'){d.className='chq';o.x.forEach(x=>{const b=document.createElement('span');b.textContent=x;b.onclick=()=>say(x);d.append(b)})}
  else if(k=='k'){d.className='m b';d.innerHTML=bkHTML(o.st.t)}
  else{d.className='m '+(k=='u'?'u':'b');d.textContent=o.x}
  d.style.display='none';M.appendChild(d);return d};
 CH.tl.forEach(o=>{E.push({o,k:o.k,t:o.t,el:mkc(o.k,o)});if(o.k=='k')E.push({o,k:'f',t:o.t2,el:mkc('b',o)})});
 const tp=document.createElement('div');tp.className='m b t';tp.innerHTML='<i></i><i></i><i></i>';tp.style.display='none';M.appendChild(tp);let last='';
 v.dm={update(p){let ty=null,key='';
  E.forEach(e=>{const on=p>=e.t&&(e.k!='c'||p<e.o.un);e.el.style.display=on?'':'none';key+=on?1:0;
   if(e.k=='c'&&e.el.children[0])e.el.children[0].classList.toggle('tap',p>=e.o.tap);
   if((e.k=='b'||e.k=='k'||e.k=='f')&&p>=e.t-.04&&p<e.t)ty=e});
  const ty0=E.find(e=>e.o.type);let n=0;if(ty0){const a=ty0.o.type[0],b=ty0.o.type[1];n=p<a?0:p>=b?0:Math.ceil(ty0.o.x.length*(p-a)/(b-a))}
  fi.textContent=ty0?ty0.o.x.slice(0,n):'';key+='i'+n;
  if(ty){M.insertBefore(tp,ty.el);tp.style.display='';key+='t'+ty.t}else tp.style.display='none';
  if(key!=last){last=key;M.scrollTo({top:M.scrollHeight,behavior:RM?'auto':'smooth'})}}}}
function initChats(T){CH.T=T;CH.views=[];CH.tl=buildTL(T);
 [$('#chat2'),$('#chat3')].forEach(el=>{const v={el,tp:null};
  el.innerHTML='<div class="ch"><div class="av">'+T.e+'</div><div>'+T.nm+' · KI-Assistent<small>● Online</small></div></div><div class="msgs" role="log" aria-live="polite"></div><div class="qr"></div><form class="ci"><input aria-label="Nachricht" placeholder="Nachricht schreiben…"><button aria-label="Senden">➤</button></form>';
  v.M=el.querySelector('.msgs');v.Q=el.querySelector('.qr');v.I=el.querySelector('input');
  el.querySelector('form').onsubmit=e=>{e.preventDefault();const x=v.I.value.trim();if(x){v.I.value='';say(x)}};
  v.I.addEventListener('input',()=>{if(CH.mode!='live'){if(CH.mode=='demo')adopt(PS);setMode('live')}});
  mkLayer(v,T);CH.views.push(v)});
 resetChat(true)}
var ready=false;
var HV=true,stok=0,pmove=false;
/* Hero „Wochenplan“: Der Cursor des Assistenten trägt über Nacht Termine in den Kalender ein. */
const PDAYS=['Mo','Di','Mi','Do','Fr'],PCLK=['23:47','02:15','05:48','06:12','07:40'],PPOS=[[0,1],[1,0],[2,3],[3,1],[4,2]];
function fit(){const st=$('.stage'),w=st.clientWidth;$('#sc').style.setProperty('--k',Math.min(1,w/580));st.style.height=Math.max(420,Math.round(640*Math.min(1,w/540)))+'px'}
function scene(T){const my=++stok,el=$('#sc'),st=$('.stage');
 let g='<span></span>'+PDAYS.map((d,i)=>'<em class="pl-dh"><b>'+d+'</b><small>'+(13+i)+'.</small></em>').join('');
 for(let r=0;r<5;r++){g+='<i class="pl-rl">'+String(T.rh[r]).padStart(2,'0')+':00</i>';for(let c=0;c<5;c++)g+='<b class="pl-cell"></b>'}
 const MOON='<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/></svg>',SUN='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
 el.innerHTML='<div class="pl-rig"><div class="pl-ghost g2"></div><div class="pl-ghost g1"></div><div class="pl-card" id="pl"><div class="pl-top"><span class="pl-st" id="pl-st"></span><span class="pl-cnt"><b id="pl-n">0</b> neue Termine</span></div><div class="pl-ttl"><strong>'+T.bn+'</strong><small>Wochenplan, KW 42</small></div><div class="pl-grid" id="pl-g">'+g+'</div><div class="pl-ft" id="pl-ft"><span>✓</span><b>5 Termine über Nacht</b><small>0 verpasste Anfragen</small></div><div class="pl-cur" id="pl-cur"><svg viewBox="0 0 24 24"><path d="M5 3l14 8-6 2-2 6z"/></svg><i>'+T.nm+'</i></div></div></div>';
 const card=$('#pl'),gr=$('#pl-g'),cur=$('#pl-cur'),ft=$('#pl-ft'),nn=$('#pl-n'),stt=$('#pl-st'),cells=[...el.querySelectorAll('.pl-cell')];
 const slots=PPOS.map(([c,r],i)=>{const d=document.createElement('div');d.className='pl-slot';d.innerHTML='<b></b><span></span>';d.querySelector('b').textContent=T.sv[i];d.querySelector('span').textContent=String(T.rh[r]).padStart(2,'0')+':'+(c%2?'30':'00');cells[r*5+c].appendChild(d);return d});
 fit();
 if(!pmove){pmove=true;const set=(x,y)=>{const e=$('#sc');e.style.setProperty('--mx',x);e.style.setProperty('--my',y)};
  on(st,'pointermove',e=>{const r=st.getBoundingClientRect();set(((e.clientX-r.left)/r.width-.5)*2,((e.clientY-r.top)/r.height-.5)*2)});on(st,'pointerleave',()=>set(0,0));on(window,'resize',fit)}
 const status=(open,t)=>{stt.classList.toggle('open',open);stt.innerHTML=(open?SUN:MOON)+'<b>'+(open?'Geöffnet':'Geschlossen')+'</b><span>'+t+'</span>'};
 let n=0;const count=k=>{n=k;nn.textContent=k;const p=nn.parentNode;p.classList.remove('bump');void p.offsetWidth;if(k)p.classList.add('bump')};
 const frame=()=>new Promise(r=>requestAnimationFrame(r));
 async function hold(ms){let e=0,last=performance.now();while(e<ms){if(stok!=my)throw 0;const now=performance.now();if(HV&&!document.hidden)e+=Math.min(64,now-last);last=now;await frame()}}
 const home=()=>{cur.classList.add('nt');cur.classList.remove('show');cur.style.transform='translate('+(card.offsetWidth+10)+'px,'+(card.offsetHeight*.7)+'px)';void cur.offsetWidth;cur.classList.remove('nt')};
 const reset=()=>{card.classList.remove('fade');slots.forEach(x=>x.classList.remove('on'));cells.forEach(x=>x.classList.remove('hl'));ft.classList.remove('on');count(0);status(false,PCLK[0]);home()};
 async function place(i){const [c,r]=PPOS[i],cell=cells[r*5+c];status(false,PCLK[i]);
  const x=cell.offsetLeft+gr.offsetLeft+cell.offsetWidth*.5,y=cell.offsetTop+gr.offsetTop+cell.offsetHeight*.5;
  cur.classList.add('show');cur.style.transform='translate('+x+'px,'+y+'px)';await hold(1050);
  cell.classList.add('hl');cur.classList.add('ck');await hold(300);cur.classList.remove('ck');cell.classList.remove('hl');slots[i].classList.add('on');count(n+1);await hold(750)}
 reset();
 if(RM){slots.forEach(x=>x.classList.add('on'));count(5);status(true,'08:00');ft.classList.add('on');return}
 (async()=>{try{while(stok==my){reset();await hold(1200);
   for(let i=0;i<5;i++)await place(i);
   cur.classList.remove('show');cur.style.transform='translate('+(card.offsetWidth+10)+'px,'+(card.offsetHeight*.75)+'px)';await hold(700);
   status(true,'08:00');ft.classList.add('on');await hold(5200);card.classList.add('fade');await hold(1300)}}catch(x){}})()}
function apply(k){const T=TH[k],r=document.documentElement.style;
 r.setProperty('--g',T.c[0]);r.setProperty('--g2',T.c[1]);r.setProperty('--lime',T.c[2]);
 $('#pill').innerHTML=T.pill+' <b>AUTOTERMIN AI</b>';$('#h1').innerHTML=T.h[0]+' <span class="ib">'+T.e+'</span><br>'+T.h[1];$('#sub').textContent=T.sub;
 const TI=['<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>','<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 4h6v3H9zM9 14l2 2 4-4"/>','<path d="M20 12l-8 8-9-9V4h7z"/><circle cx="8" cy="8" r="1.2"/>','<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>','<path d="M6 16v-5a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>','<path d="M21 12a8 8 0 01-11.7 7L4 20l1.1-4.4A8 8 0 1121 12z"/>','<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'],tk=T.tk.map((x,i)=>'<span class="ti"><svg class="si" viewBox="0 0 24 24">'+TI[i%7]+'</svg><b>'+x+'</b></span>').join('');$('#tk').innerHTML=tk+tk;
 $('#bn').textContent=T.bn;$('#url').textContent=T.bn.toLowerCase().replace(/[^a-zäöü]+/g,'-').replace(/-$/,'')+'.de';
 $('#slots').innerHTML=['23:47','06:12','21:05'].map((t,i)=>'<div class="slot"><small>'+t+'</small>'+T.sl[i]+' gebucht<span>✓</span></div>').join('');
 document.title='AutoTermin AI – KI-Assistent für '+T.bn;scene(T);initChats(T);$('#tz').textContent='Hi! Ich bin '+T.nm+' – kann ich helfen?';
 if(!RM)['#pill','#h1','#sub'].forEach((q,i)=>$(q).animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:520,delay:i*70,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'}));const hh=T.sl[0].split(' ')[1],rs=T.ok.startsWith('Reserv')?'Ihre Reservierung':'Ihr Termin';$('#vp').textContent=T.mp;$('#rm1').textContent=rs+' am '+T.sl[0]+' Uhr bei '+T.bn+' ist bestätigt.';$('#rm2').textContent='Erinnerung: morgen um '+hh+' Uhr bei '+T.bn+'. Wir freuen uns auf Sie!';$('#rm3').textContent='Gleich ist es so weit: '+T.bn+' erwartet Sie um '+hh+' Uhr.';$('#s2t').textContent=T.nm+' antwortet sofort';$('#s2d').textContent=T.nm+' beantwortet die Frage in Sekunden, klärt die Details und führt Schritt für Schritt zur Buchung.';if(ready)sc()}
apply(TH[initialKey]?initialKey:'werkstatt');
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.05,rootMargin:'0px 0px -4% 0px'});$$('[data-r]').forEach(x=>io.observe(x));
const hvIo=new IntersectionObserver(es=>{HV=es[0].isIntersecting},{threshold:.15});hvIo.observe($('.stage'));

const rows=[['Erreichbarkeit','8 Std. pro Tag','24/7, auch an Feiertagen'],['Reaktionszeit','Rückruf nach Stunden','unter 1 Minute'],['Gleichzeitige Anfragen','eine','unbegrenzt'],['Urlaub & Krankheit','Ausfall','kein Ausfall'],['Kosten pro Monat','ab ca. 3.000 € (Richtwert)','ab 89 €']];
$('#cmp').innerHTML=rows.map((r,i)=>'<div class="cr" data-r style="--d:'+i*.08+'s"><span>'+r[0]+'</span><span class="o">'+r[1]+'</span><b>'+r[2]+'</b></div>').join('');
$$('.wk').forEach(w=>w.innerHTML=Array.from({length:14},(_,i)=>'<i class="'+(i%4==1?'b':i%3==0?'a':'')+'" style="--t:'+(11+i%4*2)+'s;--dl:-'+(i*2.7).toFixed(1)+'s"></i>').join(''));
function split(el){if(el.dataset.sp)return;el.dataset.sp='1';let i=0;[...el.childNodes].forEach(c=>{if(c.nodeType==3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(t=>{if(!t.trim()){f.append(t);return}const o=document.createElement('span');o.className='wd';const n=document.createElement('span');n.style.setProperty('--i',i++);n.textContent=t;o.append(n);f.append(o)});c.replaceWith(f)}else if(c.nodeType==1&&c.tagName!='BR'){const o=document.createElement('span');o.className='wd';const n=document.createElement('span');n.style.setProperty('--i',i++);c.replaceWith(o);n.append(c);o.append(n)}})}
$$('.hd h2,.calc h2,.dl h2').forEach(split);
$$('#cmp [data-r]').forEach(x=>io.observe(x));
const lau=$('#lau'),lb=$('#lb'),tz=$('#tz');
const openChat=()=>{lau.classList.add('open','seen');lb.setAttribute('aria-expanded',true);tz.classList.remove('on')};
lb.onclick=()=>{const o=lau.classList.toggle('open');lau.classList.add('seen');lb.setAttribute('aria-expanded',o);tz.classList.remove('on')};
on(window,'keydown',e=>{if(e.key=='Escape'){lau.classList.remove('open');lb.setAttribute('aria-expanded',false)}});
timers.push(setTimeout(()=>{if(!lau.classList.contains('open')&&!lau.classList.contains('seen')&&!lau.classList.contains('hide'))tz.classList.add('on')},5500),setTimeout(()=>tz.classList.remove('on'),14000));
const dm=$('#demo'),cl=x=>Math.min(1,Math.max(0,x));
/* Zwei getrennte Ebenen: Szene (Scroll, geglättet) und Chat (Zustandsmodell oben). */
function demo(){const r=dm.getBoundingClientRect(),h=innerHeight;
 if(COMPACT.matches){const inD=r.top<h*.6&&r.bottom>h*.2;dmode=inD?'f':null;PT=0;
  if(CH.mode=='demo')CH.mode='idle';
  lau.classList.toggle('hide',inD);lau.classList.remove('indemo');$('.win').classList.remove('simple');
  $('#site').classList.add('on');$('#rst').hidden=true;
  if(!draf)draf=requestAnimationFrame(loop);return}
 PT=RM?1:cl(-r.top/(r.height-h));
 const inD=RM?(r.top<h*.5&&r.bottom>h*.5):(r.top<h*.55&&r.bottom>h*.45);
 if(inD&&!dmode)dmode=lau.classList.contains('open')?'s':'f';if(!inD)dmode=null;
 if(CH.mode=='adopted'&&!inD)resetChat(true);
 if(CH.mode=='demo'&&!inD)CH.mode='idle';
 if(CH.mode=='idle'&&inD&&CH.views.length)CH.mode='demo';
 lau.classList.toggle('hide',inD&&dmode=='f');lau.classList.toggle('indemo',dmode=='s');$('.win').classList.toggle('simple',dmode=='s');
 const wp=$('#wp'),W=wp.clientWidth,H=wp.clientHeight,cw=$('#cw'),cs0=getComputedStyle(cw),or=parseFloat(cs0.right)||18,ob=parseFloat(cs0.bottom)||18,cu=$('#cur');
 cw.style.setProperty('--fw',Math.min(340,W-2*or)+'px');cw.style.setProperty('--fh',Math.min(430,H-ob-18)+'px');
 cu.style.setProperty('--sx',W*.38+'px');cu.style.setProperty('--sy',H*.28+'px');cu.style.setProperty('--ex',(W-or-29-13)+'px');cu.style.setProperty('--ey',(H-ob-29-13)+'px');
 $('#site').classList.toggle('on',RM||r.top<h*.7);
 $('#rst').hidden=!(inD&&owned());
 if(!draf)draf=requestAnimationFrame(loop)}
/* geglätteter Fortschritt: PS gleitet zu PT */
function loop(){draf=0;const d=PT-PS;if(RM||Math.abs(d)<.0006){PS=PT;render(PS);return}PS+=d*.12;render(PS);draf=requestAnimationFrame(loop)}
function render(p){const cw=$('#cw'),cu=$('#cur'),lock=owned();
 cw.classList.toggle('on',RM||lock||p>.06);
 cu.classList.toggle('go',p>.012);cu.classList.toggle('show',!RM&&!lock&&p>.012&&p<.065);cu.classList.toggle('click',!RM&&!lock&&p>.048&&p<.07);
 $('#tzs').classList.toggle('on',!RM&&!lock&&p>.004&&p<.055);
 CH.views.forEach((v,j)=>{const on=CH.mode=='demo'&&(dmode=='s'?j==1:j==0);v.el.classList.toggle('dm',on);if(on&&v.dm)v.dm.update(p)});
 const i=p<1/3?0:p<2/3?1:2;$$('.stp li').forEach((l,j)=>l.classList.toggle('on',j==i));$('#pbf').style.width=p*100+'%'}
$('#rst').onclick=()=>{resetChat(true);demo();render(PS)};
const st=$('#stmt');st.innerHTML=st.textContent.split(' ').map(w=>'<span>'+w+'</span>').join(' ');const sp=st.querySelectorAll('span');
function sc(){demo();const h=innerHeight,r=st.getBoundingClientRect(),p=Math.min(1,Math.max(0,(h*.85-r.top)/(r.height+h*.35)));sp.forEach((s,i)=>s.classList.toggle('on',i<p*sp.length*1.1));
 $('#bar').style.width=scrollY/(document.body.scrollHeight-h)*100+'%'}
const onScroll=()=>requestAnimationFrame(sc);
on(window,'scroll',onScroll,{passive:true});on(window,'resize',onScroll);on(window,'orientationchange',onScroll);
on(COMPACT,'change',()=>{if(CH.mode=='demo')CH.mode='idle';PS=PT=0;render(PS);sc()});
sc();ready=true;
const eur=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:0});let cur=0,raf;
function calc(){const m=+$('#mi').value,v=+$('#vi').value;$('#mo').textContent=m;$('#vo').textContent=v+' €';const t=Math.round(m*4.3*.4*v),f=cur,t0=performance.now();cancelAnimationFrame(raf);
 const step=n=>{const p=Math.min(1,(n-t0)/700),e=1-Math.pow(1-p,3);cur=f+(t-f)*e;$('#res').textContent=eur.format(Math.round(cur));if(p<1)raf=requestAnimationFrame(step)};raf=requestAnimationFrame(step);
 $('#fx').textContent='Das entspricht dem '+(t/149).toFixed(1).replace('.',',')+'-Fachen der Pro-Gebühr.'}
$('#mi').oninput=$('#vi').oninput=calc;calc();
$$('[data-lead]').forEach(f=>f.onsubmit=e=>{e.preventDefault();const v=f.querySelector('input').value.trim(),h=f.nextElementSibling,ok=/^\S+@\S+\.\S+$/.test(v)||/^[+\d][\d\s\/-]{6,}$/.test(v);h.className='hint'+(ok?' ok':'');h.textContent=ok?'✓ Danke! Wir melden uns innerhalb von 24 Stunden mit Ihrem Einrichtungsplan.':'Bitte geben Sie eine gültige E-Mail oder Telefonnummer ein.'});

const fold=c=>c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),foldS=t=>Array.from(t).map(fold).join(''),esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;');
function hl(t,tk){if(!tk.length)return esc(t);const f=foldS(t),m=[];tk.forEach(k=>{let i=-1;while((i=f.indexOf(k,i+1))>-1)m.push([i,i+k.length])});m.sort((a,b)=>a[0]-b[0]);let o='',c=0;for(const[a,b]of m){if(b<=c)continue;const s0=Math.max(a,c);o+=esc(t.slice(c,s0))+'<mark>'+esc(t.slice(s0,b))+'</mark>';c=b}return o+esc(t.slice(c))}
function faq(q){const tk=foldS(q.trim()).split(/\s+/).filter(Boolean);
 let L=FAQ.map((x,i)=>{const fq=foldS(x[0]),fa=foldS(x[1]+' '+x[2]);let sc=0,ok=true;tk.forEach(k=>{const a=fq.includes(k),b=fa.includes(k);if(!a&&!b)ok=false;sc+=(a?3:0)+(b?1:0)});return{x,sc,ok,i}}).filter(o=>o.ok);
 if(tk.length)L.sort((a,b)=>b.sc-a.sc||a.i-b.i);
 $('#fq').innerHTML=L.length?L.map((o,j)=>'<details'+(tk.length||j==0?' open':'')+'><summary>'+hl(o.x[0],tk)+'</summary><p>'+hl(o.x[1],tk)+'</p></details>').join(''):'<div class="none">Keine Treffer für „'+esc(q.trim())+'“.<br>Fragen Sie einfach unseren Assistenten.<br><br><button class="btn d" id="askb">Assistent öffnen</button></div>';
 $('#qc').textContent=tk.length&&L.length?L.length+' Treffer für „'+q.trim()+'“':'';
 const ab=$('#askb');if(ab)ab.onclick=openChat}
$('#q').oninput=e=>faq(e.target.value);$$('.qs button').forEach(b=>b.onclick=()=>{$('#q').value=b.dataset.q;faq(b.dataset.q)});faq('');

api={apply};
return()=>{api=null;stok++;cancelAnimationFrame(draf);cancelAnimationFrame(raf);io.disconnect();hvIo.disconnect();offs.forEach(f=>f());timers.forEach(clearTimeout)};
}
