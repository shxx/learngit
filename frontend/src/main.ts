import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import App from './App.vue'
import router from './router'
import { vPermission } from './directives/permission'
import './styles/main.scss'

const app = createApp(App)

app.use(createPinia())
app.use(router)
// 全量引入仅用于 Mock 联调期快速出活；联调后按需引入优化包体【联调后优化项】
app.use(ElementPlus, { locale: zhCn })
app.directive('permission', vPermission)

for (const [name, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(name, component)
}

app.mount('#app')
