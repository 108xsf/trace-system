<template>
  <view class="page">
    <view class="card">
      <view class="row">
        <text class="pname">{{ product.name }}</text>
        <text :class="['tag', product.status]">{{ statusText(product.status) }}</text>
      </view>
      <view class="kv"><text class="k">品类</text><text class="v">{{ product.category }}</text></view>
      <view class="kv"><text class="k">产地</text><text class="v">{{ product.origin }}</text></view>
      <view class="kv"><text class="k">规格</text><text class="v">{{ product.spec || '—' }}</text></view>
      <view class="kv"><text class="k">价格</text><text class="v">￥{{ product.price }}</text></view>
      <view class="kv"><text class="k">农户</text><text class="v">{{ product.farmer_name }}</text></view>
      <view class="kv" v-if="product.trace_code">
        <text class="k">溯源码</text><text class="v code">{{ product.trace_code }}</text>
      </view>
    </view>

    <view class="card">
      <text class="section">溯源节点（{{ nodes.length }}）</text>
      <view class="node" v-for="(n, i) in nodes" :key="n.id">
        <view class="row">
          <text class="stage">{{ stageText(n.stage) }}</text>
          <text class="muted">{{ n.happened_at }}</text>
        </view>
        <text class="muted line">{{ n.location }} · {{ n.operator }}</text>
        <text class="muted line" v-if="n.remark">{{ n.remark }}</text>
        <image v-if="n.photo" class="thumb" :src="fullUrl(n.photo)" mode="aspectFill" @click="preview(n.photo)" />
      </view>
    </view>

    <view class="card" v-if="audits.length">
      <text class="section">审验记录</text>
      <view class="audit" v-for="a in audits" :key="a.id">
        <text :class="a.result === 'approved' ? 'ok' : 'bad'">
          {{ a.result === 'approved' ? '通过' : '驳回' }}
        </text>
        <text class="muted"> {{ a.auditor_name }} · {{ a.audited_at }}</text>
        <text class="muted line" v-if="a.reason">原因：{{ a.reason }}</text>
      </view>
    </view>

    <!-- 审核操作 -->
    <view class="actions" v-if="product.status === 'pending'">
      <view class="reject-box" v-if="showReject">
        <textarea
          class="textarea"
          v-model="reason"
          placeholder="请填写驳回原因（必填），农户会收到通知"
          maxlength="200"
        />
        <view class="row" style="margin-top: 20rpx">
          <button class="btn ghost small" @click="showReject = false">取消</button>
          <button class="btn small" @click="doReject" :loading="acting">提交驳回</button>
        </view>
      </view>
      <block v-else>
        <button class="btn green" @click="doApprove" :loading="acting">审核通过并生成溯源 ID</button>
        <button class="btn ghost" style="margin-top: 20rpx" @click="showReject = true">驳回</button>
      </block>
    </view>

    <view class="actions" v-if="product.status === 'on_sale'">
      <button class="btn ghost" @click="doOffShelf">下架该产品</button>
    </view>

    <!-- 通过后弹出二维码 -->
    <view class="mask" v-if="qrVisible" @click.self="qrVisible = false">
      <view class="modal">
        <text class="modal-title">审核通过</text>
        <text class="modal-sub">已生成固定溯源 ID</text>
        <image v-if="qrSrc" class="qr" :src="qrSrc" mode="aspectFit" />
        <text class="modal-code">{{ newCode }}</text>
        <view class="modal-btns">
          <button class="btn ghost small" @click="copyCode">复制 ID</button>
          <button class="btn small" @click="qrVisible = false">完成</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import {
  getProduct,
  approveProduct,
  rejectProduct,
  offShelfProduct,
  fetchQrcode,
  fullUrl,
} from '@/api/index';

const product = ref({});
const nodes = ref([]);
const audits = ref([]);
const acting = ref(false);
const showReject = ref(false);
const reason = ref('');
const qrVisible = ref(false);
const qrSrc = ref('');
const newCode = ref('');

const stageMap = { planting: '种植', fertilizing: '施肥', picking: '采摘', packaging: '包装' };
const stageText = (s) => stageMap[s] || s;
const statusText = (s) =>
  ({ draft: '草稿', pending: '待审核', on_sale: '已上架', rejected: '已驳回', off_shelf: '已下架' }[s] || s);

let productId = null;
onLoad((opt) => {
  productId = Number(opt.id);
  load();
});

async function load() {
  const data = await getProduct(productId);
  product.value = data.product;
  nodes.value = data.nodes;
  audits.value = data.audits;
}

async function doApprove() {
  acting.value = true;
  try {
    const res = await approveProduct(productId);
    newCode.value = res.traceCode;
    qrSrc.value = await fetchQrcode(productId);
    qrVisible.value = true;
    await load();
  } finally {
    acting.value = false;
  }
}

async function doReject() {
  if (!reason.value.trim()) {
    return uni.showToast({ title: '请填写驳回原因', icon: 'none' });
  }
  acting.value = true;
  try {
    await rejectProduct(productId, reason.value.trim());
    uni.showToast({ title: '已驳回', icon: 'success' });
    showReject.value = false;
    await load();
  } finally {
    acting.value = false;
  }
}

async function doOffShelf() {
  const ok = await new Promise((resolve) =>
    uni.showModal({
      title: '下架产品',
      content: '下架后扫码将无法查询，确定吗？',
      success: (r) => resolve(r.confirm),
    })
  );
  if (!ok) return;
  await offShelfProduct(productId);
  uni.showToast({ title: '已下架', icon: 'success' });
  await load();
}

function copyCode() {
  uni.setClipboardData({
    data: newCode.value,
    success: () => uni.showToast({ title: '已复制', icon: 'success' }),
  });
}

function preview(p) {
  uni.previewImage({ urls: [fullUrl(p)] });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.pname { font-size: 34rpx; font-weight: bold; color: #18263a; }
.kv { display: flex; padding: 16rpx 0; border-bottom: 1rpx solid #eef1f4; font-size: 26rpx; }
.k { width: 120rpx; color: #6b7685; }
.v { flex: 1; }
.code { letter-spacing: 1rpx; font-weight: bold; }
.section { display: block; font-size: 28rpx; font-weight: bold; color: #18263a; margin-bottom: 16rpx; }
.node { padding: 18rpx 0; border-bottom: 1rpx solid #eef1f4; }
.stage { font-size: 28rpx; font-weight: bold; color: #18263a; }
.line { display: block; margin-top: 6rpx; }
.thumb { width: 180rpx; height: 180rpx; border-radius: 10rpx; margin-top: 12rpx; }
.audit { padding: 14rpx 0; border-bottom: 1rpx solid #eef1f4; font-size: 26rpx; }
.ok { color: #2f7d5d; font-weight: bold; }
.bad { color: #c0392b; font-weight: bold; }
.actions { padding: 10rpx 24rpx 0; }
.reject-box { background: #fff; border-radius: 16rpx; padding: 24rpx; }
.textarea {
  width: 100%;
  height: 180rpx;
  background: #f3f6f9;
  border-radius: 12rpx;
  padding: 20rpx;
  font-size: 26rpx;
  box-sizing: border-box;
}
.mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99;
}
.modal {
  width: 600rpx;
  background: #fff;
  border-radius: 20rpx;
  padding: 40rpx 32rpx;
  text-align: center;
}
.modal-title { display: block; font-size: 34rpx; font-weight: bold; color: #18263a; }
.modal-sub { display: block; margin-top: 8rpx; font-size: 24rpx; color: #6b7685; }
.qr { width: 360rpx; height: 360rpx; margin: 24rpx auto; }
.modal-code {
  display: block;
  font-size: 32rpx;
  font-weight: bold;
  letter-spacing: 2rpx;
  color: #18263a;
}
.modal-btns { display: flex; justify-content: center; gap: 24rpx; margin-top: 32rpx; }
</style>