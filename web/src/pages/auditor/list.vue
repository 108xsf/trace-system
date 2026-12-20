<template>
  <view class="page">
    <view class="top">
      <view class="row">
        <view>
          <text class="hi">{{ user.realName || user.username }}</text>
          <text class="role">质检审验端</text>
        </view>
        <text class="logout" @click="logout">退出</text>
      </view>
      <view class="tabs">
        <text :class="['tab', tab === 'pending' ? 'on' : '']" @click="switchTab('pending')">待审核</text>
        <text :class="['tab', tab === 'on_sale' ? 'on' : '']" @click="switchTab('on_sale')">已上架</text>
      </view>
    </view>

    <view v-if="!loading && !list.length" class="empty">
      <text class="muted">{{ tab === 'pending' ? '暂无待审产品' : '暂无已上架产品' }}</text>
    </view>

    <view class="card item" v-for="p in list" :key="p.id" @click="open(p)">
      <view class="row">
        <text class="pname">{{ p.name }}</text>
        <text :class="['tag', p.status]">{{ statusText(p.status) }}</text>
      </view>
      <text class="muted line">{{ p.category }} · {{ p.origin }}</text>
      <text class="muted line">农户：{{ p.farmer_name }}</text>
      <text class="muted line" v-if="p.trace_code">溯源码：{{ p.trace_code }}</text>
      <view class="ops">
        <text class="op">{{ tab === 'pending' ? '去审核 ›' : '查看详情 ›' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { getProducts } from '@/api/index';

const list = ref([]);
const loading = ref(false);
const tab = ref('pending');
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
  await load();
});

async function load() {
  loading.value = true;
  try {
    list.value = await getProducts(tab.value);
  } finally {
    loading.value = false;
  }
}

function switchTab(t) {
  tab.value = t;
  load();
}

function open(p) {
  uni.navigateTo({ url: `/pages/auditor/detail?id=${p.id}` });
}

function logout() {
  uni.removeStorageSync('token');
  uni.removeStorageSync('user');
  uni.reLaunch({ url: '/pages/login/login' });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.top { background: #18263a; padding: 44rpx 32rpx 0; color: #fff; }
.hi { display: block; font-size: 36rpx; font-weight: bold; }
.role { display: block; margin-top: 8rpx; font-size: 24rpx; color: #9bc7df; }
.logout { font-size: 26rpx; color: #e0e9f0; }
.tabs { display: flex; gap: 40rpx; margin-top: 32rpx; }
.tab { padding: 16rpx 0; font-size: 28rpx; color: #8fa3b8; border-bottom: 4rpx solid transparent; }
.tab.on { color: #fff; border-bottom-color: #2f7d5d; }
.empty { text-align: center; padding: 100rpx 0; }
.item { margin: 16rpx 24rpx; }
.pname { font-size: 32rpx; font-weight: bold; color: #18263a; }
.line { display: block; margin-top: 8rpx; }
.ops { margin-top: 18rpx; padding-top: 18rpx; border-top: 1rpx solid #eef1f4; }
.op { font-size: 26rpx; color: #2f7d5d; }
</style>