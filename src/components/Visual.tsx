import { renderToStaticMarkup } from 'react-dom/server';
import { VISUALS } from '../data';

/** Hand-drawn sample illustrations. Flat, inclusive, and readable without text. */

type P = { x: number; y: number; s?: number; skin: string; shirt: string; hair?: 'short' | 'long' | 'bun' | 'scarf' | 'cap'; hairColor?: string; flip?: boolean };

function Person({ x, y, s = 1, skin, shirt, hair = 'short', hairColor = '#2b2118', flip }: P) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M-22 70 C-22 38 -14 28 0 28 C14 28 22 38 22 70 Z" fill={shirt} />
      <rect x="-5" y="20" width="10" height="10" rx="3" fill={skin} />
      {hair === 'scarf' ? (
        <>
          <path d="M-15 6 C-15 -14 15 -14 15 6 L15 22 C8 30 -8 30 -15 22 Z" fill={hairColor} />
          <circle cx="0" cy="6" r="10.5" fill={skin} />
        </>
      ) : (
        <>
          {hair === 'long' && <path d="M-14 2 C-16 -16 16 -16 14 2 L15 24 L-15 24 Z" fill={hairColor} />}
          <circle cx="0" cy="5" r="12" fill={skin} />
          {hair === 'short' && <path d="M-12 3 C-13 -11 13 -11 12 3 C8 -3 -6 -4 -12 3 Z" fill={hairColor} />}
          {hair === 'long' && <path d="M-12 2 C-11 -10 11 -10 12 2 C6 -4 -6 -4 -12 2 Z" fill={hairColor} />}
          {hair === 'bun' && (
            <>
              <circle cx="0" cy="-10" r="6" fill={hairColor} />
              <path d="M-12 3 C-13 -11 13 -11 12 3 C8 -4 -8 -4 -12 3 Z" fill={hairColor} />
            </>
          )}
          {hair === 'cap' && <path d="M-13 1 C-13 -12 13 -12 13 1 Z M10 -1 L20 1 L12 2 Z" fill={hairColor} />}
        </>
      )}
      <circle cx="4" cy="6" r="1.3" fill="#1d1d1d" />
      <circle cx="-4" cy="6" r="1.3" fill="#1d1d1d" />
    </g>
  );
}

const SKIN = ['#8d5a3b', '#c68a5b', '#e0b08a', '#6b412a', '#b97a50'];

function Bubble({ x, y, w, children }: { x: number; y: number; w: number; children: React.ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height="34" rx="12" fill="#fff" stroke="#14213D" strokeOpacity=".12" />
      <path d="M18 34 L26 44 L30 34 Z" fill="#fff" />
      <g transform="translate(12 10)">{children}</g>
    </g>
  );
}

function Icon({ kind, x, y }: { kind: 'sup' | 'hr' | 'rep' | 'phone'; x: number; y: number }) {
  const colors = { sup: '#1F4FA3', hr: '#0E7C7B', rep: '#B45309', phone: '#6B4BC4' } as const;
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="26" fill={colors[kind]} opacity=".12" />
      <circle r="20" fill={colors[kind]} />
      {kind === 'phone' ? (
        <rect x="-6" y="-11" width="12" height="22" rx="3" fill="none" stroke="#fff" strokeWidth="2.4" />
      ) : (
        <>
          <circle cy="-5" r="5.5" fill="#fff" />
          <path d="M-10 11 C-10 3 10 3 10 11 Z" fill="#fff" />
          {kind === 'sup' && <rect x="5" y="-14" width="8" height="5" rx="1" fill="#fff" />}
          {kind === 'rep' && <path d="M-13 -12 l4 4 M13 -12 l-4 4" stroke="#fff" strokeWidth="2" />}
          {kind === 'hr' && <rect x="-3" y="1" width="6" height="2" fill={colors.hr} />}
        </>
      )}
    </g>
  );
}

function PosterSpeakUp() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full">
      <rect width="400" height="300" fill="#FDF3E3" />
      <rect x="0" y="0" width="400" height="56" fill="#C2410C" />
      <text x="20" y="37" fill="#fff" fontFamily="Instrument Serif, Georgia, serif" fontSize="28">Speak up — we listen</text>
      <rect x="40" y="160" width="140" height="10" rx="3" fill="#14213D" opacity=".15" />
      <Person x={92} y={92} skin={SKIN[1]} shirt="#0E7C7B" hair="scarf" hairColor="#6B4BC4" />
      <Person x={150} y={92} skin={SKIN[3]} shirt="#1F4FA3" hair="short" flip />
      <Bubble x={60} y={64} w={70}>
        <path d="M0 6 h46 M0 13 h30" stroke="#14213D" strokeWidth="3" strokeLinecap="round" opacity=".5" />
      </Bubble>
      <g transform="translate(210 86)">
        <text fontFamily="Inter, sans-serif" fontSize="13" fill="#14213D" fontWeight="600">Who can you talk to?</text>
      </g>
      <Icon kind="sup" x={236} y={130} />
      <Icon kind="hr" x={300} y={130} />
      <Icon kind="rep" x={236} y={200} />
      <Icon kind="phone" x={300} y={200} />
      <rect x="20" y="250" width="360" height="34" rx="10" fill="#fff" />
      <text x="36" y="272" fontFamily="Inter, sans-serif" fontSize="12" fill="#3D4A63">You will not lose your job for asking for help.</text>
    </svg>
  );
}

function RoleplayCards() {
  const cards = [
    { x: 24, label: 'Worker', color: '#B45309', p: { skin: SKIN[2], shirt: '#B45309', hair: 'long' as const } },
    { x: 148, label: 'Supervisor', color: '#1F4FA3', p: { skin: SKIN[0], shirt: '#1F4FA3', hair: 'bun' as const } },
    { x: 272, label: 'Observer', color: '#0E7C7B', p: { skin: SKIN[4], shirt: '#0E7C7B', hair: 'cap' as const, hairColor: '#14213D' } },
  ];
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full">
      <rect width="400" height="300" fill="#EEF3FA" />
      {cards.map((c, i) => (
        <g key={c.label} transform={`rotate(${(i - 1) * 3} ${c.x + 52} 150)`}>
          <rect x={c.x} y="40" width="104" height="220" rx="14" fill="#fff" stroke={c.color} strokeOpacity=".3" />
          <rect x={c.x} y="40" width="104" height="28" rx="14" fill={c.color} />
          <rect x={c.x} y="56" width="104" height="12" fill={c.color} />
          <text x={c.x + 52} y="59" textAnchor="middle" fill="#fff" fontFamily="Inter, sans-serif" fontSize="12" fontWeight="600">{c.label}</text>
          <Person x={c.x + 52} y={88} {...c.p} />
          {[0, 1, 2, 3].map((l) => (
            <rect key={l} x={c.x + 14} y={180 + l * 16} width={l === 3 ? 44 : 76} height="6" rx="3" fill="#14213D" opacity=".12" />
          ))}
        </g>
      ))}
    </svg>
  );
}

function CaseComic() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full">
      <rect width="400" height="300" fill="#F6F4EF" />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={12 + i * 128} y="30" width="120" height="240" rx="10" fill="#fff" stroke="#14213D" strokeOpacity=".15" />
      ))}
      <rect x="22" y="200" width="100" height="10" rx="3" fill="#14213D" opacity=".12" />
      <Person x={52} y={108} skin={SKIN[2]} shirt="#C2410C" hair="long" />
      <Person x={88} y={100} skin={SKIN[3]} shirt="#475569" hair="cap" hairColor="#1F2937" flip />
      <Person x={200} y={108} skin={SKIN[2]} shirt="#C2410C" hair="long" />
      <path d="M190 96 q10 -10 20 0" stroke="#14213D" strokeWidth="2" fill="none" />
      <text x="234" y="94" fontSize="22">…</text>
      <Person x={300} y={108} skin={SKIN[2]} shirt="#C2410C" hair="long" />
      <Person x={352} y={108} skin={SKIN[0]} shirt="#1F4FA3" hair="bun" flip />
      <Bubble x={286} y={60} w={52}>
        <path d="M0 7 h28" stroke="#14213D" strokeWidth="3" strokeLinecap="round" opacity=".5" />
      </Bubble>
      {['1', '2', '3'].map((n, i) => (
        <text key={n} x={22 + i * 128} y="256" fontFamily="Inter, sans-serif" fontSize="12" fill="#6B7489" fontWeight="600">{n}</text>
      ))}
    </svg>
  );
}

function HazardScene() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full">
      <rect width="400" height="300" fill="#EAF2EC" />
      <rect y="210" width="400" height="90" fill="#D7E4DA" />
      {/* exit door, blocked */}
      <rect x="20" y="70" width="56" height="140" fill="#fff" stroke="#15803D" strokeWidth="3" />
      <rect x="26" y="56" width="44" height="14" rx="3" fill="#15803D" />
      <text x="48" y="67" textAnchor="middle" fontSize="9" fill="#fff" fontFamily="Inter, sans-serif" fontWeight="700">EXIT</text>
      <rect x="14" y="150" width="70" height="60" fill="#B45309" opacity=".85" />
      <rect x="22" y="128" width="54" height="24" fill="#D97706" opacity=".85" />
      {/* machines */}
      {[130, 250].map((x) => (
        <g key={x}>
          <rect x={x} y="150" width="90" height="60" rx="6" fill="#94A3B8" />
          <rect x={x + 10} y="132" width="40" height="22" rx="4" fill="#64748B" />
        </g>
      ))}
      <Person x={160} y={98} skin={SKIN[1]} shirt="#1F4FA3" hair="scarf" hairColor="#0E7C7B" />
      <Person x={290} y={98} skin={SKIN[3]} shirt="#C2410C" hair="short" />
      <rect x="276" y="96" width="6" height="12" rx="2" fill="#FCD34D" />
      {/* loose cable */}
      <path d="M220 230 C240 250 200 262 236 276 S300 262 330 282" stroke="#111827" strokeWidth="4" fill="none" />
      {/* chemicals */}
      <rect x="350" y="178" width="18" height="32" rx="3" fill="#7C3AED" opacity=".7" />
      <rect x="372" y="184" width="16" height="26" rx="3" fill="#7C3AED" opacity=".5" />
      {/* hazard markers */}
      {[
        [48, 140],
        [236, 262],
        [370, 168],
        [298, 92],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="11" fill="#FDE047" stroke="#14213D" strokeWidth="1.5" />
          <text textAnchor="middle" y="4.5" fontSize="13" fontWeight="800" fill="#14213D" fontFamily="Inter, sans-serif">!</text>
        </g>
      ))}
    </svg>
  );
}

function ReferralIcons() {
  const items: { k: 'sup' | 'hr' | 'rep' | 'phone'; t: string }[] = [
    { k: 'sup', t: 'Supervisor' },
    { k: 'hr', t: 'HR officer' },
    { k: 'rep', t: 'Worker rep' },
    { k: 'phone', t: 'Hotline' },
  ];
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full">
      <rect width="400" height="300" fill="#FFFFFF" />
      <text x="200" y="48" textAnchor="middle" fontFamily="Instrument Serif, Georgia, serif" fontSize="28" fill="#14213D">Who can help you?</text>
      {items.map((it, i) => (
        <g key={it.k} transform={`translate(${56 + i * 96} 0)`}>
          <Icon kind={it.k} x={0} y={122} />
          <text y="174" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="12" fill="#14213D" fontWeight="600">{it.t}</text>
          <rect x="-38" y="190" width="76" height="56" rx="8" fill="none" stroke="#14213D" strokeOpacity=".25" strokeDasharray="4 4" />
        </g>
      ))}
    </svg>
  );
}

function WorkshopLayout() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full">
      <rect width="400" height="300" fill="#F6F4EF" />
      <rect x="160" y="18" width="80" height="18" rx="4" fill="#1F4FA3" />
      {[
        [100, 110],
        [300, 110],
        [100, 225],
        [300, 225],
      ].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="34" fill="#fff" stroke="#14213D" strokeOpacity=".2" />
          {[0, 1, 2, 3, 4].map((k) => {
            const a = (k / 5) * Math.PI * 2;
            return <circle key={k} cx={x + Math.cos(a) * 50} cy={y + Math.sin(a) * 50} r="9" fill={SKIN[(i + k) % 5]} />;
          })}
        </g>
      ))}
    </svg>
  );
}

const MAP: Record<string, () => React.ReactElement> = {
  'poster-speakup': PosterSpeakUp,
  'roleplay-cards': RoleplayCards,
  'case-comic': CaseComic,
  'hazard-scene': HazardScene,
  'referral-icons': ReferralIcons,
  'workshop-layout': WorkshopLayout,
};

export function Visual({ id, className = '', caption = true }: { id: string; className?: string; caption?: boolean }) {
  const V = MAP[id];
  const meta = VISUALS[id];
  if (!V || !meta) return null;
  return (
    <figure className={className}>
      <div role="img" aria-label={meta.alt} className="aspect-[4/3] overflow-hidden rounded-xl border border-line bg-white">
        <V />
      </div>
      {caption && <figcaption className="mt-2 text-xs text-muted">{meta.caption}</figcaption>}
    </figure>
  );
}

export const hasVisual = (id?: string) => !!id && !!MAP[id];

/** Renders an illustration to a PNG data URL for Word and PowerPoint export. */
export async function visualToPng(id: string, width = 800): Promise<{ data: string; bytes: Uint8Array } | null> {
  const V = MAP[id];
  if (!V) return null;
  const svg = renderToStaticMarkup(<V />).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" ');
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const img = new Image();
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error('image'));
    img.src = url;
  });
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round((width * 3) / 4);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const data = canvas.toDataURL('image/png');
  const bin = atob(data.split(',')[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { data, bytes };
}
