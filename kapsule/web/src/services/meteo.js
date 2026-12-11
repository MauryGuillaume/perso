// Petit bus pour déclencher un orage à la demande (panneau de démo), en plus des orages réguliers.
import { reactive } from 'vue'
export const meteo = reactive({ demande: 0 })
export function declencherOrage() { meteo.demande += 1 }
