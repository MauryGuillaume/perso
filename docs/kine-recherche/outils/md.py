import json, sys
d = sys.argv[1]
L = lambda n, k: json.load(open(f'{d}/data/{n}', encoding='utf-8'))[k]
EX = {e['id']: e for e in L('exercices.json', 'exercices')}
P = L('pathologies.json', 'pathologies'); RF = {r['id']: r for r in L('drapeaux-rouges.json', 'drapeaux_rouges')}
S = L('sources.json', 'sources'); SD = {s['id']: s for s in S}
ZN = {"rachis-lombaire": "Bas du dos", "rachis-cervical": "Cou", "rachis-thoracique": "Haut du dos et posture", "epaule": "Épaule",
      "coude": "Coude", "poignet": "Poignet et main", "hanche": "Hanche", "aine": "Aine", "genou": "Genou", "cheville": "Cheville",
      "pied": "Pied", "jambe": "Jambe", "mollet": "Mollet", "ischio-jambiers": "Cuisse (ischio-jambiers)", "general": "Général et publics spécifiques"}
AUTO = {"oui": "Autogestion possible (après tri des drapeaux rouges)", "apres-avis": "Avis médical ou kiné d'abord", "non": "Rééducation encadrée obligatoire"}
o = ["# Pathologies et programmes par zone", "",
     "Généré à partir de `data/pathologies.json` et `data/exercices.json` (ne pas modifier à la main : modifier les données).", "",
     "Chaque fiche donne : description, signes, évolution, niveau d'autogestion, phases avec exercices et critères de passage, conseils, à éviter, drapeaux rouges, niveau de preuve.", ""]
order = list(ZN)
o.append("## Sommaire"); o.append("")
for z in order:
    ps = [p for p in P if p['zone'] == z]
    if ps: o.append(f"- **{ZN[z]}** : " + ", ".join(p['nom'].split(' (')[0] for p in ps))
o.append("")
for z in order:
    ps = [p for p in P if p['zone'] == z]
    if not ps: continue
    o += [f"## {ZN[z]}", ""]
    for p in ps:
        o += [f"### {p['nom']}", "", p['description'], ""]
        if p['alias']: o.append(f"*Autres noms : {', '.join(p['alias'])}*\n")
        if p['signes_typiques']: o.append("**Signes typiques** : " + " ; ".join(p['signes_typiques']) + ".\n")
        if p['evolution_habituelle']: o.append(f"**Évolution** : {p['evolution_habituelle']}\n")
        o.append(f"**Prise en charge dans l'app** : {AUTO[p['auto_gestion_possible']]}. **Niveau de preuve** : {p['niveau_preuve']}.\n")
        if p['orientation_professionnel']: o.append(f"> ⚠️ {p['orientation_professionnel']}\n")
        o += ["| Phase | Durée | Objectifs | Exercices | Critère pour passer à la suite |", "|---|---|---|---|---|"]
        for ph in p['phases']:
            exs = ", ".join(EX[e]['nom'] for e in ph['exercices'])
            o.append(f"| {ph['nom']} | {ph['duree_indicative']} | {', '.join(ph['objectifs'])} | {exs} | {ph['criteres_passage'] or '—'} |")
        o.append("")
        if p['conseils']: o += ["**Conseils**", ""] + [f"- {c}" for c in p['conseils']] + [""]
        if p['a_eviter']: o.append("**À éviter** : " + " ; ".join(p['a_eviter']) + ".\n")
        o.append("**Drapeaux rouges à vérifier** : " + ", ".join(RF[r]['nom'] for r in p['drapeaux_rouges']) + ".\n")
        if p['sources']: o.append("**Sources** : " + ", ".join(f"[{SD[s]['auteurs']} {SD[s]['annee']}]({SD[s]['url']})" for s in p['sources']) + ".\n")
open(f'{d}/03-pathologies.md', 'w', encoding='utf-8').write("\n".join(o))
TY = {}
for s in S: TY.setdefault(s['type'], []).append(s)
o = ["# Sources", "", f"{len(S)} références, classées par type. Les identifiants sont ceux utilisés dans les fichiers JSON.", "",
     "Les références marquées « à vérifier » n'ont pas pu être confirmées dans le catalogue officiel pendant cette recherche.", ""]
for t in ["recommandation", "consensus", "meta-analyse", "revue-systematique", "revue", "essai", "cohorte", "programme", "regle-clinique", "cadre", "methode", "editorial", "ouvrage"]:
    if t not in TY: continue
    o += [f"## {t.replace('-', ' ').capitalize()}", ""]
    for s in sorted(TY[t], key=lambda s: -s['annee']):
        o.append(f"- `{s['id']}` : [{s['titre']}]({s['url']}), {s['auteurs']}, {s['annee']}." + (f" *{s['note']}*" if s['note'] else ""))
    o.append("")
open(f'{d}/06-sources.md', 'w', encoding='utf-8').write("\n".join(o))
print('ok')
