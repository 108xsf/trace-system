<template>
  <view class="page">
    <block v-if="product.id">
      <image v-if="product.cover" class="hero" :src="fullUrl(product.cover)" mode="aspectFill" />
      <view v-else class="hero placeholder"><text class="ph-text">商家暂未上传实物图</text></view>

      <view class="card">
        <view class="row">
          <text class="pname">{{ product.name }}</text>
          <text class="tag on_sale">在售</text>
        </view>
        <text class="muted line">{{ product.category }} · {{ product.spec || '—' }}</text>
        <view class="row price-row">
          <text class="price big">￥{{ product.price }}</text>
          <text class="muted">库存 {{ product.stock }}</text>
        </view>
      </view>

      <view class="card">
        <view class="kv"><text class="k">产地</text><text class="v">{{ product.origin }}</text></view>
        <view class="kv"><text class="k">农户</text><text class="v">{{ product.farmer_name }}</text></view>
        <view class="kv" v-if="product.trace_code">
          <text class="k">溯源码</text><text class="v code">{{ product.trace_code }}</text>
        </view>
        <button
          class="btn ghost small trace-btn"
          v-if="product.trace_code"
          @click="viewTrace"
        >
          查看溯源档案 ›
        </button>
      </view>

      <view class="card">
        <text class="section">生产过程（{{ nodes.length }} 个节点）</text>
        <view class="node" v-for="(n, i) in nodes" :key="n.id">
          <view class="dot"></view>
          <view class="nb">
            <view class="row">
              <text class="stage">{{ stageText(n.stage) }}</text>
              <text class="muted">{{ n.happened_at }}</text>
            </view>
            <text class="muted line">{{ n.location }} · {{ n.operator }}</text>
            <text class="muted line" v-if="n.remark">{{ n.remark }}</text>
            <image v-if="n.photo" class="thumb" :src="fullUrl(n.photo)" mode="aspectFill" />
          </view>
        </view>
      </view>

      <view class="bar">
        <view class="bar-left" @click="goHome">
          <text class="bar-icon">🏠</text>
        </view>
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
import { getProduct, addCart, fullUrl } from '@/api/index';

const product = ref({});
const nodes = ref([]);
const loading = ref(true);

const stageMap = { planting: '种植', fertilizing: '施肥', picking: '采摘', packaging: '包装' };
const stageText = (s) => stageMap[s] || s;

onLoad(async (opt) => {
  try {
    const data = await getProduct(Number(opt.id));
    product.value = data.product;
    nodes.value = data.nodes;
  } catch (e) {
    product.value = {};
  } finally {
    loading.value = false;
  }
});

async function addToCart() {
  await addCart(product.value.id, 1);
  uni.showToast({ title: '已加入购物车', icon: 'success' });
}

function buyNow() {
  uni.navigateTo({
    url: `/pages/buyer/checkout?productId=${product.value.id}&quantity=1`,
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
.page { min-height: 100vh; padding-bottom: 160rpx; }
.hero { width: 100%; height: 520rpx; display: block; }
.placeholder { display: flex; align-items: center; justify-content: center; background: #eef1f4; }
.ph-text { color: #a8b2bd; font-size: 26rpx; }
.pname { font-size: 36rpx; font-weight: bold; color: #18263a; }
.line { display: block; margin-top: 8rpx; }
.price-row { margin-top: 16rpx; }
.price.big { font-size: 42rpx; }
.kv { display: flex; padding: 16rpx 0; border-bottom: 1rpx solid #eef1f4; font-size: 26rpx; }
.k { width: 110rpx; color: #6b7685; }
.v { flex: 1; }
.code { font-weight: bold; letter-spacing: 1rpx; }
.trace-btn { margin-top: 20rpx; }
.node { display: flex; padding: 14rpx 0; }
.dot { width: 16rpx; height: 16rpx; border-radius: 50%; background: #2f7d5d; margin: 12rpx 18rpx 0 0; flex-shrink: 0; }
.nb { flex: 1; border-bottom: 1rpx solid #eef1f4; padding-bottom: 16rpx; }
.stage { font-size: 27rpx; font-weight: bold; color: #18263a; }
.thumb { width: 160rpx; height: 160rpx; border-radius: 10rpx; margin-top: 12rpx; }
.bar {
  position: fixed; left: 0; right: 0; bottom: 0;
  height: 120rpx; background: #fff; border-top: 1rpx solid #e8edf2;
  display: flex; align-items: center; padding: 0 24rpx; gap: 16rpx;
}
.bar-left { width: 90rpx; text-align: center; }
.bar-icon { font-size: 40rpx; }
.half { flex: 1; }
</style>