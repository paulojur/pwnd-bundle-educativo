import React from 'react';
import { PlayerState, PlayerRoleId } from '../context/BoardGameContext';
import { BOUNTY_MILESTONES, BountyMilestone } from '../utils/gameRulesV14';
import { getLocalizedPlayerName, getLocalizedMilestone } from '../i18n/cardTranslations';
import { soundFx } from '../utils/audio';

interface HexCellDef {
  value: number;
  col: number;
  row: number;
  label: string;
}

// Geometria axial fiel aos 81 hexágonos do tabuleiro físico (START = $0 até $40K de 500 em 500)
// Colunas pares: offset vertical 0 | Colunas ímpares: offset vertical +0.5
const HONEYCOMB_CELLS: HexCellDef[] = [
  { value: 0, col: 1, row: 1, label: 'START' },
  { value: 500, col: 2, row: 1, label: '500' },
  { value: 1000, col: 3, row: 1, label: '1K' },
  { value: 1500, col: 4, row: 2, label: '1,5K' },
  { value: 2000, col: 5, row: 1, label: '2K' },
  { value: 2500, col: 6, row: 1, label: '2,5K' },
  { value: 3000, col: 7, row: 0, label: '3K' },
  { value: 3500, col: 8, row: 1, label: '3,5K' },
  { value: 4000, col: 8, row: 2, label: '4K' },
  { value: 4500, col: 9, row: 2, label: '4,5K' },
  { value: 5000, col: 10, row: 2, label: '5K' },
  { value: 5500, col: 11, row: 2, label: '5,5K' },
  { value: 6000, col: 12, row: 3, label: '6K' },

  { value: 6500, col: 2, row: 2, label: '6,5K' },
  { value: 7000, col: 3, row: 2, label: '7K' },
  { value: 7500, col: 4, row: 3, label: '7,5K' },
  { value: 8000, col: 5, row: 2, label: '8K' },
  { value: 8500, col: 6, row: 2, label: '8,5K' },
  { value: 9000, col: 7, row: 1, label: '9K' },
  { value: 9500, col: 7, row: 2, label: '9,5K' },
  { value: 10000, col: 8, row: 3, label: '10K' },
  { value: 10500, col: 9, row: 3, label: '10,5K' },
  { value: 11000, col: 10, row: 3, label: '11K' },
  { value: 11500, col: 11, row: 3, label: '11,5K' },
  { value: 12000, col: 12, row: 4, label: '12K' },
  { value: 12500, col: 13, row: 4, label: '12,5K' },

  { value: 13000, col: 0, row: 4, label: '13K' },
  { value: 13500, col: 1, row: 3, label: '13,5K' },
  { value: 14000, col: 2, row: 3, label: '14K' },
  { value: 14500, col: 3, row: 3, label: '14,5K' },
  { value: 15000, col: 4, row: 4, label: '15K' },
  { value: 15500, col: 5, row: 3, label: '15,5K' },
  { value: 16000, col: 6, row: 3, label: '16K' },
  { value: 16500, col: 7, row: 3, label: '16,5K' },
  { value: 17000, col: 8, row: 4, label: '17K' },
  { value: 17500, col: 9, row: 4, label: '17,5K' },
  { value: 18000, col: 10, row: 4, label: '18K' },
  { value: 18500, col: 11, row: 4, label: '18,5K' },
  { value: 19000, col: 12, row: 5, label: '19K' },
  { value: 19500, col: 13, row: 5, label: '19,5K' },
  { value: 20000, col: 14, row: 6, label: '20K' },

  { value: 20500, col: 1, row: 4, label: '20,5K' },
  { value: 21000, col: 2, row: 4, label: '21K' },
  { value: 21500, col: 3, row: 4, label: '21,5K' },
  { value: 22000, col: 4, row: 5, label: '22K' },
  { value: 22500, col: 5, row: 4, label: '22,5K' },
  { value: 23000, col: 6, row: 4, label: '23K' },
  { value: 23500, col: 7, row: 4, label: '23,5K' },
  { value: 24000, col: 8, row: 5, label: '24K' },
  { value: 24500, col: 9, row: 5, label: '24,5K' },
  { value: 25000, col: 10, row: 5, label: '25K' },
  { value: 25500, col: 11, row: 5, label: '25,5K' },
  { value: 26000, col: 12, row: 6, label: '26K' },
  { value: 26500, col: 13, row: 6, label: '26,5K' },

  { value: 27000, col: 1, row: 5, label: '27K' },
  { value: 27500, col: 2, row: 5, label: '27,5K' },
  { value: 28000, col: 3, row: 5, label: '28K' },
  { value: 28500, col: 4, row: 6, label: '28,5K' },
  { value: 29000, col: 5, row: 5, label: '29K' },
  { value: 29500, col: 6, row: 5, label: '29,5K' },
  { value: 30000, col: 7, row: 5, label: '30K' },
  { value: 30500, col: 8, row: 6, label: '30,5K' },
  { value: 31000, col: 9, row: 6, label: '31K' },
  { value: 31500, col: 10, row: 6, label: '31,5K' },

  { value: 32000, col: 2, row: 6, label: '32K' },
  { value: 32500, col: 3, row: 6, label: '32,5K' },
  { value: 33000, col: 4, row: 7, label: '33K' },
  { value: 33500, col: 5, row: 6, label: '33,5K' },
  { value: 34000, col: 6, row: 6, label: '34K' },
  { value: 34500, col: 7, row: 6, label: '34,5K' },
  { value: 35000, col: 8, row: 7, label: '35K' },
  { value: 35500, col: 9, row: 7, label: '35,5K' },
  { value: 36000, col: 10, row: 7, label: '36K' },

  { value: 36500, col: 2, row: 7, label: '36,5K' },
  { value: 37000, col: 3, row: 7, label: '37K' },
  { value: 37500, col: 5, row: 7, label: '37,5K' },
  { value: 38000, col: 6, row: 7, label: '38K' },
  { value: 38500, col: 7, row: 7, label: '38,5K' },
  { value: 39000, col: 8, row: 8, label: '39K' },
  { value: 39500, col: 9, row: 8, label: '39,5K' },
  { value: 40000, col: 10, row: 8, label: '40K' }
];

const MILESTONE_BADGES: Record<number, { text: string; color: string }> = {
  4500: { text: '🐝+', color: '#92400E' },
  9000: { text: '🐞+', color: '#B91C1C' },
  13500: { text: '🐝+🛒', color: '#92400E' },
  19000: { text: '🐞+🗂️−', color: '#B91C1C' },
  24500: { text: '🛠️⚡', color: '#0369A1' },
  29000: { text: '🐝+🐞−', color: '#166534' },
  33500: { text: '💸-1,5K', color: '#991B1B' },
  38000: { text: '🐞+', color: '#991B1B' },
  40000: { text: '🏆', color: '#92400E' }
};

// Círculos decorativos sutis no fundo (estética do tabuleiro impresso original)
const BG_DOTS = [
  { cx: 95, cy: 135, r: 22 },
  { cx: 535, cy: 36, r: 19 },
  { cx: 620, cy: 84, r: 18 },
  { cx: 710, cy: 158, r: 24 },
  { cx: 955, cy: 382, r: 22 },
  { cx: 48, cy: 360, r: 24 },
  { cx: 112, cy: 500, r: 19 },
  { cx: 185, cy: 595, r: 21 },
  { cx: 235, cy: 635, r: 18 },
  { cx: 382, cy: 642, r: 20 },
  { cx: 750, cy: 598, r: 22 },
  { cx: 815, cy: 648, r: 20 },
  { cx: 745, cy: 685, r: 18 }
];

const HEX_RADIUS = 38;
const HEX_H = Math.sqrt(3) * HEX_RADIUS; // ~65.82
const ORIGIN_X = 68;
const ORIGIN_Y = 58;

function getHexCenter(col: number, row: number): { x: number; y: number } {
  const x = ORIGIN_X + col * (1.5 * HEX_RADIUS);
  const y = ORIGIN_Y + (row + (col % 2 === 1 ? 0.5 : 0)) * HEX_H;
  return { x, y };
}

function getFlatHexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i);
    const px = cx + r * Math.cos(angle);
    const py = cy + r * Math.sin(angle);
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  return pts.join(' ');
}

function getZoneFill(value: number): string {
  if (value <= 10000) return '#F3F5BC'; // Zona 1: Amarelo-esverdeado claro
  if (value <= 20000) return '#F8E58B'; // Zona 2: Amarelo mel
  if (value <= 30000) return '#F7C389'; // Zona 3: Pêssego / laranja claro
  return '#EF9160';                     // Zona 4: Laranja-coral (reta final)
}

interface HoneycombBountyTrackProps {
  allPlayers: PlayerState[];
  playerCount: number;
  activePlayerRole: PlayerRoleId;
  myRole: PlayerRoleId;
  language: 'pt' | 'en';
  onSelectMilestone?: (milestone: BountyMilestone) => void;
  compact?: boolean;
}

export const HoneycombBountyTrack: React.FC<HoneycombBountyTrackProps> = ({
  allPlayers,
  playerCount,
  activePlayerRole,
  myRole,
  language,
  onSelectMilestone,
  compact = false
}) => {
  const activePlayers = allPlayers.slice(0, playerCount);
  const locale = language === 'en' ? 'en-US' : 'pt-BR';

  // Agrupa jogadores por casa (arredondado para passo de 500, limitado entre 0 e 40000)
  const playersByCell = new Map<number, { player: PlayerState; seatNumber: number }[]>();
  activePlayers.forEach((player, idx) => {
    const snapped = Math.min(40000, Math.max(0, Math.floor((player.score || 0) / 500) * 500));
    const list = playersByCell.get(snapped) || [];
    list.push({ player, seatNumber: idx + 1 });
    playersByCell.set(snapped, list);
  });

  const milestoneByValue = new Map<number, BountyMilestone>();
  BOUNTY_MILESTONES.forEach(m => milestoneByValue.set(m.value, m));

  // Calcula viewBox enxuto ao redor dos 81 hexágonos + bloco de marca no canto superior direito
  const viewWidth = 980;
  const viewHeight = 678;

  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          width: '100%',
          borderRadius: '10px',
          overflow: 'hidden',
          border: '2px solid #2B2620',
          background: '#EFE1CC',
          boxShadow: 'inset 0 0 16px rgba(43, 38, 32, 0.14)'
        }}
      >
        <svg
          viewBox={`0 0 ${viewWidth} ${viewHeight}`}
          style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}
          role="img"
          aria-label="PWNED! Honeycomb Bounty Track ($0 to $40,000)"
        >
          <defs>
            <radialGradient id="honeycombBgGrad" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#F5E9D6" />
              <stop offset="100%" stopColor="#E9D8BE" />
            </radialGradient>
            <filter id="pawnShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.45" />
            </filter>
          </defs>

          {/* Fundo pergaminho com círculos suaves */}
          <rect x="0" y="0" width={viewWidth} height={viewHeight} fill="url(#honeycombBgGrad)" />
          {BG_DOTS.map((d, idx) => (
            <circle key={idx} cx={d.cx} cy={d.cy} r={d.r} fill="#D5C3A8" opacity="0.55" />
          ))}

          {/* Marca PWNED! no canto superior direito (idêntica ao tabuleiro físico) */}
          <g transform="translate(835, 62)" textAnchor="middle">
            <text
              x="0"
              y="0"
              fontFamily="var(--font-mono, monospace)"
              fontSize="40"
              fontWeight="900"
              letterSpacing="1"
              fill="#1E1B18"
            >
              PWNED!
            </text>
            <text
              x="0"
              y="22"
              fontFamily="var(--font-mono, monospace)"
              fontSize="13.5"
              fontWeight="700"
              fill="#2B2620"
            >
              The Bug Bounty Chaos
            </text>
            <text
              x="0"
              y="40"
              fontFamily="var(--font-sans, sans-serif)"
              fontSize="11.5"
              fontStyle="italic"
              fill="#5A5245"
            >
              Find it. Report it. Get paid.
            </text>
          </g>

          {/* Renderização dos 81 Hexágonos */}
          {HONEYCOMB_CELLS.map(cell => {
            const { x, y } = getHexCenter(cell.col, cell.row);
            const milestone = milestoneByValue.get(cell.value);
            const badge = MILESTONE_BADGES[cell.value];
            const occupants = playersByCell.get(cell.value) || [];
            const hasMyPawn = occupants.some(o => o.player.id === myRole);
            const fill = getZoneFill(cell.value);
            const localizedM = milestone ? getLocalizedMilestone(milestone, language) : null;

            return (
              <g
                key={cell.value}
                onClick={() => {
                  if (milestone && onSelectMilestone) {
                    soundFx.playClick();
                    onSelectMilestone(milestone);
                  }
                }}
                style={{ cursor: milestone && onSelectMilestone ? 'pointer' : 'default' }}
              >
                <title>
                  {cell.value === 0
                    ? 'START ($0)'
                    : `$${cell.value.toLocaleString(locale)}${localizedM ? ` — ${localizedM.effectDescription}` : ''}`}
                </title>

                {/* Borda externa escura do hexágono */}
                <polygon
                  points={getFlatHexPoints(x, y, HEX_RADIUS)}
                  fill={fill}
                  stroke={hasMyPawn ? '#047857' : milestone ? '#92400E' : '#1E1B18'}
                  strokeWidth={hasMyPawn ? 3.5 : milestone ? 3 : 2.5}
                  strokeLinejoin="round"
                />

                {/* Borda interna dupla estilo tabuleiro físico */}
                <polygon
                  points={getFlatHexPoints(x, y, HEX_RADIUS - 3.5)}
                  fill="none"
                  stroke={milestone ? 'rgba(146, 64, 14, 0.55)' : 'rgba(30, 27, 24, 0.55)'}
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />

                {/* Valor da casa */}
                <text
                  x={x}
                  y={badge ? y - 3 : y + 5}
                  textAnchor="middle"
                  fontFamily="var(--font-mono, monospace)"
                  fontSize={cell.value === 0 ? '13' : '15'}
                  fontWeight="900"
                  fill="#1E1B18"
                >
                  {language === 'en' ? cell.label.replace(',', '.') : cell.label}
                </text>

                {/* Ícone do Marco Especial (quando aplicável) */}
                {badge && (
                  <text
                    x={x}
                    y={y + 16}
                    textAnchor="middle"
                    fontFamily="var(--font-mono, monospace)"
                    fontSize="11"
                    fontWeight="900"
                    fill={badge.color}
                  >
                    {badge.text}
                  </text>
                )}
              </g>
            );
          })}

          {/* Camada Superior: Peões dos Jogadores posicionados sobre os hexágonos reais */}
          {Array.from(playersByCell.entries()).map(([cellValue, list]) => {
            const cell = HONEYCOMB_CELLS.find(c => c.value === cellValue);
            if (!cell) return null;
            const { x, y } = getHexCenter(cell.col, cell.row);

            return list.map((item, idx) => {
              const isTurn = item.player.id === activePlayerRole;
              const isMe = item.player.id === myRole;
              const total = list.length;

              // Distribui múltiplos peões na mesma casa sem empilhar um por cima do outro
              let dx = 0;
              let dy = -17;
              if (total === 2) {
                dx = idx === 0 ? -13 : 13;
                dy = -16;
              } else if (total >= 3) {
                const angle = (2 * Math.PI * idx) / total - Math.PI / 2;
                dx = Math.cos(angle) * 16;
                dy = Math.sin(angle) * 14;
              }

              const px = x + dx;
              const py = y + dy;
              const pName = getLocalizedPlayerName(item.player.name, language);

              return (
                <g key={item.player.id} filter="url(#pawnShadow)">
                  <title>{`${pName}: $${item.player.score.toLocaleString(locale)}${isTurn ? (language === 'en' ? ' (Active Turn)' : ' (Vez Atual)') : ''}`}</title>

                  {/* Halo pulsante / destaque no jogador da vez */}
                  {isTurn && (
                    <circle
                      cx={px}
                      cy={py}
                      r={14.5}
                      fill="none"
                      stroke={item.player.color}
                      strokeWidth="3"
                      opacity="0.85"
                    />
                  )}

                  {/* Corpo do peão de madeira colorido */}
                  <circle
                    cx={px}
                    cy={py}
                    r={isMe ? 11.5 : 10.5}
                    fill={item.player.color}
                    stroke={isMe ? '#FFFFFF' : '#1E1B18'}
                    strokeWidth={isMe ? 2.5 : 2}
                  />

                  {/* Número do assento no centro do peão */}
                  <text
                    x={px}
                    y={py + 4}
                    textAnchor="middle"
                    fontFamily="var(--font-mono, monospace)"
                    fontSize="11"
                    fontWeight="900"
                    fill="#FFFFFF"
                  >
                    {item.seatNumber}
                  </text>
                </g>
              );
            });
          })}
        </svg>
      </div>

      {/* Faixa de Posições dos Jogadores acoplada abaixo (nunca sobrepõe nenhum hexágono!) */}
      {!compact && (
        <div
          style={{
            marginTop: '10px',
            background: '#FFFFFF',
            border: '1.5px solid #D6CBB8',
            borderRadius: '8px',
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px'
          }}
        >
          <span style={{ fontSize: '10px', fontWeight: '900', color: '#685F53', fontFamily: 'monospace', textTransform: 'uppercase' }}>
            🏁 {language === 'en' ? 'Live Pawns on Track:' : 'Peões na Trilha:'}
          </span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {activePlayers.map((p, idx) => {
              const isTurn = p.id === activePlayerRole;
              const isMe = p.id === myRole;
              const localizedPName = getLocalizedPlayerName(p.name, language);
              return (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: isMe ? '#FEF3C7' : '#FAF6EE',
                    border: isTurn ? '1.5px solid #16A34A' : '1px solid #D6CBB8',
                    borderRadius: '6px',
                    padding: '3px 8px',
                    fontSize: '10.5px',
                    fontFamily: 'monospace'
                  }}
                >
                  <span
                    style={{
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      background: p.color,
                      border: '1.5px solid #2B2620',
                      color: '#fff',
                      fontSize: '9.5px',
                      fontWeight: '900',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    {idx + 1}
                  </span>
                  <span style={{ fontWeight: isMe ? '900' : '700', color: '#1E1B18' }}>
                    {localizedPName.split(' ')[0]}:
                  </span>
                  <strong style={{ color: '#047857' }}>${p.score.toLocaleString(locale)}</strong>
                  {isTurn && <span style={{ color: '#16A34A', fontSize: '9px' }}>●</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
