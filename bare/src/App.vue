<script setup lang="ts">
import Badge from '@/components/ui/badge/Badge.vue'
import { Toaster } from '@/components/ui/sonner'
import { Package } from 'lucide-vue-next'
</script>

<template>
  <Toaster rich-colors close-button />

  <!-- 顶部固定 Header -->
  <header class="sticky top-0 z-40 border-b bg-background">
    <div class="mx-auto flex h-14 max-w-7xl items-center gap-3 px-6">
      <Package class="h-5 w-5 text-primary" />
      <span class="text-lg font-semibold tracking-tight">商品管理后台</span>
      <Badge variant="secondary" class="text-[10px] px-1.5 py-0 leading-tight">bare</Badge>
    </div>
  </header>

  <!-- 主内容 -->
  <main>
    <RouterView />
  </main>
</template>
