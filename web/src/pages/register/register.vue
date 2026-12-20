<template>
  <view class="page">
    <view class="card">
      <text class="section">选择账号类型</text>
      <view class="types">
        <view :class="['type', form.role === 'buyer' ? 'on' : '']" @click="form.role = 'buyer'">
          <text class="t-name">普通用户</text>
          <text class="t-desc">浏览商品、下单购买、扫码溯源</text>
        </view>
        <view :class="['type', form.role === 'farmer' ? 'on' : '']" @click="form.role = 'farmer'">
          <text class="t-name">农户</text>
          <text class="t-desc">建档、记录生产过程、申请上架</text>
        </view>
      </view>
      <text class="muted tip">质检账号不开放注册，需由管理员在后台创建。</text>
    </view>

    <view class="card">
      <view class="field">
        <text class="label">账号</text>
        <input class="input-line" v-model="form.username" placeholder="3–20 位字母数字下划线" />
      </view>
      <view class="field">
        <text class="label">密码</text>
        <input class="input-line" v-model="form.password" password placeholder="至少 6 位" />
      </view>
      <view class="field">
        <text class="label">确认密码</text>
        <input class="input-line" v-model="form.password2" password placeholder="再输一次" />
      </view>
      <view class="field">
        <text class="label">姓名</text>
        <input class="input-line" v-model="form.realName" placeholder="真实姓名" />
      </view>
      <view class="field">
        <text class="label">手机号</text>
        <input class="input-line" v-model="form.phone" placeholder="选填" />
      </view>
      <button class="btn green" :loading="loading" @click="doRegister">注 册</button>
      <text class="muted back" @click="goLogin">已有账号？去登录 ›</text>
    </view>
  </view>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { register } from '@/api/index';

const form = reactive({
  role: 'buyer',
  username: '',
  password: '',
  password2: '',
  realName: '',
  phone: '',
});
const loading = ref(false);

const HOME = {
  farmer: '/pages/farmer/list',
  buyer: '/pages/buyer/index',
};

async function doRegister() {
  if (!form.username || !form.password) {
    return uni.showToast({ title: '请填写账号和密码', icon: 'none' });
  }
  if (form.password !== form.password2) {
    return uni.showToast({ title: '两次密码不一致', icon: 'none' });
  }
  if (!form.realName) {
    return uni.showToast({ title: '请填写姓名', icon: 'none' });
  }
  loading.value = true;
  try {
    const data = await register({
      username: form.username.trim(),
      password: form.password,
      realName: form.realName.trim(),
      phone: form.phone.trim(),
      role: form.role,
    });
    uni.setStorageSync('token', data.token);
    uni.setStorageSync('user', data.user);
    uni.showToast({ title: '注册成功', icon: 'success' });
    setTimeout(() => uni.reLaunch({ url: HOME[data.user.role] }), 500);
  } finally {
    loading.value = false;
  }
}

function goLogin() {
  uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/login/login' }) });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.types { display: flex; gap: 20rpx; margin-top: 20rpx; }
.type {
  flex: 1;
  padding: 24rpx;
  border-radius: 12rpx;
  border: 2rpx solid #e3e9ef;
  background: #fbfcfd;
}
.type.on { border-color: #2f7d5d; background: #e9f1ec; }
.t-name { display: block; font-size: 30rpx; font-weight: bold; color: #18263a; }
.t-desc { display: block; margin-top: 8rpx; font-size: 22rpx; color: #6b7685; line-height: 1.5; }
.tip { display: block; margin-top: 20rpx; }
.btn { margin-top: 36rpx; }
.back { display: block; text-align: center; margin-top: 24rpx; color: #2f7d5d; }
</style>