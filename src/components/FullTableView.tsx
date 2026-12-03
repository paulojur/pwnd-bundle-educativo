import React, { useState } from 'react';
import { useBoardGame, PlayerState, PlayerRoleId } from '../context/BoardGameContext';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedArchetype, getLocalizedProgram, getLocalizedPlayerName, getLocalizedMilestone } from '../i18n/cardTranslations';
import { PlayerMatData } from './PlayerMat';
import { HoneycombBountyTrack } from './HoneycombBountyTrack';
import { BountyMilestone } from '../utils/gameRulesV14';
import { Users, Eye, ArrowLeft, ArrowRight } from 'lucide-react';
import { soundFx } from '../utils/audio';

interface FullTableViewProps {
  humanPlayerData: PlayerMatData;
  onFocusMyMat: () => void;
}

export const FullTableView: React.FC<FullTableViewProps> = ({
  onFocusMyMat
}) => {
  const { language, t } = useLanguage();
  const {
    allPlayers,
    deployedExploits,
    setMyRole,
    myRole,
    activePlayerRole,
    playerCount,
    setPlayerCount,
    gameMode,
    roomCode,
    isMyTurn,
    actionsRemaining,
    awaitingProgramPick,
    pendingTurnAdvance,
    programMarket,
    programDeckCount,
    playerActiveProgram,
    selectNewProgram,
    drawSurpriseProgramFromDeck,
    mainDeckCount,
    toolDeckCount,
    eventDeckCount,
    currentTurn
  } = useBoardGame();

  const [activeMilestoneModal, setActiveMilestoneModal] = useState<BountyMilestone | null>(null);
  const locale = language === 'en' ? 'en-US' : 'pt-BR';
  const currentRound = currentTurn || 1;
  const totalRounds = 10;
  const isLanLocked = gameMode === 'lan' || Boolean(roomCode);
  const isVoluntarySwap = Boolean(playerActiveProgram && !awaitingProgramPick);
  const canSwapMarket = isMyTurn && !pendingTurnAdvance && (awaitingProgramPick || !playerActiveProgram || actionsRemaining >= 1);
  const myExploitsCount = deployedExploits.filter(e => e.playerId === myRole).length;

  const confirmMarketSwap = (): boolean => {
    if (!isVoluntarySwap) return true;
    const msg = myExploitsCount > 0
      ? (language === 'en'
          ? `Switch Corporate Program (costs 1 AP)? Your ${myExploitsCount} deployed exploit(s) will be discarded.`
          : `Trocar de Programa Corporativo (custa 1 AP)? Seus ${myExploitsCount} exploit(s) na mesa serão descartados.`)
      : (language === 'en'
          ? 'Switch Corporate Program now? This RECON action costs 1 AP.'
          : 'Trocar de Programa Corporativo agora? Esta ação RECON custa 1 AP.');
    return confirm(msg);
  };

  const handleSelectSeat = (playerId: PlayerRoleId) => {
    if (gameMode === 'lan') {
      onFocusMyMat();
      return;
    }
    soundFx.playClick();
    setMyRole(playerId);
    onFocusMyMat();
  };

  const renderPlayerCardSeat = (player?: PlayerState) => {
    if (!player) return null;

    const isCurrentTurnActive = player.id === activePlayerRole;
    const isSelectedLocalView = player.id === myRole;
    const activeExploits = deployedExploits.filter(e => e.playerId === player.id);
    const playerIndex = (['player-1', 'player-2', 'player-3', 'player-4', 'player-5', 'player-6'] as PlayerRoleId[]).indexOf(player.id);

    return (
      <div
        key={player.id}
        onClick={() => handleSelectSeat(player.id)}
        style={{
          background: isSelectedLocalView ? '#FEF3C7' : '#FAF6EE',
          border: isCurrentTurnActive
            ? '2.5px solid #16A34A'
            : isSelectedLocalView
            ? '2px solid #D97706'
            : '1.5px solid #2B2620',
          borderRadius: '10px',
          padding: '10px 11px',
          boxShadow: isCurrentTurnActive
            ? '0 4px 14px rgba(22, 163, 74, 0.35)'
            : '0 2px 6px rgba(0,0,0,0.08)',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          transition: 'all 0.2s ease'
        }}
      >
        {/* Nome, Peão e Saldo */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
            <div
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                background: player.color,
                border: '2px solid #2B2620',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                fontSize: '9.5px',
                fontWeight: '900',
                flexShrink: 0
              }}
            >
              {playerIndex + 1}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '11.5px', fontWeight: '900', fontFamily: 'monospace', color: '#1E1B18', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {getLocalizedPlayerName(player.name, language)}
              </div>
              <div style={{ fontSize: '9px', color: '#685F53', fontFamily: 'monospace', fontWeight: '700', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {getLocalizedArchetype(player.archetype, language).name} {player.archetype.avatarIcon || ''}
              </div>
            </div>
          </div>

          <div
            style={{
              fontSize: '11.5px',
              fontWeight: '900',
              color: '#047857',
              fontFamily: 'monospace',
              background: '#DCFCE7',
              padding: '2px 6px',
              borderRadius: '5px',
              border: '1px solid #166534',
              flexShrink: 0
            }}
          >
            ${player.score.toLocaleString(locale)}
          </div>
        </div>

        {/* Alvo Corporativo */}
        <div
          style={{
            background: '#F1E9DC',
            border: '1px solid #D6CBB8',
            borderRadius: '5px',
            padding: '3px 7px',
            fontSize: '9.5px',
            fontFamily: 'monospace',
            color: '#1E1B18',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <span style={{ color: '#685F53', flexShrink: 0 }}>{language === 'en' ? 'Target:' : 'Alvo:'}</span>
          <strong style={{ color: '#0369A1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {player.activeProgram ? getLocalizedProgram(player.activeProgram, language).name : t('fullTable.noneTarget')}
          </strong>
        </div>

        {/* Status compacto em linha */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', fontFamily: 'monospace', gap: '4px' }}>
          <div style={{ display: 'flex', gap: '7px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span title={t('fullTable.handCount')}>🃏{player.hand.length}</span>
            <span style={{ fontWeight: '800', color: activeExploits.length > 0 ? '#B45309' : '#685F53' }} title={t('fullTable.exploitsCount')}>
              💉{activeExploits.length}/3
            </span>
            <span style={{ fontWeight: '800', color: player.safeguardSlot ? '#166534' : '#9CA3AF' }} title={t('fullTable.defense')}>
              {player.safeguardSlot ? '🛡️' : '—'}
            </span>
            <span style={{ color: '#B91C1C', fontWeight: '800' }} title={t('playerMat.tokensAlert')}>
              🐞{player.alertaTokens}/2
            </span>
            <span style={{ color: '#B45309', fontWeight: '800' }} title={t('playerMat.tokensReputation')}>
              🐝{player.reputacaoTokens}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
            {isCurrentTurnActive && (
              <span style={{ background: '#16A34A', color: '#fff', padding: '1px 5px', borderRadius: '3px', fontWeight: '900', fontSize: '8.5px' }}>
                {language === 'en' ? 'TURN' : 'VEZ'}
              </span>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSelectSeat(player.id);
              }}
              style={{
                padding: '3px 7px',
                background: isSelectedLocalView ? '#D97706' : '#2B2620',
                color: '#FAF6EE',
                border: 'none',
                borderRadius: '4px',
                fontSize: '9px',
                fontWeight: '900',
                fontFamily: 'monospace',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '3px'
              }}
            >
              <Eye size={10} /> {isSelectedLocalView ? (language === 'en' ? 'View' : 'Vendo') : (language === 'en' ? 'Seat' : 'Assumir')}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Distribui apenas os jogadores ativos entre o lado Oeste (ímpares: 1, 3, 5) e Leste (pares: 2, 4, 6)
  const activeSeats = allPlayers.slice(0, playerCount);
  const leftSeats = activeSeats.filter((_, idx) => idx % 2 === 0);
  const rightSeats = activeSeats.filter((_, idx) => idx % 2 === 1);

  return (
    <div style={{ width: '100%', maxWidth: '1540px', margin: '0 auto', paddingBottom: '18px' }}>
      {/* BARRA SUPERIOR COMPACTA */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px',
          background: '#FAF6EE',
          border: '2px solid #2B2620',
          borderRadius: '10px',
          padding: '8px 16px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          flexWrap: 'wrap',
          gap: '10px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Users size={18} color="#B45309" />
          <h2 style={{ fontSize: '14.5px', fontWeight: '900', color: '#1E1B18', margin: 0, fontFamily: 'monospace' }}>
            {t('fullTable.headerTitle')} ({playerCount} {t('fullTable.activePlayers')})
          </h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {!isLanLocked && (
            <div style={{ display: 'flex', gap: '3px', background: '#FFFFFF', padding: '2px', borderRadius: '6px', border: '1.5px solid #2B2620' }}>
              {[2, 3, 4, 5, 6].map(count => (
                <button
                  key={count}
                  onClick={() => {
                    soundFx.playClick();
                    setPlayerCount(count);
                  }}
                  style={{
                    padding: '3px 8px',
                    background: playerCount === count ? '#2B2620' : 'transparent',
                    color: playerCount === count ? '#FAF6EE' : '#2B2620',
                    border: 'none',
                    borderRadius: '4px',
                    fontFamily: 'monospace',
                    fontSize: '10.5px',
                    fontWeight: '900',
                    cursor: 'pointer'
                  }}
                >
                  {count}P
                </button>
              ))}
            </div>
          )}

          <button
            onClick={onFocusMyMat}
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
        </div>
      </div>

      {/* MESA HORIZONTAL PANORÂMICA (MENOS SCROLL, TUDO VISÍVEL LADO A LADO) */}
      <div
        style={{
          background: 'radial-gradient(ellipse at 50% 50%, #FAF6EE 0%, #EBE1CE 58%, #CFBE9E 100%)',
          border: '10px solid #2B1D14',
          borderRadius: '34px',
          padding: '16px 18px',
          boxShadow: '0 16px 40px rgba(0,0,0,0.32), inset 0 0 28px rgba(43, 29, 20, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        {/* LINHA PRINCIPAL HORIZONTAL: JOGADORES ESQUERDA | TRILHA HONEYCOMB + RODADAS/DECKS | JOGADORES DIREITA */}
        <div
          className="full-table-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: '260px minmax(0, 1fr) 260px',
            gap: '14px',
            alignItems: 'center'
          }}
        >
          {/* COLUNA OESTE (JOGADORES 1, 3, 5) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {leftSeats.map(p => renderPlayerCardSeat(p))}
          </div>

          {/* MIOLO CENTRAL: TABULEIRO HONEYCOMB SVG + BARRA DE RODADAS & DECKS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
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

            {/* FAIXA HORIZONTAL COMPACTA: ROUND TRACK (1..10) + BARALHOS DA MESA */}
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
                gap: '10px'
              }}
            >
              {/* Round Track 1..10 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '9.5px', fontWeight: '900', fontFamily: 'monospace', color: '#685F53', textTransform: 'uppercase' }}>
                  {language === 'en' ? 'ROUND:' : 'RODADA:'}
                </span>
                <div style={{ display: 'flex', gap: '4px' }}>
                  {Array.from({ length: totalRounds }, (_, i) => i + 1).map(round => {
                    const isCurrent = round === currentRound;
                    const isPast = round < currentRound;
                    return (
                      <div
                        key={round}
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

              {/* Decks compactos */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'monospace', fontSize: '10.5px', fontWeight: '800' }}>
                <span style={{ background: '#FFFFFF', border: '1px solid #2B2620', borderRadius: '5px', padding: '3px 7px', color: '#166534' }}>
                  MAIN: {mainDeckCount}
                </span>
                <span style={{ background: '#FFFFFF', border: '1px solid #0369A1', borderRadius: '5px', padding: '3px 7px', color: '#0369A1' }}>
                  TOOLS: {toolDeckCount}
                </span>
                <span style={{ background: '#FEF2F2', border: '1px solid #B91C1C', borderRadius: '5px', padding: '3px 7px', color: '#B91C1C' }}>
                  EVENTS: {eventDeckCount}
                </span>
              </div>
            </div>
          </div>

          {/* COLUNA LESTE (JOGADORES 2, 4, 6) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {rightSeats.map(p => renderPlayerCardSeat(p))}
          </div>
        </div>

        {/* FAIXA INFERIOR HORIZONTAL: MERCADO CORPORATIVO (3 EXPOSTOS + DECK SURPRESA LADO A LADO) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: '10px'
          }}
        >
          {programMarket.map(program => {
            const isSelected = playerActiveProgram && program.id === playerActiveProgram.id;
            const locProg = getLocalizedProgram(program, language);
            return (
              <div
                key={program.id}
                onClick={() => {
                  if (!canSwapMarket || isSelected) return;
                  if (!confirmMarketSwap()) return;
                  soundFx.playClick();
                  const ok = selectNewProgram(program);
                  if (ok) onFocusMyMat();
                }}
                style={{
                  background: isSelected ? '#ECFDF5' : '#FAF6EE',
                  border: isSelected ? '2px solid #059669' : '1.5px solid #2B2620',
                  borderRadius: '8px',
                  padding: '9px 11px',
                  cursor: !canSwapMarket || isSelected ? 'default' : 'pointer',
                  opacity: !canSwapMarket && !isSelected ? 0.72 : 1,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '5px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                    <span style={{ fontSize: '9px', fontWeight: '700', color: '#685F53', fontFamily: 'monospace', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {locProg.companyType}
                    </span>
                    <span style={{ fontSize: '9.5px', fontWeight: '900', background: '#FEF3C7', color: '#92400E', border: '1px solid #D97706', padding: '1px 5px', borderRadius: '3px', fontFamily: 'monospace', flexShrink: 0 }}>
                      {program.bountyRange || '+$0'}
                    </span>
                  </div>
                  <div style={{ fontSize: '12.5px', fontWeight: '900', color: '#1E1B18', fontFamily: 'monospace', marginTop: '2px' }}>
                    {locProg.name}
                  </div>
                  <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap', marginTop: '4px' }}>
                    {program.allowedClasses === 'ALL' || (Array.isArray(program.allowedClasses) && program.allowedClasses.some(c => String(c).includes('ALL'))) ? (
                      <span style={{ fontSize: '8.5px', fontWeight: '800', background: '#DCFCE7', color: '#166534', border: '1px solid #166534', padding: '1px 4px', borderRadius: '3px', fontFamily: 'monospace' }}>
                        ALL CLASSES
                      </span>
                    ) : (
                      Array.isArray(program.allowedClasses) && program.allowedClasses.map(cat => (
                        <span key={cat} style={{ fontSize: '8px', fontWeight: '800', background: '#E0F2FE', color: '#0369A1', border: '1px solid #0369A1', padding: '1px 4px', borderRadius: '3px', fontFamily: 'monospace' }}>
                          {cat}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #E2D7C5', paddingTop: '5px', fontSize: '9.5px', fontFamily: 'monospace' }}>
                  <span style={{ fontWeight: '800', color: '#B91C1C' }}>Patch: {locProg.patchSpeed}</span>
                  <span style={{ fontWeight: '900', color: isSelected ? '#059669' : canSwapMarket ? '#1E1B18' : '#9CA3AF', display: 'flex', alignItems: 'center', gap: '2px' }}>
                    {isSelected
                      ? (language === 'en' ? '✓ Active' : '✓ Ativo')
                      : isVoluntarySwap
                        ? (language === 'en' ? 'Swap (1 AP)' : 'Trocar (1 AP)')
                        : (language === 'en' ? 'Pick' : 'Pegar')} <ArrowRight size={10} />
                  </span>
                </div>
              </div>
            );
          })}

          {/* 4º Slot: Program Deck Surpresa */}
          <div
            onClick={() => {
              if (!canSwapMarket) return;
              if (!confirmMarketSwap()) return;
              soundFx.playClick();
              const ok = drawSurpriseProgramFromDeck();
              if (ok) onFocusMyMat();
            }}
            style={{
              background: 'linear-gradient(145deg, #2B2620 0%, #1E1B18 100%)',
              border: '2px dashed #F59E0B',
              borderRadius: '8px',
              padding: '9px 11px',
              cursor: canSwapMarket ? 'pointer' : 'not-allowed',
              opacity: canSwapMarket ? 1 : 0.72,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              color: '#FAF6EE'
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '9px', fontWeight: '800', color: '#FCD34D', fontFamily: 'monospace' }}>
                  PROGRAM DECK
                </span>
                <span style={{ fontSize: '9px', fontWeight: '900', color: '#FCD34D', border: '1px solid #F59E0B', padding: '1px 5px', borderRadius: '3px', fontFamily: 'monospace' }}>
                  {programDeckCount}
                </span>
              </div>
              <div style={{ fontSize: '12px', fontWeight: '900', fontFamily: 'monospace', marginTop: '4px' }}>
                🎲 {language === 'en' ? 'Draw Surprise' : 'Compra Surpresa'}
              </div>
              <div style={{ fontSize: '9.5px', color: '#D6CBB8', marginTop: '2px', lineHeight: 1.3 }}>
                {language === 'en' ? 'Draw face-down from top of deck' : 'Puxe carta fechada do topo'}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', fontSize: '9.5px', fontWeight: '900', color: '#F59E0B', fontFamily: 'monospace', borderTop: '1px solid rgba(255,255,255,0.15)', paddingTop: '5px' }}>
              {language === 'en' ? 'DRAW' : 'PUXAR'} →
            </div>
          </div>
        </div>
      </div>

      {/* MODAL DE DETALHES DO MARCO ESPECIAL CLICADO NO TABULEIRO */}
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
