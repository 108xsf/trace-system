<template>
  <view class="page">
    <view class="tabs">
      <text
        v-for="t in tabs"
        :key="t.v"
        :class="['tab', status === t.v ? 'on' : '']"
        @click="switchTab(t.v)"
        >{{ t.text }}</text
      >
    </view>

    <view v-if="!list.length && !loading" class="empty">暂无订单</view>

    <view class="card" v-for="o in list" :key="o.id">
      <view class="row">
        <text class="muted">{{ o.order_no }}</text>
        <text :class="['tag', o.status]">{{ statusText(o.status) }}</text>
      </view>

      <view class="goods" style="margin-top: 16rpx">
        <image v-if="o.product_cover" class="cover small" :src="fullUrl(o.product_cover)" mode="aspectFill" />
        <view v-else class="cover small placeholder"><text class="ph">无图</text></view>
        <view class="info">
          <text class="pname">{{ o.product_name }}</text>
          <text class="muted">x{{ o.quantity }}</text>
          <view class="row">
            <text class="price">￥{{ o.amount }}</text>
            <text class="muted">{{ o.created_at }}</text>
          </view>
        </view>
      </view>

      <view class="logi" v-if="o.company">
        物流：{{ o.company }} {{ o.express_no }} · {{ o.logistics_status }}
      </view>

      <view class="ops">
        <text class="op" v-if="o.status === 'unpaid'" @click="pay(o)">去支付</text>
        <text class="op danger" v-if="o.status === 'unpaid' || o.status === 'paid'" @click="cancel(o)">取消订单</text>
        <text class="op green" v-if="o.status === 'shipped'" @click="confirm(o)">确认收货</text>
        <text class="op" @click="goTrace(o)">溯源档案</text>
      </view>
    </view>

    <view class="tab-space"></view>
    <TabBar active="order" />
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import TabBar from '@/components/TabBar.vue';
import { getMyOrders, payOrder, confirmOrder, cancelOrder, fullUrl } from '@/api/index';

const tabs = [
  { v: '', text: '全部' },
  { v: 'unpaid', text: '待付款' },
  { v: 'paid', text: '待发货' },
  { v: 'shipped', text: '待收货' },
  { v: 'done', text: '已完成' },
];
const status = ref('');
const list = ref([]);
const loading = ref(true);

const statusMap = {
  unpaid: '待付款',
  paid: '待发货',
  shipped: '待收货',
  done: '已完成',
  cancelled: '已取消',
};
const statusText = (s) => statusMap[s] || s;

onShow(() => {
  if (!uni.getStorageSync('token')) return uni.reLaunch({ url: '/pages/login/login' });
  load();
});

async function load() {
  loading.value = true;
  try {
    list.value = await getMyOrders(status.value);
  } finally {
    loading.value = false;
  }
}

function switchTab(v) {
  status.value = v;
  load();
}

async function pay(o) {
  await payOrder(o.id);
  uni.showToast({ title: '支付成功（模拟）', icon: 'success' });
  load();
}

async function confirm(o) {
  await confirmOrder(o.id);
  uni.showToast({ title: '已确认收货', icon: 'success' });
  load();
}

async function cancel(o) {
  const ok = await new Promise((resolve) =>
    uni.showModal({
      title: '取消订单',
      content: '确定取消该订单？库存将退回。',
      success: (r) => resolve(r.confirm),
    })
  );
  if (!ok) return;
  await cancelOrder(o.id);
  uni.showToast({ title: '已取消', icon: 'success' });
  load();
}

function goTrace(o) {
  uni.navigateTo({ url: `/pages/trace/result?code=${encodeURIComponent(o.trace_code || '')}` });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 140rpx; }
.tabs { display: flex; background: #fff; padding: 0 10rpx; }
.tab { padding: 26rpx 18rpx; font-size: 26rpx; color: #6b7685; }
.tab.on { color: #18263a; font-weight: bold; border-bottom: 4rpx solid #2f7d5d; }
.info { flex: 1; min-width: 0; }
.pname { display: block; font-size: 29rpx; font-weight: bold; color: #18263a; }
.placeholder { display: flex; align-items: center; justify-content: center; }
.ph { font-size: 20rpx; color: #a8b2bd; }
.logi { margin-top: 16rpx; padding: 14rpx 18rpx; background: #f3f6f9; border-radius: 10rpx; font-size: 24rpx; color: #4a5766; }
.ops { display: flex; justify-content: flex-end; gap: 28rpx; margin-top: 18rpx; padding-top: 16rpx; border-top: 1rpx solid #eef1f4; }
.op { font-size: 25rpx; color: #18263a; }
.op.green { color: #2f7d5d; }
.op.danger { color: #c0392b; }
.tab-space { height: 20rpx; }
</style>