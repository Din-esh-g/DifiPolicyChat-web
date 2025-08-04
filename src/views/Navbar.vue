<template>
  <header class="app-header">
    <div class="logo">
      <i class="fas fa-shield-alt logo-icon"></i>
      <div class="logo-text">Difi Policy Assistant</div>
    </div>

    <div class="nav-tabs">
  
      <router-link
        to="/chat"
        class="nav-btn"
        :class="{ active: $route.path === '/chat' }"
      >
        <i class="fas fa-comments"></i> Policy Chat
      </router-link>
          <router-link
        to="/upload"
        class="nav-btn"
        :class="{ active: $route.path === '/upload' }"
      >
        <i class="fas fa-file-upload"></i> Upload Policy
      </router-link>
    </div>

    <div class="user-info">
      <div class="user-avatar">DG</div>
      <div>
        <div class="user-name">Diya Ghimire</div>
        
      </div>
    </div>
  </header>
</template>

<script setup>
import { useRoute } from 'vue-router'

const route = useRoute()
</script>
