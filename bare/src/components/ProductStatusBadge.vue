<script setup lang="ts">
import type { ProductStatus } from '@/types'
import { Badge } from '@/components/ui/badge'

const props = defineProps<{
  status: ProductStatus
}>()

const label: Record<ProductStatus, string> = {
  active: '在售',
  inactive: '下架',
  draft: '草稿',
}
</script>

<template>
  <Badge
    v-if="props.status === 'active'"
    class="border-green-200 bg-green-100 text-green-700 hover:bg-green-100"
  >
    {{ label[props.status] }}
  </Badge>
  <Badge v-else-if="props.status === 'inactive'" variant="secondary">
    {{ label[props.status] }}
  </Badge>
  <Badge
    v-else
    class="border-yellow-200 bg-yellow-100 text-yellow-700 hover:bg-yellow-100"
  >
    {{ label[props.status] }}
  </Badge>
</template>
