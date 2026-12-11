import json, sys, collections
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from exercices import EX
from pathologies import P
from autres import RF, TESTS, S, PROG
out = sys.argv[1]
exids = {e['id'] for e in EX}; rfids = {r['id'] for r in RF}
errs = []
use = collections.defaultdict(list)
for p in P:
    for r in p['drapeaux_rouges']:
        if r not in rfids: errs.append(('rf', p['id'], r))
    for s in p['sources']:
        if s not in S: errs.append(('src', p['id'], s))
    for ph in p['phases']:
        for e in ph['exercices']:
            if e not in exids: errs.append(('ex', p['id'], e))
            elif p['id'] not in use[e]: use[e].append(p['id'])
for e in EX:
    for s in e['sources']:
        if s not in S: errs.append(('src', e['id'], s))
for g in PROG:
    for e in g['exercices']:
        if e not in exids: errs.append(('ex', g['id'], e))
        elif g['id'] not in use[e]: use[e].append(g['id'])
    for x in g['sources']:
        if x not in S: errs.append(('src', g['id'], x))
for t in TESTS:
    if t['source'] not in S: errs.append(('src', t['id'], t['source']))
for e in EX: e['utilise_dans'] = use.get(e['id'], [])
if errs:
    for x in errs: print(x)
    sys.exit(1)
unused = [e['id'] for e in EX if not e['utilise_dans']]
print('exercices', len(EX), 'pathologies', len(P), 'drapeaux', len(RF), 'tests', len(TESTS), 'sources', len(S))
print('exercices non rattachés:', unused)
meta = {"version": "1.0.0", "date": "2026-12-11", "langue": "fr",
        "avertissement": "Contenu informatif, ne remplace pas un avis médical ou kinésithérapique. Voir 01-securite.md."}
def dump(name, key, data):
    with open(f'{out}/{name}', 'w', encoding='utf-8') as f:
        json.dump({**meta, key: data}, f, ensure_ascii=False, indent=2)
dump('exercices.json', 'exercices', EX)
dump('pathologies.json', 'pathologies', P)
dump('drapeaux-rouges.json', 'drapeaux_rouges', RF)
dump('tests-evaluation.json', 'tests', TESTS)
dump('programmes.json', 'programmes', PROG)
dump('sources.json', 'sources', sorted(S.values(), key=lambda s: s['id']))
