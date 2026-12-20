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
        物流：{{ o.company }} {{ o.express_no }} · {{ o.logistics_status || '已发货' }}
      </view>

      <view class="tip-line" v-if="o.status === 'unpaid'">待付款：点击「确认支付」完成购买</view>
      <view class="tip-line" v-if="o.status === 'paid'">已付款，等待农户发货</view>
      <view class="tip-line" v-if="o.status === 'shipped'">已发货，收到货后请确认收货</view>

      <view class="ops">
        <text class="op danger" v-if="o.status === 'unpaid'" @click="cancel(o)">取消订单</text>
        <text class="op" @click="goTrace(o)" v-if="o.trace_code">溯源档案</text>
        <button class="btn small" v-if="o.status === 'unpaid'" @click="pay(o)">确认支付</button>
        <button class="btn small green" v-if="o.status === 'shipped'" @click="confirm(o)">确认收货</button>
        <button class="btn small ghost" v-if="o.status === 'done' && !o.commented" @click="openComment(o)">
          评价
        </button>
      </view>

      <!-- 评价面板 -->
      <view class="cmt-box" v-if="cmtOrderId === o.id">
        <view class="stars-row">
          <text class="muted">评分</text>
          <text
            v-for="n in 5"
            :key="n"
            :class="['star', n <= rating ? 'on' : '']"
            @click="rating = n"
            >★</text
          >
        </view>
        <textarea class="ta" v-model="commentText" placeholder="说说这次购买的感受…" maxlength="200" />
        <view class="cmt-ops">
          <button class="btn ghost small" @click="cmtOrderId = null">取消</button>
          <button class="btn small green" @click="submitComment(o)">提交评价</button>
        </view>
      </view>
    </view>

    <view class="tab-space"></view>
    <TabBar active="order" />
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import TabBar from '@/components/TabBar.vue';
import {
  getMyOrders,
  payOrder,
  confirmOrder,
  cancelOrder,
  createComment,
  fullUrl,
} from '@/api/index';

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
const cmtOrderId = ref(null);
const rating = ref(5);
const commentText = ref('');

const statusMap = {
  unpaid: '待付款',
  paid: '待发货',
  shipped: '待收货',
  done: '已完成',
  cancelled: '已取消',
};
const statusText = (s) => statusMap[s] || s;

onLoad((opt) => {
  if (opt.tab) status.value = opt.tab;
});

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
  const ok = await new Promise((resolve) =>
    uni.showModal({
      title: '确认支付',
      content: `确认支付 ￥${o.amount} 购买「${o.product_name}」？`,
      confirmText: '确认支付',
      success: (r) => resolve(r.confirm),
    })
  );
  if (!ok) return;
  await payOrder(o.id);
  uni.showModal({
    title: '购买成功',
    content: '订单已进入待发货，农户发货后您可以查看物流。',
    showCancel: false,
    success: () => {
      status.value = 'paid';
      load();
    },
  });
}

async function confirm(o) {
  const ok = await new Promise((resolve) =>
    uni.showModal({
      title: '确认收货',
      content: '确认已收到商品？确认后订单完成。',
      success: (r) => resolve(r.confirm),
    })
  );
  if (!ok) return;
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

function openComment(o) {
  cmtOrderId.value = o.id;
  rating.value = 5;
  commentText.value = '';
}

async function submitComment(o) {
  if (!commentText.value.trim()) {
    return uni.showToast({ title: '请填写评价内容', icon: 'none' });
  }
  await createComment({
    orderId: o.id,
    rating: rating.value,
    content: commentText.value.trim(),
  });
  uni.showToast({ title: '评价成功', icon: 'success' });
  cmtOrderId.value = null;
  o.commented = true;
}

function goTrace(o) {
  uni.navigateTo({ url: `/pages/trace/result?code=${encodeURIComponent(o.trace_code)}` });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 140rpx; }
.tabs { display: flex; background: #fff; padding: 0 10rpx; }
.tab { padding: 26rpx 16rpx; font-size: 25rpx; color: #6b7685; }
.tab.on { color: #18263a; font-weight: bold; border-bottom: 4rpx solid #2f7d5d; }
.info { flex: 1; min-width: 0; }
.pname { display: block; font-size: 29rpx; font-weight: bold; color: #18263a; }
.placeholder { display: flex; align-items: center; justify-content: center; }
.ph { font-size: 20rpx; color: #a8b2bd; }
.logi { margin-top: 16rpx; padding: 14rpx 18rpx; background: #f3f6f9; border-radius: 10rpx; font-size: 24rpx; color: #4a5766; }
.tip-line { margin-top: 14rpx; font-size: 23rpx; color: #8a6a1f; background: #fff7e6; padding: 10rpx 16rpx; border-radius: 8rpx; }
.ops { display: flex; align-items: center; justify-content: flex-end; gap: 22rpx; margin-top: 16rpx; padding-top: 16rpx; border-top: 1rpx solid #eef1f4; }
.op { font-size: 25rpx; color: #18263a; }
.op.danger { color: #c0392b; }
.cmt-box { margin-top: 18rpx; padding: 20rpx; background: #f8fafb; border-radius: 12rpx; }
.stars-row { display: flex; align-items: center; gap: 10rpx; }
.star { font-size: 38rpx; color: #d5dbe2; }
.star.on { color: #e6a23c; }
.ta { width: 100%; height: 150rpx; background: #fff; border-radius: 10rpx; padding: 16rpx; font-size: 26rpx; margin-top: 14rpx; box-sizing: border-box; }
.cmt-ops { display: flex; justify-content: flex-end; gap: 20rpx; margin-top: 14rpx; }
.tab-space { height: 20rpx; }
</style>