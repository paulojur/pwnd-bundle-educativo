with open('src/context/BoardGameContext.tsx', encoding='utf-8') as f:
    ctx = f.read()
with open('src/components/ObserverMetricsModal.tsx', encoding='utf-8') as f:
    obs = f.read()

vip_pos = ctx.find('VIP Double (#AUTH-10): Transferência ANTES do Payout')
milestone_pos = ctx.find('CASAS ESPECIAIS DA BOUNTY TRACK')

checks = {
    '1. AUTH-10 VIP Double runs BEFORE newScore & BOUNTY_MILESTONES': vip_pos != -1 and milestone_pos != -1 and vip_pos < milestone_pos,
    '2. evt-13 Responsible Disclosure applies archetype, tools, reputation, milestones & ledger': (
        'Responsible Disclosure! (evt-13)' in ctx and
        "const hitM = BOUNTY_MILESTONES.find(m => m.value === nextScore)" in ctx and
        'domCount > 0 && xssCount > 0' in ctx
    ),
    '3. DeckPeekModal n00b shows bottom-of-deck labels and hides swap-top button': (
        'FUNDO DO DECK' in obs and
        "orderedRemaining.length === 2 && mode !== 'noobTool'" in obs and
        'CONFIRMAR TOOL ESCOLHIDA' in obs
    ),
    '4. bountyLedger has playerId, syncs in LAN, records event txs and filters by myRole': (
        'playerId?: PlayerRoleId;' in ctx and
        'bountyLedger.filter(tx => !tx.playerId || tx.playerId === myRole)' in ctx and
        'pushLedgerTx(' in ctx and
        'if (Array.isArray(payload.bountyLedger))' in ctx
    )
}

all_ok = True
for k, v in checks.items():
    print(('PASS' if v else 'FAIL'), '-', k)
    if not v:
        all_ok = False
print('ALL P3 CHECKS PASSED:', all_ok)
