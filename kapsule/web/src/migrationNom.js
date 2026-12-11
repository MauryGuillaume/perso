// Livora s'appelle désormais Kapsule : les données déjà enregistrées dans le navigateur
// (clés « livora.* ») sont recopiées une fois sous « kapsule.* » pour ne rien perdre.
// Doit être importé avant tout le reste (cf main.js).
try {
  if (!localStorage.getItem('kapsule.migrationLivora')) {
    for (const ancienne of Object.keys(localStorage)) {
      if (!ancienne.startsWith('livora.')) continue
      const nouvelle = 'kapsule.' + ancienne.slice('livora.'.length)
      if (localStorage.getItem(nouvelle) == null) localStorage.setItem(nouvelle, localStorage.getItem(ancienne))
      localStorage.removeItem(ancienne)
    }
    localStorage.setItem('kapsule.migrationLivora', '1')
  }
} catch {
  // Stockage indisponible (navigation privée) : rien à migrer.
}
