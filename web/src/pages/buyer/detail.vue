<template>
  <view class="page">
    <block v-if="product.id">
      <view class="hero-wrap">
        <image v-if="product.cover" class="hero" :src="fullUrl(product.cover)" mode="aspectFit" />
        <view v-else class="hero placeholder"><text class="ph-text">商家暂未上传实物图</text></view>
      </view>

      <view class="card">
        <view class="row">
          <text class="pname">{{ product.name }}</text>
          <text class="tag on_sale">在售</text>
        </view>
        <text class="muted line">{{ product.category }} · {{ product.origin }}</text>
        <view class="row price-row">
          <text class="price big">￥{{ product.price }}</text>
          <text class="muted">库存 {{ product.stock }}</text>
        </view>
      </view>

      <!-- 购买规格 -->
      <view class="card">
        <text class="section">购买规格</text>
        <view class="spec-box">
          <view :class="['spec-item', 'on']">
            <text class="spec-name">{{ product.spec || '标准装' }}</text>
            <text class="spec-sub">￥{{ product.price }} / 件</text>
          </view>
        </view>
        <view class="qty-row">
          <text class="muted">购买数量</text>
          <view class="qty">
            <text class="qbtn" @click="changeQty(-1)">－</text>
            <text class="qnum">{{ quantity }}</text>
            <text class="qbtn" @click="changeQty(1)">＋</text>
          </view>
        </view>
      </view>

      <!-- 商品评论 -->
      <view class="card">
        <view class="row">
          <text class="section">商品评论</text>
          <text class="muted">{{ commentTotal }} 条 · 平均 {{ commentAvg }} 分</text>
        </view>

        <view v-if="!comments.length" class="empty small">暂无评论</view>
        <view class="cmt" v-for="c in comments" :key="c.id">
          <view class="row">
            <text class="cmt-name">{{ c.buyer_name }}</text>
            <text class="stars">{{ starText(c.rating) }}</text>
          </view>
          <text class="cmt-text">{{ c.content }}</text>
          <text class="muted cmt-time">{{ c.created_at }}</text>
        </view>
      </view>

      <view class="card">
        <view class="kv"><text class="k">产地</text><text class="v">{{ product.origin }}</text></view>
        <view class="kv"><text class="k">农户</text><text class="v">{{ product.farmer_name }}</text></view>
        <view class="kv" v-if="product.trace_code">
          <text class="k">溯源码</text><text class="v code">{{ product.trace_code }}</text>
        </view>
        <button class="btn ghost small trace-btn" v-if="product.trace_code" @click="viewTrace">
          查看溯源档案 ›
        </button>
      </view>

      <view class="bar">
        <view class="bar-left" @click="goHome"><text class="bar-icon">🏠</text></view>
        <button class="btn ghost half" @click="addToCart">加入购物车</button>
        <button class="btn half" @click="buyNow">立即购买</button>
      </view>
    </block>

    <view v-else-if="!loading" class="empty">商品不存在或已下架</view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { getProduct, getComments, addCart, fullUrl } from '@/api/index';

const product = ref({});
const comments = ref([]);
const commentAvg = ref('0.0');
const commentTotal = ref(0);
const quantity = ref(1);
const loading = ref(true);

const starText = (n) => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);

onLoad(async (opt) => {
  try {
    const data = await getProduct(Number(opt.id));
    product.value = data.product;
    await loadComments(data.product.id);
  } catch (e) {
    product.value = {};
  } finally {
    loading.value = false;
  }
});

async function loadComments(id) {
  try {
    const res = await getComments(id);
    comments.value = res.list;
    commentAvg.value = res.avg;
    commentTotal.value = res.total;
  } catch (e) {
    // 评论加载失败不影响主流程
  }
}

function changeQty(d) {
  const next = quantity.value + d;
  if (next < 1) return;
  if (next > (product.value.stock || 0)) {
    return uni.showToast({ title: '超过库存', icon: 'none' });
  }
  quantity.value = next;
}

async function addToCart() {
  await addCart(product.value.id, quantity.value);
  uni.showToast({ title: '已加入购物车', icon: 'success' });
  setTimeout(() => uni.reLaunch({ url: '/pages/buyer/cart' }), 500);
}

function buyNow() {
  uni.navigateTo({
    url: `/pages/buyer/checkout?productId=${product.value.id}&quantity=${quantity.value}`,
  });
}

function viewTrace() {
  uni.navigateTo({
    url: `/pages/trace/result?code=${encodeURIComponent(product.value.trace_code)}`,
  });
}

function goHome() {
  uni.reLaunch({ url: '/pages/buyer/index' });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 180rpx; }
.hero-wrap { background: #fff; }
.hero { width: 100%; height: 420rpx; display: block; }
.placeholder { display: flex; align-items: center; justify-content: center; background: #eef1f4; }
.ph-text { color: #a8b2bd; font-size: 26rpx; }
.pname { font-size: 36rpx; font-weight: bold; color: #18263a; }
.line { display: block; margin-top: 8rpx; }
.price-row { margin-top: 16rpx; }
.price.big { font-size: 42rpx; }
.section { font-size: 30rpx; font-weight: bold; color: #18263a; }
.spec-box { display: flex; flex-wrap: wrap; margin-top: 18rpx; }
.spec-item {
  padding: 18rpx 28rpx;
  border-radius: 12rpx;
  border: 2rpx solid #2f7d5d;
  background: #e9f1ec;
}
.spec-name { display: block; font-size: 27rpx; color: #18263a; font-weight: bold; }
.spec-sub { display: block; margin-top: 6rpx; font-size: 22rpx; color: #2f7d5d; }
.qty-row { display: flex; align-items: center; justify-content: space-between; margin-top: 26rpx; padding-top: 20rpx; border-top: 1rpx solid #eef1f4; }
.qty { display: flex; align-items: center; }
.qbtn { width: 56rpx; height: 56rpx; line-height: 56rpx; text-align: center; background: #f3f6f9; border-radius: 8rpx; font-size: 28rpx; }
.qnum { width: 72rpx; text-align: center; font-size: 28rpx; }
.cmt { padding: 18rpx 0; border-bottom: 1rpx solid #eef1f4; }
.cmt-name { font-size: 26rpx; color: #18263a; font-weight: bold; }
.stars { color: #e6a23c; font-size: 24rpx; letter-spacing: 2rpx; }
.cmt-text { display: block; margin-top: 10rpx; font-size: 26rpx; line-height: 1.6; color: #333d4a; }
.cmt-time { display: block; margin-top: 8rpx; font-size: 21rpx; }
.empty.small { padding: 40rpx 0; }
.kv { display: flex; padding: 16rpx 0; border-bottom: 1rpx solid #eef1f4; font-size: 26rpx; }
.k { width: 110rpx; color: #6b7685; }
.v { flex: 1; }
.code { font-weight: bold; letter-spacing: 1rpx; }
.trace-btn { margin-top: 20rpx; }
.bar {
  position: fixed; left: 0; right: 0; bottom: 0;
  height: 120rpx; background: #fff; border-top: 1rpx solid #e8edf2;
  display: flex; align-items: center; padding: 0 24rpx; gap: 16rpx;
}
.bar-left { width: 90rpx; text-align: center; }
.bar-icon { font-size: 40rpx; }
.half { flex: 1; }
</style>