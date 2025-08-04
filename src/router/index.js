import { createRouter, createWebHistory } from 'vue-router'
import PolicyUpload from '@/views/PolicyUpload.vue'
import PolicyChat from '@/views/PolicyChat.vue'

const routes = [
  {
    path: '/upload',
    name: 'PolicyUpload',
    component: PolicyUpload
  },
  {
    path: '/chat',
    name: 'PolicyChat',
    component: PolicyChat
  },
  {
    path: '/',
    redirect: '/chat'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router