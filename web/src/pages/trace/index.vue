<template>
  <view class="page">
    <view class="hero">
      <text class="hero-title">溯源查询</text>
      <text class="hero-sub">输入包装上的溯源码，查看全过程记录</text>
    </view>

    <view class="card">
      <view class="search">
        <input
          class="search-input"
          v-model="code"
          placeholder="例：SC2026122000016"
          confirm-type="search"
          @confirm="doSearch"
        />
        <button class="btn small" @click="doSearch">查询</button>
      </view>

      <!-- #ifdef APP-PLUS -->
      <button class="btn ghost scan-btn" @click="scan">扫码查询</button>
      <!-- #endif -->

      <!-- #ifdef H5 -->
      <view class="tip">
        当前是网页版：网页无法调用摄像头扫码，请复制溯源码到上面输入框查询。<text class="strong">打包成 APP 后即可直接扫码。</text>
      </view>
      <!-- #endif -->

      <text class="muted note">溯源码为 15 位：SC + 日期 + 流水 + 校验位，输错一位会提示格式有误。</text>
    </view>

    <view class="card" v-if="history.length">
      <view class="row" style="margin-bottom: 16rpx">
        <text class="section">最近查询</text>
        <text class="muted" @click="clearHistory">清空</text>
      </view>
      <view class="his" v-for="(h, i) in history" :key="i" @click="openCode(h)">
        <text>{{ h }}</text>
        <text class="muted">查看 ›</text>
      </view>
    </view>

    <view class="footer">
      <text class="muted" @click="goLogin">我是工作人员，去登录 ›</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';

const code = ref('');
const history = ref([]);

onShow(() => {
  history.value = uni.getStorageSync('trace_history') || [];
});

function normalize(s) {
  return String(s || '').trim().toUpperCase().replace(/\s/g, '');
}

function doSearch() {
  const c = normalize(code.value);
  if (!c) return uni.showToast({ title: '请输入溯源码', icon: 'none' });
  openCode(c);
}

function openCode(c) {
  uni.navigateTo({ url: `/pages/trace/result?code=${encodeURIComponent(c)}` });
}

function scan() {
  uni.scanCode({
    scanType: ['qrCode'],
    success: (res) => {
      const c = normalize(res.result);
      code.value = c;
      openCode(c);
    },
    fail: () => uni.showToast({ title: '已取消扫码', icon: 'none' }),
  });
}

function clearHistory() {
  history.value = [];
  uni.removeStorageSync('trace_history');
}

function goLogin() {
  uni.navigateTo({ url: '/pages/login/login' });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.hero { padding: 56rpx 40rpx 32rpx; }
.hero-title { display: block; font-size: 48rpx; font-weight: bold; color: #18263a; }
.hero-sub { display: block; margin-top: 12rpx; color: #6b7685; font-size: 26rpx; }
.search { display: flex; align-items: center; gap: 16rpx; }
.search-input {
  flex: 1;
  width: auto;
  height: 84rpx;
  background: #f3f6f9;
  border-radius: 12rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
}
.scan-btn { margin-top: 24rpx; }
.tip {
  margin-top: 24rpx;
  padding: 20rpx;
  background: #fff7e6;
  border-radius: 12rpx;
  font-size: 24rpx;
  color: #8a6a1f;
  line-height: 1.6;
}
.strong { font-weight: bold; }
.note { display: block; margin-top: 20rpx; line-height: 1.6; }
.section { font-size: 28rpx; font-weight: bold; color: #18263a; }
.his {
  display: flex;
  justify-content: space-between;
  padding: 22rpx 0;
  border-bottom: 1rpx solid #eef1f4;
  font-size: 26rpx;
}
.footer { text-align: center; margin-top: 40rpx; }
</style>