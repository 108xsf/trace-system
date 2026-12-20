<template>
  <view class="page">
    <view class="card center" v-if="loading"><text class="muted">加载中…</text></view>

    <view class="card" v-else-if="error">
      <text class="err">{{ error }}</text>
      <button class="btn ghost" style="margin-top: 24rpx" @click="goBack">返回</button>
    </view>

    <block v-else>
      <view class="card center">
        <text class="pname">{{ product.name }}</text>
        <text class="muted">{{ product.category }} · {{ product.origin }}</text>

        <view class="qr-wrap">
          <image v-if="qrSrc" class="qr" :src="qrSrc" mode="aspectFit" @click="previewQr" />
          <text v-else class="muted">二维码生成中…</text>
        </view>

        <text class="code-label">固定溯源 ID</text>
        <text class="code" @click="copy">{{ product.trace_code }}</text>

        <view class="btns">
          <button class="btn ghost small" @click="copy">复制 ID</button>
          <button class="btn ghost small" @click="goTrace">去查询</button>
        </view>
      </view>

      <view class="card">
        <text class="section">怎么用</text>
        <view class="li"><text class="num">1</text><text class="txt">二维码内容就是上面这串固定 ID，不含网址，因此不需要域名或服务器。</text></view>
        <view class="li"><text class="num">2</text><text class="txt">手机 APP 内点“扫码查询”直接扫这个码，自动跳到溯源档案。</text></view>
        <view class="li"><text class="num">3</text><text class="txt">没有 APP 时，记下 ID，在溯源查询页手动输入也能查到。</text></view>
      </view>
    </block>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { getProduct, fetchQrcode } from '@/api/index';

const product = ref({});
const qrSrc = ref('');
const loading = ref(true);
const error = ref('');

onLoad(async (opt) => {
  try {
    const data = await getProduct(Number(opt.id));
    product.value = data.product;
    if (!data.product.trace_code) {
      error.value = '该产品尚未通过审核，暂无溯源 ID';
      return;
    }
    qrSrc.value = await fetchQrcode(data.product.id);
  } catch (e) {
    error.value = (e && e.msg) || '加载失败';
  } finally {
    loading.value = false;
  }
});

function copy() {
  if (!product.value.trace_code) return;
  uni.setClipboardData({
    data: product.value.trace_code,
    success: () => uni.showToast({ title: '已复制', icon: 'success' }),
  });
}

function goTrace() {
  uni.navigateTo({
    url: `/pages/trace/result?code=${encodeURIComponent(product.value.trace_code)}`,
  });
}

function previewQr() {
  if (qrSrc.value) uni.previewImage({ urls: [qrSrc.value] });
}

function goBack() {
  uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/login/login' }) });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.center { text-align: center; }
.pname { display: block; font-size: 36rpx; font-weight: bold; color: #18263a; }
.qr-wrap { margin: 36rpx 0 24rpx; }
.qr { width: 420rpx; height: 420rpx; background: #fff; }
.code-label { display: block; font-size: 24rpx; color: #6b7685; }
.code {
  display: block;
  margin-top: 10rpx;
  font-size: 34rpx;
  letter-spacing: 2rpx;
  font-weight: bold;
  color: #18263a;
}
.btns { display: flex; justify-content: center; gap: 24rpx; margin-top: 32rpx; }
.section { display: block; font-size: 28rpx; font-weight: bold; color: #18263a; margin-bottom: 16rpx; }
.li { display: flex; margin-top: 14rpx; }
.num {
  width: 36rpx;
  height: 36rpx;
  line-height: 36rpx;
  text-align: center;
  border-radius: 50%;
  background: #2f7d5d;
  color: #fff;
  font-size: 22rpx;
  flex-shrink: 0;
  margin-right: 14rpx;
}
.txt { flex: 1; font-size: 25rpx; color: #333d4a; line-height: 1.6; }
.err { color: #c0392b; font-size: 28rpx; }
</style>