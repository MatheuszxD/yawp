import { ImageResponse } from 'next/og';

export const alt = 'Yawp. Loud pays.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** The card shown when the site is shared on social networks and in chats. */
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 90, color: 'white', background: 'linear-gradient(180deg, #120a3d 0%, #2a1687 38%, #6a2fc4 64%, #d2477f 86%, #ff9a4a 100%)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          <svg width="120" height="120" viewBox="0 0 48 48">
            <rect width="48" height="48" rx="16" fill="#FFD60A" />
            <path d="M13 17 24 30 35 17M24 30V40" fill="none" stroke="#1A1145" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M19.5 10.5q4.5 4 9 0" fill="none" stroke="#FF3D8B" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M22 5.8q2 1.6 4 0" fill="none" stroke="#FF3D8B" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <div style={{ fontSize: 96, fontWeight: 800, letterSpacing: -3 }}>yawp</div>
        </div>
        <div style={{ marginTop: 44, fontSize: 92, fontWeight: 800, letterSpacing: -3, lineHeight: 1 }}>Stop posting for free.</div>
        <div style={{ marginTop: 28, fontSize: 36, opacity: 0.9 }}>The social network built to share its token’s fees with its members.</div>
      </div>
    ),
    size,
  );
}
