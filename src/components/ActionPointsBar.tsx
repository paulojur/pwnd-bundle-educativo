import React, { useState } from 'react';
import { useBoardGame } from '../context/BoardGameContext';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedPlayerName } from '../i18n/cardTranslations';
import { Search, Send, SkipForward, Award, Dices, UserCheck, Clock, FileText, AlertCircle, Sparkles } from 'lucide-react';
import { soundFx } from '../utils/audio';
import { BountyLedgerModal } from './BountyLedgerModal';

export const ActionPointsBar: React.FC = () => {
  const [isLedgerOpen, setIsLedgerOpen] = useState(false);
  const [phishingPickerOpen, setPhishingPickerOpen] = useState(false);
  const [selectedPhishCardId, setSelectedPhishCardId] = useState<string>('');
  const { language, t } = useLanguage();
  const {
    playerScore,
    bountyLedger,
    isMyTurn,
    activePlayerRole,
    myRole,
    setMyRole,
    currentPlayer,
    allPlayers,
    playerCount,
    actionVarrer,
    actionReportar,
    triggerManualDiceRoll,
    endTurn,
    needsDiscard,
    pendingTurnAdvance,
    actionsRemaining,
    deployedExploits,
    playerSafeguardSlot,
    actionSocialPhishing,
    gameMode,
    roomCode
  } = useBoardGame();

  const myDeployedExploits = deployedExploits.filter(e => e.playerId === myRole);
  const myExploitsCount = myDeployedExploits.length;
  const hasNoisyOnTable = myDeployedExploits.some(e => e.card.isNoisy);
  const phishingOpponents = allPlayers.slice(0, playerCount).filter(p => p.id !== myRole && p.hand.length > 0);

  return (
    <div style={{ marginBottom: '22px' }}>
      {/* BARRA DE TURNO E PONTOS DE AÇÃO (3 AP) */}
      <div
        style={{
          background: isMyTurn ? '#FAF6EE' : '#F1E9DC',
          border: '2.5px solid #2B2620',
          borderRadius: '10px',
          padding: '12px 18px',
          marginBottom: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          boxShadow: isMyTurn ? '0 4px 14px rgba(0,0,0,0.15)' : 'none'
        }}
      >
        {/* Identificação de Turno */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: isMyTurn ? '#16A34A' : '#64748B',
              border: '2px solid #2B2620',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff'
            }}
          >
            {isMyTurn ? <UserCheck size={18} /> : <Clock size={18} />}
          </div>
          <div>
            <div style={{ fontSize: '9.5px', color: '#685F53', textTransform: 'uppercase', fontFamily: 'monospace', fontWeight: '700' }}>
              {t('turn.officialRule')}
            </div>
            <div style={{ fontSize: '14px', fontWeight: '900', color: isMyTurn ? '#166534' : '#475569', fontFamily: 'monospace', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {isMyTurn ? (
                `🟢 ${t('turn.yourTurn')}`
              ) : (
                <>
                  <span>⏳ {t('turn.waitingTurn', { name: getLocalizedPlayerName(allPlayers.find(p => p.id === activePlayerRole)?.name || activePlayerRole, language) })}</span>
                  {gameMode !== 'lan' && !roomCode && (
                    <button
                      onClick={() => {
                        soundFx.playClick();
                        setMyRole(activePlayerRole);
                      }}
                      title={language === 'en' ? 'Switch perspective to control the active turn player' : 'Alterna sua visão para controlar o jogador da vez'}
                      style={{
                        padding: '3px 8px',
                        background: '#2B2620',
                        color: '#FAF6EE',
                        border: 'none',
                        borderRadius: '4px',
                        fontSize: '10.5px',
                        fontWeight: '800',
                        fontFamily: 'monospace',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      {t('turn.playAs', { name: getLocalizedPlayerName(allPlayers.find(p => p.id === activePlayerRole)?.name, language).split(' ')[0] || 'Next' })}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* PIPS DE PONTOS DE AÇÃO (AP TRACKER) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: '#FFFFFF',
              border: '1.5px solid #2B2620',
              borderRadius: '6px',
              padding: '6px 12px'
            }}
          >
            <span style={{ fontSize: '11px', fontFamily: 'monospace', fontWeight: '800', color: '#1E1B18' }}>
              {t('turn.actions')}
            </span>
            <div style={{ display: 'flex', gap: '5px' }}>
              {[1, 2, 3].map(ap => {
                const isAvailable = ap <= actionsRemaining;
                return (
                  <div
                    key={ap}
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      background: isAvailable ? '#16A34A' : '#D1D5DB',
                      border: '1.5px solid #2B2620',
                      boxShadow: isAvailable ? '0 1px 3px rgba(22, 163, 74, 0.4)' : 'none'
                    }}
                    title={language === 'en' ? `Action ${ap} of 3 ${isAvailable ? '(Available)' : '(Spent)'}` : `Ação ${ap} de 3 ${isAvailable ? '(Disponível)' : '(Gasta)'}`}
                  />
                );
              })}
            </div>
            <span style={{ fontSize: '12px', fontWeight: '900', fontFamily: 'monospace', color: actionsRemaining > 0 ? '#166534' : '#B91C1C' }}>
              {actionsRemaining}/3
            </span>
          </div>

          <div style={{ fontSize: '11px', color: '#685F53', fontFamily: 'monospace' }}>
            {t('turn.localSeat')} <strong style={{ color: currentPlayer?.color || '#166534' }}>{getLocalizedPlayerName(currentPlayer?.name || myRole, language)}</strong>
          </div>
        </div>
      </div>

      {/* PAINEL DE BOTÕES DE AÇÃO TABLETOP */}
      <div
        style={{
          background: '#FAF6EE',
          border: '2px solid #2B2620',
          borderRadius: '10px',
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
        }}
      >
        {/* BOUNTY SCORE & EXTRATO */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              background: '#ECFDF5',
              border: '1.5px solid #059669',
              borderRadius: '8px',
              padding: '6px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Award size={20} color="#059669" />
            <div>
              <div style={{ fontSize: '9.5px', color: '#065F46', textTransform: 'uppercase', fontFamily: 'monospace', fontWeight: '700' }}>
                {t('turn.accumulatedBounty')} ({t('turn.goal')})
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '18px', fontWeight: '900', color: '#047857', fontFamily: 'monospace' }}>
                  ${playerScore.toLocaleString(language === 'en' ? 'en-US' : 'pt-BR')}
                </span>
                <button
                  onClick={() => { soundFx.playClick(); setIsLedgerOpen(true); }}
                  title={t('turn.ledger')}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #059669',
                    borderRadius: '4px',
                    padding: '2px 8px',
                    color: '#065F46',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '9.5px',
                    fontFamily: 'monospace',
                    fontWeight: '800'
                  }}
                >
                  <FileText size={11} /> {t('turn.ledger')}
                </button>
              </div>
            </div>
          </div>

          <div style={{ fontSize: '11px', color: '#685F53', fontFamily: 'monospace', borderLeft: '1px solid #D6CBB8', paddingLeft: '12px' }}>
            {t('turn.exploitsOnTarget')} <strong style={{ color: myExploitsCount > 0 ? '#B45309' : '#685F53' }}>{myExploitsCount} / 3</strong>
            {playerSafeguardSlot && <span style={{ marginLeft: '10px', color: '#047857' }}>🛡️ {t('turn.bypassReady')}</span>}
          </div>
        </div>

        {/* BOTÕES DAS 4 AÇÕES PRINCIPAIS */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          {needsDiscard && (
            <div style={{ background: '#FEE2E2', border: '1.5px solid #B91C1C', color: '#991B1B', padding: '6px 14px', borderRadius: '6px', fontSize: '11px', fontWeight: '900', fontFamily: 'monospace' }}>
              ⚠️ {language === 'en' ? 'HAND LIMIT: discard down to the limit before ending your turn!' : 'LIMITE DE MÃO: descarte até o limite para encerrar o turno!'}
            </div>
          )}

          {isMyTurn && actionsRemaining === 0 && myExploitsCount > 0 && !pendingTurnAdvance && (
            <div style={{ background: '#FEF3C7', border: '1.5px solid #D97706', color: '#92400E', padding: '6px 14px', borderRadius: '6px', fontSize: '11px', fontWeight: '900', fontFamily: 'monospace' }}>
              🎲 {hasNoisyOnTable
                ? (language === 'en' ? 'All 3 actions spent! Pass turn to resolve Noisy Patch (2D6).' : 'Suas 3 Ações terminaram! Encerre o turno para rolar o Patch Noisy (2D6).')
                : (language === 'en' ? 'All 3 actions spent! Pass turn to resolve Stealth Patch (3D6).' : 'Suas 3 Ações terminaram! Encerre o turno para rolar o Patch Stealth (3D6).')}
            </div>
          )}

          {isMyTurn && actionsRemaining === 0 && myExploitsCount === 0 && !pendingTurnAdvance && (
            <div style={{ background: '#DCFCE7', border: '1.5px solid #166534', color: '#166534', padding: '6px 14px', borderRadius: '6px', fontSize: '11px', fontWeight: '900', fontFamily: 'monospace' }}>
              🕶️ {language === 'en' ? '3 Actions spent! Pass turn in Stealth Mode to remove 1 Alert token (🐞).' : '3 Ações gastas! Passe o turno no Modo Furtivo para remover 1 Alerta (🐞).'}
            </div>
          )}

          {/* 1. RECON (1 AP) -> COMPRA 2 CARTAS */}
          <button
            onClick={() => { soundFx.playClick(); actionVarrer(); }}
            disabled={!isMyTurn || pendingTurnAdvance || actionsRemaining < 1}
            title={t('actions.reconTooltip')}
            style={{
              padding: '10px 16px',
              background: isMyTurn && !pendingTurnAdvance && actionsRemaining >= 1 ? '#0284C7' : '#E2E8F0',
              color: isMyTurn && !pendingTurnAdvance && actionsRemaining >= 1 ? '#FFFFFF' : '#94A3B8',
              border: '1.5px solid #2B2620',
              borderRadius: '6px',
              fontWeight: '900',
              fontFamily: 'monospace',
              fontSize: '12px',
              cursor: isMyTurn && !pendingTurnAdvance && actionsRemaining >= 1 ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: isMyTurn && !pendingTurnAdvance && actionsRemaining >= 1 ? '0 2px 5px rgba(2, 132, 199, 0.3)' : 'none'
            }}
          >
            <Search size={15} /> {t('actions.recon')}
          </button>

          {/* Dica de Exploit */}
          <div
            style={{
              padding: '8px 12px',
              background: '#F1E9DC',
              border: '1px dashed #A89D8B',
              borderRadius: '6px',
              fontSize: '10px',
              fontFamily: 'monospace',
              color: '#685F53'
            }}
          >
            {language === 'en' ? '2. EXPLOIT (1 AP): Deploy from hand ⬇️' : '2. EXPLOIT (1 AP): Baixe da mão ⬇️'}
          </div>

          {/* 3. REPORT (2 AP) */}
          <button
            onClick={() => { soundFx.playClick(); actionReportar(); }}
            disabled={!isMyTurn || pendingTurnAdvance || actionsRemaining < 2 || myExploitsCount === 0}
            title={myExploitsCount === 0 ? (language === 'en' ? 'You need at least 1 active exploit on table to report!' : 'Você precisa ter pelo menos 1 Exploit na mesa para reportar!') : t('actions.reportTooltip')}
            style={{
              padding: '10px 18px',
              background: isMyTurn && !pendingTurnAdvance && actionsRemaining >= 2 && myExploitsCount > 0 ? '#16A34A' : '#E2E8F0',
              color: isMyTurn && !pendingTurnAdvance && actionsRemaining >= 2 && myExploitsCount > 0 ? '#FFFFFF' : '#94A3B8',
              border: '1.5px solid #2B2620',
              borderRadius: '6px',
              fontWeight: '900',
              fontFamily: 'monospace',
              fontSize: '12px',
              cursor: isMyTurn && !pendingTurnAdvance && actionsRemaining >= 2 && myExploitsCount > 0 ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: isMyTurn && !pendingTurnAdvance && actionsRemaining >= 2 && myExploitsCount > 0 ? '0 2px 6px rgba(22, 163, 74, 0.4)' : 'none'
            }}
          >
            <Send size={15} /> {t('actions.report')}
          </button>

          {/* Habilidade Social Engineer (Phishing — abre seletor de carta + vítima) */}
          {currentPlayer?.archetype?.id?.includes('social-engineer') && (
            <button
              onClick={() => {
                soundFx.playClick();
                if (phishingOpponents.length === 0) {
                  alert(language === 'en' ? 'No opponent has cards in hand for Phishing!' : 'Nenhum oponente possui cartas na mão para o Phishing!');
                  return;
                }
                setSelectedPhishCardId(currentPlayer.hand[0]?.id || '');
                setPhishingPickerOpen(true);
              }}
              disabled={!isMyTurn || pendingTurnAdvance || actionsRemaining < 1 || currentPlayer.hand.length === 0}
              title={language === 'en' ? 'Phishing: Choose 1 card from your hand to give and pull 1 random card from the chosen opponent' : 'Phishing: Escolha 1 carta da sua mão para entregar e puxar 1 carta aleatória do oponente escolhido'}
              style={{
                padding: '10px 14px',
                background: isMyTurn && !pendingTurnAdvance && actionsRemaining >= 1 && currentPlayer.hand.length > 0 ? '#EC4899' : '#E2E8F0',
                color: isMyTurn && !pendingTurnAdvance && actionsRemaining >= 1 && currentPlayer.hand.length > 0 ? '#FFFFFF' : '#94A3B8',
                border: '1.5px solid #2B2620',
                borderRadius: '6px',
                fontWeight: '800',
                fontFamily: 'monospace',
                fontSize: '11px',
                cursor: isMyTurn && !pendingTurnAdvance && actionsRemaining >= 1 && currentPlayer.hand.length > 0 ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              🎭 Phishing (1 AP)
            </button>
          )}

          {/* Simulação de Teste D6 */}
          <button
            onClick={() => { soundFx.playClick(); triggerManualDiceRoll(); }}
            title={t('actions.diceRollTooltip')}
            style={{
              padding: '10px 14px',
              background: '#FAF6EE',
              color: '#7C3AED',
              border: '1.5px solid #7C3AED',
              borderRadius: '6px',
              fontWeight: '800',
              fontFamily: 'monospace',
              fontSize: '11px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '5px'
            }}
          >
            <Dices size={14} /> {t('actions.diceRoll')}
          </button>

          {/* Passar Turno */}
          <button
            onClick={() => { soundFx.playClick(); endTurn(); }}
            disabled={!isMyTurn || needsDiscard}
            title={t('actions.endTurnTooltip')}
            style={{
              padding: '10px 16px',
              background: isMyTurn && actionsRemaining === 0 ? '#B45309' : '#2B2620',
              color: '#FAF6EE',
              border: '1.5px solid #2B2620',
              borderRadius: '6px',
              fontWeight: '900',
              fontFamily: 'monospace',
              fontSize: '12px',
              cursor: isMyTurn && !needsDiscard ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: isMyTurn && actionsRemaining === 0 ? '0 2px 8px rgba(180, 83, 9, 0.4)' : 'none'
            }}
          >
            <SkipForward size={14} />
            {actionsRemaining === 0
              ? (myExploitsCount > 0 
                  ? (language === 'en' ? 'Pass Turn & Roll Patch 🎲' : 'Passar Turno & Rolar Patch 🎲')
                  : (language === 'en' ? 'Pass Turn (Stealth) 🕶️' : 'Passar Turno (Furtivo) 🕶️'))
              : (language === 'en' ? 'Pass Turn ⏩' : 'Passar Turno ⏩')}
          </button>
        </div>
      </div>

      {phishingPickerOpen && (
        <div
          onClick={() => setPhishingPickerOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '460px',
              width: '92%',
              maxHeight: '88dvh',
              overflowY: 'auto',
              padding: '22px',
              background: '#FAF6EE',
              border: '2.5px solid #BE185D',
              borderRadius: '12px',
              boxShadow: '0 16px 40px rgba(0,0,0,0.45)',
              color: '#1E1B18',
              fontFamily: 'monospace'
            }}
          >
            <h3 style={{ fontSize: '15px', fontWeight: '900', color: '#BE185D', margin: '0 0 10px 0' }}>
              🎭 {language === 'en' ? 'PHISHING (1 AP): CHOOSE CARD & TARGET' : 'PHISHING (1 AP): ESCOLHA CARTA E VÍTIMA'}
            </h3>
            <div style={{ fontSize: '11px', fontWeight: '800', color: '#4B4337', marginBottom: '6px' }}>
              {language === 'en' ? '1. Select card to give from your hand:' : '1. Selecione qual carta da sua mão entregar:'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginBottom: '14px', maxHeight: '160px', overflowY: 'auto' }}>
              {currentPlayer.hand.map(c => {
                const active = selectedPhishCardId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => { soundFx.playClick(); setSelectedPhishCardId(c.id); }}
                    style={{
                      padding: '7px 10px',
                      textAlign: 'left',
                      background: active ? '#FCE7F3' : '#FFFFFF',
                      border: active ? '2px solid #BE185D' : '1px solid #D6CBB8',
                      borderRadius: '6px',
                      fontFamily: 'monospace',
                      fontSize: '11px',
                      fontWeight: active ? '900' : '700',
                      cursor: 'pointer'
                    }}
                  >
                    {active ? '✓ ' : ''}{c.icon} {c.name} {c.vulnClass ? `[${c.vulnClass}]` : ''}
                  </button>
                );
              })}
            </div>
            <div style={{ fontSize: '11px', fontWeight: '800', color: '#4B4337', marginBottom: '6px' }}>
              {language === 'en' ? '2. Pick victim opponent:' : '2. Escolha o oponente alvo:'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' }}>
              {phishingOpponents.map(opp => (
                <button
                  key={opp.id}
                  type="button"
                  disabled={!selectedPhishCardId}
                  onClick={() => {
                    soundFx.playClick();
                    actionSocialPhishing?.(selectedPhishCardId, opp.id);
                    setPhishingPickerOpen(false);
                  }}
                  style={{
                    padding: '9px 12px',
                    background: '#FFFFFF',
                    border: `2px solid ${opp.color || '#2B2620'}`,
                    borderRadius: '7px',
                    cursor: selectedPhishCardId ? 'pointer' : 'not-allowed',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontFamily: 'monospace',
                    fontWeight: '900',
                    fontSize: '11.5px',
                    color: opp.color || '#1E1B18'
                  }}
                >
                  <span>{getLocalizedPlayerName(opp.name, language)}</span>
                  <span style={{ color: '#4B4337', fontSize: '10.5px' }}>🃏 {opp.hand.length} →</span>
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setPhishingPickerOpen(false)}
                style={{ padding: '7px 14px', background: '#E2D7C5', border: '1.5px solid #2B2620', borderRadius: '6px', fontWeight: '800', fontSize: '11px', fontFamily: 'monospace', cursor: 'pointer' }}
              >
                {language === 'en' ? 'Cancel' : 'Cancelar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isLedgerOpen && (
        <BountyLedgerModal
          isOpen={isLedgerOpen}
          onClose={() => setIsLedgerOpen(false)}
          ledger={bountyLedger}
          totalCash={playerScore}
        />
      )}
    </div>
  );
};
