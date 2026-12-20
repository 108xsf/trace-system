<template>
  <view class="page">
    <view class="tabs">
      <text v-for="t in tabs" :key="t.v" :class="['tab', role === t.v ? 'on' : '']" @click="switchTab(t.v)">
        {{ t.text }}
      </text>
    </view>

    <view class="card">
      <view class="row">
        <text class="section">创建账号</text>
        <text class="muted" @click="showForm = !showForm">{{ showForm ? '收起' : '展开' }}</text>
      </view>
      <view v-if="showForm" class="form">
        <view class="field">
          <text class="label">角色</text>
          <picker :range="roles" @change="onRole">
            <text class="pick">{{ roles[form.roleIdx] }}</text>
          </picker>
        </view>
        <view class="field">
          <text class="label">账号</text>
          <input class="input-line" v-model="form.username" placeholder="3–20 位字母数字下划线" />
        </view>
        <view class="field">
          <text class="label">密码</text>
          <input class="input-line" v-model="form.password" placeholder="至少 6 位" />
        </view>
        <view class="field">
          <text class="label">姓名</text>
          <input class="input-line" v-model="form.realName" placeholder="真实姓名" />
        </view>
        <button class="btn green" :loading="saving" @click="create">创建</button>
        <text class="muted tip">质检账号只能在这里创建，前端不开放注册。</text>
      </view>
    </view>

    <view class="card" v-for="u in list" :key="u.id">
      <view class="row">
        <text class="uname">{{ u.real_name }}</text>
        <text :class="['tag', u.role === 'farmer' ? 'on_sale' : u.role === 'auditor' ? 'paid' : u.role === 'admin' ? 'draft' : 'pending']">
          {{ roleText(u.role) }}
        </text>
      </view>
      <text class="muted line">账号：{{ u.username }}{{ u.phone ? ' · ' + u.phone : '' }}</text>
      <text class="muted line">注册时间：{{ u.created_at }}</text>
      <view class="ops">
        <text class="op" v-if="u.role !== 'admin'" @click="toggle(u)">
          {{ u.status ? '停用账号' : '启用账号' }}
        </text>
        <text class="muted">{{ u.status ? '正常' : '已停用' }}</text>
      </view>
    </view>

    <view v-if="!list.length && !loading" class="empty">暂无用户</view>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { adminUsers, createStaff, setUserStatus } from '@/api/index';

const tabs = [
  { v: '', text: '全部' },
  { v: 'farmer', text: '农户' },
  { v: 'auditor', text: '质检' },
  { v: 'buyer', text: '用户' },
];
const role = ref('');
const list = ref([]);
const loading = ref(true);
const showForm = ref(false);
const saving = ref(false);

const roles = ['质检 auditor', '农户 farmer', '管理员 admin'];
const roleKeys = ['auditor', 'farmer', 'admin'];
const form = reactive({ roleIdx: 0, username: '', password: '', realName: '' });

const roleMap = { farmer: '农户', auditor: '质检', buyer: '用户', admin: '管理员' };
const roleText = (r) => roleMap[r] || r;

onShow(() => load());

async function load() {
  loading.value = true;
  try {
    list.value = await adminUsers(role.value);
  } finally {
    loading.value = false;
  }
}

function switchTab(v) {
  role.value = v;
  load();
}

function onRole(e) {
  form.roleIdx = Number(e.detail.value);
}

async function create() {
  if (!form.username || !form.password || !form.realName) {
    return uni.showToast({ title: '请填写完整', icon: 'none' });
  }
  saving.value = true;
  try {
    await createStaff({
      username: form.username.trim(),
      password: form.password,
      realName: form.realName.trim(),
      role: roleKeys[form.roleIdx],
    });
    uni.showToast({ title: '创建成功', icon: 'success' });
    form.username = '';
    form.password = '';
    form.realName = '';
    load();
  } finally {
    saving.value = false;
  }
}

async function toggle(u) {
  await setUserStatus(u.id, u.status ? 0 : 1);
  uni.showToast({ title: u.status ? '已停用' : '已启用', icon: 'success' });
  load();
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.tabs { display: flex; background: #fff; padding: 0 10rpx; }
.tab { padding: 24rpx 20rpx; font-size: 26rpx; color: #6b7685; }
.tab.on { color: #18263a; font-weight: bold; border-bottom: 4rpx solid #2f7d5d; }
.form { margin-top: 16rpx; }
.pick { flex: 1; font-size: 28rpx; color: #18263a; }
.btn { margin-top: 24rpx; }
.tip { display: block; margin-top: 14rpx; }
.uname { font-size: 30rpx; font-weight: bold; color: #18263a; }
.line { display: block; margin-top: 8rpx; }
.ops { display: flex; justify-content: space-between; align-items: center; margin-top: 16rpx; padding-top: 14rpx; border-top: 1rpx solid #eef1f4; }
.op { font-size: 25rpx; color: #c0392b; }
</style>