import { createApp } from 'vue'
import { pinia } from "@/stores"
import router from './router'
import App from './App.vue'

import './assets/main.css'

import PrimeVue from 'primevue/config';
import Aura from '@primeuix/themes/aura';
import 'primeicons/primeicons.css';

import Toast from 'vue-toastification'
import 'vue-toastification/dist/index.css'

const app = createApp(App)

app.use(pinia)

app.use(router)

app.use(PrimeVue, {
    theme: {
        preset: Aura,
        options: {
            darkModeSelector: '.dark-mode'
        }
    }
});

app.use(Toast)

app.mount('#app')
