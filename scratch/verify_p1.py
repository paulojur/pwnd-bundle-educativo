with open('src/context/BoardGameContext.tsx', encoding='utf-8') as f:
    ctx = f.read()
with open('src/components/BoardGameMain.tsx', encoding='utf-8') as f:
    main = f.read()
with open('src/components/ObserverMetricsModal.tsx', encoding='utf-8') as f:
    obs = f.read()

checks = {
    '1a. pendingNo* promoted in finalizeTurnAdvance': 'Boolean(p.statusEffects?.pendingNoExploit)' in ctx and 'applyTurnStatusFlag' in ctx,
    '1b. freeToolInstallReady persisted (no setFreeToolInstallAvailable)': 'setFreeToolInstallAvailable' not in ctx and 'freeToolInstallReady' in ctx,
    '2a. targetHitRound reset in resetBoardGame/startLanMatch/RESET_GAME (>=3)': ctx.count('updateTargetHitRound(null)') >= 3,
    '2b. targetHitRound synced in STATE_SYNC/END_TURN/REQUEST_STATE (>=4)': ctx.count('targetHitRound:') >= 4 and 'payload.targetHitRound !== undefined' in ctx,
    '2c. checkFortyKOnPlayers called in Report, Events, Exploit Forge (>=3)': ctx.count('checkFortyKOnPlayers(') >= 3,
    '3a. Throne Room deferred event & noob queue': 'pendingDeferredEventRef.current =' in ctx and 'queuedDeckPeeksRef.current.push' in ctx,
    '3b. ProgramSelectorModal gated on !activeEventCard && !pendingDeckPeek': 'awaitingProgramPick && !activeEventCard && !pendingDeckPeek' in main,
    '4. Clear Wire 2-alert penalty & workingPlayers deep clone': 'const workingPlayers =' in ctx and 'nextTargetAlerts >= 2' in ctx,
    '5. XSS-10 Vain Mirror +1 (not x2)': 'drawQty *= 2' not in ctx and 'vainMirrorTriggered' in ctx,
    '6. Social Engineer allowSocialRedirect=false on 4 TODOS events': ctx.count('checkNegativeEventDefense(rId, false, false, false)') == 4,
    '7. evt-02 hand fallback removed': 'Fallback evt-02' not in ctx,
    '8. submitMatchFeedback uses FEEDBACK not SETUP': "'FEEDBACK'" in ctx and 'FEEDBACK:' in obs and "'SETUP',\n      `💬" not in ctx
}

all_ok = True
for k, v in checks.items():
    print(('PASS' if v else 'FAIL'), '-', k)
    if not v:
        all_ok = False
print('ALL CHECKS PASSED:', all_ok)
