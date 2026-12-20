<template>
  <view class="tabbar">
    <view
      v-for="t in items"
      :key="t.key"
      :class="['tb-item', active === t.key ? 'on' : '']"
      @click="go(t)"
    >
      <text class="tb-icon">{{ t.icon }}</text>
      <text class="tb-text">{{ t.text }}</text>
    </view>
  </view>
</template>

<script setup>
const props = defineProps({ active: { type: String, default: 'shop' } });

const items = [
  { key: 'shop', text: '商城', icon: '🏠', url: '/pages/buyer/index' },
  { key: 'cart', text: '购物车', icon: '🛒', url: '/pages/buyer/cart' },
  { key: 'order', text: '订单', icon: '📦', url: '/pages/buyer/orders' },
  { key: 'article', text: '资讯', icon: '📰', url: '/pages/article/list' },
];

function go(t) {
  if (t.key === props.active) return;
  uni.reLaunch({ url: t.url });
}
</script>

<style scoped>
.tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 110rpx;
  background: #fff;
  border-top: 1rpx solid #e8edf2;
  display: flex;
  z-index: 50;
}
.tb-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #8a95a3;
}
.tb-item.on { color: #2f7d5d; }
.tb-icon { font-size: 34rpx; line-height: 1.2; }
.tb-text { font-size: 22rpx; margin-top: 4rpx; }
</style>