<template>
  <view class="page">
    <view class="brand">
      <text class="title">农产品溯源系统</text>
      <text class="sub">基于 uni-app · 本地版</text>
    </view>

    <view class="card">
      <view class="field">
        <text class="label">账号</text>
        <input class="input" v-model="username" placeholder="请输入账号" />
      </view>
      <view class="field">
        <text class="label">密码</text>
        <input class="input" v-model="password" password placeholder="请输入密码" />
      </view>
      <button class="btn" :loading="loading" @click="doLogin">登 录</button>

      <view class="demo">
        <text class="muted">演示账号（点击可直接填入）</text>
        <view class="demo-row">
          <text class="chip" @click="fill('farmer1')">农户 farmer1</text>
          <text class="chip" @click="fill('auditor1')">质检 auditor1</text>
          <text class="chip" @click="fill('admin')">管理 admin</text>
        </view>
        <text class="muted">密码统一为 123456</text>
      </view>
    </view>

    <view class="guest" @click="goTrace">
      <text>不登录，直接查询溯源码 →</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { login } from '@/api/index';

const username = ref('');
const password = ref('');
const loading = ref(false);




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
    const role = data.user.role;
    const url = role === 'farmer' ? '/pages/farmer/list' : '/pages/auditor/list';
    uni.showToast({ title: '登录成功', icon: 'success' });
    setTimeout(() => uni.reLaunch({ url }), 400);
  } catch (e) {
    // 错误提示已在 request 中处理
  } finally {
    loading.value = false;
  }
}

function goTrace() {
  uni.navigateTo({ url: '/pages/trace/index' });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-top: 80rpx; }
.brand { text-align: center; margin-bottom: 48rpx; }
.title { display: block; font-size: 44rpx; font-weight: bold; color: #18263a; }
.sub { display: block; margin-top: 12rpx; font-size: 24rpx; color: #6b7685; }
.field { display: flex; align-items: center; padding: 20rpx 0; border-bottom: 1rpx solid #eef1f4; }
.label { width: 100rpx; color: #6b7685; font-size: 26rpx; }
.input { flex: 1; width: auto; height: 56rpx; font-size: 28rpx; }
.btn { margin-top: 40rpx; }
.demo { margin-top: 36rpx; }
.demo-row { display: flex; flex-wrap: wrap; margin: 16rpx 0; }\n.chip { margin: 0 16rpx 16rpx 0; }
.chip {
  padding: 10rpx 20rpx;
  background: #f3f6f9;
  border-radius: 100rpx;
  font-size: 24rpx;
  color: #18263a;
}
.guest { text-align: center; margin-top: 40rpx; color: #2f7d5d; font-size: 26rpx; }
</style>