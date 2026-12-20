<template>
  <view class="page">
    <view class="tabs">
      <text v-for="t in tabs" :key="t.v" :class="['tab', status === t.v ? 'on' : '']" @click="switchTab(t.v)">
        {{ t.text }}
      </text>
    </view>

    <view class="card" v-for="o in list" :key="o.id">
      <view class="row">
        <text class="muted">{{ o.order_no }}</text>
        <text :class="['tag', o.status]">{{ statusText(o.status) }}</text>
      </view>

      <view class="goods" style="margin-top: 14rpx">
        <image v-if="o.product_cover" class="cover small" :src="fullUrl(o.product_cover)" mode="aspectFill" />
        <view v-else class="cover small placeholder"><text class="ph">无图</text></view>
        <view class="info">
          <text class="pname">{{ o.product_name }} × {{ o.quantity }}</text>
          <text class="muted">买家：{{ o.buyer_name }}</text>
          <text class="price">￥{{ o.amount }}</text>
        </view>
      </view>

      <view class="addr">
        <text class="muted">收货：{{ o.contact }} {{ o.phone }}</text>
        <text class="muted">{{ o.address }}</text>
      </view>

      <view class="logi" v-if="o.company">物流：{{ o.company }} {{ o.express_no }}</view>

      <view class="ship" v-if="o.status === 'paid'">
        <input class="ship-input" v-model="shipForm[o.id].company" placeholder="承运商，如 顺丰速运" />
        <input class="ship-input" v-model="shipForm[o.id].expressNo" placeholder="运单号" />
        <button class="btn small" @click="ship(o)">发货</button>
      </view>
    </view>

    <view v-if="!list.length && !loading" class="empty">暂无订单</view>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { adminOrders, shipOrder, fullUrl } from '@/api/index';

const tabs = [
  { v: '', text: '全部' },
  { v: 'unpaid', text: '待付款' },
  { v: 'paid', text: '待发货' },
  { v: 'shipped', text: '待收货' },
  { v: 'done', text: '已完成' },
];
const status = ref('');
const all = ref([]);
const list = ref([]);
const loading = ref(true);
const shipForm = reactive({});

const statusMap = {
  unpaid: '待付款',
  paid: '待发货',
  shipped: '待收货',
  done: '已完成',
  cancelled: '已取消',
};
const statusText = (s) => statusMap[s] || s;

onShow(() => load());

async function load() {
  loading.value = true;
  try {
    all.value = await adminOrders();
    all.value.forEach((o) => {
      if (!shipForm[o.id]) shipForm[o.id] = { company: '顺丰速运', expressNo: '' };
    });
    applyFilter();
  } finally {
    loading.value = false;
  }
}

function applyFilter() {
  list.value = status.value ? all.value.filter((o) => o.status === status.value) : all.value;
}

function switchTab(v) {
  status.value = v;
  applyFilter();
}

async function ship(o) {
  const f = shipForm[o.id];
  if (!f.company || !f.expressNo) {
    return uni.showToast({ title: '请填写承运商和运单号', icon: 'none' });
  }
  await shipOrder(o.id, { company: f.company, expressNo: f.expressNo });
  uni.showToast({ title: '已发货', icon: 'success' });
  load();
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.tabs { display: flex; flex-wrap: wrap; background: #fff; padding: 0 10rpx; }
.tab { padding: 24rpx 18rpx; font-size: 25rpx; color: #6b7685; }
.tab.on { color: #18263a; font-weight: bold; border-bottom: 4rpx solid #2f7d5d; }
.info { flex: 1; min-width: 0; }
.pname { display: block; font-size: 28rpx; font-weight: bold; color: #18263a; }
.muted { display: block; margin-top: 6rpx; }
.placeholder { display: flex; align-items: center; justify-content: center; }
.ph { font-size: 20rpx; color: #a8b2bd; }
.addr { margin-top: 14rpx; padding-top: 14rpx; border-top: 1rpx solid #eef1f4; }
.logi { margin-top: 12rpx; padding: 12rpx 16rpx; background: #e9f1ec; border-radius: 8rpx; font-size: 23rpx; color: #2f7d5d; }
.ship { display: flex; gap: 12rpx; align-items: center; margin-top: 16rpx; }
.ship-input { flex: 1; height: 64rpx; background: #f3f6f9; border-radius: 8rpx; padding: 0 16rpx; font-size: 24rpx; }
</style>