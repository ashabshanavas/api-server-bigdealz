'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, useRef } from 'react';

const GOOGLE_PLAY_URL = 'https://play.google.com/store/apps/details?id=com.bigdealz.app';
const APP_STORE_URL = 'https://apps.apple.com/qa/app/big-dealz/id6757192953';

const APP_SCREENSHOTS = [
  'https://play-lh.googleusercontent.com/am5Pel23wISxMFV4ZyrWLo3HAoIERrqPTrhOCFX9Tc5gTs5Q59PTvXzS3WE3L6zbxIcJCGfDii8w9TQ_sAuL9Lc=w2560-h1440',
  'https://play-lh.googleusercontent.com/hYF5kHFMNnyJruF_sCOTK7iT8_BrZd4Hwnewzeh-pWk1Gco0qATTOG0suNOFH3RrqXfGqOxJDjMzbsbNH53x5w=w2560-h1440',
  'https://play-lh.googleusercontent.com/EhqvzmxnXEqiKG5h3ps_x_psp9Yq6-qTFm0-s7H8pGACXF9VOINpPxhJ36P_25jrploOai2HKL6p_fhQU3pcFQ=w2560-h1440',
  'https://play-lh.googleusercontent.com/GIB3dMONUswsOMrreEXON_b9ndsLxSKAMQjct7zf-sCw-gMKnMAqhDGEtECQjfopoTo8lth0RqBjznB9kqpUvQ=w2560-h1440',
];

const features = [
  { icon: '🔍', title: 'Search Products', desc: 'Find any product instantly across all stores in Qatar.', color: '#1e3a5f' },
  { icon: '🏷️', title: 'Compare Prices', desc: 'See offer prices vs original prices side by side.', color: '#1e3a5f' },
  { icon: '📄', title: 'Weekly Flyers', desc: 'Browse the latest flyers from top Qatar retailers.', color: '#1e3a5f' },
  { icon: '📦', title: 'All Categories', desc: 'Electronics, groceries, fashion, and much more.', color: '#1e3a5f' },
];

const stats = [
  { value: '1000+', label: 'Products' },
  { value: '50+', label: 'Categories' },
  { value: '30+', label: 'Brands' },
  { value: 'Weekly', label: 'Flyers' },
];

function AppleIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
    </svg>
  );
}

function GooglePlayIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
      <path d="M3.18 23.76c.3.17.64.24.99.2L15.5 12 11.97 8.47 3.18 23.76zm16.34-9.67L16.6 12.5l-1.1-1.1 1.1-1.1 2.9-1.58c.83.48.83 1.63.02 2.37zM2.82.28C2.5.5 2.3.88 2.3 1.4v21.2c0 .52.2.9.52 1.12l.12.07 11.88-11.88v-.28L2.94.21 2.82.28zm12.68 8.28L4.17 1.02l10.8 6.25 1.53 1.53-1 1.76z" />
    </svg>
  );
}

function StoreButton({ href, icon, topText, bottomText, dark = false }: {
  href: string; icon: React.ReactNode; topText: string; bottomText: string; dark?: boolean;
}) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="store-btn"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        background: dark ? 'rgba(255,255,255,0.08)' : '#fff',
        border: dark ? '1px solid rgba(255,255,255,0.18)' : '1px solid #e2e8f0',
        color: dark ? '#fff' : '#0a2540',
        textDecoration: 'none',
        borderRadius: '12px',
        padding: '11px 20px',
        minWidth: '160px',
        transition: 'all 0.18s ease',
      }}
    >
      <span style={{ flexShrink: 0, opacity: 0.9 }}>{icon}</span>
      <span style={{ textAlign: 'left', lineHeight: 1 }}>
        <span style={{ display: 'block', fontSize: '10px', opacity: 0.6, fontWeight: 400, letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 3 }}>
          {topText}
        </span>
        <span style={{ display: 'block', fontSize: '15px', fontWeight: 600, lineHeight: 1.2 }}>
          {bottomText}
        </span>
      </span>
    </Link>
  );
}

function StoreButtons({ dark = false }: { dark?: boolean }) {
  return (
    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
      <StoreButton href={GOOGLE_PLAY_URL} icon={<GooglePlayIcon />} topText="Get it on" bottomText="Google Play" dark={dark} />
      <StoreButton href={APP_STORE_URL} icon={<AppleIcon />} topText="Download on the" bottomText="App Store" dark={dark} />
    </div>
  );
}

function ScreenshotGallery() {
  const [lightbox, setLightbox] = useState<string | null>(null);

  return (
    <section style={{ background: '#0b1d35', padding: '72px 24px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <p style={{ fontFamily: 'Sora, sans-serif', fontSize: 13, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#f5a623', textAlign: 'center', marginBottom: 12 }}>
          App Screenshots
        </p>
        <h2 style={{ fontFamily: 'Sora, sans-serif', fontSize: 32, fontWeight: 700, color: '#fff', textAlign: 'center', marginBottom: 48 }}>
          See it in action
        </h2>

        {/* Centered scrollable row */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 12, scrollbarWidth: 'thin', scrollbarColor: 'rgba(245,166,35,0.3) transparent', maxWidth: '100%' }}>
            {APP_SCREENSHOTS.map((src, i) => (
              <img
                key={i}
                src={src}
                alt={`App screenshot ${i + 1}`}
                onClick={() => setLightbox(src)}
                style={{
                  flexShrink: 0,
                  width: 'auto',
                  height: 220,
                  borderRadius: 12,
                  display: 'block',
                  objectFit: 'contain',
                  cursor: 'zoom-in',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLImageElement).style.transform = 'scale(1.03)';
                  (e.currentTarget as HTMLImageElement).style.boxShadow = '0 12px 40px rgba(0,0,0,0.6)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLImageElement).style.transform = 'scale(1)';
                  (e.currentTarget as HTMLImageElement).style.boxShadow = 'none';
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.92)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'zoom-out',
            padding: 24,
          }}
        >
          <button
            onClick={() => setLightbox(null)}
            style={{
              position: 'absolute', top: 20, right: 24,
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '50%', width: 40, height: 40,
              color: '#fff', fontSize: 20, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              lineHeight: 1,
            }}
          >×</button>
          <img
            src={lightbox}
            alt="Screenshot enlarged"
            style={{
              maxWidth: '92vw',
              maxHeight: '88vh',
              borderRadius: 16,
              objectFit: 'contain',
              boxShadow: '0 24px 80px rgba(0,0,0,0.7)',
            }}
            onClick={e => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}

function formatTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function VideoSection() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [started, setStarted] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetHideTimer = () => {
    setShowControls(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => { if (playing) setShowControls(false); }, 3000);
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (playing) { videoRef.current.pause(); setPlaying(false); setShowControls(true); }
    else { videoRef.current.play(); setPlaying(true); setStarted(true); resetHideTimer(); }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);
    setProgress((videoRef.current.currentTime / videoRef.current.duration) * 100 || 0);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!videoRef.current) return;
    const val = Number(e.target.value);
    videoRef.current.currentTime = (val / 100) * videoRef.current.duration;
    setProgress(val);
  };

  const handleVolume = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!videoRef.current) return;
    const val = Number(e.target.value);
    videoRef.current.volume = val;
    setVolume(val);
    setMuted(val === 0);
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const next = !muted;
    videoRef.current.muted = next;
    setMuted(next);
  };

  const toggleFullscreen = () => {
    const el = playerRef.current;
    const vid = videoRef.current;
    if (!el || !vid) return;
    if (!document.fullscreenElement) {
      if (el.requestFullscreen) el.requestFullscreen();
      else if ((el as any).webkitRequestFullscreen) (el as any).webkitRequestFullscreen();
      else if ((vid as any).webkitEnterFullscreen) (vid as any).webkitEnterFullscreen();
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
      else if ((document as any).webkitExitFullscreen) (document as any).webkitExitFullscreen();
    }
  };

  const VolumeIcon = () => {
    if (muted || volume === 0) return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>
      </svg>
    );
    if (volume < 0.5) return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
      </svg>
    );
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
      </svg>
    );
  };

  return (
    <section style={{ background: '#071527', padding: '72px 24px' }}>
      <div style={{ maxWidth: 860, margin: '0 auto' }}>
        <p style={{ fontFamily: 'Sora, sans-serif', fontSize: 13, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#f5a623', textAlign: 'center', marginBottom: 12 }}>
          Watch the Demo
        </p>
        <h2 style={{ fontFamily: 'Sora, sans-serif', fontSize: 32, fontWeight: 700, color: '#fff', textAlign: 'center', marginBottom: 40 }}>
          How Big Dealz works
        </h2>

        {/* Player wrapper */}
        <div
          ref={playerRef}
          onMouseMove={resetHideTimer}
          onMouseLeave={() => { if (playing) setShowControls(false); }}
          style={{ position: 'relative', borderRadius: 20, overflow: 'hidden', background: '#000', aspectRatio: '16/9', userSelect: 'none' }}
        >
          <video
            ref={videoRef}
            src="/videos/bigdealz_tutorial.mp4"
            playsInline
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={() => setDuration(videoRef.current?.duration || 0)}
            onEnded={() => { setPlaying(false); setShowControls(true); setProgress(0); setCurrentTime(0); if (videoRef.current) videoRef.current.currentTime = 0; }}
            onClick={togglePlay}
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', cursor: 'pointer' }}
          />

          {/* Big play overlay — only before first play */}
          {!started && (
            <div
              onClick={togglePlay}
              style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(7,21,39,0.6)', cursor: 'pointer' }}
            >
              <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#f5a623', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 48px rgba(245,166,35,0.5)', marginBottom: 14 }}>
                <svg width="30" height="30" viewBox="0 0 24 24" fill="#fff" style={{ marginLeft: 4 }}><path d="M8 5v14l11-7z"/></svg>
              </div>
              <span style={{ color: '#fff', fontSize: 15, fontWeight: 500, opacity: 0.85 }}>Click to play demo</span>
            </div>
          )}

          {/* Controls bar */}
          <div style={{
            position: 'absolute', bottom: 0, left: 0, right: 0,
            background: 'linear-gradient(transparent, rgba(0,0,0,0.85))',
            padding: '32px 16px 14px',
            transition: 'opacity 0.25s',
            opacity: showControls ? 1 : 0,
            pointerEvents: showControls ? 'auto' : 'none',
          }}>
            {/* Progress bar */}
            <div style={{ marginBottom: 10, position: 'relative' }}>
              <input
                type="range" min={0} max={100} step={0.1}
                value={progress}
                onChange={handleSeek}
                style={{
                  width: '100%', height: 4, cursor: 'pointer', appearance: 'none',
                  background: `linear-gradient(to right, #f5a623 ${progress}%, rgba(255,255,255,0.25) ${progress}%)`,
                  borderRadius: 2, outline: 'none', border: 'none',
                }}
              />
            </div>

            {/* Buttons row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {/* Play/Pause */}
              <button onClick={togglePlay} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center' }}>
                {playing
                  ? <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                  : <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                }
              </button>

              {/* Time */}
              <span style={{ color: 'rgba(255,255,255,0.75)', fontSize: 13, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>

              {/* Spacer */}
              <div style={{ flex: 1 }} />

              {/* Volume */}
              <button onClick={toggleMute} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center' }}>
                <VolumeIcon />
              </button>
              <input
                type="range" min={0} max={1} step={0.02}
                value={muted ? 0 : volume}
                onChange={handleVolume}
                style={{
                  width: 72, height: 4, cursor: 'pointer', appearance: 'none',
                  background: `linear-gradient(to right, #fff ${(muted ? 0 : volume) * 100}%, rgba(255,255,255,0.25) ${(muted ? 0 : volume) * 100}%)`,
                  borderRadius: 2, outline: 'none', border: 'none',
                }}
              />

              {/* Fullscreen */}
              <button onClick={toggleFullscreen} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
                </svg>
              </button>
            </div>
          </div>
        </div>

        <style>{`
          input[type=range]::-webkit-slider-thumb { appearance: none; width: 13px; height: 13px; border-radius: 50%; background: #f5a623; cursor: pointer; }
          input[type=range]::-moz-range-thumb { width: 13px; height: 13px; border-radius: 50%; background: #f5a623; border: none; cursor: pointer; }
          :fullscreen video { object-fit: contain; }
          :-webkit-full-screen video { object-fit: contain; }
        `}</style>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <main style={{ fontFamily: "'DM Sans', sans-serif", background: '#071527', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700&family=DM+Sans:wght@400;500&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        .store-btn:hover { transform: translateY(-2px); opacity: 0.92; }
      `}</style>

      {/* ── Hero ── */}
      <section style={{
        background: 'linear-gradient(160deg, #0a2540 0%, #0f3460 55%, #0a2540 100%)',
        padding: '80px 24px 100px',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Glow blobs */}
        <div style={{ position: 'absolute', top: -100, right: -100, width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(245,166,35,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: -120, left: -80, width: 350, height: 350, borderRadius: '50%', background: 'radial-gradient(circle, rgba(29,111,160,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />

        {/* Badge */}
        <div style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 10, background: 'rgba(245,166,35,0.1)', border: '1px solid rgba(245,166,35,0.25)', borderRadius: 999, padding: '7px 18px', marginBottom: 28 }}>
          <img
            src="https://play-lh.googleusercontent.com/HO0N1Oc9vwLYQV0pPcvQ8skqDGLoaQ_06zg2q8MjDkka_Yo7HKbzk6-lQj4BnYxgjAw13qy6Ddpq8pN5_STzfQ=w240-h480"
            alt="Big Dealz icon"
            style={{ width: 55, height: 55, borderRadius: 8, objectFit: 'cover', display: 'block', flexShrink: 0 }}
          />
          <span style={{ color: '#fffff', fontSize: 30, fontWeight: 600, letterSpacing: '0.04em',  }}>Big Dealz</span>
        </div>

        <h1 style={{ fontFamily: 'Sora, sans-serif', fontSize: 'clamp(36px, 6vw, 58px)', fontWeight: 700, color: '#fff', lineHeight: 1.12, marginBottom: 18 }}>
          Best deals in<br /><span style={{ color: '#f5a623' }}>Qatar, delivered.</span>
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 17, maxWidth: 440, margin: '0 auto 40px', lineHeight: 1.7 }}>
          Browse thousands of products, compare prices, and discover weekly flyers — all in one app.
        </p>

        <div style={{ position: 'relative', zIndex: 2 }}>
          <StoreButtons dark />
        </div>
      </section>

      {/* ── Stats ── */}
      <section style={{ display: 'flex', justifyContent: 'center', gap: 48, padding: '32px 24px', background: '#0b1d35', borderTop: '1px solid rgba(255,255,255,0.06)', borderBottom: '1px solid rgba(255,255,255,0.06)', flexWrap: 'wrap' }}>
        {stats.map((s) => (
          <div key={s.label} style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'Sora, sans-serif', fontSize: 28, fontWeight: 700, color: '#f5a623' }}>{s.value}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', marginTop: 4, letterSpacing: '0.04em', textTransform: 'uppercase' }}>{s.label}</div>
          </div>
        ))}
      </section>

      {/* ── Screenshots ── */}
      <ScreenshotGallery />

      {/* ── Video ── */}
      <VideoSection />

      {/* ── Features ── */}
      <section style={{ padding: '72px 24px', background: '#0b1d35' }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <p style={{ fontFamily: 'Sora, sans-serif', fontSize: 13, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#f5a623', textAlign: 'center', marginBottom: 12 }}>Features</p>
          <h2 style={{ fontFamily: 'Sora, sans-serif', fontSize: 32, fontWeight: 700, color: '#fff', textAlign: 'center', marginBottom: 48 }}>Everything you need</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 20 }}>
            {features.map((f) => (
              <div key={f.title} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 24, textAlign: 'center' }}>
                <div style={{ width: 52, height: 52, borderRadius: 14, background: 'rgba(245,166,35,0.1)', border: '1px solid rgba(245,166,35,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', fontSize: 24 }}>{f.icon}</div>
                <h3 style={{ fontSize: 15, fontWeight: 600, color: '#fff', marginBottom: 8 }}>{f.title}</h3>
                <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{ background: 'linear-gradient(135deg, #0a2540, #0f3460)', padding: '80px 24px', textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <h2 style={{ fontFamily: 'Sora, sans-serif', fontSize: 32, fontWeight: 700, color: '#fff', marginBottom: 12 }}>Download free today</h2>
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 15, marginBottom: 36 }}>Available for Android and iOS. No sign-up required.</p>
        <StoreButtons dark />
      </section>

      {/* ── Footer ── */}
      <footer style={{ padding: '24px 32px', textAlign: 'center', background: '#071527', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)' }}>
          © {new Date().getFullYear()} Big Dealz · Qatar · Finding you the best deals every day
        </p>
      </footer>
    </main>
  );
}
