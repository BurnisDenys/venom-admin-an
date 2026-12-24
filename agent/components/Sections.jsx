/* Statische Sektionen (Server Components). Dynamische Inhalte (leere Container mit id)
   werden von lib/landing.js befüllt. */

const Svg = ({ children, className = 'si' }) => (
  <svg className={className} viewBox="0 0 24 24">{children}</svg>
);

export function Header() {
  return (
    <header>
      <nav className="nv" aria-label="Hauptnavigation">
        <a className="logo" href="#">AutoTermin<i>AI</i></a>
        <div className="lk">
          <a href="#vorteile">Vorteile</a>
          <a href="#sicherheit">Sicherheit</a>
          <a href="#rechner">Rechner</a>
          <a href="#preise">Preise</a>
          <a href="#faq">FAQ</a>
        </div>
        <a className="btn l sm" href="#demo">Live-Demo</a>
      </nav>
    </header>
  );
}

export function Hero() {
  return (
    <div className="hero" id="hero">
      <div className="orb"></div>
      <div className="w">
        <div data-r>
          <div className="pill" id="pill"></div>
          <h1 id="h1"></h1>
          <p className="sub" id="sub"></p>
          <div className="lead lead-cta">
            <span>Assistent live ausprobieren – ohne Anmeldung</span>
            <a className="btn d" href="#demo">Live-Demo</a>
          </div>
          <div className="hint">Keine Einrichtungsgebühr · Monatlich kündbar</div>
          <div className="trust"><span>DSGVO-konform</span><span>Server in Frankfurt</span><span>In 5 Min. live</span></div>
        </div>
        <div className="stage" data-r style={{ '--d': '.2s' }} role="img"
          aria-label="Animation: Der Assistent trägt über Nacht fünf Termine in den Wochenplan ein, während der Betrieb geschlossen ist">
          <div className="sc" id="sc"></div>
        </div>
      </div>
    </div>
  );
}

export function Ticker() {
  return (
    <div className="tick">
      <span className="tk-l">Das übernimmt Ihr Assistent</span>
      <div className="mqw"><div id="tk"></div></div>
    </div>
  );
}

export function Statement() {
  return (
    <section>
      <div className="w">
        <p className="stmt-t" id="stmt">Jede unbeantwortete Anfrage ist ein Termin, der zur Konkurrenz geht. Ihr Assistent antwortet in unter einer Minute – Tag und Nacht, in jeder Situation, ohne ein weiteres Gehalt.</p>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <section id="vorteile" style={{ paddingTop: 0 }}>
      <div className="w">
        <div className="hd hd2" data-r>
          <div>
            <span className="eb">Funktionen</span>
            <h2>Alles, was Ihre Telefon&shy;zentrale <em>nie</em> kann.</h2>
          </div>
          <p id="vp">Wenn der Meister unter dem Auto liegt, antwortet Ihr Assistent – freundlich, sofort, rund um die Uhr.</p>
        </div>
        <div className="bento">
          <div className="tile t1" data-r>
            <div className="wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
            <span className="eb" style={{ color: 'var(--lime)' }}>Auch nachts im Dienst</span>
            <h3 style={{ fontSize: '2.4rem' }}>Ihr Kalender füllt sich – während Sie schlafen.</h3>
            <p>Jede Anfrage wird beantwortet, qualifiziert und direkt im Kalender gebucht.</p>
            <div id="slots" style={{ display: 'contents' }}></div>
          </div>
          <div className="tile" data-r style={{ '--d': '.1s' }}>
            <div className="ico sh"><Svg><rect x="4" y="10" width="16" height="10" rx="3" /><path d="M8 10V7a4 4 0 018 0v3" /></Svg></div>
            <h3>DSGVO-konform</h3>
            <p>AV-Vertrag inklusive, keine Weitergabe an Dritte.</p>
            <div className="tg"><i></i>Server in Frankfurt</div>
          </div>
          <div className="tile t3" data-r style={{ '--d': '.2s' }}>
            <h3>5 Minuten bis live</h3>
            <p>WordPress, Wix, Jimdo – oder wir installieren es kostenlos für Sie.</p>
            <code>{'<script src="autotermin.ai/widget.js"></script>'}</code>
            <div className="ld"><i></i></div>
            <small className="lok">✓ Live auf Ihrer Website</small>
          </div>
          <div className="tile" data-r>
            <div className="ico"><Svg><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></Svg></div>
            <h3>Kalender-Sync</h3>
            <p>Google Calendar &amp; Outlook. Nur freie Slots, nie doppelt gebucht.</p>
            <div className="wk"></div>
          </div>
          <div className="tile t5" data-r style={{ '--d': '.1s' }}>
            <div className="rm-h">
              <div>
                <h3>Jeder Termin wird bestätigt – und nicht vergessen.</h3>
                <p>Der Assistent bestätigt sofort per E-Mail und erinnert Ihre Kunden automatisch per SMS. So erscheinen mehr Kunden, und Sie planen verlässlicher.</p>
              </div>
            </div>
            <div className="rm">
              <div className="rm-s">
                <div className="rm-n"><Svg><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 8l9 6 9-6" /></Svg></div>
                <small>Sofort</small><strong>Bestätigung per E-Mail</strong><p id="rm1"></p>
              </div>
              <div className="rm-s">
                <div className="rm-n"><Svg><path d="M21 12a8 8 0 01-11.7 7L4 20l1.1-4.4A8 8 0 1121 12z" /></Svg></div>
                <small>24 Stunden vorher</small><strong>Erinnerung per SMS</strong><p id="rm2"></p>
              </div>
              <div className="rm-s">
                <div className="rm-n"><Svg><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Svg></div>
                <small>2 Stunden vorher</small><strong>Kurze Erinnerung</strong><p id="rm3"></p>
              </div>
            </div>
            <span className="rm-f">E-Mail-Bestätigung in allen Tarifen · SMS-Erinnerungen im Pro-Tarif</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Compare() {
  return (
    <section id="vergleich">
      <div className="w">
        <div className="hd hd2" data-r>
          <div><span className="eb">Vergleich</span><h2>Empfangskraft oder <em>Assistent</em>?</h2></div>
          <p>Was ein Empfang leistet – und was ein Assistent zusätzlich übernimmt.</p>
        </div>
        <div className="cmp" data-r>
          <div className="cr ch2"><span></span><span>Klassisch</span><b>AutoTermin AI</b></div>
          <div id="cmp"></div>
        </div>
      </div>
    </section>
  );
}

export function Calculator() {
  return (
    <section className="calc" id="rechner" style={{ paddingTop: 0 }}>
      <div className="w">
        <div data-r>
          <span className="eb">Beispielrechnung</span>
          <h2>Was kostet Sie <em>Schweigen</em>?</h2>
          <div className="rg"><label htmlFor="mi">Verpasste Anfragen pro Woche <b id="mo"></b></label><input type="range" id="mi" min="1" max="40" defaultValue="10" /></div>
          <div className="rg"><label htmlFor="vi">Ø Auftragswert <b id="vo"></b></label><input type="range" id="vi" min="20" max="500" step="10" defaultValue="120" /></div>
        </div>
        <div className="res" data-r style={{ '--d': '.15s' }}>
          <p>Möglicher Zusatzumsatz pro Monat</p>
          <div className="big" id="res">0 €</div>
          <p id="fx"></p>
          <hr />
          <p>Pro-Tarif: 149 € / Monat, monatlich kündbar.</p>
          <small>Annahme: 40 % der verpassten Anfragen werden zu gebuchten Terminen. Rechenbeispiel, keine Garantie.</small>
        </div>
      </div>
    </section>
  );
}

export function Demo() {
  return (
    <section className="demo" id="demo">
      <div className="pin">
        <div className="w">
          <div className="dl" data-r>
            <span className="eb" style={{ color: 'var(--lime)' }}>Live-Demo</span>
            <h2>So wird der Assistent <em>Teil Ihrer Website</em>.</h2>
            <ol className="stp">
              <li className="on"><b>01</b><div><strong>Der Besucher kommt auf die Website</strong><span>Die Seite blendet sanft ein, der Chat-Button erscheint und der Assistent begrüßt den Besucher mit Schnellantworten.</span></div></li>
              <li><b>02</b><div><strong id="s2t"></strong><span id="s2d"></span></div></li>
              <li><b>03</b><div><strong>Der Termin ist gebucht</strong><span>Der Kunde wählt eine Zeit, sendet seine Daten und der Chat zeigt die Bestätigung. Danach können Sie selbst weiterschreiben.</span></div></li>
            </ol>
            <div className="pb"><i id="pbf"></i></div>
            <a className="btn l" href="#start">Das will ich auch</a>
            <button className="rst" id="rst" type="button" hidden>↺ Demo zurücksetzen</button>
          </div>
          <div className="win">
            <div className="wb"><i></i><i></i><i></i><span id="url"></span></div>
            <div className="wp" id="wp">
              <div className="site" id="site">
                <div className="mn"><i></i><i></i><i></i></div>
                <strong id="bn"></strong>
                <div className="sk" style={{ width: '70%' }}></div>
                <div className="sk" style={{ width: '55%' }}></div>
                <div className="sk" style={{ width: 130, height: 38, borderRadius: 99, marginTop: 22 }}></div>
                <div className="sg"><div></div><div></div><div></div></div>
              </div>
              <div className="tzs" id="tzs">Hi! Kann ich helfen?</div>
              <div className="cw" id="cw">
                <div className="cwb">
                  <Svg className="si lc"><path d="M21 12a8 8 0 01-11.7 7L4 20l1.1-4.4A8 8 0 1121 12z" /></Svg>
                  <i className="bd2" id="bd2">1</i>
                </div>
                <div className="cwi" id="chat2"></div>
              </div>
              <svg className="cur" id="cur" viewBox="0 0 24 24">
                <path d="M5 3l14 8-6 2-2 6z" fill="#0F2A22" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const SECURITY = [
  { t: 'Nur freie Slots', p: 'Der Assistent bucht ausschließlich Zeiten, die in Ihrem Kalender frei sind. Doppelbuchungen sind ausgeschlossen.',
    i: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18M9 15l2 2 4-4" /></> },
  { t: 'Antworten nur nach Ihren Regeln', p: 'Leistungen, Preise und Öffnungszeiten legen Sie fest. Was nicht freigegeben ist, nennt er nicht.',
    i: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></> },
  { t: 'Übergabe an Menschen', p: 'Bei unklaren Anfragen notiert er die Kontaktdaten und schickt Ihnen eine Zusammenfassung.',
    i: <><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><path d="M16 11h5M18.5 8.5v5" /></> },
  { t: 'Jederzeit beenden', p: 'Monatlich kündbar, keine Mindestlaufzeit, keine Einrichtungsgebühr.',
    i: <path d="M12 3v9M7 6.5a8 8 0 1010 0" /> },
];

export function Security() {
  return (
    <section id="sicherheit">
      <div className="w">
        <div className="hd hd2" data-r>
          <div><span className="eb">Sicherheit &amp; Kontrolle</span><h2>Sie behalten die <em>Kontrolle</em>.</h2></div>
          <p>Der Assistent arbeitet nach Ihren Regeln – und meldet sich bei Ihnen, wenn er nicht weiterweiß.</p>
        </div>
        <div className="sx">
          <div className="sx-l">
            {SECURITY.map((s, i) => (
              <div className="sx-i" data-r key={s.t} style={i ? { '--d': `${i * 0.08}s` } : undefined}>
                <Svg>{s.i}</Svg>
                <div><strong>{s.t}</strong><p>{s.p}</p></div>
              </div>
            ))}
          </div>
          <div className="sx-p" data-r style={{ '--d': '.12s' }}>
            <div className="sx-h"><strong>Regeln Ihres Assistenten</strong><span>Beispielansicht</span></div>
            <div className="sx-r"><span>Nur freie Slots aus Ihrem Kalender buchen</span><i className="sx-t"></i></div>
            <div className="sx-r"><span>Nur freigegebene Preise nennen</span><i className="sx-t"></i></div>
            <div className="sx-r"><span>Bei Unsicherheit an Sie übergeben</span><i className="sx-t"></i></div>
            <div className="sx-r"><span>Notfälle sofort melden</span><i className="sx-t"></i></div>
            <div className="sx-o"><small>Letzte Übergabe</small><p>Kunde fragt nach einem Garantiefall. Kontaktdaten notiert, Zusammenfassung an Sie gesendet.</p></div>
          </div>
        </div>
        <div className="sx-f" data-r>
          <div><b>Frankfurt</b><span>Serverstandort, DSGVO-konform</span></div>
          <div><b>AV-Vertrag</b><span>in jedem Tarif inklusive</span></div>
          <div><b>14 Tage</b><span>kostenlos und unverbindlich testen</span></div>
          <div><b>Persönlich</b><span>Einrichtung aus Karlsruhe</span></div>
        </div>
      </div>
    </section>
  );
}

export function Process() {
  return (
    <section id="ablauf">
      <div className="w">
        <div className="hd hd2" data-r>
          <div><span className="eb">Einrichtung</span><h2>In drei Tagen <em>live</em> – persönlich aus Karlsruhe.</h2></div>
          <p>Persönlich begleitet. Auf Ihrer Seite ist kein IT-Aufwand nötig.</p>
        </div>
        <div className="tl">
          <div className="tc" data-r><b>Tag 1</b><h3>Kennenlernen</h3><p>Wir erfassen Leistungen, Preise, Öffnungszeiten und Ihre Regeln.</p></div>
          <div className="tc" data-r style={{ '--d': '.12s' }}><b>Tag 2</b><h3>Training &amp; Test</h3><p>Der Assistent lernt Ihr Wissen. Sie testen live und geben Feedback.</p></div>
          <div className="tc" data-r style={{ '--d': '.24s' }}><b>Tag 3</b><h3>Go-live</h3><p>Widget auf Ihrer Website, Kalender verbunden – Termine laufen ein.</p></div>
        </div>
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section id="preise" style={{ paddingTop: 0 }}>
      <div className="w">
        <div className="hd" data-r style={{ marginInline: 'auto', textAlign: 'center' }}><h2>Transparente <em>Preise</em></h2></div>
        <div className="price">
          <div className="tile pc" data-r>
            <h3>Starter</h3><p>Für kleine Betriebe</p>
            <div className="pr">€89<small> / Monat</small></div>
            <ul><li>Bis zu 150 Termine / Monat</li><li>Google-Calendar-Integration</li><li>E-Mail-Support</li></ul>
            <a className="btn d" href="#start">Starter wählen</a>
          </div>
          <div className="tile pc hot" data-r style={{ '--d': '.12s' }}>
            <span className="bg">Beliebteste Wahl</span>
            <h3>Pro</h3><p>Für ausgelastete Betriebe</p>
            <div className="pr">€149<small> / Monat</small></div>
            <ul><li>Unbegrenzte Termine</li><li>SMS-Erinnerungen</li><li>Individuelles Design &amp; Prompts</li><li>Express-Einrichtung</li></ul>
            <a className="btn l" href="#start">14 Tage kostenlos testen</a>
          </div>
          <div className="tile pc" data-r style={{ '--d': '.24s' }}>
            <h3>Business</h3><p>Für mehrere Standorte</p>
            <div className="pr">€299<small> / Monat</small></div>
            <ul><li>Bis zu 3 Standorte</li><li>Sprach-Assistent am Telefon</li><li>CRM- &amp; DMS-Anbindung</li><li>Persönlicher Ansprechpartner</li></ul>
            <a className="btn d" href="#start">Gespräch vereinbaren</a>
          </div>
        </div>
        <div className="tr" data-r><span>DSGVO-konform</span><span>AV-Vertrag inklusive</span><span>Server in Frankfurt</span><span>SSL/TLS-verschlüsselt</span><span>Monatlich kündbar</span></div>
        <div className="fine">Keine Einrichtungsgebühr. Keine versteckten Kosten. Keine Mindestvertragslaufzeit.</div>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section id="faq" style={{ paddingTop: 0 }}>
      <div className="w">
        <div className="hd" data-r style={{ marginBottom: 30 }}><h2>Häufige <em>Fragen</em></h2></div>
        <div className="search" data-r>
          <Svg><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></Svg>
          <input id="q" type="search" aria-label="Fragen durchsuchen" placeholder="Fragen durchsuchen, z. B. DSGVO, Kosten, Kalender…" autoComplete="off" />
        </div>
        <div className="qs" data-r>
          <button data-q="DSGVO">DSGVO</button><button data-q="Kosten">Kosten</button><button data-q="Kündigung">Kündigung</button><button data-q="Installation">Installation</button><button data-q="Kalender">Kalender</button>
        </div>
        <div id="qc" aria-live="polite"></div>
        <div className="fq" id="fq"></div>
      </div>
    </section>
  );
}

export function Final() {
  return (
    <section className="fin" id="start">
      <div className="w" data-r>
        <h2>Bereit für einen vollen <span className="ib">📅</span> Kalender?</h2>
        <p>14 Tage kostenlos testen – ohne Risiko, ohne Vertragsbindung.</p>
        <form className="lead" data-lead>
          <input aria-label="E-Mail oder Telefonnummer" placeholder="E-Mail oder Telefonnummer" />
          <button className="btn l">Kostenlos starten</button>
        </form>
        <div className="hint" aria-live="polite"></div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="w">
        <div>
          <a className="logo" href="#">AutoTermin<i style={{ background: 'var(--g)', color: 'var(--lime)' }}>AI</i></a>
          <div>Karlsruhe, Deutschland</div>
        </div>
        <div>
          <a href="#">Impressum</a><a href="#">Datenschutzerklärung</a><a href="#">Cookie-Einstellungen</a><a href="mailto:kontakt@autotermin.ai">Kontakt</a>
        </div>
      </div>
    </footer>
  );
}

export function ChatLauncher() {
  return (
    <div className="lau" id="lau">
      <div className="tz" id="tz"></div>
      <div className="lp" id="lp"><div className="cwi" id="chat3"></div></div>
      <button className="lb" id="lb" aria-label="KI-Assistent öffnen" aria-expanded="false">
        <Svg className="si c"><path d="M21 12a8 8 0 01-11.7 7L4 20l1.1-4.4A8 8 0 1121 12z" /></Svg>
        <Svg className="si x"><path d="M6 6l12 12M18 6L6 18" /></Svg>
        <i className="bd">1</i>
      </button>
    </div>
  );
}
