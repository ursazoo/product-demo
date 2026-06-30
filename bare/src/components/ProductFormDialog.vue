<script setup lang="ts">
import { ref, computed } from 'vue'
import { toast } from 'vue-sonner'
import { Plus, Trash2, Loader2 } from 'lucide-vue-next'
import { useProductStore } from '@/stores/product'
import type { Product, Category, ProductStatus, Sku } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'

const props = defineProps<{
  product: Product | null
}>()

const emit = defineEmits<{
  saved: []
  close: []
}>()

const store = useProductStore()
const isEdit = computed(() => !!props.product)

// --- 表单状态 ---
const name = ref('')
const category = ref<Category>('电子产品')
const status = ref<ProductStatus>('draft')
const description = ref('')
const lowStockThreshold = ref(20)
const skus = ref<Sku[]>([])

const submitting = ref(false)
const errors = ref<Record<string, string>>({})

// --- 分类选项 ---
const categoryOptions: Category[] = ['电子产品', '服装', '食品', '图书', '其他']

// --- 初始化表单数据 ---
function initForm() {
  if (props.product) {
    name.value = props.product.name
    category.value = props.product.category
    status.value = props.product.status
    description.value = props.product.description
    lowStockThreshold.value = props.product.lowStockThreshold
    skus.value = props.product.skus.map((s) => ({ ...s }))
  } else {
    name.value = ''
    category.value = '电子产品'
    status.value = 'draft'
    description.value = ''
    lowStockThreshold.value = 20
    skus.value = [
      {
        id: '',
        sku: '',
        price: 0,
        stock: 0,
        specs: {},
      },
    ]
  }
  errors.value = {}
}

initForm()

// --- SKU 操作 ---
function addSku() {
  skus.value.push({
    id: '',
    sku: '',
    price: 0,
    stock: 0,
    specs: {},
  })
}

function removeSku(index: number) {
  if (skus.value.length <= 1) return
  skus.value.splice(index, 1)
}

// --- 校验 ---
function validate(): boolean {
  const e: Record<string, string> = {}

  if (!name.value.trim()) {
    e.name = '商品名不能为空'
  }

  if (skus.value.length === 0) {
    e.skus = '至少需要一个 SKU'
  }

  const skuCodes = new Set<string>()
  for (let i = 0; i < skus.value.length; i++) {
    const s = skus.value[i]
    if (!s.sku.trim()) {
      e[`sku_${i}_code`] = 'SKU 编码不能为空'
    } else if (skuCodes.has(s.sku.trim())) {
      e[`sku_${i}_code`] = 'SKU 编码不能重复'
    }
    skuCodes.add(s.sku.trim())

    if (s.price <= 0 || !s.price) {
      e[`sku_${i}_price`] = '价格必须大于 0'
    }
    if (s.stock < 0) {
      e[`sku_${i}_stock`] = '库存不能为负数'
    }
  }

  errors.value = e
  return Object.keys(e).length === 0
}

// --- 提交 ---
async function handleSubmit() {
  if (!validate()) return
  submitting.value = true

  const data = {
    name: name.value.trim(),
    category: category.value,
    status: status.value,
    description: description.value,
    lowStockThreshold: lowStockThreshold.value,
    skus: skus.value,
  }

  try {
    if (isEdit.value && props.product) {
      await store.update(props.product.id, data)
    } else {
      await store.create(data)
    }
    toast.success('保存成功')
    emit('saved')
  } catch (err) {
    toast.error('保存失败，请重试')
    console.error(err)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 py-10"
    @click.self="emit('close')"
  >
    <div class="w-full max-w-2xl rounded-lg bg-background shadow-lg">
      <!-- 标题栏 -->
      <div class="flex items-center justify-between border-b px-6 py-4">
        <h2 class="text-lg font-semibold">
          {{ isEdit ? '编辑商品' : '新建商品' }}
        </h2>
        <Button variant="ghost" size="icon-sm" @click="emit('close')">
          <span class="text-xl leading-none">&times;</span>
        </Button>
      </div>

      <!-- 表单内容 -->
      <div class="space-y-5 px-6 py-4">
        <!-- 商品名 -->
        <div class="space-y-1.5">
          <Label for="p-name">商品名 <span class="text-red-500">*</span></Label>
          <Input id="p-name" v-model="name" placeholder="请输入商品名" />
          <p v-if="errors.name" class="text-sm text-red-600">{{ errors.name }}</p>
        </div>

        <!-- 分类 -->
        <div class="space-y-1.5">
          <Label>分类</Label>
          <Select v-model="category">
            <SelectTrigger class="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="c in categoryOptions" :key="c" :value="c">
                {{ c }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <!-- 状态 -->
        <div class="space-y-1.5">
          <Label>状态</Label>
          <Select v-model="status">
            <SelectTrigger class="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">在售</SelectItem>
              <SelectItem value="inactive">下架</SelectItem>
              <SelectItem value="draft">草稿</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <!-- 描述 -->
        <div class="space-y-1.5">
          <Label for="p-desc">描述</Label>
          <Input id="p-desc" v-model="description" placeholder="商品描述（可选）" />
        </div>

        <!-- 低库存阈值 -->
        <div class="space-y-1.5">
          <Label for="p-threshold">低库存阈值</Label>
          <Input
            id="p-threshold"
            v-model.number="lowStockThreshold"
            type="number"
            min="0"
          />
        </div>

        <!-- SKU 管理 -->
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <Label>SKU 规格管理 <span class="text-red-500">*</span></Label>
            <Button size="sm" variant="outline" @click="addSku">
              <Plus class="h-3.5 w-3.5" />
              添加 SKU
            </Button>
          </div>
          <p v-if="errors.skus" class="text-sm text-red-600">{{ errors.skus }}</p>

          <div class="rounded-md border">
            <table class="w-full text-sm">
              <thead>
                <tr class="border-b bg-muted/50">
                  <th class="px-3 py-2 text-left font-medium">SKU 编码</th>
                  <th class="px-3 py-2 text-left font-medium">价格</th>
                  <th class="px-3 py-2 text-left font-medium">库存</th>
                  <th class="px-3 py-2 text-left font-medium">规格</th>
                  <th class="w-10 px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(sku, idx) in skus"
                  :key="idx"
                  class="border-b last:border-b-0"
                >
                  <td class="px-3 py-2">
                    <Input
                      v-model="sku.sku"
                      placeholder="如: TEE-WHT-M"
                      class="h-8 text-sm"
                    />
                    <p
                      v-if="errors[`sku_${idx}_code`]"
                      class="mt-0.5 text-xs text-red-600"
                    >
                      {{ errors[`sku_${idx}_code`] }}
                    </p>
                  </td>
                  <td class="px-3 py-2">
                    <Input
                      v-model.number="sku.price"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      class="h-8 w-24 text-sm"
                    />
                    <p
                      v-if="errors[`sku_${idx}_price`]"
                      class="mt-0.5 text-xs text-red-600"
                    >
                      {{ errors[`sku_${idx}_price`] }}
                    </p>
                  </td>
                  <td class="px-3 py-2">
                    <Input
                      v-model.number="sku.stock"
                      type="number"
                      min="0"
                      placeholder="0"
                      class="h-8 w-20 text-sm"
                    />
                    <p
                      v-if="errors[`sku_${idx}_stock`]"
                      class="mt-0.5 text-xs text-red-600"
                    >
                      {{ errors[`sku_${idx}_stock`] }}
                    </p>
                  </td>
                  <td class="px-3 py-2">
                    <Input
                      :model-value="
                        Object.entries(sku.specs)
                          .map(([k, v]) => `${k}:${v}`)
                          .join('; ')
                      "
                      placeholder="如: 颜色:红色; 尺码:L"
                      class="h-8 text-sm"
                      @update:model-value="
                        (val: string | number) => {
                          const str = String(val)
                          const entries = str
                            .split(';')
                            .map((s) => s.trim())
                            .filter(Boolean)
                            .map((s) => {
                              const [k, v] = s.split(':').map((x) => x.trim())
                              return [k, v || '']
                            })
                          sku.specs = Object.fromEntries(entries)
                        }
                      "
                    />
                  </td>
                  <td class="px-3 py-2">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      :disabled="skus.length <= 1"
                      @click="removeSku(idx)"
                    >
                      <Trash2 class="h-3.5 w-3.5 text-red-500" />
                    </Button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- 底部按钮 -->
      <div class="flex justify-end gap-2 border-t px-6 py-4">
        <Button variant="outline" :disabled="submitting" @click="emit('close')">取消</Button>
        <Button :disabled="submitting" @click="handleSubmit">
          <Loader2 v-if="submitting" class="h-4 w-4 animate-spin" />
          {{ isEdit ? '保存修改' : '创建商品' }}
        </Button>
      </div>
    </div>
  </div>
</template>
