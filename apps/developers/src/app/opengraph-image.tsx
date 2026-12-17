import { ImageResponse } from 'next/og';

export const alt = 'ListenGeet Developers: free music, together';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: '#0b0b0b',
        padding: '64px 72px',
        color: '#f5f5f3',
        fontFamily: 'Arial, sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <div
          style={{
            display: 'flex',
            width: 48,
            height: 48,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 16,
            background: '#ffdc00',
            color: '#0b0b0b',
            fontSize: 28,
            fontWeight: 800,
          }}
        >
          G
        </div>
        <span style={{ color: '#d3d3cd', fontSize: 22, letterSpacing: 2 }}>
          LISTENGEET DEVELOPERS
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', maxWidth: 760, flexDirection: 'column' }}>
          <span
            style={{
              color: '#ffdc00',
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: 3,
              textTransform: 'uppercase',
            }}
          >
            Free music. Together.
          </span>
          <span
            style={{
              marginTop: 18,
              fontSize: 76,
              fontWeight: 750,
              letterSpacing: -4,
              lineHeight: 1.05,
            }}
          >
            Build on
            <br />
            ListenGeet.
          </span>
          <span style={{ marginTop: 22, color: '#b8b8b1', fontSize: 25 }}>
            Architecture, API and contribution guides
          </span>
        </div>

        <div style={{ display: 'flex', height: 220, alignItems: 'center', gap: 12 }}>
          {[64, 124, 190, 136, 80].map((height, index) => (
            <div
              key={index}
              style={{
                width: 18,
                height,
                borderRadius: 12,
                background: index === 2 ? '#ffdc00' : '#806f16',
              }}
            />
          ))}
        </div>
      </div>

      <div
        style={{ display: 'flex', justifyContent: 'space-between', color: '#888880', fontSize: 18 }}
      >
        <span>developers.listengeet.com</span>
        <span>Open-source music for everyone</span>
      </div>
    </div>,
    { ...size },
  );
}
