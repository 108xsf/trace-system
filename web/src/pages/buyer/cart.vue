<template>
  <view class="page">
    <view v-if="!list.length && !loading" class="empty">
      购物车是空的
      <view class="go-shop" @click="goShop">去逛逛 ›</view>
    </view>

    <view class="card" v-for="it in list" :key="it.id">
      <view class="goods">
        <image v-if="it.cover" class="cover small" :src="fullUrl(it.cover)" mode="aspectFill" />
        <view v-else class="cover small placeholder"><text class="ph">无图</text></view>
        <view class="info">
          <text class="pname">{{ it.name }}</text>
          <text class="muted">{{ it.spec || '标准装' }} · {{ it.origin }}</text>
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
        <text class="op danger" @click="remove(it)">取消商品</text>
        <button class="btn small" @click="payOne(it)">去付款</button>
      </view>
    </view>

    <!-- 固定底部栏：总价 + 全部购买 -->
    <view class="bar" v-if="list.length">
      <view class="sum">
        <text class="muted">合计 {{ count }} 件</text>
        <text class="price big">￥{{ total }}</text>
      </view>
      <button class="btn buy-all" @click="buyAll">全部购买</button>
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
const count = computed(() => list.value.reduce((s, it) => s + it.quantity, 0));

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
  if (q > (it.stock || 0)) return uni.showToast({ title: '超过库存', icon: 'none' });
  it.quantity = q;
  await updateCart(it.id, q);
}

async function remove(it) {
  const ok = await new Promise((resolve) =>
    uni.showModal({
      title: '取消商品',
      content: `确定把「${it.name}」移出购物车？`,
      success: (r) => resolve(r.confirm),
    })
  );
  if (!ok) return;
  await removeCart(it.id);
  uni.showToast({ title: '已移除', icon: 'success' });
  load();
}

function payOne(it) {
  uni.navigateTo({
    url: `/pages/buyer/checkout?productId=${it.product_id}&quantity=${it.quantity}`,
  });
}

function buyAll() {
  uni.navigateTo({ url: '/pages/buyer/checkout?from=cart' });
}

function goShop() {
  uni.reLaunch({ url: '/pages/buyer/index' });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 250rpx; }
.info { flex: 1; min-width: 0; }
.pname { display: block; font-size: 30rpx; font-weight: bold; color: #18263a; }
.bottom { margin-top: 14rpx; }
.qty { display: flex; align-items: center; }
.qbtn { width: 52rpx; height: 52rpx; line-height: 52rpx; text-align: center; background: #f3f6f9; border-radius: 8rpx; font-size: 26rpx; }
.qnum { width: 60rpx; text-align: center; font-size: 26rpx; }
.ops { display: flex; align-items: center; justify-content: space-between; margin-top: 18rpx; padding-top: 16rpx; border-top: 1rpx solid #eef1f4; }
.op { font-size: 25rpx; }
.op.danger { color: #c0392b; }
.placeholder { display: flex; align-items: center; justify-content: center; }
.ph { font-size: 20rpx; color: #a8b2bd; }
.go-shop { margin-top: 16rpx; color: #2f7d5d; font-size: 26rpx; }
.bar {
  position: fixed; left: 0; right: 0; bottom: 110rpx;
  height: 120rpx; background: #fff; border-top: 1rpx solid #e8edf2;
  display: flex; align-items: center; padding: 0 24rpx; gap: 20rpx;
  box-shadow: 0 -4rpx 16rpx rgba(24, 38, 58, 0.06);
  z-index: 40;
}
.sum { flex: 1; }
.price.big { display: block; font-size: 38rpx; }
.buy-all { width: 280rpx; }
.tab-space { height: 20rpx; }
</style>