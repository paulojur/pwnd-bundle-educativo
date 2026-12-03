import React, { useState } from 'react';
import { useBoardGame } from '../context/BoardGameContext';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedProgram, getLocalizedMilestone, getLocalizedPlayerName } from '../i18n/cardTranslations';
import { ProgramCard } from '../data/cardsData';
import { ArrowLeft, ArrowRight, Trophy } from 'lucide-react';
import { soundFx } from '../utils/audio';
import { BOUNTY_MILESTONES, BountyMilestone } from '../utils/gameRulesV14';
import { HoneycombBountyTrack } from './HoneycombBountyTrack';

interface CenterMarketMatProps {
  totalRounds?: number;
  selectedProgramId?: string;
  onSelectProgram?: (program: ProgramCard) => void;
  onReturnToMyMat?: () => void;
}

export const CenterMarketMat: React.FC<CenterMarketMatProps> = ({
  totalRounds = 10,
  onSelectProgram,
  onReturnToMyMat
}) => {
  const { language, t } = useLanguage();
  const {
    programMarket,
    programDeckCount,
    playerActiveProgram,
    selectNewProgram,
    drawSurpriseProgramFromDeck,
    mainDeckCount,
    toolDeckCount,
    eventDeckCount,
    currentTurn,
    playerScore,
    myRole,
    activePlayerRole,
    allPlayers,
    playerCount,
    isMyTurn,
    actionsRemaining,
    deployedExploits,
    awaitingProgramPick,
    pendingTurnAdvance
  } = useBoardGame();

  const [activeMilestoneModal, setActiveMilestoneModal] = useState<BountyMilestone | null>(null);
  const [hoveredMilestone, setHoveredMilestone] = useState<BountyMilestone | null>(null);
  const currentRound = currentTurn || 1;
  const isPendingProgram = playerActiveProgram === null;
  const isVoluntarySwap = Boolean(playerActiveProgram && !awaitingProgramPick);
  const canSwapMarket = isMyTurn && !pendingTurnAdvance && (awaitingProgramPick || isPendingProgram || actionsRemaining >= 1);
  const myExploitsCount = deployedExploits.filter(e => e.playerId === myRole).length;
  const currentCash = playerScore || 0;
  const locale = language === 'en' ? 'en-US' : 'pt-BR';
  const trackPercentage = Math.min(100, (currentCash / 40000) * 100);

  // Ranking ao vivo dos jogadores ativos ordenado por bounty
  const activePlayersRanked = allPlayers
    .slice(0, playerCount)
    .map((p, idx) => ({ player: p, seatNumber: idx + 1 }))
    .sort((a, b) => b.player.score - a.player.score);

  const confirmVoluntarySwapIfNeeded = (): boolean => {
    if (!isVoluntarySwap) return true;
    const msg = myExploitsCount > 0
      ? (language === 'en'
          ? `Switch Corporate Program (costs 1 AP)? Your ${myExploitsCount} deployed exploit(s) on the table will be discarded.`
          : `Trocar de Programa Corporativo (custa 1 AP)? Seus ${myExploitsCount} exploit(s) na mesa serão descartados.`)
      : (language === 'en'
          ? 'Switch Corporate Program now? This RECON action costs 1 AP.'
          : 'Trocar de Programa Corporativo agora? Esta ação RECON custa 1 AP.');
    return confirm(msg);
  };

  const handlePickExposedProgram = (program: ProgramCard) => {
    if (!canSwapMarket) return;
    if (playerActiveProgram && playerActiveProgram.id === program.id) return;
    if (!confirmVoluntarySwapIfNeeded()) return;
    soundFx.playClick();
    const ok = selectNewProgram(program);
    if (ok) {
      if (onSelectProgram) {
        onSelectProgram(program);
      } else if (onReturnToMyMat) {
        onReturnToMyMat();
      }
    }
  };

  const handleDrawSurpriseProgram = () => {
    if (!canSwapMarket) return;
    if (!confirmVoluntarySwapIfNeeded()) return;
    soundFx.playClick();
    const ok = drawSurpriseProgramFromDeck();
    if (ok && onReturnToMyMat) {
      onReturnToMyMat();
    }
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '1540px',
        margin: '0 auto 18px'
      }}
    >
      {/* TABULEIRO CENTRAL HORIZONTAL COMPACTO */}
      <div
        className="tabletop-board"
        style={{
          background: '#F5EFEB',
          backgroundImage: `
            radial-gradient(circle at 15% 15%, rgba(200, 185, 160, 0.25) 0%, transparent 50%),
            radial-gradient(circle at 85% 85%, rgba(210, 195, 170, 0.25) 0%, transparent 50%),
            linear-gradient(to bottom, #FAF5ED 0%, #EFE8DA 100%)
          `,
          border: '2.5px solid #2B2620',
          borderRadius: '12px',
          boxShadow: '0 10px 28px rgba(0,0,0,0.25)',
          padding: '14px 16px',
          color: '#1E1B18',
          position: 'relative'
        }}
      >
        {/* CABEÇALHO UNIFICADO EM 1 LINHA */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '2px solid #2B2620',
            paddingBottom: '10px',
            marginBottom: '12px',
            flexWrap: 'wrap',
            gap: '10px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '9px', fontWeight: '800', letterSpacing: '2px', textTransform: 'uppercase', fontFamily: 'monospace', color: '#685F53' }}>
                {t('centerBoard.title')}
              </div>
              <h2 style={{ fontSize: '16px', fontWeight: '900', fontFamily: 'monospace', letterSpacing: '-0.4px', margin: 0, color: '#1E1B18' }}>
                {t('centerBoard.subtitle')}
              </h2>
            </div>

            {isPendingProgram && (
              <span style={{ fontSize: '10px', fontWeight: '800', background: '#FEF3C7', color: '#92400E', border: '1px solid #D97706', padding: '3px 8px', borderRadius: '4px', fontFamily: 'monospace' }}>
                ⚠️ {language === 'en' ? 'Mandatory: Pick a Target or Surprise Deck' : 'Obrigatório: Escolha um Alvo ou Deck Surpresa'}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {/* Meu Bounty + mini barra de progresso */}
            <div
              style={{
                background: '#FAF6EE',
                border: '1.5px solid #2B2620',
                borderRadius: '7px',
                padding: '4px 10px',
                display: 'flex',
                flexDirection: 'column',
                minWidth: '155px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '6px' }}>
                <span style={{ fontSize: '13.5px', fontWeight: '900', fontFamily: 'monospace', color: '#047857' }}>
                  ${currentCash.toLocaleString(locale)}
                </span>
                <span style={{ fontSize: '9.5px', color: '#7E7362', fontFamily: 'monospace', fontWeight: '700' }}>
                  / $40.000
                </span>
              </div>
              <div style={{ height: '4px', background: '#E2D7C5', borderRadius: '2px', overflow: 'hidden', marginTop: '3px' }}>
                <div style={{ width: `${trackPercentage}%`, height: '100%', background: '#059669', transition: 'width 0.35s ease' }} />
              </div>
            </div>

            {/* Rodada Atual */}
            <div
              style={{
                background: '#FAF6EE',
                border: '1.5px solid #2B2620',
                borderRadius: '7px',
                padding: '5px 10px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontFamily: 'monospace'
              }}
            >
              <span style={{ fontSize: '10px', fontWeight: '700', color: '#685F53' }}>
                {t('centerBoard.round')}
              </span>
              <span style={{ fontSize: '13px', fontWeight: '900', color: '#B45309' }}>
                {currentRound}/{totalRounds}
              </span>
            </div>

            {onReturnToMyMat && (
              <button
                onClick={() => {
                  soundFx.playClick();
                  onReturnToMyMat();
                }}
                style={{
                  padding: '6px 14px',
                  background: '#2B2620',
                  color: '#FAF6EE',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: '900',
                  fontFamily: 'monospace',
                  fontSize: '11px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
              >
                <ArrowLeft size={13} /> {t('centerBoard.returnToMyMat')}
              </button>
            )}
          </div>
        </div>

        {/* CORPO PRINCIPAL EM 2 COLUNAS LADO A LADO (ZERO SCROLL EXCESSIVO) */}
        <div
          className="center-board-split"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.25fr) minmax(390px, 0.95fr)',
            gap: '14px',
            alignItems: 'start'
          }}
        >
          {/* COLUNA ESQUERDA: TRILHA HONEYCOMB + MARCOS ESPECIAIS + RODADAS/DECKS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
            <div
              style={{
                background: '#FAF6EE',
                border: '1.5px solid #2B2620',
                borderRadius: '10px',
                padding: '10px 12px'
              }}
            >
              {/* Cabeçalho compacto da Trilha + Legenda de Zonas */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '13px' }}>🐝</span>
                  <span style={{ fontSize: '11px', fontWeight: '900', fontFamily: 'monospace', letterSpacing: '0.6px', textTransform: 'uppercase', color: '#1E1B18' }}>
                    {t('centerBoard.honeycombTrack')}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '10px', fontSize: '9.5px', fontFamily: 'monospace', color: '#685F53' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <span style={{ width: '9px', height: '9px', background: '#EFF2B5', border: '1px solid #2B241D', display: 'inline-block' }} /> {t('centerBoard.zone1')}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <span style={{ width: '9px', height: '9px', background: '#FBD2AF', border: '1px solid #2B241D', display: 'inline-block' }} /> {t('centerBoard.zone2')}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <span style={{ width: '9px', height: '9px', background: '#F29672', border: '1px solid #2B241D', display: 'inline-block' }} /> {t('centerBoard.zone3')}
                  </span>
                </div>
              </div>

              {/* TABULEIRO VETORIAL HONEYCOMB LIMITADO EM LARGURA PARA NÃO ESTICAR A ALTURA */}
              <div style={{ maxWidth: '720px', width: '100%', margin: '0 auto' }}>
                <HoneycombBountyTrack
                  allPlayers={allPlayers}
                  playerCount={playerCount}
                  activePlayerRole={activePlayerRole}
                  myRole={myRole}
                  language={language}
                  onSelectMilestone={(m) => setActiveMilestoneModal(m)}
                  compact
                />
              </div>

              {/* MARCOS ESPECIAIS EM LINHA COMPACTA COM PREVIEW DINÂMICO NO HOVER */}
              <div style={{ marginTop: '9px' }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(9, minmax(0, 1fr))',
                    gap: '4px'
                  }}
                >
                  {BOUNTY_MILESTONES.map(m => {
                    const isReached = currentCash >= m.value;
                    const locMilestone = getLocalizedMilestone(m, language);
                    const isHovered = hoveredMilestone?.value === m.value;
                    return (
                      <button
                        type="button"
                        key={m.value}
                        className="center-milestone-pill"
                        onClick={() => {
                          soundFx.playClick();
                          setActiveMilestoneModal(m);
                        }}
                        onMouseEnter={() => setHoveredMilestone(m)}
                        onMouseLeave={() => setHoveredMilestone(prev => (prev?.value === m.value ? null : prev))}
                        style={{
                          background: isReached ? '#DCFCE7' : isHovered ? '#FEF3C7' : '#FFFFFF',
                          border: isReached ? '1.5px solid #166534' : isHovered ? '1.5px solid #D97706' : '1px solid #C9BFA9',
                          borderRadius: '6px',
                          padding: '4px 3px',
                          textAlign: 'center',
                          fontFamily: 'monospace',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                        title={locMilestone.effectDescription}
                      >
                        <div style={{ fontSize: '10px', fontWeight: '900', color: isReached ? '#166534' : '#1E1B18', whiteSpace: 'nowrap' }}>
                          {m.icon} ${m.value / 1000}k
                        </div>
                        <div style={{ fontSize: '7.5px', fontWeight: '700', color: isReached ? '#15803D' : '#7E7362' }}>
                          {isReached ? '✓ OK' : (language === 'en' ? 'Info' : 'Ver')}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Linha dinâmica de preview rápido ao passar o mouse sobre um marco */}
                <div
                  style={{
                    marginTop: '6px',
                    minHeight: '22px',
                    background: hoveredMilestone ? '#FEF3C7' : '#F1E9DC',
                    border: hoveredMilestone ? '1px solid #D97706' : '1px solid #E2D7C5',
                    borderRadius: '5px',
                    padding: '3px 8px',
                    fontSize: '9.5px',
                    fontFamily: 'monospace',
                    color: '#4B4337',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {hoveredMilestone ? (
                    <>
                      <strong style={{ color: '#92400E', flexShrink: 0 }}>
                        {hoveredMilestone.icon} {getLocalizedMilestone(hoveredMilestone, language).label}:
                      </strong>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {getLocalizedMilestone(hoveredMilestone, language).effectDescription}
                      </span>
                    </>
                  ) : (
                    <span style={{ color: '#7E7362' }}>
                      {language === 'en'
                        ? 'Tip: Hover or click any milestone pill (or highlighted hex on the board) to inspect its special rule.'
                        : 'Dica: Passe o mouse ou clique em qualquer marco (ou hexágono destacado no tabuleiro) para ver a regra.'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* FAIXA ÚNICA: ROUND TRACK (1..10) + CONTADORES DOS DECKS */}
            <div
              style={{
                background: '#FAF6EE',
                border: '1.5px solid #2B2620',
                borderRadius: '8px',
                padding: '7px 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '9.5px', fontWeight: '900', fontFamily: 'monospace', color: '#685F53', textTransform: 'uppercase' }}>
                  {language === 'en' ? 'ROUND:' : 'RODADA:'}
                </span>
                <div style={{ display: 'flex', gap: '3px' }}>
                  {Array.from({ length: totalRounds }, (_, i) => i + 1).map(round => {
                    const isCurrent = round === currentRound;
                    const isPast = round < currentRound;
                    return (
                      <div
                        key={round}
                        title={language === 'en' ? `Round ${round}` : `Rodada ${round}`}
                        style={{
                          width: '22px',
                          height: '22px',
                          borderRadius: '4px',
                          background: isCurrent ? '#B45309' : isPast ? '#E2D7C5' : '#FFFFFF',
                          color: isCurrent ? '#FFFFFF' : isPast ? '#7E7362' : '#1E1B18',
                          border: isCurrent ? '2px solid #2B2620' : '1px solid #2B2620',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: '900',
                          fontSize: '10.5px',
                          fontFamily: 'monospace'
                        }}
                      >
                        {round}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'monospace', fontSize: '10px', fontWeight: '800', flexWrap: 'wrap' }}>
                <span
                  title={language === 'en' ? 'Main Deck (86 total cards)' : 'Main Deck (86 cartas totais)'}
                  style={{ background: '#FFFFFF', border: '1.5px solid #2B2620', borderRadius: '5px', padding: '3px 7px', color: '#166534' }}
                >
                  MAIN: {mainDeckCount}
                </span>
                <span
                  title={language === 'en' ? 'Tool Deck (48 total cards)' : 'Tool Deck (48 cartas totais)'}
                  style={{ background: '#FFFFFF', border: '1.5px solid #0369A1', borderRadius: '5px', padding: '3px 7px', color: '#0369A1' }}
                >
                  TOOLS: {toolDeckCount}
                </span>
                <span
                  title={language === 'en' ? 'Events are automatically drawn after a successful Report (Rulebook §03).' : 'Eventos são puxados automaticamente após um Report bem-sucedido (Manual §03).'}
                  style={{ background: '#FEF2F2', border: '1.5px solid #B91C1C', borderRadius: '5px', padding: '3px 7px', color: '#B91C1C' }}
                >
                  🚨 EVENTS: {eventDeckCount}
                </span>
              </div>
            </div>
          </div>

          {/* COLUNA DIREITA: MERCADO CORPORATIVO (2x2 DINÂMICO) + CORRIDA DE BOUNTY AO VIVO */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
            <div
              style={{
                background: '#FAF6EE',
                border: '1.5px solid #2B2620',
                borderRadius: '10px',
                padding: '10px 12px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: '900', fontFamily: 'monospace', letterSpacing: '0.5px', textTransform: 'uppercase', color: isPendingProgram ? '#B45309' : '#1E1B18' }}>
                  {isPendingProgram
                    ? (language === 'en' ? '👉 PICK YOUR CORPORATE TARGET' : '👉 ESCOLHA SEU ALVO CORPORATIVO')
                    : (language === 'en' ? '🏢 PROGRAM MARKET (3 EXPOSED + DECK)' : '🏢 MERCADO DE PROGRAMAS (3 EXPOSTOS + DECK)')}
                </span>
                <span style={{ fontSize: '9.5px', fontWeight: '800', fontFamily: 'monospace', color: '#685F53' }}>
                  Deck: {programDeckCount}
                </span>
              </div>

              {/* GRID 2x2: 3 PROGRAMAS EXPOSTOS + 1 COMPRA SURPRESA */}
              <div
                className="center-market-cards"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: '9px'
                }}
              >
                {programMarket.map(program => {
                  const isSelected = playerActiveProgram && program.id === playerActiveProgram.id;
                  const locProg = getLocalizedProgram(program, language);

                  return (
                    <div
                      key={program.id}
                      className="center-program-card"
                      onClick={() => handlePickExposedProgram(program)}
                      style={{
                        background: isSelected ? '#ECFDF5' : '#FFFFFF',
                        border: isSelected ? '2px solid #059669' : isPendingProgram ? '2px dashed #D97706' : '1.5px solid #2B2620',
                        borderRadius: '8px',
                        padding: '10px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '6px',
                        boxShadow: isSelected ? '0 3px 10px rgba(5, 150, 105, 0.2)' : '0 2px 4px rgba(0,0,0,0.05)',
                        transition: 'transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', marginBottom: '3px' }}>
                          <span style={{ fontSize: '9px', fontWeight: '700', color: '#685F53', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {locProg.companyType}
                          </span>
                          <span style={{ fontSize: '9.5px', fontWeight: '900', background: '#FEF3C7', color: '#92400E', border: '1px solid #D97706', padding: '1px 5px', borderRadius: '3px', fontFamily: 'monospace', flexShrink: 0 }}>
                            {program.bountyRange || '+$0'}
                          </span>
                        </div>

                        <h4 style={{ fontSize: '13px', fontWeight: '900', color: '#1E1B18', fontFamily: 'monospace', margin: '0 0 5px 0', lineHeight: 1.2 }}>
                          {locProg.name}
                        </h4>

                        <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap', marginBottom: '6px' }}>
                          {program.allowedClasses === 'ALL' || (Array.isArray(program.allowedClasses) && program.allowedClasses.some(c => String(c).includes('ALL'))) ? (
                            <span style={{ fontSize: '8px', fontWeight: '800', background: '#DCFCE7', color: '#166534', border: '1px solid #166534', padding: '1px 4px', borderRadius: '3px', fontFamily: 'monospace' }}>
                              🌐 ALL CLASSES
                            </span>
                          ) : (
                            Array.isArray(program.allowedClasses) && program.allowedClasses.map(cat => (
                              <span key={cat} style={{ fontSize: '7.5px', fontWeight: '800', background: '#E0F2FE', color: '#0369A1', border: '1px solid #0369A1', padding: '1px 4px', borderRadius: '3px', fontFamily: 'monospace' }}>
                                {cat}
                              </span>
                            ))
                          )}
                        </div>

                        <p style={{ fontSize: '10px', color: '#4B4337', lineHeight: '1.35', margin: 0 }}>
                          {locProg.description}
                        </p>
                      </div>

                      <div style={{ borderTop: '1px solid #E2D7C5', paddingTop: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '9px', fontWeight: '800', color: '#B91C1C', fontFamily: 'monospace' }}>
                          Patch: {locProg.patchSpeed}
                        </span>
                        <button
                          type="button"
                          disabled={!canSwapMarket || Boolean(isSelected)}
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePickExposedProgram(program);
                          }}
                          style={{
                            padding: '3px 8px',
                            background: isSelected ? '#059669' : canSwapMarket ? '#1E1B18' : '#9CA3AF',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '4px',
                            fontSize: '9px',
                            fontWeight: '800',
                            fontFamily: 'monospace',
                            cursor: isSelected || !canSwapMarket ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px',
                            flexShrink: 0
                          }}
                        >
                          {isSelected
                            ? (language === 'en' ? '✓ ACTIVE' : '✓ ATIVO')
                            : isVoluntarySwap
                              ? (language === 'en' ? 'SWAP (1 AP)' : 'TROCAR (1 AP)')
                              : (language === 'en' ? 'PICK' : 'PEGAR')} <ArrowRight size={9} />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* 4º CARD: COMPRA SURPRESA DO TOPO DO PROGRAM DECK */}
                <div
                  className="center-program-card"
                  onClick={handleDrawSurpriseProgram}
                  style={{
                    background: 'linear-gradient(145deg, #2B2620 0%, #1E1B18 100%)',
                    border: '2px dashed #F59E0B',
                    borderRadius: '8px',
                    padding: '10px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '6px',
                    color: '#FAF6EE',
                    boxShadow: '0 3px 10px rgba(0,0,0,0.18)',
                    transition: 'transform 0.15s ease, box-shadow 0.15s ease'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <span style={{ fontSize: '9px', fontWeight: '800', color: '#FCD34D', fontFamily: 'monospace' }}>
                        {language === 'en' ? 'PROGRAM DECK' : 'PROGRAM DECK'}
                      </span>
                      <span style={{ fontSize: '9px', fontWeight: '900', background: 'rgba(245, 158, 11, 0.2)', color: '#FCD34D', border: '1px solid #F59E0B', padding: '1px 5px', borderRadius: '3px', fontFamily: 'monospace' }}>
                        {programDeckCount} {t('centerBoard.remaining')}
                      </span>
                    </div>
                    <h4 style={{ fontSize: '13px', fontWeight: '900', color: '#FFFFFF', fontFamily: 'monospace', margin: '2px 0 5px 0', lineHeight: 1.2 }}>
                      🎲 {language === 'en' ? 'Surprise Draw' : 'Compra Surpresa'}
                    </h4>
                    <p style={{ fontSize: '10px', color: '#D6CBB8', lineHeight: '1.35', margin: 0 }}>
                      {language === 'en'
                        ? 'Draw the face-down card from the top of the deck without touching the 3 exposed targets.'
                        : 'Puxe a carta fechada do topo do deck sem mexer nos 3 alvos expostos.'}
                    </p>
                  </div>

                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.15)', paddingTop: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '9px', fontWeight: '700', color: '#FCD34D', fontFamily: 'monospace' }}>
                      {language === 'en' ? 'Face-down' : 'Carta Fechada'}
                    </span>
                    <button
                      type="button"
                      disabled={!canSwapMarket}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDrawSurpriseProgram();
                      }}
                      style={{
                        padding: '3px 8px',
                        background: canSwapMarket ? '#F59E0B' : '#6B7280',
                        color: canSwapMarket ? '#1E1B18' : '#E5E7EB',
                        border: 'none',
                        borderRadius: '4px',
                        fontSize: '9px',
                        fontWeight: '900',
                        fontFamily: 'monospace',
                        cursor: canSwapMarket ? 'pointer' : 'not-allowed',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px'
                      }}
                    >
                      {isVoluntarySwap
                        ? (language === 'en' ? 'DRAW (1 AP)' : 'PUXAR (1 AP)')
                        : (language === 'en' ? 'DRAW' : 'PUXAR')} <ArrowRight size={9} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* CORRIDA DE BOUNTY AO VIVO (RANKING COMPACTO DOS JOGADORES) */}
            <div
              style={{
                background: '#FAF6EE',
                border: '1.5px solid #2B2620',
                borderRadius: '10px',
                padding: '9px 12px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '7px' }}>
                <span style={{ fontSize: '10.5px', fontWeight: '900', fontFamily: 'monospace', color: '#1E1B18', display: 'flex', alignItems: 'center', gap: '5px', textTransform: 'uppercase' }}>
                  <Trophy size={12} color="#B45309" />
                  {language === 'en' ? 'Live Bounty Race ($40k Goal)' : 'Corrida de Bounty (Meta $40k)'}
                </span>
                <span style={{ fontSize: '9px', fontWeight: '700', fontFamily: 'monospace', color: '#685F53' }}>
                  {playerCount}P
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                {activePlayersRanked.map(({ player, seatNumber }, rankIdx) => {
                  const pct = Math.min(100, (player.score / 40000) * 100);
                  const isTurn = player.id === activePlayerRole;
                  const isMe = player.id === myRole;
                  return (
                    <div
                      key={player.id}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '18px 20px minmax(0, 1fr) 74px',
                        alignItems: 'center',
                        gap: '6px',
                        background: isTurn ? '#ECFDF5' : isMe ? '#FEF3C7' : '#FFFFFF',
                        border: isTurn ? '1.5px solid #16A34A' : '1px solid #E2D7C5',
                        borderRadius: '6px',
                        padding: '4px 7px',
                        fontFamily: 'monospace'
                      }}
                    >
                      <span style={{ fontSize: '9.5px', fontWeight: '900', color: rankIdx === 0 ? '#B45309' : '#685F53' }}>
                        #{rankIdx + 1}
                      </span>
                      <span
                        style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '50%',
                          background: player.color,
                          border: '1.5px solid #2B2620',
                          color: '#FFFFFF',
                          fontSize: '9px',
                          fontWeight: '900',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {seatNumber}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ fontSize: '10px', fontWeight: '800', color: '#1E1B18', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {getLocalizedPlayerName(player.name, language)}
                          </span>
                          {isTurn && (
                            <span style={{ fontSize: '7.5px', fontWeight: '900', background: '#16A34A', color: '#fff', padding: '0 4px', borderRadius: '3px', flexShrink: 0 }}>
                              {language === 'en' ? 'TURN' : 'VEZ'}
                            </span>
                          )}
                        </div>
                        <div style={{ height: '4px', background: '#E2D7C5', borderRadius: '2px', overflow: 'hidden', marginTop: '3px' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: player.color, transition: 'width 0.35s ease' }} />
                        </div>
                      </div>
                      <span style={{ fontSize: '10.5px', fontWeight: '900', color: '#047857', textAlign: 'right' }}>
                        ${player.score.toLocaleString(locale)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL SIMPLES DE DETALHES DO MARCO */}
      {activeMilestoneModal && (
        <div
          onClick={() => setActiveMilestoneModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#FAF6EE',
              border: '3px solid #2B2620',
              borderRadius: '12px',
              padding: '24px',
              maxWidth: '380px',
              width: '90%',
              boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
              textAlign: 'center'
            }}
          >
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>
              {activeMilestoneModal.icon}
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: '900', fontFamily: 'monospace', color: '#1E1B18', marginBottom: '8px' }}>
              {language === 'en' ? 'Special Milestone:' : 'Marco Especial:'} {getLocalizedMilestone(activeMilestoneModal, language).label}
            </h3>
            <p style={{ fontSize: '13px', color: '#4B4337', lineHeight: '1.5', marginBottom: '18px' }}>
              {getLocalizedMilestone(activeMilestoneModal, language).effectDescription}
            </p>
            <button
              onClick={() => setActiveMilestoneModal(null)}
              style={{
                padding: '8px 20px',
                background: '#1E1B18',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontWeight: '800',
                fontFamily: 'monospace',
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              {language === 'en' ? 'Close' : 'Fechar'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
