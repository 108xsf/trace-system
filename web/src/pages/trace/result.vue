<template>
  <view class="page">
    <view class="loading" v-if="loading">查询中…</view>

    <view class="card err" v-else-if="error">
      <text class="err-title">查询失败</text>
      <text class="err-msg">{{ error }}</text>
      <button class="btn ghost" @click="goBack" style="margin-top: 24rpx">返回重新输入</button>
    </view>

    <block v-else-if="data">
      <!-- 商品头部 -->
      <view class="head">
        <text class="name">{{ data.product.name }}</text>
        <text class="meta">{{ data.product.category }} · {{ data.product.spec || '—' }}</text>
        <view class="code-row">
          <text class="code">{{ data.product.trace_code }}</text>
        </view>
        <view class="audit" v-if="data.audit">
          审验状态：<text class="ok">已通过</text>
          <text class="muted">（{{ data.audit.auditor_name }} · {{ data.audit.audited_at }}）</text>
        </view>
      </view>

      <!-- 时间线 -->
      <view class="card">
        <text class="section">生产过程（{{ data.nodes.length }} 个节点）</text>
        <view class="timeline">
          <view class="item" v-for="(n, i) in data.nodes" :key="i">
            <view class="dot"></view>
            <view class="body">
              <view class="row">
                <text class="stage">{{ stageText(n.stage) }}</text>
                <text class="time">{{ n.happened_at }}</text>
              </view>
              <text class="loc">{{ n.location }} · {{ n.operator }}</text>
              <text class="remark" v-if="n.remark">{{ n.remark }}</text>
              <image
                v-if="n.photo"
                class="photo"
                :src="fullUrl(n.photo)"
                mode="widthFix"
                @click="preview(n.photo)"
              />
            </view>
          </view>
        </view>
      </view>

      <view class="card">
        <text class="section">产地信息</text>
        <view class="kv"><text class="k">产地</text><text class="v">{{ data.product.origin }}</text></view>
        <view class="kv"><text class="k">农户</text><text class="v">{{ data.product.farmer_name }}</text></view>
        <view class="kv"><text class="k">品类</text><text class="v">{{ data.product.category }}</text></view>
      </view>
    </block>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { traceByCode, fullUrl } from '@/api/index';

const data = ref(null);
const loading = ref(true);
const error = ref('');
let currentCode = '';

const stageMap = {
  planting: '种植',
  fertilizing: '施肥',
  picking: '采摘',
  packaging: '包装',
};
const stageText = (s) => stageMap[s] || s;

onLoad(async (opt) => {
  currentCode = decodeURIComponent(opt.code || '');
  await load();
});

async function load() {
  loading.value = true;
  error.value = '';
  try {
    data.value = await traceByCode(currentCode);
    const h = uni.getStorageSync('trace_history') || [];
    const next = [currentCode, ...h.filter((x) => x !== currentCode)].slice(0, 5);
    uni.setStorageSync('trace_history', next);
  } catch (e) {
    error.value = (e && e.msg) || '未找到该溯源码对应的产品';
  } finally {
    loading.value = false;
  }
}

function preview(photo) {
  uni.previewImage({ urls: [fullUrl(photo)] });
}

function goBack() {
  uni.navigateBack({ delta: 1, fail: () => uni.reLaunch({ url: '/pages/trace/index' }) });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.loading { text-align: center; padding: 120rpx 0; color: #6b7685; }
.err { text-align: center; padding: 60rpx 28rpx; }
.err-title { display: block; font-size: 32rpx; font-weight: bold; color: #c0392b; }
.err-msg { display: block; margin-top: 16rpx; color: #6b7685; font-size: 26rpx; }
.head {
  background: #18263a;
  color: #fff;
  padding: 44rpx 36rpx 36rpx;
}
.name { display: block; font-size: 44rpx; font-weight: bold; }
.meta { display: block; margin-top: 10rpx; font-size: 24rpx; color: #9bc7df; }
.code-row { margin-top: 20rpx; }
.code {
  display: inline-block;
  padding: 8rpx 20rpx;
  background: rgba(255, 255, 255, 0.12);
  border-radius: 8rpx;
  font-size: 26rpx;
  letter-spacing: 1rpx;
}
.audit { margin-top: 18rpx; font-size: 24rpx; color: #e0e9f0; }
.ok { color: #7ed6a5; font-weight: bold; }
.section { display: block; font-size: 28rpx; font-weight: bold; color: #18263a; margin-bottom: 20rpx; }
.timeline { padding-left: 12rpx; }
.item { display: flex; padding: 8rpx 0 28rpx; position: relative; }
.dot {
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  background: #2f7d5d;
  margin-top: 10rpx;
  margin-right: 20rpx;
  flex-shrink: 0;
}
.body { flex: 1; border-bottom: 1rpx solid #eef1f4; padding-bottom: 20rpx; }
.stage { font-size: 28rpx; font-weight: bold; color: #18263a; }
.time { font-size: 22rpx; color: #6b7685; }
.loc { display: block; margin-top: 8rpx; font-size: 24rpx; color: #333d4a; }
.remark { display: block; margin-top: 6rpx; font-size: 24rpx; color: #6b7685; }
.photo { width: 100%; border-radius: 12rpx; margin-top: 16rpx; }
.kv { display: flex; padding: 16rpx 0; border-bottom: 1rpx solid #eef1f4; font-size: 26rpx; }
.k { width: 120rpx; color: #6b7685; }
.v { flex: 1; }
</style>