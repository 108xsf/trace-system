<template>
  <view class="page">
    <view class="head">
      <text class="title">{{ article.title }}</text>
      <text class="muted meta">{{ article.created_at }} · {{ article.author || '平台' }}</text>
    </view>

    <image v-if="article.cover" class="cover-img" :src="fullUrl(article.cover)" mode="widthFix" />

    <view class="card">
      <text class="para" v-for="(p, i) in paragraphs" :key="i">{{ p }}</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { getArticle, fullUrl } from '@/api/index';

const article = ref({});

const paragraphs = computed(() =>
  String(article.value.content || '')
    .split(/\n+/)
    .filter((s) => s.trim())
);

onLoad(async (opt) => {
  article.value = await getArticle(Number(opt.id));
});
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.head { padding: 36rpx 32rpx 16rpx; }
.title { display: block; font-size: 38rpx; font-weight: bold; color: #18263a; line-height: 1.45; }
.meta { display: block; margin-top: 14rpx; }
.cover-img { width: 100%; display: block; }
.para { display: block; font-size: 28rpx; line-height: 1.9; color: #333d4a; margin-bottom: 20rpx; }
</style>