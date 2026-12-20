<template>
  <view class="page">
    <view class="card">
      <view class="row">
        <text class="section">{{ editing ? '编辑资讯' : '发布资讯' }}</text>
        <text class="muted" @click="reset">{{ editing ? '新建' : '清空' }}</text>
      </view>
      <view class="field">
        <text class="label">标题</text>
        <input class="input-line" v-model="form.title" placeholder="文章标题" />
      </view>
      <view class="field">
        <text class="label">摘要</text>
        <input class="input-line" v-model="form.summary" placeholder="一句话摘要（选填）" />
      </view>
      <view class="field" style="align-items: flex-start; padding-top: 20rpx">
        <text class="label">正文</text>
        <textarea class="ta" v-model="form.content" placeholder="正文内容，支持换行" />
      </view>
      <button class="btn green" :loading="saving" @click="save">{{ editing ? '保存修改' : '发布' }}</button>
    </view>

    <view class="card" v-for="a in list" :key="a.id">
      <view class="row">
        <text class="atitle">{{ a.title }}</text>
      </view>
      <text class="muted line">{{ a.summary || '' }}</text>
      <text class="muted line">{{ a.created_at }} · {{ a.author || '平台' }}</text>
      <view class="ops">
        <text class="op" @click="edit(a)">编辑</text>
        <text class="op danger" @click="remove(a)">删除</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { getArticles, getArticle, createArticle, updateArticle, deleteArticle } from '@/api/index';

const list = ref([]);
const saving = ref(false);
const editing = ref(null);
const form = reactive({ title: '', summary: '', content: '' });

onShow(() => load());

async function load() {
  list.value = await getArticles();
}

function reset() {
  editing.value = null;
  form.title = '';
  form.summary = '';
  form.content = '';
}

async function edit(a) {
  const full = await getArticle(a.id);
  editing.value = a.id;
  form.title = full.title;
  form.summary = full.summary || '';
  form.content = full.content;
  uni.pageScrollTo({ scrollTop: 0, duration: 200 });
}

async function save() {
  if (!form.title.trim() || !form.content.trim()) {
    return uni.showToast({ title: '标题和正文必填', icon: 'none' });
  }
  saving.value = true;
  try {
    if (editing.value) {
      await updateArticle(editing.value, { ...form });
      uni.showToast({ title: '已保存', icon: 'success' });
    } else {
      await createArticle({ ...form });
      uni.showToast({ title: '已发布', icon: 'success' });
    }
    reset();
    load();
  } finally {
    saving.value = false;
  }
}

async function remove(a) {
  const ok = await new Promise((resolve) =>
    uni.showModal({
      title: '删除文章',
      content: `确定删除「${a.title}」？`,
      success: (r) => resolve(r.confirm),
    })
  );
  if (!ok) return;
  await deleteArticle(a.id);
  uni.showToast({ title: '已删除', icon: 'success' });
  if (editing.value === a.id) reset();
  load();
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.ta { flex: 1; height: 240rpx; background: #f3f6f9; border-radius: 10rpx; padding: 16rpx; font-size: 26rpx; }
.btn { margin-top: 24rpx; }
.atitle { font-size: 29rpx; font-weight: bold; color: #18263a; }
.line { display: block; margin-top: 8rpx; }
.ops { display: flex; justify-content: flex-end; gap: 32rpx; margin-top: 14rpx; padding-top: 14rpx; border-top: 1rpx solid #eef1f4; }
.op { font-size: 25rpx; color: #18263a; }
.op.danger { color: #c0392b; }
</style>