<template>
  <view class="page">
    <view class="head">
      <text class="title">助农资讯</text>
      <text class="sub">溯源知识与小农户实用经验</text>
    </view>

    <view class="card" v-for="a in list" :key="a.id" @click="open(a)">
      <view class="goods">
        <image v-if="a.cover" class="cover" :src="fullUrl(a.cover)" mode="aspectFill" />
        <view class="info">
          <text class="t">{{ a.title }}</text>
          <text class="muted s">{{ a.summary || '' }}</text>
          <text class="muted d">{{ a.created_at }} · {{ a.author || '平台' }}</text>
        </view>
      </view>
    </view>

    <view v-if="!list.length && !loading" class="empty">暂无资讯</view>

    <view class="tab-space"></view>
    <TabBar active="article" />
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import TabBar from '@/components/TabBar.vue';
import { getArticles, fullUrl } from '@/api/index';

const list = ref([]);
const loading = ref(true);

onShow(async () => {
  try {
    list.value = await getArticles();
  } finally {
    loading.value = false;
  }
});

function open(a) {
  uni.navigateTo({ url: `/pages/article/detail?id=${a.id}` });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 140rpx; }
.head { padding: 40rpx 32rpx 8rpx; }
.title { display: block; font-size: 42rpx; font-weight: bold; color: #18263a; }
.sub { display: block; margin-top: 8rpx; font-size: 24rpx; color: #6b7685; }
.info { flex: 1; min-width: 0; }
.t { display: block; font-size: 30rpx; font-weight: bold; color: #18263a; line-height: 1.4; }
.s { display: block; margin-top: 8rpx; line-height: 1.5; }
.d { display: block; margin-top: 10rpx; }
.tab-space { height: 20rpx; }
</style>