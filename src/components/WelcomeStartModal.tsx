import React from 'react';
import { Play, Globe, BookOpen, HelpCircle, Users, Sparkles, ArrowRight, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { soundFx } from '../utils/audio';

interface WelcomeStartModalProps {
  isOpen: boolean;
  playerCount: number;
  onSelectPlayerCount: (count: number) => void;
  onStartLocal: () => void;
  onOpenOnline: () => void;
  onOpenPlayerAid: () => void;
  onClose: () => void;
}

export const WelcomeStartModal: React.FC<WelcomeStartModalProps> = ({
  isOpen,
  playerCount,
  onSelectPlayerCount,
  onStartLocal,
  onOpenOnline,
  onOpenPlayerAid,
  onClose
}) => {
  const { language, setLanguage } = useLanguage();
  const isEn = language === 'en';

  if (!isOpen) return null;

  const manualUrl = isEn ? '/pwned-manual-sucesso-v1-en.html' : '/pwned-manual-sucesso-v1.html';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: 'rgba(15, 13, 11, 0.78)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        overflowY: 'auto'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '820px',
          background: '#FAF6EE',
          border: '3px solid #2B2620',
          borderRadius: '14px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
          overflow: 'hidden',
          position: 'relative',
          color: '#1E1B18'
        }}
      >
        {/* TOP HEADER BANNER */}
        <div
          style={{
            background: '#1E1B18',
            color: '#FAF6EE',
            padding: '22px 24px 18px 24px',
            borderBottom: '3px solid #D97706',
            position: 'relative'
          }}
        >
          {/* Language Toggle + Close */}
          <div
            style={{
              position: 'absolute',
              top: '14px',
              right: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <div
              style={{
                display: 'flex',
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '6px',
                padding: '2px',
                gap: '2px'
              }}
            >
              <button
                type="button"
                onClick={() => { soundFx.playClick(); setLanguage('pt'); }}
                style={{
                  padding: '3px 8px',
                  borderRadius: '4px',
                  border: 'none',
                  background: !isEn ? '#22C55E' : 'transparent',
                  color: !isEn ? '#0B0D11' : '#D1D5DB',
                  fontSize: '11px',
                  fontWeight: '900',
                  fontFamily: 'monospace',
                  cursor: 'pointer'
                }}
              >
                🇧🇷 PT
              </button>
              <button
                type="button"
                onClick={() => { soundFx.playClick(); setLanguage('en'); }}
                style={{
                  padding: '3px 8px',
                  borderRadius: '4px',
                  border: 'none',
                  background: isEn ? '#22C55E' : 'transparent',
                  color: isEn ? '#0B0D11' : '#D1D5DB',
                  fontSize: '11px',
                  fontWeight: '900',
                  fontFamily: 'monospace',
                  cursor: 'pointer'
                }}
              >
                🇺🇸 EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => { soundFx.playClick(); onClose(); }}
              title={isEn ? 'Close' : 'Fechar'}
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#E5E7EB',
                borderRadius: '6px',
                width: '28px',
                height: '28px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={15} />
            </button>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '10.5px',
              fontWeight: '900',
              fontFamily: 'monospace',
              color: '#4ADE80',
              background: 'rgba(74, 222, 128, 0.12)',
              border: '1px solid rgba(74, 222, 128, 0.35)',
              padding: '3px 9px',
              borderRadius: '999px',
              letterSpacing: '0.6px',
              marginBottom: '8px'
            }}
          >
            <Sparkles size={12} />
            {isEn ? 'TABLETOP EDITION V1.4 • PLAYABLE PROTOTYPE' : 'EDIÇÃO DE MESA V1.4 • PROTÓTIPO JOGÁVEL'}
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: '26px',
              fontWeight: '900',
              fontFamily: 'monospace',
              letterSpacing: '-0.5px',
              color: '#FFFFFF'
            }}
          >
            PWNED! <span style={{ color: '#FBBF24' }}>The Bug Bounty Chaos</span>
          </h1>

          <div
            style={{
              marginTop: '4px',
              fontSize: '13px',
              color: '#D1D5DB',
              fontStyle: 'italic'
            }}
          >
            Find it. Report it. Get paid.
          </div>

          <div
            style={{
              marginTop: '10px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px',
              fontSize: '11.5px',
              fontFamily: 'monospace',
              color: '#93C5FD',
              fontWeight: '700'
            }}
          >
            <span>👥 {isEn ? '2–6 Players' : '2–6 Jogadores'}</span>
            <span>⏳ 45–90 min</span>
            <span>🎂 {isEn ? 'Ages 14+' : '14+ anos'}</span>
            <span>🃏 {isEn ? '216 Physical Cards' : '216 Cartas Físicas'}</span>
          </div>
        </div>

        {/* 3 ACTION CARDS */}
        <div
          style={{
            padding: '20px 24px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '14px'
          }}
        >
          {/* CARD 1: LOCAL / SOLO HOTSEAT */}
          <div
            style={{
              background: '#FFFFFF',
              border: '2px solid #2B2620',
              borderRadius: '10px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
              boxShadow: '0 4px 0 #2B2620'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: '#DCFCE7',
                    border: '1.5px solid #16A34A',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#15803D'
                  }}
                >
                  <Users size={17} />
                </div>
                <strong style={{ fontSize: '14px', fontFamily: 'monospace' }}>
                  {isEn ? 'Local Table (Solo / Hotseat)' : 'Mesa Local (Solo / Hotseat)'}
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: '12px', color: '#4B5563', lineHeight: '1.45' }}>
                {isEn
                  ? 'Test the full game loop right now by switching player seats freely on this screen.'
                  : 'Teste a dinâmica completa agora mesmo alternando os assentos dos jogadores nesta tela.'}
              </p>

              {/* Player count quick picker */}
              <div style={{ marginTop: '12px' }}>
                <div style={{ fontSize: '10.5px', fontWeight: '800', fontFamily: 'monospace', color: '#685F53', marginBottom: '5px' }}>
                  {isEn ? 'PLAYERS AT TABLE:' : 'JOGADORES NA MESA:'}
                </div>
                <div style={{ display: 'flex', gap: '4px' }}>
                  {[2, 3, 4, 5, 6].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => { soundFx.playClick(); onSelectPlayerCount(cnt); }}
                      style={{
                        flex: 1,
                        padding: '5px 0',
                        borderRadius: '5px',
                        border: playerCount === cnt ? '1.5px solid #15803D' : '1.5px solid #D6CFC2',
                        background: playerCount === cnt ? '#16A34A' : '#FAF6EE',
                        color: playerCount === cnt ? '#FFFFFF' : '#2B2620',
                        fontSize: '11.5px',
                        fontWeight: '900',
                        fontFamily: 'monospace',
                        cursor: 'pointer'
                      }}
                    >
                      {cnt}P
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => { soundFx.playClick(); onStartLocal(); }}
              style={{
                width: '100%',
                padding: '10px 12px',
                background: '#16A34A',
                color: '#FFFFFF',
                border: '2px solid #14532D',
                borderRadius: '7px',
                fontSize: '12.5px',
                fontWeight: '900',
                fontFamily: 'monospace',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <Play size={14} /> {isEn ? 'Start Playing' : 'Ir para a Mesa'} <ArrowRight size={14} />
            </button>
          </div>

          {/* CARD 2: ONLINE ROOM */}
          <div
            style={{
              background: '#FFFFFF',
              border: '2px solid #2B2620',
              borderRadius: '10px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
              boxShadow: '0 4px 0 #2B2620'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: '#DBEAFE',
                    border: '1.5px solid #2563EB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#1D4ED8'
                  }}
                >
                  <Globe size={17} />
                </div>
                <strong style={{ fontSize: '14px', fontFamily: 'monospace' }}>
                  {isEn ? 'Online Room (2–6P)' : 'Sala Online (2–6P)'}
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: '12px', color: '#4B5563', lineHeight: '1.45' }}>
                {isEn
                  ? 'Create a private room with a shareable invite link, real-time sync, and built-in table chat.'
                  : 'Crie uma sala privada com link de convite, sincronização em tempo real e chat da mesa.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => { soundFx.playClick(); onOpenOnline(); }}
              style={{
                width: '100%',
                padding: '10px 12px',
                background: '#1D4ED8',
                color: '#FFFFFF',
                border: '2px solid #1E3A8A',
                borderRadius: '7px',
                fontSize: '12.5px',
                fontWeight: '900',
                fontFamily: 'monospace',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <Globe size={14} /> {isEn ? 'Create / Join Room' : 'Criar / Entrar em Sala'}
            </button>
          </div>

          {/* CARD 3: QUICK GUIDE & RULEBOOK */}
          <div
            style={{
              background: '#FFFFFF',
              border: '2px solid #2B2620',
              borderRadius: '10px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
              boxShadow: '0 4px 0 #2B2620'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: '#FEF3C7',
                    border: '1.5px solid #D97706',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#B45309'
                  }}
                >
                  <BookOpen size={17} />
                </div>
                <strong style={{ fontSize: '14px', fontFamily: 'monospace' }}>
                  {isEn ? 'Rules & Player Aid' : 'Regras & Guia Rápido'}
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: '12px', color: '#4B5563', lineHeight: '1.45' }}>
                {isEn
                  ? 'Learn the 3-action turn loop, Stealth vs. Noisy Patch Checks, and inspect all 80 vulnerabilities.'
                  : 'Entenda o turno de 3 ações, Patch Check (Stealth vs. Noisy) e consulte o compêndio completo.'}
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <button
                type="button"
                onClick={() => { soundFx.playClick(); onOpenPlayerAid(); }}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  background: '#FEF3C7',
                  color: '#92400E',
                  border: '1.5px solid #D97706',
                  borderRadius: '7px',
                  fontSize: '11.5px',
                  fontWeight: '900',
                  fontFamily: 'monospace',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <HelpCircle size={13} /> {isEn ? 'Quick Player Aid (3 min)' : 'Ajuda Rápida (3 min)'}
              </button>
              <a
                href={manualUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => soundFx.playClick()}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  background: '#FAF6EE',
                  color: '#1E1B18',
                  border: '1.5px solid #2B2620',
                  borderRadius: '7px',
                  fontSize: '11.5px',
                  fontWeight: '900',
                  fontFamily: 'monospace',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  boxSizing: 'border-box'
                }}
              >
                <BookOpen size={13} /> {isEn ? 'Full Rulebook (V1.4) ↗' : 'Manual Completo (V1.4) ↗'}
              </a>
            </div>
          </div>
        </div>

        {/* FOOTER NOTE FOR PUBLISHERS */}
        <div
          style={{
            background: '#EFE7D6',
            borderTop: '1px solid #D6CFC2',
            padding: '10px 24px',
            fontSize: '11px',
            fontFamily: 'monospace',
            color: '#5A5245',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px'
          }}
        >
          <span>
            {isEn
              ? '🎲 Automated tabletop rules engine — faithful to the physical 216-card edition.'
              : '🎲 Motor de regras automatizado — 100% fiel à edição física de 216 cartas.'}
          </span>
          <span style={{ fontWeight: '800', color: '#2B2620' }}>
            {isEn ? 'Goal: $40,000 or 10 Rounds' : 'Meta: $40.000 ou 10 Rodadas'}
          </span>
        </div>
      </div>
    </div>
  );
};
