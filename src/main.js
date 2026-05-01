import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import App from './App.vue'
import router from './router'
import { initMockData } from './services/db'
import './styles/global.css'

initMockData()

createApp(App).use(router).use(ElementPlus).mount('#app')
