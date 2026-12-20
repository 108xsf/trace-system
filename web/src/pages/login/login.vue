<template>
  <view class="page">
    <view class="brand">
      <text class="title">农产品溯源系统</text>
      <text class="sub">本地版 V2 · uni-app</text>
    </view>

    <view class="card">
      <view class="field">
        <text class="label">账号</text>
        <input class="input-line" v-model="username" placeholder="请输入账号" />
      </view>
      <view class="field">
        <text class="label">密码</text>
        <input class="input-line" v-model="password" password placeholder="请输入密码" />
      </view>
      <button class="btn" :loading="loading" @click="doLogin">登 录</button>

      <view class="links">
        <text class="link" @click="goRegister">注册新账号 ›</text>
        <text class="link" @click="goTrace">不登录，查询溯源码 ›</text>
      </view>
    </view>

    <view class="card">
      <text class="section">演示账号（点击填入）</text>
      <view class="demo-row">
        <text class="chip" @click="fill('farmer1')">农户 farmer1</text>
        <text class="chip" @click="fill('auditor1')">质检 auditor1</text>
        <text class="chip" @click="fill('buyer1')">用户 buyer1</text>
        <text class="chip" @click="fill('admin')">管理 admin</text>
      </view>
      <text class="muted">密码统一为 123456</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { login } from '@/api/index';

const username = ref('');
const password = ref('');
const loading = ref(false);

const HOME = {
  farmer: '/pages/farmer/list',
  auditor: '/pages/auditor/list',
  buyer: '/pages/buyer/index',
  admin: '/pages/admin/index',
};

function fill(u) {
  username.value = u;
  password.value = '123456';
}

async function doLogin() {
  if (!username.value || !password.value) {
    return uni.showToast({ title: '请输入账号和密码', icon: 'none' });
  }
  loading.value = true;
  try {
    const data = await login(username.value.trim(), password.value);
    uni.setStorageSync('token', data.token);
    uni.setStorageSync('user', data.user);
    uni.showToast({ title: '登录成功', icon: 'success' });
    setTimeout(() => uni.reLaunch({ url: HOME[data.user.role] || '/pages/buyer/index' }), 400);
  } finally {
    loading.value = false;
  }
}

function goRegister() {
  uni.navigateTo({ url: '/pages/register/register' });
}
function goTrace() {
  uni.navigateTo({ url: '/pages/trace/index' });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-top: 70rpx; }
.brand { text-align: center; margin-bottom: 36rpx; }
.title { display: block; font-size: 44rpx; font-weight: bold; color: #18263a; }
.sub { display: block; margin-top: 12rpx; font-size: 24rpx; color: #6b7685; }
.btn { margin-top: 36rpx; }
.links { display: flex; justify-content: space-between; margin-top: 28rpx; }
.link { font-size: 25rpx; color: #2f7d5d; }
.demo-row { display: flex; flex-wrap: wrap; margin: 16rpx 0 8rpx; }
.chip {
  margin: 0 16rpx 16rpx 0;
  padding: 10rpx 20rpx;
  background: #f3f6f9;
  border-radius: 100rpx;
  font-size: 24rpx;
  color: #18263a;
}
</style>