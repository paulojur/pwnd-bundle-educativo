with open('src/context/BoardGameContext.tsx', encoding='utf-8') as f:
    ctx = f.read()
with open('src/components/BoardGameMain.tsx', encoding='utf-8') as f:
    main = f.read()
with open('src/components/DiceRoller.tsx', encoding='utf-8') as f:
    dice = f.read()

checks = {
    '1. FIFO alertQueue & pendingAlertCount exposed': 'const [alertQueue, setAlertQueue]' in ctx and 'pendingAlertCount' in ctx and 'pendingAlertCount > 1' in main,
    '2. LAN turn arrival notification in END_TURN': 'Sua Vez de Jogar!' in ctx,
    '3. LAN host reset notification in RESET_GAME': 'Nova Partida Iniciada pelo Host' in ctx,
    '4. All 17 previously silent events now notify remote players': all(s in ctx for s in [
        'Triage Delay!', 'Bug Bounty Mediation!', 'Zero Day Disclosure!',
        'Public Disclosure!', 'Bounty Increase! (+$1.5k)', 'WAF Deployed! (Sem INJ)',
        'DNS Hijack!', 'Responsible Disclosure!', 'CVE Assignment Delayed!',
        'Bug Collision!', 'Hall of Fame Update!', 'Rate Limited!',
        '2FA Enforced! (Sem AUTH)', 'Bug Bounty Conference!', 'Acquisition! Mercado Renovado',
        'Swag Drop!', 'Bounty Ético (+$1.5k)'
    ]),
    '5. Special Bounty Milestone & Reputation Theft alerts': 'Casa Especial:' in ctx and 'Reputação Roubada!' in ctx,
    '6. Positive events mapped to effectType=bounty': 'POSITIVE_EVENT_IDS' in ctx and "effectType: POSITIVE_EVENT_IDS.has(e.id) ? 'bounty' : 'patch'" in ctx,
    '7. Visual Bypass lockout during evt-15 in DiceRoller & BoardGameMain': 'bypassBlockedByEvent' in dice and 'bypassBlockedByEvent={activeRoundEvents.some' in main and 'Bypass BLOQUEADO' in main,
    '8. Complete STATE_SYNC for market/decks in actionInfiltrar, Exploit Forge, resolveDeckPeek, rotateMarketProgram, acceptPatch': (
        'syncedMarket ? { programMarket: syncedMarket' in ctx and
        'nextMainSynced' in ctx and
        'nextToolSynced' in ctx and
        'nextProgDiscPatch' in ctx
    ),
    '9. setMyRole blocks unauthorized switches in LAN while allowing lobby force=true': (
        'if (!force && (gameMode === \'lan\' || Boolean(roomCode)))' in ctx and
        'setMyRole(role, true)' in main
    )
}

all_ok = True
for k, v in checks.items():
    print(('PASS' if v else 'FAIL'), '-', k)
    if not v:
        all_ok = False
print('ALL P2 CHECKS PASSED:', all_ok)
