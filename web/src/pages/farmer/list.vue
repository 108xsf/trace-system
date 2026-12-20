<template>
  <view class="page">
    <view class="top">
      <view class="row">
        <view>
          <text class="hi">你好，{{ user.realName || user.username }}</text>
          <text class="role">农户端</text>
        </view>
        <text class="logout" @click="logout">退出</text>
      </view>
    </view>

    <view class="toolbar">
      <text class="section">我的产品</text>
      <view class="tb-right">
        <text class="tb-link" @click="goOrders">订单发货</text>
        <button class="btn small" @click="goNew">+ 新建产品</button>
      </view>
    </view>

    <view v-if="!loading && !list.length" class="empty">
      <text class="muted">还没有产品，点击右上角新建</text>
    </view>

    <view class="card item" v-for="p in list" :key="p.id" @click="open(p)">
      <view class="goods">
        <image v-if="p.cover" class="cover small" :src="fullUrl(p.cover)" mode="aspectFill" />
        <view v-else class="cover small noimg"><text class="noimg-text">未传实物图</text></view>
        <view class="body">
          <view class="row">
            <text class="pname">{{ p.name }}</text>
            <text :class="['tag', p.status]">{{ statusText(p.status) }}</text>
          </view>
          <text class="muted line">{{ p.category }} · {{ p.origin }}</text>
          <text class="muted line" v-if="p.trace_code">溯源码：{{ p.trace_code }}</text>
        </view>
      </view>
      <view class="ops">
        <text class="op" @click.stop="open(p)">编辑 / 节点</text>
        <text class="op green" v-if="p.status === 'on_sale'" @click.stop="goQrcode(p)">二维码</text>
        <text class="op" v-if="p.status === 'pending'" @click.stop="goQrcode(p)">等待审核</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { getProducts, fullUrl } from '@/api/index';

const list = ref([]);
const loading = ref(false);
const user = ref(uni.getStorageSync('user') || {});

const statusMap = {
  draft: '草稿',
  pending: '待审核',
  on_sale: '已上架',
  rejected: '已驳回',
  off_shelf: '已下架',
};
const statusText = (s) => statusMap[s] || s;

onShow(async () => {
  if (!uni.getStorageSync('token')) {
    return uni.reLaunch({ url: '/pages/login/login' });
  }
  loading.value = true;
  try {
    list.value = await getProducts();
  } finally {
    loading.value = false;
  }
});

function goOrders() {
  uni.navigateTo({ url: '/pages/farmer/orders' });
}

function goNew() {
  uni.navigateTo({ url: '/pages/farmer/edit' });
}

function open(p) {
  uni.navigateTo({ url: `/pages/farmer/edit?id=${p.id}` });
}

function goQrcode(p) {
  uni.navigateTo({ url: `/pages/farmer/qrcode?id=${p.id}` });
}

function logout() {
  uni.removeStorageSync('token');
  uni.removeStorageSync('user');
  uni.reLaunch({ url: '/pages/login/login' });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.top { background: #18263a; padding: 44rpx 32rpx; color: #fff; }
.hi { display: block; font-size: 36rpx; font-weight: bold; }
.role { display: block; margin-top: 8rpx; font-size: 24rpx; color: #9bc7df; }
.logout { font-size: 26rpx; color: #e0e9f0; }
.toolbar { display: flex; align-items: center; justify-content: space-between; padding: 28rpx 32rpx 8rpx; }
.section { font-size: 30rpx; font-weight: bold; color: #18263a; }
.tb-right { display: flex; align-items: center; gap: 24rpx; }
.tb-link { font-size: 25rpx; color: #2f7d5d; }
.empty { text-align: center; padding: 100rpx 0; }
.item { margin: 16rpx 24rpx; }
.pname { font-size: 32rpx; font-weight: bold; color: #18263a; }
.line { display: block; margin-top: 8rpx; }
.ops { display: flex; gap: 28rpx; margin-top: 18rpx; padding-top: 16rpx; border-top: 1rpx solid #eef1f4; }
.body { flex: 1; min-width: 0; }
.noimg { display: flex; align-items: center; justify-content: center; background: #f3f6f9; }
.noimg-text { font-size: 18rpx; color: #a8b2bd; text-align: center; line-height: 1.3; }
.op { font-size: 26rpx; color: #18263a; }
.op.green { color: #2f7d5d; }
</style>