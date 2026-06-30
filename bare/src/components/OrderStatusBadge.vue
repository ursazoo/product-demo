<script setup lang="ts">
import type { OrderStatus } from '@/types'
import { Badge } from '@/components/ui/badge'

const props = defineProps<{
  status: OrderStatus
}>()

</script>

<template>
  <Badge
    v-if="props.status === '已完成'"
    class="border-green-200 bg-green-100 text-green-700 hover:bg-green-100"
  >
    已完成
  </Badge>
  <Badge v-else-if="props.status === '已取消'" variant="secondary">已取消</Badge>
  <Badge
    v-else-if="props.status === '已发货'"
    class="border-blue-200 bg-blue-100 text-blue-700 hover:bg-blue-100"
  >
    已发货
  </Badge>
  <Badge v-else>{{ props.status }}</Badge>
</template>
