import React, { useState, useEffect } from 'react';
import { useBoardGame, PlayerRoleId } from '../context/BoardGameContext';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getLocalizedPlayerName,
  getLocalizedArchetype,
  getLocalizedProgram,
  getLocalizedCardDescription,
  getLocalizedTechnicalReference,
  getLocalizedScopeBadge,
  getLocalizedEvent,
  getLocalizedMilestone
} from '../i18n/cardTranslations';
import { CardV2, getClassBadgeInfo } from '../data/cardsDataV2';
import { checkCardScopeV14, BOUNTY_MILESTONES, BountyMilestone } from '../utils/gameRulesV14';
import { PlayerMatData } from './PlayerMat';
import { BountyLedgerModal } from './BountyLedgerModal';
import { HoneycombBountyTrack } from './HoneycombBountyTrack';
import { soundFx } from '../utils/audio';
import {
  Menu,
  X,
  Search,
  Send,
  SkipForward,
  Layers,
  Users,
  ShieldCheck,
  Bug,
  RefreshCw,
  Trash2,
  Globe,
  LogOut,
  Activity,
  HelpCircle,
  BookOpen,
  Dices,
  FileText,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Monitor,
  Lock,
  ExternalLink,
  LayoutGrid,
  List
} from 'lucide-react';

interface MobileGameLayoutProps {
  humanPlayerData: PlayerMatData;
  onOpenProgramSelector: () => void;
  onOpenMultiplayer: () => void;
  onOpenPlayerAid: () => void;
  onOpenObserver: () => void;
  onLeaveRoom: () => void;
  onForceDesktop?: () => void;
}

type MobileTabId = 'board' | 'hand' | 'market' | 'players';

export const MobileGameLayout: React.FC<MobileGameLayoutProps> = ({
  humanPlayerData,
  onOpenProgramSelector,
  onOpenMultiplayer,
  onOpenPlayerAid,
  onOpenObserver,
  onLeaveRoom,
  onForceDesktop
}) => {
  const { language, setLanguage, t } = useLanguage();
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
    setPlayerCount,
    actionVarrer,
    actionReportar,
    actionInfiltrar,
    triggerManualDiceRoll,
    endTurn,
    needsDiscard,
    pendingTurnAdvance,
    awaitingProgramPick,
    actionsRemaining,
    deployedExploits,
    playerSafeguardSlot,
    playerCveProtection,
    playerHand,
    playerActiveTools,
    playerActiveProgram,
    playerArchetype,
    discardCardFromHand,
    recycleHandCards,
    moveCardToToolsRack,
    moveCardToDefuseSlot,
    recycledThisTurn,
    pendingToolInstall,
    cancelToolInstall,
    confirmToolInstall,
    dynamicMaxHandSize,
    freeExploitDeploysRemaining,
    currentScopeOptions,
    actionSocialPhishing,
    activateInstalledTool,
    programMarket,
    programDeckCount,
    selectNewProgram,
    drawSurpriseProgramFromDeck,
    mainDeckCount,
    toolDeckCount,
    eventDeckCount,
    currentTurn,
    gameMode,
    roomCode,
    resetBoardGame,
    auditLogs,
    alertaTokens,
    reputacaoTokens
  } = useBoardGame();

  const [activeTab, setActiveTab] = useState<MobileTabId>('board');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [ledgerOpen, setLedgerOpen] = useState<boolean>(false);
  const [manualModalOpen, setManualModalOpen] = useState<boolean>(false);
  const [handViewStyle, setHandViewStyle] = useState<'carousel' | 'list'>('carousel');
  const [selectedRecycleIds, setSelectedRecycleIds] = useState<string[]>([]);
  const [phishingModalCardId, setPhishingModalCardId] = useState<string | null>(null);
  const [archetypeExpanded, setArchetypeExpanded] = useState<boolean>(false);
  const [boardPhotoExpanded, setBoardPhotoExpanded] = useState<boolean>(false);
  const [activeMilestoneModal, setActiveMilestoneModal] = useState<BountyMilestone | null>(null);
  const [quickToast, setQuickToast] = useState<{ text: string; actionLabel?: string; onAction?: () => void } | null>(null);

  const locale = language === 'en' ? 'en-US' : 'pt-BR';
  const currentRound = currentTurn || 1;
  const myExploitsCount = deployedExploits.filter(e => e.playerId === myRole).length;
  const isPendingProgram = !playerActiveProgram;

  // Limpa cartas selecionadas p/ reciclagem que saíram da mão
  useEffect(() => {
    setSelectedRecycleIds(prev => prev.filter(id => playerHand.some(c => c.id === id)));
  }, [playerHand]);

  // Se entrar em modo de instalar tool ou estourar limite de mão, facilita levando ou avisando
  useEffect(() => {
    if (pendingToolInstall) {
      setActiveTab('hand');
    }
  }, [pendingToolInstall]);

  // Auto-dismiss para avisos rápidos de toque
  useEffect(() => {
    if (!quickToast) return;
    const timer = setTimeout(() => setQuickToast(null), 3500);
    return () => clearTimeout(timer);
  }, [quickToast]);

  const showToast = (text: string, actionLabel?: string, onAction?: () => void) => {
    setQuickToast({ text, actionLabel, onAction });
  };

  const checkScopeStatus = (card: CardV2) =>
    checkCardScopeV14(card, playerActiveProgram, playerArchetype, playerActiveTools, currentScopeOptions);

  const toggleRecycleSelect = (cardId: string) => {
    soundFx.playClick();
    setSelectedRecycleIds(prev => {
      if (prev.includes(cardId)) return prev.filter(id => id !== cardId);
      if (prev.length >= 2) return [prev[1], cardId];
      return [...prev, cardId];
    });
  };

  const handleRecycleConfirm = () => {
    if (selectedRecycleIds.length !== 2 || recycledThisTurn || !isMyTurn) return;
    const [id1, id2] = selectedRecycleIds;
    if (!playerHand.some(c => c.id === id1) || !playerHand.some(c => c.id === id2) || id1 === id2) {
      setSelectedRecycleIds([]);
      return;
    }
    soundFx.playClick();
    recycleHandCards(id1, id2);
    setSelectedRecycleIds([]);
    showToast(language === 'en' ? '♻️ 2:1 Recycle completed! +1 new card drawn.' : '♻️ Reciclagem 2:1 concluída! +1 carta nova na mão.');
  };

  const handlePlayCard = (card: CardV2) => {
    if (!isMyTurn) {
      showToast(language === 'en' ? '⏳ Wait for your turn to play cards!' : '⏳ Aguarde a sua vez para jogar cartas!');
      return;
    }
    if (card.type === 'exploit') {
      const ok = actionInfiltrar(card.id);
      if (ok) {
        showToast(
          language === 'en' ? `💉 "${card.name}" deployed onto the table!` : `💉 "${card.name}" baixada na mesa!`,
          language === 'en' ? 'View Board' : 'Ver Mesa',
          () => setActiveTab('board')
        );
      }
    } else if (card.type === 'tool') {
      moveCardToToolsRack(card.id);
    } else if (card.type === 'defuse') {
      const ok = moveCardToDefuseSlot(card.id);
      if (ok) {
        showToast(
          language === 'en' ? `🛡️ Safeguard "${card.name}" armed!` : `🛡️ Safeguard "${card.name}" armada!`,
          language === 'en' ? 'View Board' : 'Ver Mesa',
          () => setActiveTab('board')
        );
      }
    }
    setSelectedRecycleIds([]);
  };

  const handleReconTap = () => {
    if (!isMyTurn) {
      showToast(language === 'en' ? '⏳ Wait for your turn!' : '⏳ Aguarde sua vez de jogar!');
      return;
    }
    if (pendingTurnAdvance) {
      showToast(language === 'en' ? '⚠️ Discard excess cards to end your turn!' : '⚠️ Descarte o excesso de cartas para concluir o turno!');
      return;
    }
    if (actionsRemaining < 1) {
      showToast(language === 'en' ? '⚠️ No Action Points remaining! Pass your turn.' : '⚠️ Sem ações restantes! Passe o turno.');
      return;
    }
    soundFx.playClick();
    const drawnCount = actionVarrer();
    if (drawnCount > 0) {
      showToast(
        language === 'en' ? `🔍 Recon (+${drawnCount} cards drawn to Hand!)` : `🔍 Recon (+${drawnCount} cartas compradas na Mão!)`,
        language === 'en' ? 'Open Hand' : 'Ver Mão',
        () => setActiveTab('hand')
      );
    }
  };

  const handleReportTap = () => {
    if (!isMyTurn) {
      showToast(language === 'en' ? '⏳ Wait for your turn!' : '⏳ Aguarde sua vez de jogar!');
      return;
    }
    if (myExploitsCount === 0) {
      showToast(
        language === 'en' ? '⚠️ Deploy at least 1 Exploit onto the table before Reporting!' : '⚠️ Baixe pelo menos 1 Exploit na mesa antes de Reportar!',
        language === 'en' ? 'Go to Hand' : 'Ir p/ Mão',
        () => setActiveTab('hand')
      );
      return;
    }
    if (actionsRemaining < 2) {
      showToast(language === 'en' ? '⚠️ Report requires 2 Action Points (2 AP)!' : '⚠️ O Report exige 2 Pontos de Ação (2 AP)!');
      return;
    }
    soundFx.playClick();
    actionReportar();
  };

  const handlePassTurnTap = () => {
    if (!isMyTurn) {
      showToast(language === 'en' ? '⏳ Wait for your turn!' : '⏳ Aguarde sua vez de jogar!');
      return;
    }
    if (needsDiscard) {
      setActiveTab('hand');
      showToast(
        language === 'en'
          ? `⚠️ Discard ${playerHand.length - dynamicMaxHandSize} card(s) to respect hand limit first!`
          : `⚠️ Descarte ${playerHand.length - dynamicMaxHandSize} carta(s) até o limite antes de passar!`
      );
      return;
    }
    soundFx.playClick();
    endTurn();
  };

  const locArch = getLocalizedArchetype(humanPlayerData.archetype, language);
  const locProg = getLocalizedProgram(humanPlayerData.currentProgram, language);
  const activeTurnPlayerObj = allPlayers.find(p => p.id === activePlayerRole);
  const activeTurnName = getLocalizedPlayerName(activeTurnPlayerObj?.name || activePlayerRole, language);

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        paddingBottom: '126px', // Espaço seguro p/ Action Bar + Bottom Tabs
        fontFamily: 'var(--font-sans, sans-serif)'
      }}
    >
      {/* ═══════════════════════════════════════════════════════════════════
          1. STICKY TOP HUD COMPACTO
      ═══════════════════════════════════════════════════════════════════ */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 900,
          background: '#FAF6EE',
          borderBottom: '2px solid #2B2620',
          boxShadow: '0 3px 12px rgba(0,0,0,0.14)'
        }}
      >
        {/* LINHA 1: TURNO + PIPS DE AP + RODADA + BOTÃO MENU */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 12px',
            gap: '8px',
            background: isMyTurn ? '#ECFDF5' : '#F5EFEB',
            borderBottom: '1px solid #E2D7C5'
          }}
        >
          {/* Indicador de Turno + Troca rápida no Solo/Hotseat */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flex: 1 }}>
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: isMyTurn ? '#16A34A' : '#64748B',
                flexShrink: 0,
                boxShadow: isMyTurn ? '0 0 6px rgba(22, 163, 74, 0.7)' : 'none'
              }}
            />
            <span
              style={{
                fontSize: '12px',
                fontWeight: 900,
                fontFamily: 'monospace',
                color: isMyTurn ? '#166534' : '#334155',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {isMyTurn
                ? (language === 'en' ? 'YOUR TURN' : 'SUA VEZ')
                : `${activeTurnName.split(' ')[0]} ${activeTurnName.split(' ')[1] || ''}`}
            </span>

            {!isMyTurn && gameMode !== 'lan' && !roomCode && (
              <button
                onClick={() => {
                  soundFx.playClick();
                  setMyRole(activePlayerRole);
                }}
                style={{
                  padding: '3px 7px',
                  background: '#2B2620',
                  color: '#FAF6EE',
                  border: 'none',
                  borderRadius: '4px',
                  fontSize: '10px',
                  fontWeight: 800,
                  fontFamily: 'monospace',
                  cursor: 'pointer',
                  flexShrink: 0
                }}
              >
                {language === 'en' ? 'Play ➔' : 'Assumir ➔'}
              </button>
            )}
          </div>

          {/* 3 Pips de Ação + Rodada */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                background: '#FFFFFF',
                border: '1.5px solid #2B2620',
                borderRadius: '999px',
                padding: '3px 8px'
              }}
            >
              {[1, 2, 3].map(ap => {
                const avail = ap <= actionsRemaining;
                return (
                  <span
                    key={ap}
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      background: avail ? '#16A34A' : '#D1D5DB',
                      border: '1px solid #2B2620',
                      display: 'inline-block'
                    }}
                  />
                );
              })}
              <span style={{ fontSize: '11px', fontWeight: 900, fontFamily: 'monospace', color: '#1E1B18', marginLeft: '2px' }}>
                {actionsRemaining}AP
              </span>
            </div>

            <span
              style={{
                fontSize: '10.5px',
                fontWeight: 900,
                fontFamily: 'monospace',
                background: '#FEF3C7',
                color: '#92400E',
                border: '1px solid #D97706',
                borderRadius: '5px',
                padding: '3px 6px'
              }}
            >
              R{currentRound}/10
            </span>

            {/* Botão Menu Gaveta */}
            <button
              onClick={() => {
                soundFx.playClick();
                setDrawerOpen(true);
              }}
              aria-label="Menu"
              style={{
                width: '36px',
                height: '36px',
                background: '#2B2620',
                color: '#FAF6EE',
                border: 'none',
                borderRadius: '7px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                position: 'relative'
              }}
            >
              <Menu size={19} />
              {roomCode && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-3px',
                    right: '-3px',
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    background: '#10B981',
                    border: '2px solid #FAF6EE'
                  }}
                />
              )}
            </button>
          </div>
        </div>

        {/* LINHA 2: BOUNTY ($) + EXPLOITS/DEFESA + TOKENS (🐞 / 🐝) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '6px 12px',
            gap: '8px',
            fontFamily: 'monospace',
            fontSize: '11.5px',
            background: '#FAF6EE'
          }}
        >
          {/* Bounty clicável -> Abre Extrato */}
          <button
            onClick={() => {
              soundFx.playClick();
              setLedgerOpen(true);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              background: '#ECFDF5',
              border: '1.5px solid #059669',
              borderRadius: '6px',
              padding: '4px 8px',
              cursor: 'pointer',
              fontFamily: 'monospace'
            }}
          >
            <span style={{ fontSize: '13px', fontWeight: 900, color: '#047857' }}>
              ${playerScore.toLocaleString(locale)}
            </span>
            <FileText size={12} color="#059669" />
          </button>

          {/* Assento atual colorido */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0 }}>
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: currentPlayer?.color || '#16A34A',
                border: '1px solid #2B2620',
                flexShrink: 0
              }}
            />
            <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#4B4337', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {getLocalizedPlayerName(currentPlayer?.name || myRole, language).split(' ')[0]}
            </span>
          </div>

          {/* Status Rápido: Exploits, Defesa, Alerta, Reputação */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <span style={{ fontWeight: 800, color: myExploitsCount > 0 ? '#B45309' : '#685F53' }}>
              💉{myExploitsCount}/3
            </span>
            {(playerSafeguardSlot || playerCveProtection) && (
              <span style={{ fontWeight: 800, color: '#047857' }}>
                🛡️{(playerSafeguardSlot ? 1 : 0) + (playerCveProtection ? 1 : 0)}
              </span>
            )}
            <span style={{ fontWeight: 900, color: alertaTokens > 0 ? '#B91C1C' : '#685F53' }}>
              🐞{alertaTokens}/2
            </span>
            <span style={{ fontWeight: 900, color: '#B45309' }}>
              🐝{reputacaoTokens}
            </span>
          </div>
        </div>

        {/* BANNERS DE ALERTA DE FLUXO (APENAS QUANDO ATIVOS) */}
        {needsDiscard && !pendingToolInstall && (
          <div
            onClick={() => setActiveTab('hand')}
            style={{
              background: '#FEE2E2',
              borderTop: '1.5px solid #DC2626',
              padding: '7px 12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              fontFamily: 'monospace',
              fontSize: '11px',
              fontWeight: 900,
              color: '#991B1B',
              cursor: 'pointer'
            }}
          >
            <span>
              ⚠️ {language === 'en'
                ? `HAND LIMIT: Discard ${playerHand.length - dynamicMaxHandSize} card(s)!`
                : `LIMITE DE MÃO: Descarte ${playerHand.length - dynamicMaxHandSize} carta(s)!`}
            </span>
            {activeTab !== 'hand' && (
              <span style={{ background: '#DC2626', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontSize: '10px', flexShrink: 0 }}>
                {language === 'en' ? 'Open Hand ➔' : 'Abrir Mão ➔'}
              </span>
            )}
          </div>
        )}

        {pendingToolInstall && (
          <div
            style={{
              background: '#E0F2FE',
              borderTop: '1.5px solid #0284C7',
              padding: '7px 12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              fontFamily: 'monospace',
              fontSize: '11px',
              fontWeight: 800,
              color: '#0369A1'
            }}
          >
            <span>
              🔧 {language === 'en'
                ? `Installing [${pendingToolInstall.name}]: Pick 1 card to sacrifice`
                : `Instalando [${pendingToolInstall.name}]: Escolha 1 carta p/ pagar`}
            </span>
            <button
              onClick={() => {
                soundFx.playClick();
                cancelToolInstall();
              }}
              style={{
                background: '#B91C1C',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                padding: '4px 8px',
                fontSize: '10px',
                fontWeight: 900,
                fontFamily: 'monospace',
                cursor: 'pointer',
                flexShrink: 0
              }}
            >
              {language === 'en' ? 'Cancel' : 'Cancelar'}
            </button>
          </div>
        )}

        {freeExploitDeploysRemaining > 0 && (
          <div
            style={{
              background: '#DCFCE7',
              borderTop: '1px solid #16A34A',
              padding: '5px 12px',
              fontFamily: 'monospace',
              fontSize: '10.5px',
              fontWeight: 900,
              color: '#166534',
              textAlign: 'center'
            }}
          >
            ⚡ {language === 'en'
              ? `BONUS ACTIVE: Deploy +${freeExploitDeploysRemaining} exploit(s) from Hand for 0 AP!`
              : `BÔNUS ATIVO: Baixe +${freeExploitDeploysRemaining} exploit(s) da Mão por 0 AP!`}
          </div>
        )}
      </header>

      {/* TOAST RÁPIDO DE FEEDBACK TOUCH */}
      {quickToast && (
        <div
          style={{
            position: 'fixed',
            bottom: '132px',
            left: '12px',
            right: '12px',
            zIndex: 940,
            background: '#1E293B',
            color: '#F8FAFC',
            border: '1.5px solid #38BDF8',
            borderRadius: '8px',
            padding: '10px 12px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            fontFamily: 'monospace',
            fontSize: '11.5px',
            fontWeight: 700
          }}
        >
          <span>{quickToast.text}</span>
          {quickToast.actionLabel && quickToast.onAction && (
            <button
              onClick={() => {
                soundFx.playClick();
                quickToast.onAction?.();
                setQuickToast(null);
              }}
              style={{
                background: '#38BDF8',
                color: '#0F172A',
                border: 'none',
                borderRadius: '5px',
                padding: '5px 10px',
                fontSize: '11px',
                fontWeight: 900,
                fontFamily: 'monospace',
                cursor: 'pointer',
                flexShrink: 0
              }}
            >
              {quickToast.actionLabel}
            </button>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          2. ÁREA PRINCIPAL POR ABAS
      ═══════════════════════════════════════════════════════════════════ */}
      <main style={{ flex: 1, padding: '12px', maxWidth: '680px', width: '100%', margin: '0 auto' }}>
        {/* ─────────────────────────────────────────────────────────────────
            ABA 1: MESA DO JOGADOR (ALVO, EXPLOITS, TOOLS, SAFEGUARD, ARQUÉTIPO)
        ───────────────────────────────────────────────────────────────── */}
        {activeTab === 'board' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* CARD 1: PROGRAMA CORPORATIVO ALVO */}
            <div
              style={{
                background: isPendingProgram ? '#FFFBEB' : '#FAF6EE',
                border: isPendingProgram ? '2px dashed #D97706' : '2px solid #2B2620',
                borderRadius: '10px',
                padding: '12px 14px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '10px', fontWeight: 900, letterSpacing: '1.5px', fontFamily: 'monospace', color: isPendingProgram ? '#B45309' : '#5A5245' }}>
                  🎯 {language === 'en' ? 'ACTIVE CORPORATE TARGET' : 'PROGRAMA ALVO ATUAL'}
                </span>
                {!isPendingProgram && (
                  <span style={{ fontSize: '11px', fontWeight: 900, background: '#D97706', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontFamily: 'monospace' }}>
                    {locProg.bountyRange}
                  </span>
                )}
              </div>

              {isPendingProgram ? (
                <div style={{ textAlign: 'center', padding: '8px 0' }}>
                  <div style={{ fontSize: '12px', fontWeight: 800, color: '#92400E', fontFamily: 'monospace', marginBottom: '8px' }}>
                    {language === 'en' ? 'No corporate target selected!' : 'Nenhum programa corporativo selecionado!'}
                  </div>
                  <button
                    onClick={() => {
                      soundFx.playClick();
                      onOpenProgramSelector();
                    }}
                    style={{
                      width: '100%',
                      minHeight: '44px',
                      background: '#B45309',
                      color: '#FFFFFF',
                      border: '1.5px solid #2B2620',
                      borderRadius: '8px',
                      fontSize: '12.5px',
                      fontWeight: 900,
                      fontFamily: 'monospace',
                      cursor: 'pointer'
                    }}
                  >
                    🛒 {language === 'en' ? 'Choose Corporate Program ➔' : 'Escolher Programa Alvo ➔'}
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ fontSize: '16px', fontWeight: 900, color: '#1E1B18', fontFamily: 'monospace' }}>
                    {locProg.name}
                  </div>
                  <div style={{ fontSize: '11px', color: '#5A5245', fontWeight: 600, marginBottom: '8px' }}>
                    {locProg.companyType}
                  </div>

                  {/* Badges de escopo permitido */}
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginBottom: '10px' }}>
                    {humanPlayerData.currentProgram.allowedClasses === 'ALL' ||
                    (Array.isArray(humanPlayerData.currentProgram.allowedClasses) &&
                      humanPlayerData.currentProgram.allowedClasses.some(c => String(c).includes('ALL'))) ? (
                      <span style={{ fontSize: '10px', fontWeight: 900, background: '#DCFCE7', color: '#166534', border: '1px solid #166534', padding: '3px 7px', borderRadius: '4px', fontFamily: 'monospace' }}>
                        🌐 {language === 'en' ? 'ALL CLASSES IN SCOPE' : 'ESCOPO AMPLO (TODAS)'}
                      </span>
                    ) : (
                      Array.isArray(humanPlayerData.currentProgram.allowedClasses) &&
                      humanPlayerData.currentProgram.allowedClasses.map(c => (
                        <span key={c} style={{ fontSize: '10px', fontWeight: 900, background: '#E0F2FE', color: '#0369A1', border: '1px solid #0369A1', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace' }}>
                          {c}
                        </span>
                      ))
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #E2D7C5', paddingTop: '8px', gap: '8px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 900, color: '#B91C1C', fontFamily: 'monospace' }}>
                      Patch: {locProg.patchSpeed}
                    </span>
                    <button
                      disabled={!isMyTurn || pendingTurnAdvance || actionsRemaining < 1}
                      onClick={() => {
                        soundFx.playClick();
                        onOpenProgramSelector();
                      }}
                      style={{
                        minHeight: '36px',
                        padding: '6px 12px',
                        background: isMyTurn && !pendingTurnAdvance && actionsRemaining >= 1 ? '#FEF3C7' : '#F3F4F6',
                        border: `1.5px solid ${isMyTurn && !pendingTurnAdvance && actionsRemaining >= 1 ? '#D97706' : '#D1D5DB'}`,
                        borderRadius: '6px',
                        color: isMyTurn && !pendingTurnAdvance && actionsRemaining >= 1 ? '#92400E' : '#9CA3AF',
                        fontSize: '11px',
                        fontWeight: 900,
                        fontFamily: 'monospace',
                        cursor: isMyTurn && !pendingTurnAdvance && actionsRemaining >= 1 ? 'pointer' : 'not-allowed'
                      }}
                    >
                      🔄 {language === 'en' ? 'Switch Target (1 AP)' : 'Trocar Alvo (1 AP)'}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* CARD 2: ZONA DE EXPLOITS ARMADOS NA MESA */}
            <div
              style={{
                background: 'rgba(250, 246, 238, 0.92)',
                border: '2px dashed #4A4237',
                borderRadius: '10px',
                padding: '12px 14px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '11px', fontWeight: 900, letterSpacing: '1px', textTransform: 'uppercase', fontFamily: 'monospace', color: '#1E1B18' }}>
                  💉 {t('playerMat.exploitsArea')}
                </span>
                <span style={{ fontSize: '11px', fontWeight: 900, fontFamily: 'monospace', color: humanPlayerData.activeExploits.length > 0 ? '#166534' : '#685F53' }}>
                  {humanPlayerData.activeExploits.length} / 3
                </span>
              </div>

              {humanPlayerData.activeExploits.length === 0 ? (
                <div
                  onClick={() => setActiveTab('hand')}
                  style={{
                    padding: '16px 12px',
                    textAlign: 'center',
                    background: '#FAF6EE',
                    border: '1px solid #E2D7C5',
                    borderRadius: '8px',
                    cursor: 'pointer'
                  }}
                >
                  <Bug size={22} color="#A89D8B" style={{ marginBottom: '4px' }} />
                  <div style={{ fontSize: '12px', color: '#5A5245', fontFamily: 'monospace', fontWeight: 700 }}>
                    {t('playerMat.noExploits')}
                  </div>
                  <div style={{ fontSize: '11px', color: '#0284C7', fontFamily: 'monospace', fontWeight: 800, marginTop: '6px' }}>
                    {language === 'en' ? 'Tap here to open your Hand & deploy ➔' : 'Toque aqui para abrir sua Mão e baixar ➔'}
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {humanPlayerData.activeExploits.map((exploit, idx) => (
                    <div
                      key={`${exploit.id}-${idx}`}
                      style={{
                        background: '#FFFFFF',
                        border: exploit.isNoisy ? '2px solid #EF4444' : '1.5px solid #2B2620',
                        borderRadius: '8px',
                        padding: '10px 12px',
                        boxShadow: '0 2px 5px rgba(0,0,0,0.06)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '10px', fontWeight: 900, fontFamily: 'monospace', color: exploit.isNoisy ? '#B91C1C' : '#047857' }}>
                          [{exploit.vulnClass || 'EXPLOIT'}] • {exploit.isNoisy ? '[NOISY]' : '[STEALTH]'}
                        </span>
                        <span style={{ fontSize: '12px', fontWeight: 900, background: '#DCFCE7', color: '#166534', border: '1px solid #166534', padding: '1px 7px', borderRadius: '4px', fontFamily: 'monospace' }}>
                          +${exploit.points?.toLocaleString(locale)}
                        </span>
                      </div>
                      <div style={{ fontSize: '13.5px', fontWeight: 900, color: '#1E1B18', fontFamily: 'monospace' }}>
                        {exploit.name}
                      </div>
                      <div style={{ fontSize: '10.5px', color: '#5A5245', marginTop: '2px' }}>
                        {getLocalizedTechnicalReference(exploit, language)}
                      </div>
                      {(exploit.simpleDescription || exploit.ptDescription) && (
                        <div
                          style={{
                            marginTop: '6px',
                            background: exploit.isNoisy ? '#FEF2F2' : '#FAF6EE',
                            border: exploit.isNoisy ? '1px solid #FCA5A5' : '1px solid #E2D7C5',
                            borderRadius: '5px',
                            padding: '6px 8px',
                            fontSize: '10.5px',
                            color: exploit.isNoisy ? '#991B1B' : '#2B2620',
                            fontFamily: 'monospace',
                            lineHeight: 1.35
                          }}
                        >
                          {exploit.isNoisy && <strong>{language === 'en' ? 'ACTIVE POWER: ' : 'PODER ATIVO: '}</strong>}
                          {getLocalizedCardDescription(exploit, language)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* CARD 3: EVENTOS ATIVOS NA MESA (DESTACADO QUANDO HOUVER) */}
            {humanPlayerData.activeEvents && humanPlayerData.activeEvents.length > 0 && (
              <div
                style={{
                  background: '#FEF2F2',
                  border: '2px solid #DC2626',
                  borderRadius: '10px',
                  padding: '12px 14px'
                }}
              >
                <div style={{ fontSize: '10.5px', fontWeight: 900, color: '#991B1B', fontFamily: 'monospace', marginBottom: '8px', textTransform: 'uppercase' }}>
                  🚨 {language === 'en' ? 'ACTIVE EVENTS IN PLAY' : 'EVENTOS ATIVOS EM JOGO'} ({humanPlayerData.activeEvents.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {humanPlayerData.activeEvents.map((ev, idx) => {
                    const locEv = getLocalizedEvent(ev, language);
                    return (
                      <div key={idx} style={{ background: '#FFFFFF', border: '1px solid #FCA5A5', borderRadius: '6px', padding: '8px 10px' }}>
                        <div style={{ fontSize: '12.5px', fontWeight: 900, color: '#991B1B', fontFamily: 'monospace' }}>
                          {locEv.name}
                        </div>
                        <div style={{ fontSize: '11px', color: '#1E1B18', marginTop: '3px', lineHeight: 1.35 }}>
                          {locEv.description}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CARD 4: TOOLS RACK (3 SLOTS EMPILHADOS SEM APERTO) */}
            <div
              style={{
                background: '#FAF6EE',
                border: '1.5px solid #2B2620',
                borderRadius: '10px',
                padding: '12px 14px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '10.5px', fontWeight: 900, letterSpacing: '1px', fontFamily: 'monospace', color: '#1E1B18' }}>
                  🛠️ TOOLS RACK
                </span>
                <span style={{ fontSize: '11px', fontWeight: 800, fontFamily: 'monospace', color: '#0369A1' }}>
                  {humanPlayerData.activeTools.length} / 3
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {[0, 1, 2].map(slotIdx => {
                  const tool = humanPlayerData.activeTools[slotIdx];
                  if (!tool) {
                    return (
                      <div
                        key={slotIdx}
                        style={{
                          padding: '7px 10px',
                          border: '1px dashed #C8BFB0',
                          borderRadius: '6px',
                          fontSize: '10.5px',
                          fontFamily: 'monospace',
                          color: '#7E7362',
                          display: 'flex',
                          justifyContent: 'space-between'
                        }}
                      >
                        <span>TOOL {slotIdx + 1}</span>
                        <span>[{t('playerMat.slotAvailable')}]</span>
                      </div>
                    );
                  }

                  const isToolActiveType = tool.toolType === 'ATIVA' || (tool.simpleDescription || '').toUpperCase().includes('[ATIVA]');
                  const isReactiveTool = tool.toolMoment === 'REATIVA' || (tool.toolId || tool.id).startsWith('T-09') || tool.name.includes('Interceptor Pro');

                  return (
                    <div
                      key={slotIdx}
                      style={{
                        background: isToolActiveType ? '#FFFBEB' : '#F0FDF4',
                        border: isToolActiveType ? '1.5px solid #D97706' : '1.5px solid #166534',
                        borderRadius: '8px',
                        padding: '10px 12px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12.5px', fontWeight: 900, fontFamily: 'monospace', color: '#1E1B18' }}>
                          {tool.name}
                        </span>
                        <span
                          style={{
                            fontSize: '9.5px',
                            fontWeight: 900,
                            fontFamily: 'monospace',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            background: isToolActiveType ? '#FEF3C7' : '#DCFCE7',
                            color: isToolActiveType ? '#92400E' : '#166534',
                            border: isToolActiveType ? '1px solid #D97706' : '1px solid #166534'
                          }}
                        >
                          {isReactiveTool
                            ? (language === 'en' ? 'REACTIVE' : 'REATIVA')
                            : isToolActiveType
                            ? (language === 'en' ? 'ACTIVE' : 'ATIVA')
                            : (language === 'en' ? 'PASSIVE' : 'PASSIVA')}
                        </span>
                      </div>

                      <div style={{ fontSize: '11px', color: '#2B2620', lineHeight: 1.35, fontFamily: 'monospace', marginBottom: isToolActiveType && !isReactiveTool ? '8px' : 0 }}>
                        {getLocalizedCardDescription(tool, language)}
                      </div>

                      {isToolActiveType && !isReactiveTool && (
                        <button
                          onClick={() => {
                            soundFx.playClick();
                            activateInstalledTool(tool.id);
                          }}
                          disabled={!isMyTurn}
                          style={{
                            width: '100%',
                            minHeight: '40px',
                            background: isMyTurn ? '#D97706' : '#D1D5DB',
                            color: isMyTurn ? '#FFFFFF' : '#6B7280',
                            border: '1.5px solid #2B2620',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 900,
                            fontFamily: 'monospace',
                            cursor: isMyTurn ? 'pointer' : 'not-allowed'
                          }}
                        >
                          ⚡ {language === 'en' ? 'ACTIVATE TOOL (DISCARDS)' : 'ATIVAR TOOL (DESCARTA)'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* CARD 5: SAFEGUARDS (BYPASS + CVE) */}
            <div
              style={{
                background: '#FAF6EE',
                border: '1.5px solid #2B2620',
                borderRadius: '10px',
                padding: '12px 14px',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '8px'
              }}
            >
              <div
                style={{
                  background: humanPlayerData.hasDefuse ? '#ECFDF5' : '#FFFFFF',
                  border: humanPlayerData.hasDefuse ? '1.5px solid #059669' : '1px dashed #C8BFB0',
                  borderRadius: '6px',
                  padding: '8px'
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: 900, fontFamily: 'monospace', color: humanPlayerData.hasDefuse ? '#065F46' : '#6B7280' }}>
                  🛡️ {humanPlayerData.hasDefuse ? (language === 'en' ? 'Bypass Ready' : 'Bypass Pronto') : 'Bypass [—]'}
                </div>
                <div style={{ fontSize: '9.5px', color: '#4B4337', marginTop: '2px' }}>
                  {language === 'en' ? 'Cancels Patch (+1🐞)' : 'Anula Patch (+1🐞)'}
                </div>
              </div>

              <div
                style={{
                  background: humanPlayerData.hasCve ? '#E0F2FE' : '#FFFFFF',
                  border: humanPlayerData.hasCve ? '1.5px solid #0284C7' : '1px dashed #C8BFB0',
                  borderRadius: '6px',
                  padding: '8px'
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: 900, fontFamily: 'monospace', color: humanPlayerData.hasCve ? '#0369A1' : '#6B7280' }}>
                  📜 {humanPlayerData.hasCve ? (language === 'en' ? 'CVE Active' : 'CVE Ativa') : 'CVE [—]'}
                </div>
                <div style={{ fontSize: '9.5px', color: '#4B4337', marginTop: '2px' }}>
                  {language === 'en' ? 'Blocks bad Event' : 'Anula Evento ruim'}
                </div>
              </div>
            </div>

            {/* CARD 6: ARQUÉTIPO DO JOGADOR (EXPANSÍVEL) */}
            <div
              onClick={() => {
                soundFx.playClick();
                setArchetypeExpanded(!archetypeExpanded);
              }}
              style={{
                background: '#FAF6EE',
                border: '1.5px solid #2B2620',
                borderRadius: '10px',
                padding: '10px 14px',
                cursor: 'pointer'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '22px' }}>{humanPlayerData.archetype.avatarIcon || '🌱'}</span>
                  <div>
                    <div style={{ fontSize: '12.5px', fontWeight: 900, fontFamily: 'monospace', color: '#1E1B18' }}>
                      {locArch.name}
                    </div>
                    {locArch.power && (
                      <div style={{ fontSize: '10px', fontWeight: 800, color: '#B45309', fontFamily: 'monospace' }}>
                        ★ {locArch.power} • {language === 'en' ? 'Max Hand:' : 'Mão Máx:'} {dynamicMaxHandSize}
                      </div>
                    )}
                  </div>
                </div>
                {archetypeExpanded ? <ChevronUp size={18} color="#4B4337" /> : <ChevronDown size={18} color="#4B4337" />}
              </div>

              {archetypeExpanded && (
                <div
                  style={{
                    marginTop: '8px',
                    paddingTop: '8px',
                    borderTop: '1px solid #E2D7C5',
                    fontSize: '11px',
                    color: '#2B2620',
                    lineHeight: 1.4
                  }}
                >
                  {locArch.presentation}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────────
            ABA 2: MÃO DE CARTAS (CARROSSEL TOUCH COM SNAP OU LISTA COMPACTA)
        ───────────────────────────────────────────────────────────────── */}
        {activeTab === 'hand' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Barra de Controle da Mão + Toggle Carrossel/Lista */}
            <div
              style={{
                background: '#FAF6EE',
                border: '1.5px solid #2B2620',
                borderRadius: '10px',
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: '13px', fontWeight: 900, fontFamily: 'monospace', color: '#1E1B18' }}>
                    🃏 {t('playerMat.handTitle')} ({playerHand.length}/{dynamicMaxHandSize})
                  </span>
                </div>

                {/* Alternar Carrossel vs Lista */}
                <div style={{ display: 'flex', background: '#EDE4D4', borderRadius: '6px', padding: '2px', border: '1px solid #2B2620' }}>
                  <button
                    onClick={() => { soundFx.playClick(); setHandViewStyle('carousel'); }}
                    style={{
                      padding: '4px 8px',
                      background: handViewStyle === 'carousel' ? '#2B2620' : 'transparent',
                      color: handViewStyle === 'carousel' ? '#FAF6EE' : '#2B2620',
                      border: 'none',
                      borderRadius: '4px',
                      fontSize: '10px',
                      fontWeight: 800,
                      fontFamily: 'monospace',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      cursor: 'pointer'
                    }}
                  >
                    <LayoutGrid size={12} /> {language === 'en' ? 'Cards' : 'Cartas'}
                  </button>
                  <button
                    onClick={() => { soundFx.playClick(); setHandViewStyle('list'); }}
                    style={{
                      padding: '4px 8px',
                      background: handViewStyle === 'list' ? '#2B2620' : 'transparent',
                      color: handViewStyle === 'list' ? '#FAF6EE' : '#2B2620',
                      border: 'none',
                      borderRadius: '4px',
                      fontSize: '10px',
                      fontWeight: 800,
                      fontFamily: 'monospace',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      cursor: 'pointer'
                    }}
                  >
                    <List size={12} /> {language === 'en' ? 'List' : 'Lista'}
                  </button>
                </div>
              </div>

              {/* Barra de Reciclagem 2:1 */}
              {recycledThisTurn ? (
                <div style={{ fontSize: '10.5px', color: '#685F53', background: '#EFECE6', borderRadius: '6px', padding: '6px 8px', fontFamily: 'monospace', fontWeight: 700 }}>
                  ♻️ {language === 'en' ? 'Recycle 2:1 (0 AP): Already used this turn' : 'Reciclagem 2:1 (0 AP): Já usada neste turno'}
                </div>
              ) : selectedRecycleIds.length === 2 ? (
                <button
                  onClick={handleRecycleConfirm}
                  disabled={!isMyTurn}
                  style={{
                    width: '100%',
                    minHeight: '42px',
                    background: isMyTurn ? '#16A34A' : '#9CA3AF',
                    color: '#FFFFFF',
                    border: '1.5px solid #2B2620',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 900,
                    fontFamily: 'monospace',
                    cursor: isMyTurn ? 'pointer' : 'not-allowed'
                  }}
                >
                  ♻️ {language === 'en' ? 'Confirm 2:1 Swap (0 AP)!' : 'Confirmar Troca 2:1 (0 AP)!'}
                </button>
              ) : (
                <div style={{ fontSize: '10.5px', color: selectedRecycleIds.length === 1 ? '#B45309' : '#5A5245', background: selectedRecycleIds.length === 1 ? '#FEF3C7' : '#F3EFE6', borderRadius: '6px', padding: '6px 8px', fontFamily: 'monospace', fontWeight: 700 }}>
                  ♻️ {selectedRecycleIds.length === 1
                    ? (language === 'en' ? '1/2 selected for 2:1 Recycle — mark 1 more card!' : '1/2 marcada p/ Reciclar 2:1 — marque mais 1 carta!')
                    : (language === 'en' ? 'Recycle 2:1 (0 AP): Tap "♻️ 2:1" on any 2 cards to swap for 1 new' : 'Reciclar 2:1 (0 AP): Toque em "♻️ 2:1" em 2 cartas p/ trocar por 1 nova')}
                </div>
              )}
            </div>

            {/* Lista ou Carrossel de Cartas */}
            {playerHand.length === 0 ? (
              <div style={{ padding: '32px 16px', textAlign: 'center', background: '#FAF6EE', border: '1.5px dashed #A89D8B', borderRadius: '10px', fontFamily: 'monospace', fontSize: '12px', color: '#685F53' }}>
                {t('playerMat.emptyHand')}
              </div>
            ) : (
              <div
                style={
                  handViewStyle === 'carousel'
                    ? {
                        display: 'flex',
                        gap: '12px',
                        overflowX: 'auto',
                        scrollSnapType: 'x mandatory',
                        WebkitOverflowScrolling: 'touch',
                        paddingBottom: '8px'
                      }
                    : {
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px'
                      }
                }
              >
                {playerHand.map((card, idx) => {
                  const isSelectedForRecycle = selectedRecycleIds.includes(card.id);
                  const scopeStatus = checkScopeStatus(card);
                  const classInfo = getClassBadgeInfo(card.id, card.technicalReference, card.name, card.vulnClass);
                  const borderColor = isSelectedForRecycle
                    ? '#D97706'
                    : card.type === 'tool'
                    ? '#0369A1'
                    : card.type === 'defuse'
                    ? '#166534'
                    : '#2B2620';

                  return (
                    <div
                      key={card.id}
                      style={{
                        ...(handViewStyle === 'carousel'
                          ? {
                              minWidth: '84%',
                              maxWidth: '320px',
                              scrollSnapAlign: 'center',
                              flexShrink: 0
                            }
                          : {
                              width: '100%'
                            }),
                        background: '#FFFFFF',
                        border: isSelectedForRecycle ? '2.5px solid #D97706' : `2px solid ${borderColor}`,
                        borderRadius: '12px',
                        padding: '14px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '8px',
                        boxShadow: isSelectedForRecycle ? '0 6px 18px rgba(217,119,6,0.3)' : '0 3px 10px rgba(0,0,0,0.08)'
                      }}
                    >
                      {/* Topo da Carta */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                          <span
                            style={{
                              flex: 1,
                              fontSize: '10px',
                              fontWeight: 900,
                              fontFamily: 'monospace',
                              color: scopeStatus.inScope ? '#166534' : '#991B1B',
                              background: scopeStatus.inScope ? '#DCFCE7' : '#FEE2E2',
                              border: `1px solid ${scopeStatus.inScope ? '#166534' : '#DC2626'}`,
                              borderRadius: '4px',
                              padding: '3px 6px',
                              textAlign: 'center'
                            }}
                          >
                            {getLocalizedScopeBadge(scopeStatus.badgeLabel, scopeStatus.inScope, language)}
                          </span>
                          <span style={{ fontSize: '10px', color: '#7E7362', fontFamily: 'monospace', fontWeight: 800 }}>
                            {idx + 1}/{playerHand.length}
                          </span>
                        </div>

                        {card.type === 'exploit' && (
                          <div
                            style={{
                              fontSize: '10px',
                              fontWeight: 800,
                              color: classInfo.color,
                              background: classInfo.bg,
                              border: `1px solid ${classInfo.color}`,
                              borderRadius: '4px',
                              padding: '3px 6px',
                              textAlign: 'center',
                              fontFamily: 'monospace'
                            }}
                          >
                            <strong>{classInfo.label}</strong> •{' '}
                            <strong style={{ color: card.isNoisy ? '#991B1B' : '#166534' }}>
                              {card.isNoisy ? '[NOISY]' : '[STEALTH]'}
                            </strong>
                          </div>
                        )}
                      </div>

                      {/* Tipo + Payout */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 900,
                            fontFamily: 'monospace',
                            color: card.type === 'tool' ? '#0369A1' : card.type === 'defuse' ? '#166534' : classInfo.color,
                            background: card.type === 'tool' ? '#E0F2FE' : card.type === 'defuse' ? '#DCFCE7' : classInfo.bg,
                            padding: '2px 6px',
                            borderRadius: '4px'
                          }}
                        >
                          {card.type === 'tool'
                            ? `TOOL • ${language === 'en' ? ((card.toolType || 'PASSIVA') === 'ATIVA' ? 'ACTIVE' : 'PASSIVE') : (card.toolType || 'PASSIVA')}`
                            : card.type === 'defuse'
                            ? (card.name.includes('CVE') ? 'SAFEGUARD • CVE' : 'SAFEGUARD • BYPASS')
                            : `${card.vulnClass || 'EXPLOIT'} • ${(card.rarity || 'Common').toUpperCase()}`}
                        </span>

                        {card.points > 0 && (
                          <span style={{ fontSize: '16px', fontWeight: 900, color: '#166534', fontFamily: 'monospace' }}>
                            +${card.points.toLocaleString(locale)}
                          </span>
                        )}
                      </div>

                      {/* Nome e Referência */}
                      <div>
                        <h4 style={{ fontSize: '15px', fontWeight: 900, color: '#1E1B18', fontFamily: 'monospace', margin: 0, lineHeight: 1.25 }}>
                          {card.name}
                        </h4>
                        <div style={{ fontSize: '11px', color: '#5A5245', fontFamily: 'monospace', marginTop: '2px' }}>
                          {getLocalizedTechnicalReference(card, language)}
                        </div>
                      </div>

                      {/* Texto / Poder */}
                      <div
                        style={{
                          fontSize: '11.5px',
                          color: card.isNoisy ? '#991B1B' : '#2B2620',
                          lineHeight: 1.4,
                          background: card.isNoisy ? '#FEF2F2' : '#FAF6EE',
                          padding: '9px 10px',
                          borderRadius: '6px',
                          border: card.isNoisy ? '1.5px solid #F87171' : '1px solid #E2D7C5',
                          fontFamily: 'monospace'
                        }}
                      >
                        {card.isNoisy && (
                          <div style={{ fontWeight: 900, color: '#B91C1C', marginBottom: '3px', fontSize: '10px' }}>
                            {language === 'en' ? 'ACTIVE REPORT POWER:' : 'PODER ATIVO NO REPORT:'}
                          </div>
                        )}
                        {getLocalizedCardDescription(card, language)}
                      </div>

                      {/* Botões Touch-Friendly (>= 42px) */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
                        {pendingToolInstall ? (
                          card.id === pendingToolInstall.id ? (
                            <button
                              onClick={() => {
                                soundFx.playClick();
                                cancelToolInstall();
                              }}
                              style={{
                                width: '100%',
                                minHeight: '44px',
                                background: '#FEE2E2',
                                color: '#B91C1C',
                                border: '1.5px solid #B91C1C',
                                borderRadius: '8px',
                                fontSize: '12px',
                                fontWeight: 900,
                                fontFamily: 'monospace',
                                cursor: 'pointer'
                              }}
                            >
                              ✕ {language === 'en' ? 'CANCEL INSTALL' : 'CANCELAR INSTALAÇÃO'}
                            </button>
                          ) : (
                            <button
                              disabled={!isMyTurn || pendingTurnAdvance}
                              onClick={() => {
                                soundFx.playClick();
                                confirmToolInstall(card.id);
                                showToast(
                                  language === 'en' ? '🔧 Tool installed in Tools Rack!' : '🔧 Tool instalada no Tools Rack!',
                                  language === 'en' ? 'View Board' : 'Ver Mesa',
                                  () => setActiveTab('board')
                                );
                              }}
                              style={{
                                width: '100%',
                                minHeight: '44px',
                                background: isMyTurn && !pendingTurnAdvance ? '#16A34A' : '#9CA3AF',
                                color: '#FFFFFF',
                                border: '1.5px solid #2B2620',
                                borderRadius: '8px',
                                fontSize: '12px',
                                fontWeight: 900,
                                fontFamily: 'monospace',
                                cursor: isMyTurn && !pendingTurnAdvance ? 'pointer' : 'not-allowed'
                              }}
                            >
                              ✓ {language === 'en' ? 'SACRIFICE THIS TO PAY' : 'PAGAR COM ESTA CARTA'}
                            </button>
                          )
                        ) : (
                          <>
                            {/* Ação Primária da Carta */}
                            {card.type === 'exploit' && (
                              scopeStatus.inScope ? (
                                <button
                                  onClick={() => handlePlayCard(card)}
                                  disabled={!isMyTurn}
                                  style={{
                                    width: '100%',
                                    minHeight: '44px',
                                    background: !isMyTurn ? '#D1D5DB' : freeExploitDeploysRemaining > 0 ? '#16A34A' : '#B45309',
                                    color: !isMyTurn ? '#6B7280' : '#FFFFFF',
                                    border: '1.5px solid #2B2620',
                                    borderRadius: '8px',
                                    fontSize: '12px',
                                    fontWeight: 900,
                                    fontFamily: 'monospace',
                                    cursor: isMyTurn ? 'pointer' : 'not-allowed'
                                  }}
                                >
                                  💉 {freeExploitDeploysRemaining > 0 ? 'EXPLOIT (0 AP)' : 'EXPLOIT (1 AP)'}
                                </button>
                              ) : (
                                <div
                                  style={{
                                    padding: '8px',
                                    background: '#F3EFE6',
                                    border: '1px dashed #A89D8B',
                                    borderRadius: '6px',
                                    fontSize: '10.5px',
                                    color: '#685F53',
                                    textAlign: 'center',
                                    fontFamily: 'monospace',
                                    fontWeight: 700
                                  }}
                                >
                                  🚫 {language === 'en' ? 'Out of Target Scope (Recycle or Switch Target)' : 'Fora de Escopo do Alvo (Recicle ou Troque o Alvo)'}
                                </div>
                              )
                            )}

                            {card.type === 'tool' && (
                              <button
                                onClick={() => handlePlayCard(card)}
                                disabled={!isMyTurn}
                                style={{
                                  width: '100%',
                                  minHeight: '44px',
                                  background: isMyTurn ? '#0369A1' : '#D1D5DB',
                                  color: isMyTurn ? '#FFFFFF' : '#6B7280',
                                  border: '1.5px solid #2B2620',
                                  borderRadius: '8px',
                                  fontSize: '12px',
                                  fontWeight: 900,
                                  fontFamily: 'monospace',
                                  cursor: isMyTurn ? 'pointer' : 'not-allowed'
                                }}
                              >
                                🔧 {language === 'en' ? 'INSTALL TOOL' : 'INSTALAR TOOL'}
                              </button>
                            )}

                            {card.type === 'defuse' && (
                              <button
                                onClick={() => handlePlayCard(card)}
                                disabled={!isMyTurn}
                                style={{
                                  width: '100%',
                                  minHeight: '44px',
                                  background: isMyTurn ? '#15803D' : '#D1D5DB',
                                  color: isMyTurn ? '#FFFFFF' : '#6B7280',
                                  border: '1.5px solid #2B2620',
                                  borderRadius: '8px',
                                  fontSize: '12px',
                                  fontWeight: 900,
                                  fontFamily: 'monospace',
                                  cursor: isMyTurn ? 'pointer' : 'not-allowed'
                                }}
                              >
                                🛡️ {language === 'en' ? 'ALLOCATE SAFEGUARD' : 'ALOCAR SAFEGUARD'}
                              </button>
                            )}

                            {/* Linha Secundária: Reciclar 2:1 / Phishing / Descartar */}
                            <div style={{ display: 'flex', gap: '6px' }}>
                              {!recycledThisTurn && (
                                <button
                                  onClick={() => toggleRecycleSelect(card.id)}
                                  style={{
                                    flex: 1,
                                    minHeight: '38px',
                                    background: isSelectedForRecycle ? '#FEF3C7' : '#F3EFE6',
                                    color: isSelectedForRecycle ? '#92400E' : '#4B4337',
                                    border: isSelectedForRecycle ? '1.5px solid #D97706' : '1px solid #C8BFB0',
                                    borderRadius: '6px',
                                    fontSize: '11px',
                                    fontWeight: 800,
                                    fontFamily: 'monospace',
                                    cursor: 'pointer'
                                  }}
                                >
                                  {isSelectedForRecycle
                                    ? (language === 'en' ? '✓ Selected (2:1)' : '✓ Marcada (2:1)')
                                    : '♻️ 2:1'}
                                </button>
                              )}

                              {playerArchetype?.id === 'social-engineer' && isMyTurn && actionSocialPhishing && (
                                <button
                                  onClick={() => {
                                    soundFx.playClick();
                                    const availableOpponents = allPlayers.filter(p => p.id !== myRole && p.hand.length > 0);
                                    if (availableOpponents.length === 0) {
                                      showToast(language === 'en' ? 'No opponent has cards in hand!' : 'Nenhum oponente possui cartas na mão!');
                                      return;
                                    }
                                    if (availableOpponents.length === 1) {
                                      actionSocialPhishing(card.id, availableOpponents[0].id);
                                    } else {
                                      setPhishingModalCardId(card.id);
                                    }
                                  }}
                                  style={{
                                    flex: 1,
                                    minHeight: '38px',
                                    background: '#BE185D',
                                    color: '#FFFFFF',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontSize: '11px',
                                    fontWeight: 900,
                                    fontFamily: 'monospace',
                                    cursor: 'pointer'
                                  }}
                                >
                                  🎭 Phishing
                                </button>
                              )}

                              <button
                                disabled={!isMyTurn}
                                onClick={() => {
                                  if (!isMyTurn) return;
                                  if (!needsDiscard) {
                                    const ok = confirm(
                                      language === 'en'
                                        ? `Discard "${card.name}" from your hand?`
                                        : `Descartar a carta "${card.name}" da sua mão?`
                                    );
                                    if (!ok) return;
                                  }
                                  soundFx.playClick();
                                  discardCardFromHand(card.id);
                                }}
                                title={language === 'en' ? 'Discard card' : 'Descartar carta'}
                                style={{
                                  minWidth: '42px',
                                  minHeight: '38px',
                                  background: isMyTurn ? '#FEE2E2' : '#F3F4F6',
                                  color: isMyTurn ? '#B91C1C' : '#9CA3AF',
                                  border: `1px solid ${isMyTurn ? '#DC2626' : '#D1D5DB'}`,
                                  borderRadius: '6px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: isMyTurn ? 'pointer' : 'not-allowed'
                                }}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────────
            ABA 3: MERCADO CORPORATIVO & TRILHA HONEYCOMB
        ───────────────────────────────────────────────────────────────── */}
        {activeTab === 'market' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Resumo da Trilha Honeycomb & Posições */}
            <div
              style={{
                background: '#FAF6EE',
                border: '2px solid #2B2620',
                borderRadius: '10px',
                padding: '12px 14px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '11.5px', fontWeight: 900, fontFamily: 'monospace', color: '#1E1B18' }}>
                  🐝 {t('centerBoard.honeycombTrack')}
                </span>
                <span style={{ fontSize: '11px', fontWeight: 900, fontFamily: 'monospace', color: '#047857' }}>
                  ${playerScore.toLocaleString(locale)} / $40.000
                </span>
              </div>

              {/* Barra de Progresso Visual */}
              <div style={{ width: '100%', height: '10px', background: '#E2D7C5', borderRadius: '999px', overflow: 'hidden', border: '1px solid #2B2620', marginBottom: '10px' }}>
                <div
                  style={{
                    width: `${Math.min(100, (playerScore / 40000) * 100)}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #16A34A, #D97706)',
                    transition: 'width 0.3s ease'
                  }}
                />
              </div>

              {/* Placar dos Jogadores na Trilha */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
                {allPlayers.slice(0, playerCount).map(p => {
                  const isTurn = p.id === activePlayerRole;
                  const isMe = p.id === myRole;
                  const pName = getLocalizedPlayerName(p.name, language);
                  return (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        background: isMe ? '#FEF3C7' : '#FFFFFF',
                        border: isTurn ? '1.5px solid #16A34A' : '1px solid #D6CBB8',
                        borderRadius: '6px',
                        padding: '4px 8px',
                        fontSize: '10.5px',
                        fontFamily: 'monospace'
                      }}
                    >
                      <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: p.color, display: 'inline-block' }} />
                      <strong style={{ color: '#1E1B18' }}>{pName.split(' ')[0]}:</strong>
                      <strong style={{ color: '#047857' }}>${p.score.toLocaleString(locale)}</strong>
                    </div>
                  );
                })}
              </div>

              {/* Marcos Especiais Clicáveis */}
              <div style={{ fontSize: '10px', fontWeight: 800, fontFamily: 'monospace', color: '#685F53', marginBottom: '6px' }}>
                {language === 'en' ? 'MILESTONES (TAP FOR EFFECT):' : 'MARCOS DA TRILHA (TOQUE P/ VER EFEITO):'}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                {BOUNTY_MILESTONES.map(m => {
                  const reached = playerScore >= m.value;
                  const locM = getLocalizedMilestone(m, language);
                  return (
                    <button
                      key={m.value}
                      onClick={() => {
                        soundFx.playClick();
                        setActiveMilestoneModal(m);
                      }}
                      style={{
                        background: reached ? '#DCFCE7' : '#FFFFFF',
                        border: reached ? '1.5px solid #166534' : '1px solid #D6CBB8',
                        borderRadius: '6px',
                        padding: '6px 4px',
                        fontFamily: 'monospace',
                        fontSize: '10px',
                        fontWeight: 800,
                        color: reached ? '#166534' : '#1E1B18',
                        cursor: 'pointer',
                        textAlign: 'center'
                      }}
                    >
                      {locM.label} {m.icon}
                    </button>
                  );
                })}
              </div>

              {/* Botão opcional p/ ver imagem física da trilha */}
              <button
                onClick={() => {
                  soundFx.playClick();
                  setBoardPhotoExpanded(!boardPhotoExpanded);
                }}
                style={{
                  marginTop: '10px',
                  width: '100%',
                  padding: '6px',
                  background: '#EFE8DA',
                  border: '1px solid #C8BFB0',
                  borderRadius: '6px',
                  fontSize: '10.5px',
                  fontWeight: 800,
                  fontFamily: 'monospace',
                  color: '#4B4337',
                  cursor: 'pointer'
                }}
              >
                {boardPhotoExpanded
                  ? (language === 'en' ? '▲ Hide Physical Track Map' : '▲ Ocultar Mapa Físico da Trilha')
                  : (language === 'en' ? '🗺️ View Physical Honeycomb Track Map' : '🗺️ Ver Mapa Físico da Trilha Honeycomb')}
              </button>

              {boardPhotoExpanded && (
                <div style={{ marginTop: '8px' }}>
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
              )}
            </div>

            {/* 3 PROGRAMAS EXPOSTOS + COMPRA DO DECK */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: '11.5px', fontWeight: 900, fontFamily: 'monospace', color: '#1E1B18', padding: '0 2px' }}>
                🏛️ {language === 'en' ? 'PROGRAM MARKET (3 EXPOSED + DECK)' : 'MERCADO DE PROGRAMAS (3 EXPOSTOS + DECK)'}
              </div>

              {programMarket.map(program => {
                const isSelected = playerActiveProgram && program.id === playerActiveProgram.id;
                const lp = getLocalizedProgram(program, language);
                return (
                  <div
                    key={program.id}
                    style={{
                      background: isSelected ? '#ECFDF5' : '#FAF6EE',
                      border: isSelected ? '2px solid #059669' : '1.5px solid #2B2620',
                      borderRadius: '10px',
                      padding: '12px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#685F53', fontFamily: 'monospace' }}>
                        {lp.companyType}
                      </span>
                      <span style={{ fontSize: '10.5px', fontWeight: 900, background: '#FEF3C7', color: '#92400E', border: '1px solid #D97706', padding: '2px 7px', borderRadius: '4px', fontFamily: 'monospace' }}>
                        {program.bountyRange || '+$0'}
                      </span>
                    </div>

                    <div style={{ fontSize: '15px', fontWeight: 900, fontFamily: 'monospace', color: '#1E1B18' }}>
                      {lp.name}
                    </div>

                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      {program.allowedClasses === 'ALL' || (Array.isArray(program.allowedClasses) && program.allowedClasses.some(c => String(c).includes('ALL'))) ? (
                        <span style={{ fontSize: '9.5px', fontWeight: 800, background: '#DCFCE7', color: '#166534', border: '1px solid #166534', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace' }}>
                          🌐 {language === 'en' ? 'ALL CLASSES' : 'ESCOPO AMPLO'}
                        </span>
                      ) : (
                        Array.isArray(program.allowedClasses) &&
                        program.allowedClasses.map(cat => (
                          <span key={cat} style={{ fontSize: '9.5px', fontWeight: 800, background: '#E0F2FE', color: '#0369A1', border: '1px solid #0369A1', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace' }}>
                            {cat}
                          </span>
                        ))
                      )}
                    </div>

                    <div style={{ fontSize: '11px', color: '#4B4337', lineHeight: 1.35 }}>
                      {lp.description}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #E2D7C5', paddingTop: '8px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 800, color: '#B91C1C', fontFamily: 'monospace' }}>
                        Patch: {lp.patchSpeed}
                      </span>
                      <button
                        disabled={!isMyTurn || pendingTurnAdvance || Boolean(isSelected) || (!awaitingProgramPick && !isPendingProgram && actionsRemaining < 1)}
                        onClick={() => {
                          if (isSelected) return;
                          const isVol = Boolean(playerActiveProgram && !awaitingProgramPick);
                          if (isVol) {
                            const msg = myExploitsCount > 0
                              ? (language === 'en'
                                  ? `Switch program (costs 1 AP)? Your ${myExploitsCount} deployed exploit(s) will be discarded.`
                                  : `Trocar de programa (custa 1 AP)? Seus ${myExploitsCount} exploit(s) na mesa serão descartados.`)
                              : (language === 'en'
                                  ? 'Switch Corporate Program now (costs 1 AP)?'
                                  : 'Trocar de Programa Corporativo agora (custa 1 AP)?');
                            if (!confirm(msg)) return;
                          }
                          soundFx.playClick();
                          const ok = selectNewProgram(program);
                          if (ok) setActiveTab('board');
                        }}
                        style={{
                          minHeight: '38px',
                          padding: '6px 14px',
                          background: isSelected
                            ? '#059669'
                            : (isMyTurn && !pendingTurnAdvance && (awaitingProgramPick || isPendingProgram || actionsRemaining >= 1))
                              ? '#1E1B18'
                              : '#9CA3AF',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: 900,
                          fontFamily: 'monospace',
                          cursor: (isSelected || !isMyTurn || pendingTurnAdvance || (!awaitingProgramPick && !isPendingProgram && actionsRemaining < 1)) ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px'
                        }}
                      >
                        {isSelected
                          ? (language === 'en' ? '✓ ACTIVE TARGET' : '✓ SEU ALVO ATUAL')
                          : (!awaitingProgramPick && !isPendingProgram)
                            ? (language === 'en' ? 'SWAP (1 AP)' : 'TROCAR (1 AP)')
                            : (language === 'en' ? 'PICK EXPOSED' : 'PEGAR EXPOSTO')}{' '}
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* 4º Card: Compra Surpresa do Deck */}
              <div
                style={{
                  background: 'linear-gradient(145deg, #2B2620 0%, #1E1B18 100%)',
                  border: '2px dashed #F59E0B',
                  borderRadius: '10px',
                  padding: '14px',
                  color: '#FAF6EE',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#FCD34D', fontFamily: 'monospace' }}>
                    🎲 {language === 'en' ? 'SURPRISE PROGRAM DECK' : 'PROGRAM DECK (SURPRESA)'}
                  </span>
                  <span style={{ fontSize: '10px', fontWeight: 900, color: '#FCD34D', border: '1px solid #F59E0B', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace' }}>
                    {programDeckCount} {t('centerBoard.remaining')}
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: '#D6CBB8', lineHeight: 1.35 }}>
                  {language === 'en'
                    ? 'Draw a face-down corporate target from the top of the Program Deck without touching the 3 exposed ones.'
                    : 'Compre um alvo corporativo fechado do topo do baralho sem mexer nos 3 expostos.'}
                </div>
                <button
                  disabled={!isMyTurn || pendingTurnAdvance || (!awaitingProgramPick && !isPendingProgram && actionsRemaining < 1)}
                  onClick={() => {
                    const isVol = Boolean(playerActiveProgram && !awaitingProgramPick);
                    if (isVol) {
                      const msg = myExploitsCount > 0
                        ? (language === 'en'
                            ? `Draw surprise program (costs 1 AP)? Your ${myExploitsCount} deployed exploit(s) will be discarded.`
                            : `Puxar programa surpresa (custa 1 AP)? Seus ${myExploitsCount} exploit(s) na mesa serão descartados.`)
                        : (language === 'en'
                            ? 'Draw surprise Corporate Program now (costs 1 AP)?'
                            : 'Puxar Programa Corporativo surpresa agora (custa 1 AP)?');
                      if (!confirm(msg)) return;
                    }
                    soundFx.playClick();
                    const ok = drawSurpriseProgramFromDeck();
                    if (ok) setActiveTab('board');
                  }}
                  style={{
                    width: '100%',
                    minHeight: '42px',
                    background: (isMyTurn && !pendingTurnAdvance && (awaitingProgramPick || isPendingProgram || actionsRemaining >= 1)) ? '#F59E0B' : '#6B7280',
                    color: (isMyTurn && !pendingTurnAdvance && (awaitingProgramPick || isPendingProgram || actionsRemaining >= 1)) ? '#1E1B18' : '#E5E7EB',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 900,
                    fontFamily: 'monospace',
                    cursor: (isMyTurn && !pendingTurnAdvance && (awaitingProgramPick || isPendingProgram || actionsRemaining >= 1)) ? 'pointer' : 'not-allowed'
                  }}
                >
                  🎲 {(!awaitingProgramPick && !isPendingProgram)
                    ? (language === 'en' ? 'DRAW FROM TOP OF DECK (1 AP)' : 'PUXAR DO TOPO DO DECK (1 AP)')
                    : (language === 'en' ? 'DRAW FROM TOP OF DECK' : 'PUXAR DO TOPO DO DECK')}
                </button>
              </div>
            </div>

            {/* Contadores dos Baralhos da Mesa */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              <div style={{ background: '#FAF6EE', border: '1.5px solid #2B2620', borderRadius: '8px', padding: '8px', textAlign: 'center', fontFamily: 'monospace' }}>
                <div style={{ fontSize: '9px', color: '#685F53', fontWeight: 800 }}>MAIN DECK</div>
                <div style={{ fontSize: '18px', fontWeight: 900, color: '#166534' }}>{mainDeckCount}</div>
              </div>
              <div style={{ background: '#FAF6EE', border: '1.5px solid #2B2620', borderRadius: '8px', padding: '8px', textAlign: 'center', fontFamily: 'monospace' }}>
                <div style={{ fontSize: '9px', color: '#0369A1', fontWeight: 800 }}>TOOL DECK</div>
                <div style={{ fontSize: '18px', fontWeight: 900, color: '#0369A1' }}>{toolDeckCount}</div>
              </div>
              <div style={{ background: '#FEF2F2', border: '1.5px solid #B91C1C', borderRadius: '8px', padding: '8px', textAlign: 'center', fontFamily: 'monospace' }}>
                <div style={{ fontSize: '9px', color: '#B91C1C', fontWeight: 800 }}>EVENT DECK</div>
                <div style={{ fontSize: '18px', fontWeight: 900, color: '#B91C1C' }}>{eventDeckCount}</div>
              </div>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────────
            ABA 4: VISÃO GERAL DOS JOGADORES NA MESA
        ───────────────────────────────────────────────────────────────── */}
        {activeTab === 'players' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {/* Cabeçalho + Seletor de Jogadores (quando não em sala LAN bloqueada) */}
            <div
              style={{
                background: '#FAF6EE',
                border: '1.5px solid #2B2620',
                borderRadius: '10px',
                padding: '10px 12px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px'
              }}
            >
              <span style={{ fontSize: '12px', fontWeight: 900, fontFamily: 'monospace', color: '#1E1B18' }}>
                👥 {t('fullTable.headerTitle')} ({playerCount}P)
              </span>

              {gameMode !== 'lan' && (
                <div style={{ display: 'flex', gap: '4px' }}>
                  {[2, 3, 4, 5, 6].map(num => (
                    <button
                      key={num}
                      onClick={() => {
                        soundFx.playClick();
                        setPlayerCount(num);
                      }}
                      style={{
                        minWidth: '34px',
                        minHeight: '32px',
                        background: playerCount === num ? '#2B2620' : '#FFFFFF',
                        color: playerCount === num ? '#FAF6EE' : '#2B2620',
                        border: '1px solid #2B2620',
                        borderRadius: '5px',
                        fontSize: '11px',
                        fontWeight: 900,
                        fontFamily: 'monospace',
                        cursor: 'pointer'
                      }}
                    >
                      {num}P
                    </button>
                  ))}
                </div>
              )}
            </div>

            {allPlayers.slice(0, playerCount).map((player, idx) => {
              const isTurn = player.id === activePlayerRole;
              const isMe = player.id === myRole;
              const pExploits = deployedExploits.filter(e => e.playerId === player.id);
              const pName = getLocalizedPlayerName(player.name, language);
              const pArch = getLocalizedArchetype(player.archetype, language);

              return (
                <div
                  key={player.id}
                  style={{
                    background: isMe ? '#FEF3C7' : '#FAF6EE',
                    border: isTurn ? '2.5px solid #16A34A' : isMe ? '2px solid #D97706' : '1.5px solid #2B2620',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    boxShadow: isTurn ? '0 4px 12px rgba(22, 163, 74, 0.2)' : 'none'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          background: player.color,
                          border: '2px solid #2B2620',
                          color: '#fff',
                          fontSize: '11px',
                          fontWeight: 900,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {idx + 1}
                      </div>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 900, fontFamily: 'monospace', color: '#1E1B18', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>{pName}</span>
                          {isTurn && (
                            <span style={{ fontSize: '9px', background: '#16A34A', color: '#fff', padding: '1px 5px', borderRadius: '3px' }}>
                              {language === 'en' ? 'TURN' : 'VEZ'}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '10.5px', color: '#685F53', fontFamily: 'monospace', fontWeight: 700 }}>
                          {player.archetype.avatarIcon} {pArch.name}
                        </div>
                      </div>
                    </div>

                    <div style={{ fontSize: '14px', fontWeight: 900, fontFamily: 'monospace', color: '#047857', background: '#DCFCE7', border: '1px solid #166534', padding: '3px 8px', borderRadius: '6px' }}>
                      ${player.score.toLocaleString(locale)}
                    </div>
                  </div>

                  {/* Alvo Corporativo */}
                  <div style={{ background: '#F1E9DC', borderRadius: '6px', padding: '5px 8px', fontSize: '10.5px', fontFamily: 'monospace', marginBottom: '8px', display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#685F53' }}>{t('fullTable.corporateTarget')}</span>
                    <strong style={{ color: '#0369A1' }}>
                      {player.activeProgram ? getLocalizedProgram(player.activeProgram, language).name : t('fullTable.noneTarget')}
                    </strong>
                  </div>

                  {/* Métricas rápidas */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', fontFamily: 'monospace' }}>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <span>🃏 {player.hand.length}</span>
                      <span style={{ color: pExploits.length > 0 ? '#B45309' : '#685F53', fontWeight: 800 }}>💉 {pExploits.length}/3</span>
                      <span>🛠️ {player.activeTools.length}/3</span>
                      {player.safeguardSlot && <span style={{ color: '#166534', fontWeight: 800 }}>🛡️</span>}
                      <span style={{ color: '#B91C1C', fontWeight: 800 }}>🐞 {player.alertaTokens}/2</span>
                      <span style={{ color: '#B45309', fontWeight: 800 }}>🐝 {player.reputacaoTokens}</span>
                    </div>

                    {gameMode !== 'lan' && !isMe && (
                      <button
                        onClick={() => {
                          soundFx.playClick();
                          setMyRole(player.id);
                          setActiveTab('board');
                        }}
                        style={{
                          padding: '5px 10px',
                          background: '#2B2620',
                          color: '#FAF6EE',
                          border: 'none',
                          borderRadius: '5px',
                          fontSize: '10px',
                          fontWeight: 900,
                          fontFamily: 'monospace',
                          cursor: 'pointer'
                        }}
                      >
                        {t('fullTable.takeSeat')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* ═══════════════════════════════════════════════════════════════════
          3. BARRA INFERIOR FIXA (THUMB ZONE: AÇÕES DO TURNO + 4 ABAS)
      ═══════════════════════════════════════════════════════════════════ */}
      <nav
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 930,
          background: '#FAF6EE',
          borderTop: '2.5px solid #2B2620',
          boxShadow: '0 -4px 18px rgba(0,0,0,0.18)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)'
        }}
      >
        {/* FAIXA SUPERIOR: AS 3 AÇÕES DE TURNO SEMPRE AO ALCANCE DO POLEGAR */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1.15fr 1fr',
            gap: '6px',
            padding: '7px 10px',
            background: '#F5EFEB',
            borderBottom: '1px solid #D6CBB8'
          }}
        >
          {/* 1. RECON (1 AP) */}
          <button
            onClick={handleReconTap}
            style={{
              minHeight: '42px',
              background: isMyTurn && actionsRemaining >= 1 ? '#0284C7' : '#E2E8F0',
              color: isMyTurn && actionsRemaining >= 1 ? '#FFFFFF' : '#64748B',
              border: '1.5px solid #2B2620',
              borderRadius: '7px',
              fontWeight: 900,
              fontFamily: 'monospace',
              fontSize: '11.5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              cursor: 'pointer'
            }}
          >
            <Search size={14} /> Recon (1)
          </button>

          {/* 2. REPORT (2 AP) */}
          <button
            onClick={handleReportTap}
            style={{
              minHeight: '42px',
              background: isMyTurn && actionsRemaining >= 2 && myExploitsCount > 0 ? '#16A34A' : '#E2E8F0',
              color: isMyTurn && actionsRemaining >= 2 && myExploitsCount > 0 ? '#FFFFFF' : '#64748B',
              border: '1.5px solid #2B2620',
              borderRadius: '7px',
              fontWeight: 900,
              fontFamily: 'monospace',
              fontSize: '11.5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              cursor: 'pointer'
            }}
          >
            <Send size={14} /> Report (2)
          </button>

          {/* 3. PASSAR TURNO */}
          <button
            onClick={handlePassTurnTap}
            style={{
              minHeight: '42px',
              background: !isMyTurn ? '#E2E8F0' : needsDiscard ? '#FCA5A5' : actionsRemaining === 0 ? '#B45309' : '#2B2620',
              color: !isMyTurn ? '#64748B' : needsDiscard ? '#7F1D1D' : '#FAF6EE',
              border: '1.5px solid #2B2620',
              borderRadius: '7px',
              fontWeight: 900,
              fontFamily: 'monospace',
              fontSize: '11.5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              cursor: 'pointer'
            }}
          >
            <SkipForward size={14} />
            {actionsRemaining === 0 && isMyTurn
              ? (myExploitsCount > 0 ? (language === 'en' ? 'Patch 🎲' : 'Patch 🎲') : (language === 'en' ? 'Stealth 🕶️' : 'Furtivo 🕶️'))
              : (language === 'en' ? 'Pass' : 'Passar')}
          </button>
        </div>

        {/* FAIXA INFERIOR: 4 ABAS DE NAVEGAÇÃO */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {[
            {
              id: 'board' as MobileTabId,
              label: language === 'en' ? 'Board' : 'Mesa',
              icon: '🎯',
              badge: myExploitsCount > 0 ? `${myExploitsCount}` : undefined,
              badgeColor: '#16A34A'
            },
            {
              id: 'hand' as MobileTabId,
              label: language === 'en' ? 'Hand' : 'Mão',
              icon: '🃏',
              badge: `${playerHand.length}`,
              badgeColor: needsDiscard ? '#DC2626' : pendingToolInstall ? '#0284C7' : '#2B2620'
            },
            {
              id: 'market' as MobileTabId,
              label: language === 'en' ? 'Market' : 'Mercado',
              icon: '🏛️',
              badge: isPendingProgram ? '!' : undefined,
              badgeColor: '#D97706'
            },
            {
              id: 'players' as MobileTabId,
              label: language === 'en' ? 'Table' : 'Rivais',
              icon: '👥',
              badge: `${playerCount}P`,
              badgeColor: '#64748B'
            }
          ].map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  soundFx.playClick();
                  setActiveTab(tab.id);
                }}
                style={{
                  padding: '7px 4px',
                  background: isActive ? '#2B2620' : '#FAF6EE',
                  color: isActive ? '#FAF6EE' : '#4B4337',
                  border: 'none',
                  borderRight: '1px solid rgba(43,38,32,0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '2px',
                  cursor: 'pointer',
                  position: 'relative',
                  fontFamily: 'monospace'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '14px' }}>{tab.icon}</span>
                  {tab.badge && (
                    <span
                      style={{
                        fontSize: '9.5px',
                        fontWeight: 900,
                        background: tab.badgeColor,
                        color: '#FFFFFF',
                        borderRadius: '999px',
                        padding: '0 5px',
                        lineHeight: '15px'
                      }}
                    >
                      {tab.badge}
                    </span>
                  )}
                </div>
                <span style={{ fontSize: '10px', fontWeight: isActive ? 900 : 700 }}>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ═══════════════════════════════════════════════════════════════════
          4. MENU GAVETA LATERAL (☰) COM TODOS OS CONTROLES SECUNDÁRIOS
      ═══════════════════════════════════════════════════════════════════ */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1050,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            justifyContent: 'flex-end'
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              width: '86%',
              maxWidth: '340px',
              height: '100%',
              background: '#FAF6EE',
              borderLeft: '3px solid #2B2620',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              overflowY: 'auto',
              fontFamily: 'monospace'
            }}
          >
            {/* Cabeçalho do Menu */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #2B2620', paddingBottom: '10px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '18px', fontWeight: 900, color: '#1E1B18', letterSpacing: '-0.5px' }}>PWNED!</span>
                  <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#4B4337' }}>The Bug Bounty Chaos</span>
                  <span style={{ fontSize: '8.5px', fontWeight: 800, background: '#B45309', color: '#fff', padding: '1px 4px', borderRadius: '3px' }}>{t('app.version')}</span>
                </div>
                <div style={{ fontSize: '9.5px', fontStyle: 'italic', color: '#7E7362', fontFamily: 'var(--font-sans, sans-serif)', marginTop: '2px' }}>
                  Find it. Report it. Get paid.
                </div>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                style={{
                  width: '36px',
                  height: '36px',
                  background: '#2B2620',
                  color: '#FAF6EE',
                  border: 'none',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Sala Online / Multiplayer */}
            <button
              onClick={() => {
                soundFx.playClick();
                setDrawerOpen(false);
                onOpenMultiplayer();
              }}
              style={{
                width: '100%',
                minHeight: '44px',
                padding: '10px 12px',
                background: roomCode ? '#059669' : '#0284C7',
                color: '#FFFFFF',
                border: '1.5px solid #2B2620',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 900,
                fontFamily: 'monospace',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer'
              }}
            >
              <Globe size={16} />
              <span>{roomCode ? `${t('app.room')}: ${roomCode}` : t('nav.onlineRoom')}</span>
            </button>

            {gameMode === 'lan' && (
              <button
                onClick={() => {
                  const isHost = myRole === 'player-1';
                  const msg = isHost
                    ? (language === 'en' ? 'End online table for all players?' : 'Deseja encerrar a mesa online para todos?')
                    : (language === 'en' ? 'Leave this online table?' : 'Deseja sair desta mesa online?');
                  if (confirm(msg)) {
                    soundFx.playClick();
                    setDrawerOpen(false);
                    onLeaveRoom();
                  }
                }}
                style={{
                  width: '100%',
                  minHeight: '42px',
                  padding: '8px 12px',
                  background: '#DC2626',
                  color: '#FFFFFF',
                  border: '1.5px solid #2B2620',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 900,
                  fontFamily: 'monospace',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}
              >
                <LogOut size={15} />
                <span>{myRole === 'player-1' ? (language === 'en' ? 'End Online Table' : 'Encerrar Mesa Online') : (language === 'en' ? 'Leave Table' : 'Sair da Mesa')}</span>
              </button>
            )}

            {/* Seletor de Assento (apenas fora de LAN) */}
            {gameMode !== 'lan' && !roomCode && (
              <div style={{ background: '#F1E9DC', border: '1px solid #D6CBB8', borderRadius: '8px', padding: '10px' }}>
                <label style={{ display: 'block', fontSize: '10px', fontWeight: 800, color: '#685F53', marginBottom: '6px' }}>
                  👁️ {t('nav.playerView')}
                </label>
                <select
                  value={myRole}
                  onChange={e => {
                    soundFx.playClick();
                    setMyRole(e.target.value as PlayerRoleId);
                    setDrawerOpen(false);
                  }}
                  style={{
                    width: '100%',
                    minHeight: '38px',
                    padding: '6px 8px',
                    background: '#FFFFFF',
                    border: '1.5px solid #2B2620',
                    borderRadius: '6px',
                    fontFamily: 'monospace',
                    fontSize: '11.5px',
                    fontWeight: 800
                  }}
                >
                  {allPlayers.slice(0, playerCount).map(p => (
                    <option key={p.id} value={p.id}>
                      {getLocalizedPlayerName(p.name, language)} — ${p.score.toLocaleString(locale)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Ajuda, Manual, Extrato, Observador, Teste D6 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                onClick={() => {
                  soundFx.playClick();
                  setDrawerOpen(false);
                  onOpenPlayerAid();
                }}
                style={{
                  width: '100%',
                  minHeight: '42px',
                  padding: '8px 12px',
                  background: '#FFFBEB',
                  color: '#92400E',
                  border: '1.5px solid #D97706',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 800,
                  fontFamily: 'monospace',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}
              >
                <HelpCircle size={16} /> {t('nav.playerAid')}
              </button>

              <button
                onClick={() => {
                  soundFx.playClick();
                  setDrawerOpen(false);
                  setManualModalOpen(true);
                }}
                style={{
                  width: '100%',
                  minHeight: '42px',
                  padding: '8px 12px',
                  background: '#FFFFFF',
                  color: '#1E1B18',
                  border: '1.5px solid #2B2620',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 800,
                  fontFamily: 'monospace',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}
              >
                <BookOpen size={16} /> {t('nav.manual')}
              </button>

              <button
                onClick={() => {
                  soundFx.playClick();
                  setDrawerOpen(false);
                  setLedgerOpen(true);
                }}
                style={{
                  width: '100%',
                  minHeight: '42px',
                  padding: '8px 12px',
                  background: '#ECFDF5',
                  color: '#065F46',
                  border: '1.5px solid #059669',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 800,
                  fontFamily: 'monospace',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}
              >
                <FileText size={16} /> {t('turn.ledger')} (${playerScore.toLocaleString(locale)})
              </button>

              <button
                onClick={() => {
                  soundFx.playClick();
                  setDrawerOpen(false);
                  onOpenObserver();
                }}
                style={{
                  width: '100%',
                  minHeight: '42px',
                  padding: '8px 12px',
                  background: '#0F172A',
                  color: '#38BDF8',
                  border: '1.5px solid #0284C7',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 800,
                  fontFamily: 'monospace',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}
              >
                <Activity size={16} /> 🔭 {language === 'en' ? `Observer (${auditLogs.length})` : `Observador (${auditLogs.length})`}
              </button>

              <button
                onClick={() => {
                  soundFx.playClick();
                  setDrawerOpen(false);
                  triggerManualDiceRoll();
                }}
                style={{
                  width: '100%',
                  minHeight: '42px',
                  padding: '8px 12px',
                  background: '#F5F3FF',
                  color: '#6D28D9',
                  border: '1.5px solid #7C3AED',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 800,
                  fontFamily: 'monospace',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}
              >
                <Dices size={16} /> {t('actions.diceRoll')}
              </button>
            </div>

            {/* Idioma PT / EN */}
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                onClick={() => { soundFx.playClick(); setLanguage('pt'); }}
                style={{
                  flex: 1,
                  minHeight: '38px',
                  background: language === 'pt' ? '#2B2620' : '#FFFFFF',
                  color: language === 'pt' ? '#FAF6EE' : '#2B2620',
                  border: '1.5px solid #2B2620',
                  borderRadius: '6px',
                  fontWeight: 900,
                  fontFamily: 'monospace',
                  fontSize: '11.5px',
                  cursor: 'pointer'
                }}
              >
                🇧🇷 Português
              </button>
              <button
                onClick={() => { soundFx.playClick(); setLanguage('en'); }}
                style={{
                  flex: 1,
                  minHeight: '38px',
                  background: language === 'en' ? '#2B2620' : '#FFFFFF',
                  color: language === 'en' ? '#FAF6EE' : '#2B2620',
                  border: '1.5px solid #2B2620',
                  borderRadius: '6px',
                  fontWeight: 900,
                  fontFamily: 'monospace',
                  fontSize: '11.5px',
                  cursor: 'pointer'
                }}
              >
                🇺🇸 English
              </button>
            </div>

            {/* Reiniciar Partida + Forçar Visão Desktop + Sair do Playtest */}
            <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid #D6CBB8', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                onClick={() => {
                  if (gameMode === 'lan' && myRole !== 'player-1') {
                    alert(language === 'en' ? 'Only the Host (Player 1) can reset an online match.' : 'Apenas o Host (Jogador 1) pode reiniciar uma partida online.');
                    return;
                  }
                  if (confirm(t('nav.resetConfirm'))) {
                    soundFx.playClick();
                    setDrawerOpen(false);
                    resetBoardGame();
                  }
                }}
                style={{
                  width: '100%',
                  minHeight: '40px',
                  background: '#FFFFFF',
                  color: '#4B4337',
                  border: '1.5px solid #2B2620',
                  borderRadius: '6px',
                  fontSize: '11.5px',
                  fontWeight: 800,
                  fontFamily: 'monospace',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <RefreshCw size={14} /> {t('nav.resetGame')}
              </button>

              {onForceDesktop && (
                <button
                  onClick={() => {
                    soundFx.playClick();
                    setDrawerOpen(false);
                    onForceDesktop();
                  }}
                  style={{
                    width: '100%',
                    minHeight: '38px',
                    background: '#F3EFE6',
                    color: '#5A5245',
                    border: '1px solid #C8BFB0',
                    borderRadius: '6px',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    fontFamily: 'monospace',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    cursor: 'pointer'
                  }}
                >
                  <Monitor size={13} /> {language === 'en' ? 'Switch to Classic Desktop View' : 'Alternar p/ Visão Desktop Clássica'}
                </button>
              )}

              <button
                onClick={() => {
                  sessionStorage.removeItem('pwnd_playtest_auth_token_v1');
                  window.location.reload();
                }}
                style={{
                  width: '100%',
                  minHeight: '36px',
                  background: 'transparent',
                  color: '#991B1B',
                  border: '1px dashed #DC2626',
                  borderRadius: '6px',
                  fontSize: '10.5px',
                  fontWeight: 800,
                  fontFamily: 'monospace',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <Lock size={12} /> {language === 'en' ? 'Lock Playtest Session' : 'Bloquear Sessão do Playtest'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          5. MODAIS LOCAIS DO MOBILE (EXTRATO, MANUAL IN-APP, PHISHING, MARCO)
      ═══════════════════════════════════════════════════════════════════ */}
      {ledgerOpen && (
        <BountyLedgerModal
          isOpen={ledgerOpen}
          onClose={() => setLedgerOpen(false)}
          ledger={bountyLedger}
          totalCash={playerScore}
        />
      )}

      {/* Manual Completo em Modal Interno (evita problemas de popup/sessionStorage no Safari iOS) */}
      {manualModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            background: '#0b0d11',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <div
            style={{
              padding: '10px 14px',
              background: '#1E1B18',
              color: '#FAF6EE',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '2px solid #D97706',
              fontFamily: 'monospace'
            }}
          >
            <span style={{ fontSize: '12.5px', fontWeight: 900 }}>📖 {t('nav.manual')}</span>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                onClick={() => window.open(language === 'en' ? '/pwned-manual-sucesso-v1-en.html' : '/pwned-manual-sucesso-v1.html', '_blank')}
                style={{
                  padding: '6px 10px',
                  background: '#334155',
                  color: '#F8FAFC',
                  border: 'none',
                  borderRadius: '5px',
                  fontSize: '10.5px',
                  fontWeight: 800,
                  fontFamily: 'monospace',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer'
                }}
              >
                <ExternalLink size={12} /> {language === 'en' ? 'New Tab' : 'Nova Aba'}
              </button>
              <button
                onClick={() => setManualModalOpen(false)}
                style={{
                  padding: '6px 12px',
                  background: '#DC2626',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '5px',
                  fontSize: '11px',
                  fontWeight: 900,
                  fontFamily: 'monospace',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer'
                }}
              >
                <X size={14} /> {language === 'en' ? 'Close' : 'Fechar'}
              </button>
            </div>
          </div>
          <iframe
            src={language === 'en' ? '/pwned-manual-sucesso-v1-en.html' : '/pwned-manual-sucesso-v1.html'}
            title={language === 'en' ? 'PWNED Official Rulebook' : 'Manual Oficial PWNED'}
            style={{ flex: 1, width: '100%', border: 'none', background: '#0b0d11' }}
          />
        </div>
      )}

      {/* Modal de Detalhe de Marco Especial da Trilha */}
      {activeMilestoneModal && (
        <div
          onClick={() => setActiveMilestoneModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1150,
            padding: '16px'
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#FAF6EE',
              border: '3px solid #2B2620',
              borderRadius: '12px',
              padding: '22px',
              maxWidth: '360px',
              width: '100%',
              textAlign: 'center'
            }}
          >
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>{activeMilestoneModal.icon}</div>
            <h3 style={{ fontSize: '17px', fontWeight: 900, fontFamily: 'monospace', color: '#1E1B18', marginBottom: '8px' }}>
              {getLocalizedMilestone(activeMilestoneModal, language).label}
            </h3>
            <p style={{ fontSize: '12.5px', color: '#4B4337', lineHeight: 1.5, marginBottom: '16px' }}>
              {getLocalizedMilestone(activeMilestoneModal, language).effectDescription}
            </p>
            <button
              onClick={() => setActiveMilestoneModal(null)}
              style={{
                width: '100%',
                minHeight: '42px',
                background: '#1E1B18',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontWeight: 900,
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

      {/* Modal de Escolha de Vítima do Phishing (Social Engineer) */}
      {phishingModalCardId && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1150,
            padding: '16px'
          }}
        >
          <div
            style={{
              maxWidth: '400px',
              width: '100%',
              padding: '20px',
              background: '#FAF6EE',
              border: '2.5px solid #BE185D',
              borderRadius: '12px',
              color: '#1E1B18',
              fontFamily: 'monospace'
            }}
          >
            <h3 style={{ fontSize: '15px', fontWeight: 900, color: '#BE185D', margin: '0 0 8px 0' }}>
              🎭 {language === 'en' ? 'PHISHING: CHOOSE VICTIM' : 'PHISHING: ESCOLHA A VÍTIMA'}
            </h3>
            <p style={{ fontSize: '11.5px', color: '#4B4337', marginBottom: '14px', lineHeight: 1.4 }}>
              {language === 'en'
                ? `Give [${playerHand.find(c => c.id === phishingModalCardId)?.name}] and pull 1 random card from:`
                : `Entregar [${playerHand.find(c => c.id === phishingModalCardId)?.name}] e puxar 1 carta aleatória de:`}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
              {allPlayers
                .filter(p => p.id !== myRole && p.hand.length > 0)
                .map(opp => (
                  <button
                    key={opp.id}
                    onClick={() => {
                      soundFx.playClick();
                      actionSocialPhishing?.(phishingModalCardId, opp.id);
                      setPhishingModalCardId(null);
                    }}
                    style={{
                      minHeight: '44px',
                      padding: '10px 12px',
                      background: '#FFFFFF',
                      border: `2px solid ${opp.color || '#2B2620'}`,
                      borderRadius: '8px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      fontFamily: 'monospace'
                    }}
                  >
                    <strong style={{ fontSize: '12px', color: opp.color || '#1E1B18' }}>
                      {getLocalizedPlayerName(opp.name, language)}
                    </strong>
                    <span style={{ fontSize: '11px', fontWeight: 900 }}>🃏 {opp.hand.length}</span>
                  </button>
                ))}
            </div>
            <button
              onClick={() => setPhishingModalCardId(null)}
              style={{
                width: '100%',
                minHeight: '40px',
                background: '#F3EFE6',
                color: '#4B4337',
                border: '1.5px solid #2B2620',
                borderRadius: '6px',
                fontWeight: 800,
                fontFamily: 'monospace',
                fontSize: '11.5px',
                cursor: 'pointer'
              }}
            >
              {language === 'en' ? 'Cancel' : 'Cancelar'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
