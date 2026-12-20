<template>
  <view class="page">
    <view class="top">
      <view class="row">
        <view>
          <text class="hi">订单发货</text>
          <text class="role">{{ user.realName || user.username }} · 农户端</text>
        </view>
        <text class="logout" @click="goBack">返回</text>
      </view>
      <view class="tabs">
        <text :class="['tab', tab === 'paid' ? 'on' : '']" @click="switchTab('paid')">待发货</text>
        <text :class="['tab', tab === 'shipped' ? 'on' : '']" @click="switchTab('shipped')">已发货</text>
        <text :class="['tab', tab === 'done' ? 'on' : '']" @click="switchTab('done')">已完成</text>
      </view>
    </view>

    <view v-if="!list.length && !loading" class="empty">
      {{ tab === 'paid' ? '暂无待发货订单' : '暂无订单' }}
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
          <text class="muted">买家：{{ o.buyer_name }}　￥{{ o.amount }}</text>
        </view>
      </view>

      <view class="addr">
        <text class="muted">收货人：{{ o.contact }} {{ o.phone }}</text>
        <text class="muted">地址：{{ o.address }}</text>
        <text class="muted" v-if="o.remark">备注：{{ o.remark }}</text>
      </view>

      <view class="logi" v-if="o.company">已发货：{{ o.company }} {{ o.express_no }}</view>

      <view class="ship" v-if="o.status === 'paid'">
        <input class="ship-input" v-model="forms[o.id].company" placeholder="承运商，如 顺丰速运" />
        <input class="ship-input" v-model="forms[o.id].expressNo" placeholder="运单号" />
        <button class="btn small green" @click="ship(o)">发货</button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { farmerOrders, shipOrder, fullUrl } from '@/api/index';

const user = ref(uni.getStorageSync('user') || {});
const tab = ref('paid');
const list = ref([]);
const loading = ref(true);
const forms = reactive({});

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
    list.value = await farmerOrders(tab.value);
    list.value.forEach((o) => {
      if (!forms[o.id]) forms[o.id] = { company: '顺丰速运', expressNo: '' };
    });
  } finally {
    loading.value = false;
  }
}

function switchTab(v) {
  tab.value = v;
  load();
}

async function ship(o) {
  const f = forms[o.id];
  if (!f.company || !f.expressNo) {
    return uni.showToast({ title: '请填写承运商和运单号', icon: 'none' });
  }
  const ok = await new Promise((resolve) =>
    uni.showModal({
      title: '确认发货',
      content: `确认为订单 ${o.order_no} 发货？`,
      success: (r) => resolve(r.confirm),
    })
  );
  if (!ok) return;
  await shipOrder(o.id, { company: f.company, expressNo: f.expressNo });
  uni.showModal({
    title: '发货成功',
    content: '买家端已同步为「待收货」。',
    showCancel: false,
  });
  load();
}

function goBack() {
  uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/farmer/list' }) });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.top { background: #18263a; padding: 40rpx 32rpx 0; color: #fff; }
.hi { display: block; font-size: 36rpx; font-weight: bold; }
.role { display: block; margin-top: 8rpx; font-size: 24rpx; color: #9bc7df; }
.logout { font-size: 26rpx; color: #cfdae5; }
.tabs { display: flex; gap: 36rpx; margin-top: 26rpx; }
.tab { padding: 16rpx 0; font-size: 27rpx; color: #8fa3b8; border-bottom: 4rpx solid transparent; }
.tab.on { color: #fff; border-bottom-color: #2f7d5d; }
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