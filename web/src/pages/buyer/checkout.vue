<template>
  <view class="page">
    <view class="card">
      <text class="section">商品清单</text>
      <view class="item" v-for="(it, i) in items" :key="i">
        <view class="goods">
          <image v-if="it.cover" class="cover small" :src="fullUrl(it.cover)" mode="aspectFill" />
          <view v-else class="cover small placeholder"><text class="ph">无图</text></view>
          <view class="info">
            <text class="pname">{{ it.name }}</text>
            <text class="muted">{{ it.spec || '' }}</text>
            <view class="row">
              <text class="price">￥{{ it.price }}</text>
              <text class="muted">x{{ it.quantity }}</text>
            </view>
          </view>
        </view>
      </view>
      <view class="total-row">
        <text class="muted">合计</text>
        <text class="price big">￥{{ total }}</text>
      </view>
    </view>

    <view class="card">
      <text class="section">收货信息</text>
      <view class="field">
        <text class="label">收货人</text>
        <input class="input-line" v-model="form.contact" placeholder="请填写姓名" />
      </view>
      <view class="field">
        <text class="label">手机号</text>
        <input class="input-line" v-model="form.phone" placeholder="请填写手机号" />
      </view>
      <view class="field">
        <text class="label">详细地址</text>
        <input class="input-line" v-model="form.address" placeholder="省市区 + 详细地址" />
      </view>
      <view class="field">
        <text class="label">备注</text>
        <input class="input-line" v-model="form.remark" placeholder="选填" />
      </view>
    </view>

    <view class="actions">
      <button class="btn green" :loading="submitting" @click="submit">提交订单</button>
      <text class="muted hint">本项目为本地演示版，支付为模拟操作</text>
    </view>
  </view>
</template>

<script setup>
import { reactive, ref, computed } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { getCart, getProduct, createOrder, fullUrl } from '@/api/index';

const items = ref([]);
const submitting = ref(false);
const form = reactive({ contact: '', phone: '', address: '', remark: '' });

const total = computed(() =>
  items.value.reduce((s, it) => s + Number(it.price) * it.quantity, 0).toFixed(2)
);

onLoad(async (opt) => {
  const user = uni.getStorageSync('user') || {};
  const saved = uni.getStorageSync('last_address') || {};
  form.contact = saved.contact || user.realName || '';
  form.phone = saved.phone || user.phone || '';
  form.address = saved.address || '';

  if (opt.from === 'cart') {
    const cart = await getCart();
    items.value = cart.map((c) => ({
      productId: c.product_id,
      name: c.name,
      price: c.price,
      cover: c.cover,
      spec: c.spec,
      quantity: c.quantity,
    }));
  } else if (opt.productId) {
    const data = await getProduct(Number(opt.productId));
    items.value = [
      {
        productId: data.product.id,
        name: data.product.name,
        price: data.product.price,
        cover: data.product.cover,
        spec: data.product.spec,
        quantity: Number(opt.quantity) || 1,
      },
    ];
  }
});

async function submit() {
  if (!form.contact || !form.phone || !form.address) {
    return uni.showToast({ title: '请填写收货人、电话和地址', icon: 'none' });
  }
  submitting.value = true;
  try {
    const res = await createOrder({
      items: items.value.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      contact: form.contact.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      remark: form.remark.trim(),
    });
    uni.setStorageSync('last_address', {
      contact: form.contact.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
    });
    uni.showToast({ title: '下单成功，请完成支付', icon: 'none' });
    setTimeout(() => uni.reLaunch({ url: '/pages/buyer/orders?tab=unpaid' }), 700);
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.item { padding: 16rpx 0; border-bottom: 1rpx solid #eef1f4; }
.info { flex: 1; min-width: 0; }
.pname { display: block; font-size: 28rpx; font-weight: bold; color: #18263a; }
.total-row { display: flex; justify-content: space-between; align-items: center; margin-top: 20rpx; }
.price.big { font-size: 36rpx; }
.placeholder { display: flex; align-items: center; justify-content: center; }
.ph { font-size: 20rpx; color: #a8b2bd; }
.actions { padding: 10rpx 24rpx; }
.hint { display: block; text-align: center; margin-top: 16rpx; }
</style>