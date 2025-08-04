<template>
  <div id="app">
    <Navbar />
    <main class="app-main">
      <router-view />
    </main>
    <footer class="app-footer">
      <p>Difi Policy Assistant v1.0 © 2025 | Secure AI-Powered Policy Management</p>
    </footer>
  </div>
</template>

<script setup>
import Navbar from '@/views/Navbar.vue'
import { RouterView } from 'vue-router'
</script>

<style>
@import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css');
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Montserrat:wght@600;700&display=swap');
@import './assets/styles.css';
</style>