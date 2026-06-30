<script setup lang="ts">
import { Toaster } from '@/components/ui/sonner'
</script>

<template>
  <div class="min-h-screen bg-background">
    <!-- 固定顶部 Header -->
    <header class="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div class="flex h-14 items-center px-6">
        <div class="flex items-center gap-2 font-semibold text-lg">
          <span class="text-primary">📦</span>
          <span>商品管理后台</span>
          <span class="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-amber-700 dark:bg-amber-900 dark:text-amber-300">harness</span>
        </div>
      </div>
    </header>

    <!-- 主体内容 -->
    <main>
      <router-view />
    </main>
  </div>

  <!-- 全局 Toast -->
  <Toaster position="top-right" rich-colors />
</template>
