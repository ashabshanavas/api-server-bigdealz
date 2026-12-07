'use client';

import { useState } from 'react';

const GOOGLE_PLAY_URL = 'https://play.google.com/store/apps/details?id=com.bigdealz.app';
const APP_STORE_URL = 'https://apps.apple.com/qa/app/big-dealz/id6757192953';
const ICON_URL = 'https://play-lh.googleusercontent.com/HO0N1Oc9vwLYQV0pPcvQ8skqDGLoaQ_06zg2q8MjDkka_Yo7HKbzk6-lQj4BnYxgjAw13qy6Ddpq8pN5_STzfQ=w240-h480';

const SCREENSHOTS = [
  'https://play-lh.googleusercontent.com/am5Pel23wISxMFV4ZyrWLo3HAoIERrqPTrhOCFX9Tc5gTs5Q59PTvXzS3WE3L6zbxIcJCGfDii8w9TQ_sAuL9Lc=w2560-h1440',
  'https://play-lh.googleusercontent.com/hYF5kHFMNnyJruF_sCOTK7iT8_BrZd4Hwnewzeh-pWk1Gco0qATTOG0suNOFH3RrqXfGqOxJDjMzbsbNH53x5w=w2560-h1440',
  'https://play-lh.googleusercontent.com/EhqvzmxnXEqiKG5h3ps_x_psp9Yq6-qTFm0-s7H8pGACXF9VOINpPxhJ36P_25jrploOai2HKL6p_fhQU3pcFQ=w2560-h1440',
  'https://play-lh.googleusercontent.com/GIB3dMONUswsOMrreEXON_b9ndsLxSKAMQjct7zf-sCw-gMKnMAqhDGEtECQjfopoTo8lth0RqBjznB9kqpUvQ=w2560-h1440',
];

const FEATURES = [
  ['Search', 'Find any product across retailers in Qatar.'],
  ['Compare', 'Offer prices shown beside original prices.'],
  ['Flyers', 'Current weekly flyers from local retailers.'],
  ['Categories', 'Electronics, groceries, fashion and more.'],
];

const css = `
@import url('https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600&display=swap');
:root{--ink:#0e2437;--muted:#5d7083;--line:#e1eaf1;--sky:#2f9bd8}
*{box-sizing:border-box;margin:0;padding:0}
body{background:#fff}
.bd{font-family:'Schibsted Grotesk',system-ui,sans-serif;color:var(--ink);line-height:1.6;-webkit-font-smoothing:antialiased}
.bd a{color:inherit;text-decoration:none}
.bd a:focus-visible{outline:2px solid var(--sky);outline-offset:3px}
.wrap{max-width:1000px;margin:0 auto;padding:0 24px}
.top{background:linear-gradient(180deg,#e3f1fa 0%,#fff 100%)}
header .wrap{display:flex;align-items:center;justify-content:space-between;height:64px;font-size:14px;color:var(--muted)}
.brand{display:flex;align-items:center;gap:10px;font-weight:600;font-size:17px;color:var(--ink)}
header img{width:30px;height:30px;border-radius:7px}
.hero{padding:40px 0 56px;text-align:center}
h1{font-size:clamp(34px,5vw,52px);line-height:1.12;font-weight:500;letter-spacing:-.03em;max-width:700px;margin:0 auto 16px}
.lead{font-size:18px;color:var(--muted);max-width:480px;margin:0 auto 28px}
.stores{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
.btn{padding:12px 24px;border-radius:999px;font-size:15px;font-weight:500;border:1px solid var(--ink);transition:background .15s,color .15s}
.btn.solid{background:var(--ink);color:#fff}
.btn.solid:hover{background:#1c4a6e;border-color:#1c4a6e}
.btn.line:hover{background:var(--ink);color:#fff}
.media{display:grid;grid-template-columns:1fr 1fr;gap:20px;padding-bottom:56px}
.media>*{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;border-radius:10px;border:1px solid var(--line);box-shadow:0 18px 40px -22px rgba(14,36,55,.35);background:#000}
.shot{cursor:zoom-in}
.feat{display:grid;grid-template-columns:repeat(4,1fr);gap:28px;padding:36px 0 44px;border-top:1px solid var(--line)}
.feat h3{font-size:16px;font-weight:600;margin-bottom:6px}
.feat p{font-size:15px;color:var(--muted)}
footer{border-top:1px solid var(--line);padding:20px 0;font-size:14px;color:var(--muted)}
footer .wrap{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px}
.lb{position:fixed;inset:0;z-index:50;background:rgba(14,36,55,.88);display:flex;align-items:center;justify-content:center;padding:24px;cursor:zoom-out}
.lb img{max-width:94vw;max-height:88vh;border-radius:10px}
@media(max-width:760px){.feat{grid-template-columns:1fr 1fr}.media{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
`;

export default function HomePage() {
  const [lightbox, setLightbox] = useState<string | null>(null);

  return (
    <main className="bd">
      <style>{css}</style>

      <div className="top">
        <header>
          <div className="wrap">
            <span className="brand"><img src={ICON_URL} alt="" />Big Dealz</span>
            {/* fontWeight: 'bold' */}
            <span style={{ fontSize: '17px',  }}>by Quantlogic Solutions</span>
          </div>
        </header>

        <section className="hero">
          <div className="wrap">
            <h1>Compare prices and offers across Qatar.</h1>
            <p className="lead">Product prices and weekly flyers from local retailers, together in one app.</p>
            <div className="stores">
              <a className="btn solid" href={GOOGLE_PLAY_URL} target="_blank" rel="noopener noreferrer">Google Play</a>
              <a className="btn line" href={APP_STORE_URL} target="_blank" rel="noopener noreferrer">App Store</a>
            </div>
          </div>
        </section>
      </div>

      <div className="wrap">
        <section className="media">
          <img className="shot" src={SCREENSHOTS[0]} alt="Big Dealz app screenshot" onClick={() => setLightbox(SCREENSHOTS[0])} />
          <video src="/videos/bigdealz_tutorial.mp4" controls playsInline preload="metadata" />
        </section>

        <section className="feat">
          {FEATURES.map(([t, d]) => (
            <div key={t}><h3>{t}</h3><p>{d}</p></div>
          ))}
        </section>
      </div>

      <footer>
        <div className="wrap">
          <span>&copy; {new Date().getFullYear()} Big Dealz. QUANTLOGIC SOLUTIONS LLP (India).</span>
        </div>
      </footer>

      {lightbox && (
        <div className="lb" onClick={() => setLightbox(null)} role="dialog" aria-label="Enlarged screenshot">
          <img src={lightbox} alt="Enlarged screenshot" />
        </div>
      )}
    </main>
  );
}