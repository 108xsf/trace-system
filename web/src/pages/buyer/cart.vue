<template>
  <view class="page">
    <view v-if="!list.length && !loading" class="empty">购物车是空的</view>

    <view class="card" v-for="it in list" :key="it.id">
      <view class="goods">
        <image v-if="it.cover" class="cover small" :src="fullUrl(it.cover)" mode="aspectFill" />
        <view v-else class="cover small placeholder"><text class="ph">无图</text></view>
        <view class="info">
          <text class="pname">{{ it.name }}</text>
          <text class="muted">{{ it.spec || '' }} · {{ it.origin }}</text>
          <view class="row bottom">
            <text class="price">￥{{ it.price }}</text>
            <view class="qty">
              <text class="qbtn" @click="changeQty(it, -1)">－</text>
              <text class="qnum">{{ it.quantity }}</text>
              <text class="qbtn" @click="changeQty(it, 1)">＋</text>
            </view>
          </view>
        </view>
      </view>
      <view class="ops">
        <text class="del" @click="remove(it)">删除</text>
      </view>
    </view>

    <view class="bar" v-if="list.length">
      <view class="sum">
        <text class="muted">合计</text>
        <text class="price big">￥{{ total }}</text>
      </view>
      <button class="btn half" @click="checkout">去结算</button>
    </view>

    <view class="tab-space"></view>
    <TabBar active="cart" />
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import TabBar from '@/components/TabBar.vue';
import { getCart, updateCart, removeCart, fullUrl } from '@/api/index';

const list = ref([]);
const loading = ref(true);

const total = computed(() =>
  list.value.reduce((s, it) => s + Number(it.price) * it.quantity, 0).toFixed(2)
);

onShow(() => {
  if (!uni.getStorageSync('token')) return uni.reLaunch({ url: '/pages/login/login' });
  load();
});

async function load() {
  loading.value = true;
  try {
    list.value = await getCart();
  } finally {
    loading.value = false;
  }
}

async function changeQty(it, delta) {
  const q = it.quantity + delta;
  if (q < 1) return;
  it.quantity = q;
  await updateCart(it.id, q);
}

async function remove(it) {
  const ok = await new Promise((resolve) =>
    uni.showModal({
      title: '删除商品',
      content: `确定移出「${it.name}」？`,
      success: (r) => resolve(r.confirm),
    })
  );
  if (!ok) return;
  await removeCart(it.id);
  load();
}

function checkout() {
  uni.navigateTo({ url: '/pages/buyer/checkout?from=cart' });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 240rpx; }
.info { flex: 1; min-width: 0; }
.pname { display: block; font-size: 30rpx; font-weight: bold; color: #18263a; }
.bottom { margin-top: 14rpx; }
.qty { display: flex; align-items: center; }
.qbtn {
  width: 52rpx; height: 52rpx; line-height: 52rpx; text-align: center;
  background: #f3f6f9; border-radius: 8rpx; font-size: 26rpx;
}
.qnum { width: 60rpx; text-align: center; font-size: 26rpx; }
.ops { margin-top: 16rpx; text-align: right; }
.del { font-size: 24rpx; color: #c0392b; }
.placeholder { display: flex; align-items: center; justify-content: center; }
.ph { font-size: 20rpx; color: #a8b2bd; }
.bar {
  position: fixed; left: 0; right: 0; bottom: 110rpx;
  height: 110rpx; background: #fff; border-top: 1rpx solid #e8edf2;
  display: flex; align-items: center; padding: 0 24rpx; gap: 20rpx;
}
.sum { flex: 1; }
.price.big { display: block; font-size: 36rpx; }
.half { width: 260rpx; }
.tab-space { height: 20rpx; }
</style>