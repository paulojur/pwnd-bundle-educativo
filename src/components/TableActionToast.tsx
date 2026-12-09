import React, { useEffect, useRef, useState } from 'react';
import { useBoardGame, AuditLogEntry } from '../context/BoardGameContext';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedPlayerName } from '../i18n/cardTranslations';

const getAccentForLog = (entry: AuditLogEntry): { border: string; badgeBg: string; badgeText: string; icon: string } => {
  const combined = `${entry.category || ''} ${entry.title || ''}`.toUpperCase();
  if (combined.includes('PATCH') && !combined.includes('BYPASS') && !combined.includes('SEGURO') && !combined.includes('PASS')) {
    return { border: '#DC2626', badgeBg: 'rgba(220,38,38,0.18)', badgeText: '#FCA5A5', icon: '🚨' };
  }
  if (combined.includes('REPORT') || combined.includes('PAYOUT') || combined.includes('VITÓRIA') || combined.includes('VICTORY')) {
    return { border: '#16A34A', badgeBg: 'rgba(22,163,74,0.18)', badgeText: '#86EFAC', icon: '💰' };
  }
  if (combined.includes('EVENT') || combined.includes('CAOS') || combined.includes('MARCO')) {
    return { border: '#D97706', badgeBg: 'rgba(217,119,6,0.2)', badgeText: '#FDE68A', icon: '⚡' };
  }
  if (combined.includes('EXPLOIT') || combined.includes('TOOL') || combined.includes('BYPASS')) {
    return { border: '#0284C7', badgeBg: 'rgba(2,132,199,0.2)', badgeText: '#7DD3FC', icon: '🎯' };
  }
  return { border: '#64748B', badgeBg: 'rgba(100,116,139,0.25)', badgeText: '#CBD5E1', icon: '🎲' };
};

export const TableActionToast: React.FC = () => {
  const { auditLogs } = useBoardGame();
  const { language } = useLanguage();
  const [visibleEntry, setVisibleEntry] = useState<AuditLogEntry | null>(null);
  const [fadingOut, setFadingOut] = useState<boolean>(false);

  const initializedRef = useRef<boolean>(false);
  const lastSeenKeyRef = useRef<string | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const latest = auditLogs[0];
    if (!latest) return;

    const entryKey = `${latest.id || latest.timestamp}-${latest.title}-${latest.details}`;

    // Skip whatever initial setup log existed on first render
    if (!initializedRef.current) {
      initializedRef.current = true;
      lastSeenKeyRef.current = entryKey;
      return;
    }

    if (entryKey === lastSeenKeyRef.current) return;
    lastSeenKeyRef.current = entryKey;

    if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);

    setVisibleEntry(latest);
    setFadingOut(false);

    fadeTimerRef.current = window.setTimeout(() => {
      setFadingOut(true);
    }, 3400);

    hideTimerRef.current = window.setTimeout(() => {
      setVisibleEntry(null);
      setFadingOut(false);
    }, 3900);
  }, [auditLogs]);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  if (!visibleEntry) return null;

  const accent = getAccentForLog(visibleEntry);
  const localizedPlayer = getLocalizedPlayerName(visibleEntry.playerName || '', language);

  return (
    <div
      aria-live="polite"
      style={{
        position: 'fixed',
        top: '14px',
        left: '50%',
        transform: fadingOut ? 'translate(-50%, -8px)' : 'translate(-50%, 0)',
        opacity: fadingOut ? 0 : 1,
        transition: 'opacity 0.35s ease, transform 0.35s ease',
        zIndex: 1080,
        pointerEvents: 'none',
        width: 'min(540px, calc(100vw - 24px))'
      }}
    >
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.94)',
          backdropFilter: 'blur(8px)',
          border: '1.5px solid rgba(255,255,255,0.14)',
          borderLeft: `4px solid ${accent.border}`,
          borderRadius: '9px',
          padding: '9px 13px',
          boxShadow: '0 10px 28px rgba(0, 0, 0, 0.38)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontFamily: 'monospace',
          color: '#F8FAFC'
        }}
      >
        <span style={{ fontSize: '16px', flexShrink: 0 }}>{accent.icon}</span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '10px',
                fontWeight: '900',
                padding: '1px 6px',
                borderRadius: '4px',
                background: accent.badgeBg,
                color: accent.badgeText
              }}
            >
              R{visibleEntry.round}
            </span>
            {localizedPlayer && (
              <span style={{ fontSize: '11.5px', fontWeight: '900', color: '#FACC15' }}>
                {localizedPlayer}
                {visibleEntry.archetypeName ? ` (${visibleEntry.archetypeName})` : ''}
              </span>
            )}
            <span style={{ fontSize: '11.5px', fontWeight: '800', color: '#FFFFFF' }}>
              {visibleEntry.title}
            </span>
          </div>
          {visibleEntry.details && (
            <div
              style={{
                fontSize: '11px',
                color: '#CBD5E1',
                marginTop: '2px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {visibleEntry.details}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
