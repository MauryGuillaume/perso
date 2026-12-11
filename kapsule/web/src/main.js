import './migrationNom.js'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { hasStartedProgram, startDemoProgram } from '@/mock/programState.js'

// Démo en page web : on arrive directement dans l'app, sur le profil d'exemple (pas de questionnaire).
if (import.meta.env.VITE_DEMO && !hasStartedProgram()) startDemoProgram()
import router from './router/index.js'
import './styles/global.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
