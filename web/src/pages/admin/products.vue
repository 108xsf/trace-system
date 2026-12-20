<template>
  <view class="page">
    <view class="tabs">
      <text v-for="t in tabs" :key="t.v" :class="['tab', status === t.v ? 'on' : '']" @click="switchTab(t.v)">
        {{ t.text }}
      </text>
    </view>

    <view class="card" v-for="p in list" :key="p.id">
      <view class="goods">
        <image v-if="p.cover" class="cover small" :src="fullUrl(p.cover)" mode="aspectFill" />
        <view v-else class="cover small placeholder"><text class="ph">无图</text></view>
        <view class="info">
          <view class="row">
            <text class="pname">{{ p.name }}</text>
            <text :class="['tag', p.status]">{{ statusText(p.status) }}</text>
          </view>
          <text class="muted">{{ p.category }} · ￥{{ p.price }} · 库存 {{ p.stock }}</text>
          <text class="muted">农户：{{ p.farmer_name }}</text>
          <text class="muted" v-if="p.trace_code">溯源码：{{ p.trace_code }}</text>
        </view>
      </view>
      <view class="ops">
        <text class="op danger" v-if="p.status === 'on_sale'" @click="offShelf(p)">下架商品</text>
        <text class="muted" v-else>—</text>
      </view>
    </view>

    <view v-if="!list.length && !loading" class="empty">暂无商品</view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { adminProducts, offShelfProduct, fullUrl } from '@/api/index';

const tabs = [
  { v: '', text: '全部' },
  { v: 'on_sale', text: '在售' },
  { v: 'pending', text: '待审' },
  { v: 'draft', text: '草稿' },
  { v: 'off_shelf', text: '已下架' },
];
const status = ref('');
const list = ref([]);
const loading = ref(true);

const statusMap = {
  draft: '草稿',
  pending: '待审核',
  on_sale: '已上架',
  rejected: '已驳回',
  off_shelf: '已下架',
};
const statusText = (s) => statusMap[s] || s;

onShow(() => load());

async function load() {
  loading.value = true;
  try {
    list.value = await adminProducts(status.value);
  } finally {
    loading.value = false;
  }
}

function switchTab(v) {
  status.value = v;
  load();
}

async function offShelf(p) {
  const ok = await new Promise((resolve) =>
    uni.showModal({
      title: '下架商品',
      content: `确定下架「${p.name}」？下架后扫码将无法查询。`,
      success: (r) => resolve(r.confirm),
    })
  );
  if (!ok) return;
  await offShelfProduct(p.id);
  uni.showToast({ title: '已下架', icon: 'success' });
  load();
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.tabs { display: flex; flex-wrap: wrap; background: #fff; padding: 0 10rpx; }
.tab { padding: 24rpx 18rpx; font-size: 25rpx; color: #6b7685; }
.tab.on { color: #18263a; font-weight: bold; border-bottom: 4rpx solid #2f7d5d; }
.info { flex: 1; min-width: 0; }
.pname { font-size: 29rpx; font-weight: bold; color: #18263a; }
.muted { display: block; margin-top: 6rpx; }
.placeholder { display: flex; align-items: center; justify-content: center; }
.ph { font-size: 20rpx; color: #a8b2bd; }
.ops { display: flex; justify-content: flex-end; margin-top: 16rpx; padding-top: 14rpx; border-top: 1rpx solid #eef1f4; }
.op { font-size: 25rpx; }
.op.danger { color: #c0392b; }
</style>