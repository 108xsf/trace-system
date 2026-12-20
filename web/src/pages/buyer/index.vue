<template>
  <view class="page">
    <view class="top">
      <view class="row">
        <text class="hi">溯源优选</text>
        <text class="logout" @click="logout">退出</text>
      </view>
      <view class="search">
        <input
          class="search-input"
          v-model="keyword"
          placeholder="搜索农产品"
          confirm-type="search"
          @confirm="load"
        />
        <text class="search-btn" @click="load">搜索</text>
      </view>
    </view>

    <scroll-view class="cats" scroll-x>
      <text
        v-for="c in categories"
        :key="c"
        :class="['cat', category === c ? 'on' : '']"
        @click="switchCat(c)"
        >{{ c }}</text
      >
    </scroll-view>

    <view v-if="!loading && !list.length" class="empty">暂无在售商品</view>

    <view class="card" v-for="p in list" :key="p.id" @click="open(p)">
      <view class="goods">
        <image
          v-if="p.cover"
          class="cover"
          :src="fullUrl(p.cover)"
          mode="aspectFill"
        />
        <view v-else class="cover placeholder">
          <text class="ph-text">暂无实物图</text>
        </view>

        <view class="info">
          <text class="pname">{{ p.name }}</text>
          <text class="muted spec">{{ p.spec || '' }} · {{ p.origin }}</text>
          <view class="tags">
            <text class="mini">含 {{ p.node_count }} 个溯源节点</text>
            <text class="mini green" v-if="p.trace_code">可扫码溯源</text>
          </view>
          <view class="row bottom">
            <text class="price">￥{{ p.price }}</text>
            <text class="muted">库存 {{ p.stock }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="tab-space"></view>
    <TabBar active="shop" />
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import TabBar from '@/components/TabBar.vue';
import { getPublicProducts, fullUrl } from '@/api/index';

const categories = ['全部', '蔬菜', '水果', '茶叶', '粮油', '其他'];
const category = ref('全部');
const keyword = ref('');
const list = ref([]);
const loading = ref(false);

onShow(() => load());

async function load() {
  loading.value = true;
  try {
    list.value = await getPublicProducts({
      category: category.value === '全部' ? '' : category.value,
      keyword: keyword.value.trim(),
    });
  } finally {
    loading.value = false;
  }
}

function switchCat(c) {
  category.value = c;
  load();
}

function open(p) {
  uni.navigateTo({ url: `/pages/buyer/detail?id=${p.id}` });
}

function logout() {
  uni.removeStorageSync('token');
  uni.removeStorageSync('user');
  uni.reLaunch({ url: '/pages/login/login' });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 130rpx; }
.top { background: #18263a; padding: 40rpx 28rpx 28rpx; }
.hi { color: #fff; font-size: 36rpx; font-weight: bold; }
.logout { color: #cfdae5; font-size: 24rpx; }
.search { display: flex; align-items: center; margin-top: 24rpx; background: #fff; border-radius: 100rpx; padding: 6rpx 10rpx 6rpx 24rpx; }
.search-input { flex: 1; width: auto; height: 60rpx; font-size: 26rpx; }
.search-btn { padding: 0 24rpx; height: 60rpx; line-height: 60rpx; background: #2f7d5d; color: #fff; border-radius: 100rpx; font-size: 24rpx; }
.cats { white-space: nowrap; padding: 20rpx 16rpx 4rpx; }
.cat { display: inline-block; margin: 0 10rpx; padding: 10rpx 26rpx; background: #fff; border-radius: 100rpx; font-size: 25rpx; color: #6b7685; }
.cat.on { background: #18263a; color: #fff; }
.pname { display: block; font-size: 31rpx; font-weight: bold; color: #18263a; }
.spec { display: block; margin-top: 6rpx; }
.info { flex: 1; min-width: 0; }
.tags { margin-top: 12rpx; }
.mini { display: inline-block; font-size: 21rpx; padding: 4rpx 12rpx; border-radius: 8rpx; background: #f3f6f9; color: #6b7685; margin-right: 10rpx; }
.mini.green { background: #e9f1ec; color: #2f7d5d; }
.bottom { margin-top: 14rpx; }
.placeholder { display: flex; align-items: center; justify-content: center; }
.ph-text { font-size: 20rpx; color: #a8b2bd; }
.tab-space { height: 20rpx; }
</style>