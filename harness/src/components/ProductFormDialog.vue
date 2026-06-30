<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { X, Plus, Trash2 } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Product, Sku, Category } from '@/types'
import { CATEGORIES, PRODUCT_STATUSES, PRODUCT_STATUS_LABELS } from '@/types'

interface SkuFormRow {
  id: string
  sku: string
  price: number | string
  stock: number | string
  specsStr: string
}

interface Props {
  product?: Product | null
}

const props = defineProps<Props>()
const emit = defineEmits<{
  close: []
  submit: []
}>()

const isEdit = computed(() => !!props.product)

// ---- 表单字段 ----
const name = ref('')
const category = ref<Category>('电子产品')
const status = ref('active')
const description = ref('')
const lowStockThreshold = ref(10)
const skuRows = ref<SkuFormRow[]>([])

// 表单校验错误
const fieldErrors = ref<Record<string, string>>({})

// 提交中
const submitting = ref(false)

// 初始化表单
watch(
  () => props.product,
  (p) => {
    if (p) {
      name.value = p.name
      category.value = p.category
      status.value = p.status
      description.value = p.description
      lowStockThreshold.value = p.lowStockThreshold
      skuRows.value = p.skus.map((s) => ({
        id: s.id,
        sku: s.sku,
        price: s.price,
        stock: s.stock,
        specsStr: Object.entries(s.specs)
          .map(([k, v]) => `${k}:${v}`)
          .join(', '),
      }))
    } else {
      name.value = ''
      category.value = '电子产品'
      status.value = 'active'
      description.value = ''
      lowStockThreshold.value = 10
      skuRows.value = [{ id: '', sku: '', price: '', stock: '', specsStr: '' }]
    }
    fieldErrors.value = {}
  },
  { immediate: true },
)

/** 解析规格字符串为 Record */
function parseSpecs(specsStr: string): Record<string, string> {
  const result: Record<string, string> = {}
  if (!specsStr.trim()) return result
  for (const part of specsStr.split(',')) {
    const [k, ...v] = part.split(':')
    if (k && v.length > 0) {
      result[k.trim()] = v.join(':').trim()
    }
  }
  return result
}

/** 表单校验 */
function validate(): boolean {
  const errs: Record<string, string> = {}

  if (!name.value.trim()) {
    errs.name = '商品名不能为空'
  }

  // SKU 校验
  const seenCodes = new Set<string>()

  for (let i = 0; i < skuRows.value.length; i++) {
    const row = skuRows.value[i]
    const code = row.sku.trim()

    if (!code) {
      errs[`sku_${i}_code`] = 'SKU 编码不能为空'
    } else if (seenCodes.has(code)) {
      errs[`sku_${i}_code`] = 'SKU 编码重复'
    }
    seenCodes.add(code)

    const price = Number(row.price)
    if (!row.price || isNaN(price) || price <= 0) {
      errs[`sku_${i}_price`] = '价格必须 > 0'
    }

    const stock = Number(row.stock)
    if (row.stock === '' || isNaN(stock) || stock < 0) {
      errs[`sku_${i}_stock`] = '库存不能为负'
    }
  }

  fieldErrors.value = errs
  return Object.keys(errs).length === 0
}

/** 新增 SKU 行 */
function addSkuRow() {
  skuRows.value = [...skuRows.value, { id: '', sku: '', price: '', stock: '', specsStr: '' }]
}

/** 删除 SKU 行 */
function removeSkuRow(index: number) {
  if (skuRows.value.length <= 1) return
  const next = [...skuRows.value]
  next.splice(index, 1)
  skuRows.value = next
  // 清除该行的错误信息
  fieldErrors.value = {}
}

/** 提交表单——校验通过后通知父组件保存 */
function handleSubmit() {
  if (!validate()) return
  emit('submit')
}

/** 获取某行 SKU 错误 */
function getSkuError(index: number, field: string): string {
  return fieldErrors.value[`sku_${index}_${field}`] || ''
}

/** 构建 Sku 数组供父组件提交 */
function buildSkus(): Omit<Sku, 'id'>[] {
  return skuRows.value.map((row) => ({
    sku: row.sku.trim(),
    price: Number(row.price),
    stock: Number(row.stock),
    specs: parseSpecs(row.specsStr),
  }))
}

/** 构建现有 SKU 数组(含 id) */
function buildSkusWithIds(): (Omit<Sku, 'id'> & { id?: string })[] {
  return skuRows.value.map((row) => ({
    id: row.id || undefined,
    sku: row.sku.trim(),
    price: Number(row.price),
    stock: Number(row.stock),
    specs: parseSpecs(row.specsStr),
  }))
}

defineExpose({ buildSkus, buildSkusWithIds, validate, name, category, status, description, lowStockThreshold })
</script>

<template>
  <Teleport to="body">
    <!-- 遮罩层 -->
    <div class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto pt-10 pb-10">
      <div class="fixed inset-0 bg-black/50" @click="emit('close')" />

      <!-- 弹窗 -->
      <div class="relative z-10 w-full max-w-2xl rounded-lg border bg-background shadow-lg">
        <!-- 标题栏 -->
        <div class="flex items-center justify-between border-b px-6 py-4">
          <h2 class="text-lg font-semibold">{{ isEdit ? '编辑商品' : '新建商品' }}</h2>
          <button class="rounded-md p-1 hover:bg-muted" @click="emit('close')">
            <X class="size-5" />
          </button>
        </div>

        <!-- 表单体 -->
        <div class="space-y-4 px-6 py-4">
          <!-- 商品名 -->
          <div class="space-y-1.5">
            <Label for="prod-name">商品名 <span class="text-red-500">*</span></Label>
            <Input id="prod-name" v-model="name" placeholder="请输入商品名" />
            <p v-if="fieldErrors.name" class="text-xs text-red-500">{{ fieldErrors.name }}</p>
          </div>

          <!-- 分类 + 状态 并排 -->
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <Label>分类</Label>
              <Select v-model="category">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem v-for="cat in CATEGORIES" :key="cat" :value="cat">{{ cat }}</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div class="space-y-1.5">
              <Label>状态</Label>
              <Select v-model="status">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem v-for="s in PRODUCT_STATUSES" :key="s" :value="s">
                      {{ PRODUCT_STATUS_LABELS[s] }}
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>

          <!-- 描述 -->
          <div class="space-y-1.5">
            <Label for="prod-desc">描述</Label>
            <textarea
              id="prod-desc"
              v-model="description"
              class="flex min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              placeholder="请输入商品描述"
            />
          </div>

          <!-- 低库存阈值 -->
          <div class="space-y-1.5">
            <Label for="prod-threshold">低库存阈值</Label>
            <Input id="prod-threshold" v-model.number="lowStockThreshold" type="number" min="0" class="w-32" />
          </div>

          <!-- SKU 管理 -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <Label>SKU 规格管理</Label>
              <Button variant="outline" size="sm" @click="addSkuRow">
                <Plus class="size-3.5 mr-1" /> 新增 SKU
              </Button>
            </div>

            <div class="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU 编码</TableHead>
                    <TableHead>价格</TableHead>
                    <TableHead>库存</TableHead>
                    <TableHead>规格 (格式: 键:值, 键:值)</TableHead>
                    <TableHead class="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow v-for="(row, i) in skuRows" :key="i">
                    <!-- SKU 编码 -->
                    <TableCell>
                      <div class="space-y-1">
                        <Input v-model="row.sku" placeholder="如: IP15-128-BK" class="h-8 text-sm" />
                        <p v-if="getSkuError(i, 'code')" class="text-xs text-red-500">{{ getSkuError(i, 'code') }}</p>
                      </div>
                    </TableCell>
                    <!-- 价格 -->
                    <TableCell>
                      <div class="space-y-1">
                        <Input v-model.number="row.price" type="number" min="0" step="0.01" placeholder="0" class="h-8 w-24 text-sm" />
                        <p v-if="getSkuError(i, 'price')" class="text-xs text-red-500">{{ getSkuError(i, 'price') }}</p>
                      </div>
                    </TableCell>
                    <!-- 库存 -->
                    <TableCell>
                      <div class="space-y-1">
                        <Input v-model.number="row.stock" type="number" min="0" placeholder="0" class="h-8 w-20 text-sm" />
                        <p v-if="getSkuError(i, 'stock')" class="text-xs text-red-500">{{ getSkuError(i, 'stock') }}</p>
                      </div>
                    </TableCell>
                    <!-- 规格 -->
                    <TableCell>
                      <Input v-model="row.specsStr" placeholder="颜色:黑色, 尺码:L" class="h-8 text-sm" />
                    </TableCell>
                    <!-- 删除 -->
                    <TableCell>
                      <Button variant="ghost" size="icon" class="size-8" :disabled="skuRows.length <= 1" @click="removeSkuRow(i)">
                        <Trash2 class="size-3.5 text-muted-foreground" />
                      </Button>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </div>
        </div>

        <!-- 底部按钮 -->
        <div class="flex items-center justify-end gap-3 border-t px-6 py-4">
          <Button variant="outline" @click="emit('close')">取消</Button>
          <Button :disabled="submitting" @click="handleSubmit">
            {{ submitting ? '保存中...' : '保存' }}
          </Button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
