<template>
  <view class="page">
    <view class="top">
      <view class="row">
        <view>
          <text class="hi">后台管理</text>
          <text class="role">{{ user.realName || user.username }}</text>
        </view>
        <text class="logout" @click="logout">退出</text>
      </view>
    </view>

    <view class="card">
      <view class="stats">
        <view class="stat">
          <text class="num">{{ stats.products?.onSale || 0 }}</text>
          <text class="lab">在售商品</text>
        </view>
        <view class="stat">
          <text class="num">{{ stats.orders?.orders || 0 }}</text>
          <text class="lab">订单总数</text>
        </view>
        <view class="stat">
          <text class="num">{{ stats.users?.buyers || 0 }}</text>
          <text class="lab">注册用户</text>
        </view>
      </view>
      <view class="stats second">
        <view class="stat">
          <text class="num small">{{ stats.orders?.gmv || 0 }}</text>
          <text class="lab">成交金额</text>
        </view>
        <view class="stat">
          <text class="num small">{{ stats.products?.pending || 0 }}</text>
          <text class="lab">待审产品</text>
        </view>
        <view class="stat">
          <text class="num small">{{ stats.articles || 0 }}</text>
          <text class="lab">资讯文章</text>
        </view>
      </view>
    </view>

    <view class="menu">
      <view class="mi" @click="go('/pages/admin/users')">
        <text class="mi-icon">👥</text>
        <text class="mi-text">用户管理</text>
        <text class="mi-desc">创建质检账号、启停用户</text>
      </view>
      <view class="mi" @click="go('/pages/admin/products')">
        <text class="mi-icon">🥬</text>
        <text class="mi-text">商品管理</text>
        <text class="mi-desc">全部商品与下架</text>
      </view>
      <view class="mi" @click="go('/pages/admin/orders')">
        <text class="mi-icon">📦</text>
        <text class="mi-text">订单管理</text>
        <text class="mi-desc">查看订单、填写物流发货</text>
      </view>
      <view class="mi" @click="go('/pages/admin/articles')">
        <text class="mi-icon">📰</text>
        <text class="mi-text">资讯管理</text>
        <text class="mi-desc">发布与编辑助农文章</text>
      </view>
      <view class="mi" @click="go('/pages/auditor/list')">
        <text class="mi-icon">🔍</text>
        <text class="mi-text">审验入口</text>
        <text class="mi-desc">代质检查看待审产品</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { adminStats } from '@/api/index';

const stats = ref({});
const user = ref(uni.getStorageSync('user') || {});

onShow(async () => {
  if (!uni.getStorageSync('token')) return uni.reLaunch({ url: '/pages/login/login' });
  stats.value = await adminStats();
});

function go(url) {
  uni.navigateTo({ url });
}
function logout() {
  uni.removeStorageSync('token');
  uni.removeStorageSync('user');
  uni.reLaunch({ url: '/pages/login/login' });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.top { background: #18263a; padding: 44rpx 32rpx; }
.hi { display: block; color: #fff; font-size: 38rpx; font-weight: bold; }
.role { display: block; margin-top: 8rpx; color: #9bc7df; font-size: 24rpx; }
.logout { color: #cfdae5; font-size: 26rpx; }
.stats { display: flex; }
.stats.second { margin-top: 28rpx; padding-top: 24rpx; border-top: 1rpx solid #eef1f4; }
.stat { flex: 1; text-align: center; }
.num { display: block; font-size: 40rpx; font-weight: bold; color: #18263a; }
.num.small { font-size: 32rpx; }
.lab { display: block; margin-top: 8rpx; font-size: 22rpx; color: #6b7685; }
.menu { padding: 6rpx 24rpx; }
.mi {
  background: #fff; border-radius: 16rpx; padding: 28rpx;
  margin: 16rpx 0; display: flex; flex-direction: column; position: relative;
}
.mi-icon { font-size: 40rpx; }
.mi-text { margin-top: 12rpx; font-size: 30rpx; font-weight: bold; color: #18263a; }
.mi-desc { margin-top: 6rpx; font-size: 23rpx; color: #6b7685; }
</style>