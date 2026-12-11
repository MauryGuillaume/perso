// Reprise des données enregistrées dans le navigateur sous l'ancien nom (Movyx / PodoLogiciel).
// Importé en tout premier dans main.js : les clés « movyx_… » deviennent « podalis_… »
// avant que les stores ne les lisent. Une clé déjà présente sous le nouveau nom n'est jamais écrasée.
const ANCIEN = 'movyx_'
const NOUVEAU = 'podalis_'

function reprendre(stockage) {
  try {
    const anciennes = []
    for (let i = 0; i < stockage.length; i++) {
      const k = stockage.key(i)
      if (k && k.startsWith(ANCIEN)) anciennes.push(k)
    }
    for (const k of anciennes) {
      const nouvelle = NOUVEAU + k.slice(ANCIEN.length)
      if (stockage.getItem(nouvelle) === null) stockage.setItem(nouvelle, stockage.getItem(k))
      stockage.removeItem(k)
    }
    return anciennes.length
  } catch {
    return 0 // stockage indisponible (navigation privée stricte) : rien à reprendre
  }
}

export const clesReprises = reprendre(window.localStorage) + reprendre(window.sessionStorage)
