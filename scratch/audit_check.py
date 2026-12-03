import csv, re

def load_tsv(path):
    with open(path, encoding='utf-8-sig') as f:
        return list(csv.DictReader(f, delimiter='\t'))

with open('src/data/canonicalV14Data.ts', encoding='utf-8') as f:
    ts = f.read()

ts_unescaped = ts.replace('\\"', '"').replace("\\'", "'")

print('--- CHECKING ALL TSV BODIES (unescaped) ---')
for name, path in [
    ('programas', 'Screentop/TSV/programas_36.tsv'),
    ('vulnerabilidades', 'Screentop/TSV/vulnerabilidades_80.tsv'),
    ('eventos', 'Screentop/TSV/eventos_24.tsv'),
    ('ferramentas', 'Screentop/TSV/ferramentas_48.tsv'),
    ('arquetipos', 'Screentop/TSV/arquetipos_6.tsv'),
    ('safeguards', 'Screentop/TSV/safeguards_10.tsv'),
]:
    rows = load_tsv(path)
    diffs = []
    for r in rows:
        b = r['Body'].strip()
        if b not in ts_unescaped:
            diffs.append((r.get('Id',''), r.get('Title',''), b))
    print(f'{name}: total={len(rows)}, body_diffs={len(diffs)}')
    for d in diffs[:5]:
        print('  DIFF:', d)

print('\n--- ALL MECHANICAL / NOISY VULNERABILITIES IN TSV ---')
vulns = load_tsv('Screentop/TSV/vulnerabilidades_80.tsv')
for v in vulns:
    noise = v.get('Noise', '').strip().upper()
    body = v.get('Body', '').strip()
    is_mech = noise == 'NOISY' or any(k in body.upper() for k in [
        'CORINGA', 'BÔNUS', 'BONUS', 'ROUBE', 'COMPRE', 'DESCARTE', 'ALERTA',
        'REPUTA', 'GRÁTIS', 'GRATIS', 'EXTRA', 'IGNORA', 'EXPLOIT', 'REPORT',
        'PATCH', 'TOOL', 'SAFEGUARD', 'EVENTO', 'TURNO', 'PRÓXIMO', 'OPONENTE',
        'MÃO', 'DECK', 'PAYOUT', 'BATE', 'PERDE', 'GANHE', 'AVANCE', 'DESVIO', 'ACESSO INTERNO', 'DOMINÓ', 'DOMINO'
    ])
    if is_mech:
        print(f"{v['Id']} | {v['Title']} | {v['Class']} | {v['Rarity']} | ${v['Bounty']} | {noise} | {body}")

print('\n--- MANUAL DIFF CHECK (Screentop vs public) ---')
with open('Screentop/pwned-manual-sucesso-v1.html', encoding='utf-8') as f:
    m_st = f.read()
with open('public/pwned-manual-sucesso-v1.html', encoding='utf-8') as f:
    m_pub = f.read()
# Strip the PlaytestGate/robots/watermark block from public
m_pub_clean = re.sub(r'<!-- Playtest Access Protection -->.*?</style>\s*', '', m_pub, flags=re.S)
print('Screentop len:', len(m_st), 'Public clean len:', len(m_pub_clean), 'Identical?', m_st.strip() == m_pub_clean.strip())
if m_st.strip() != m_pub_clean.strip():
    st_lines = m_st.splitlines()
    pub_lines = m_pub_clean.splitlines()
    for i in range(min(len(st_lines), len(pub_lines))):
        if st_lines[i] != pub_lines[i]:
            print(f'First diff at line {i+1}:')
            print('  ST :', st_lines[i][:120])
            print('  PUB:', pub_lines[i][:120])
            break
