'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const GOOGLE_PLAY_URL = 'https://play.google.com/store/apps/details?id=com.bigdealz.app';
const APP_STORE_URL = 'https://apps.apple.com/qa/app/big-dealz/id6757192953';

function AppleIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
    </svg>
  );
}

function GooglePlayIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
      <path d="M3.18 23.76c.3.17.64.24.99.2L15.5 12 11.97 8.47 3.18 23.76zm16.34-9.67L16.6 12.5l-1.1-1.1 1.1-1.1 2.9-1.58c.83.48.83 1.63.02 2.37zM2.82.28C2.5.5 2.3.88 2.3 1.4v21.2c0 .52.2.9.52 1.12l.12.07 11.88-11.88v-.28L2.94.21 2.82.28zm12.68 8.28L4.17 1.02l10.8 6.25 1.53 1.53-1 1.76z" />
    </svg>
  );
}

const features = [
  {
    icon: '🔍',
    title: 'Search Products',
    desc: 'Find any product instantly across all stores in Qatar.',
    color: '#e6f1fb',
  },
  {
    icon: '🏷️',
    title: 'Compare Prices',
    desc: 'See offer prices vs original prices side by side.',
    color: '#faeeda',
  },
  {
    icon: '📄',
    title: 'Weekly Flyers',
    desc: 'Browse the latest flyers from top Qatar retailers.',
    color: '#eaf3de',
  },
  {
    icon: '📦',
    title: 'All Categories',
    desc: 'Electronics, groceries, fashion, and much more.',
    color: '#faece7',
  },
];

const stats = [
  { value: '1000+', label: 'Products' },
  { value: '50+', label: 'Categories' },
  { value: '30+', label: 'Brands' },
  { value: 'Weekly', label: 'Flyers' },
];

function StoreButton({ href, icon, topText, bottomText }) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        background: '#fff',
        color: '#0a2540',
        textDecoration: 'none',
        borderRadius: '14px',
        padding: '13px 22px',
        minWidth: '170px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.18)',
        transition: 'transform 0.15s, box-shadow 0.15s',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.24)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.18)';
      }}
    >
      <span style={{ fontSize: '26px', flexShrink: 0, color: '#0a2540' }}>{icon}</span>
      <span style={{ textAlign: 'left' }}>
        <span style={{ display: 'block', fontSize: '10px', color: '#666', fontWeight: 400, letterSpacing: '0.03em', textTransform: 'uppercase' }}>
          {topText}
        </span>
        <span style={{ display: 'block', fontSize: '16px', fontWeight: 600, color: '#0a2540', lineHeight: 1.2 }}>
          {bottomText}
        </span>
      </span>
    </Link>
  );
}

function StoreButtons() {
  return (
    <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
      <StoreButton
        href={GOOGLE_PLAY_URL}
        icon={<GooglePlayIcon />}
        topText="Get it on"
        bottomText="Google Play"
      />
      <StoreButton
        href={APP_STORE_URL}
        icon={<AppleIcon />}
        topText="Download on the"
        bottomText="App Store"
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <main style={{ fontFamily: "'DM Sans', sans-serif", background: '#fff', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700&family=DM+Sans:wght@400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'DM Sans', sans-serif; }
      `}</style>

      {/* Hero */}
      <section
        style={{
          background: 'linear-gradient(135deg, #0a2540 0%, #1a4a7a 60%, #1d6fa0 100%)',
          padding: '60px 32px 80px',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Decorative circles */}
        <div style={{ position: 'absolute', top: -60, right: -60, width: 280, height: 280, borderRadius: '50%', background: 'rgba(255,255,255,0.04)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: -80, left: -40, width: 220, height: 220, borderRadius: '50%', background: 'rgba(255,255,255,0.03)', pointerEvents: 'none' }} />

        {/* Logo badge */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          background: 'rgba(255,255,255,0.1)',
          border: '1px solid rgba(255,255,255,0.15)',
          borderRadius: 999,
          padding: '8px 20px',
          marginBottom: 28,
        }}>
          <div style={{ width: 28, height: 28, background: '#f5a623', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff', fontSize: 14, fontFamily: 'Sora, sans-serif' }}>B</div>
          <span style={{ color: '#fff', fontSize: 14, fontWeight: 500, letterSpacing: '0.02em' }}>Big Dealz</span>
        </div>

        <h1 style={{ fontFamily: 'Sora, sans-serif', fontSize: 42, fontWeight: 700, color: '#fff', lineHeight: 1.15, marginBottom: 16 }}>
          Best deals in<br /><span style={{ color: '#f5a623' }}>Qatar, delivered.</span>
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.72)', fontSize: 17, maxWidth: 420, margin: '0 auto 36px', lineHeight: 1.6 }}>
          Browse thousands of products, compare prices, and discover weekly flyers — all in one app.
        </p>

        <div style={{ position: 'relative', zIndex: 2 }}>
          <StoreButtons />
        </div>
      </section>

      {/* Stats */}
      <section style={{
        display: 'flex',
        justifyContent: 'center',
        gap: 40,
        padding: '28px 32px',
        background: '#f8f9fa',
        borderBottom: '1px solid #eee',
        flexWrap: 'wrap',
      }}>
        {stats.map((s) => (
          <div key={s.label} style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'Sora, sans-serif', fontSize: 26, fontWeight: 700, color: '#1a4a7a' }}>{s.value}</div>
            <div style={{ fontSize: 12, color: '#666', marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </section>

      {/* Features */}
      <section style={{ padding: '48px 32px', maxWidth: 700, margin: '0 auto' }}>
        <h2 style={{ fontFamily: 'Sora, sans-serif', fontSize: 28, fontWeight: 700, textAlign: 'center', color: '#0a2540', marginBottom: 32 }}>
          Everything you need
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
          {features.map((f) => (
            <div key={f.title} style={{
              background: '#fff',
              border: '1px solid #eee',
              borderRadius: 16,
              padding: 20,
              textAlign: 'center',
            }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: f.color, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', fontSize: 22 }}>
                {f.icon}
              </div>
              <h3 style={{ fontSize: 14, fontWeight: 600, color: '#0a2540', marginBottom: 6 }}>{f.title}</h3>
              <p style={{ fontSize: 12, color: '#666', lineHeight: 1.5 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ background: '#0a2540', padding: '56px 32px', textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'Sora, sans-serif', fontSize: 28, fontWeight: 700, color: '#fff', marginBottom: 10 }}>
          Download free today
        </h2>
        <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: 15, marginBottom: 32 }}>
          Available for Android and iOS. No sign-up required.
        </p>
        <StoreButtons />
      </section>

      {/* Footer */}
      <footer style={{ padding: '20px 32px', textAlign: 'center', borderTop: '1px solid #eee' }}>
        <p style={{ fontSize: 12, color: '#999' }}>
          © {new Date().getFullYear()} Big Dealz · Qatar · Finding you the best deals every day
        </p>
      </footer>
    </main>
  );
}
