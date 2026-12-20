<template>
  <view class="page">
    <!-- 产品信息 -->
    <view class="card">
      <text class="section">{{ isNew ? '新建产品' : '产品信息' }}</text>

      <view class="field">
        <text class="label">品名</text>
        <input class="input" v-model="form.name" :disabled="locked" placeholder="如：有机小白菜" />
      </view>
      <picker :range="categories" :disabled="locked" @change="onCategory">
        <view class="field">
          <text class="label">品类</text>
          <text class="value">{{ form.category || '请选择' }}</text>
        </view>
      </picker>
      <view class="field">
        <text class="label">产地</text>
        <input class="input" v-model="form.origin" :disabled="locked" placeholder="如：漳州·南安基地" />
      </view>
      <view class="field">
        <text class="label">规格</text>
        <input class="input" v-model="form.spec" :disabled="locked" placeholder="如：500g/袋" />
      </view>
      <view class="field">
        <text class="label">价格</text>
        <input class="input" v-model="form.price" type="digit" :disabled="locked" placeholder="0.00" />
      </view>
      <view class="field">
        <text class="label">库存</text>
        <input class="input" v-model="form.stock" type="number" :disabled="locked" placeholder="100" />
      </view>

      <button class="btn" v-if="!locked" @click="save" :loading="saving">
        {{ isNew ? '创建产品' : '保存修改' }}
      </button>
      <text class="muted status" v-if="!isNew">当前状态：{{ statusText(status) }}</text>
    </view>

    <!-- 实物图 -->
    <view class="card" v-if="!isNew">
      <view class="row">
        <text class="section">实物图</text>
        <text class="muted" v-if="!locked" @click="chooseCover">{{ cover ? '重新上传' : '上传图片' }}</text>
      </view>
      <text class="muted tip" v-if="!cover">上传后，商品列表与买家页面会展示这张实物图</text>
      <image v-if="cover" class="cover-img" :src="fullUrl(cover)" mode="aspectFill" @click="preview(cover)" />
      <button class="btn ghost" style="margin-top: 20rpx" v-if="!locked" @click="chooseCover">
        {{ cover ? '更换实物图' : '选择图片上传' }}
      </button>
    </view>

    <!-- 溯源节点 -->
    <view class="card" v-if="!isNew">
      <view class="row">
        <text class="section">溯源节点（{{ nodes.length }}）</text>
        <text class="muted" v-if="locked">已锁定</text>
      </view>
      <text class="muted tip" v-if="!nodes.length">至少添加 1 个节点才能送审</text>

      <view class="node" v-for="(n, i) in nodes" :key="n.id">
        <view class="row">
          <text class="stage">{{ stageText(n.stage) }}</text>
          <text class="muted del" v-if="editable" @click.stop="removeNode(n)">删除</text>
        </view>
        <text class="muted line">{{ n.happened_at }} · {{ n.location }}</text>
        <text class="muted line" v-if="n.remark">{{ n.remark }}</text>
        <image v-if="n.photo" class="thumb" :src="fullUrl(n.photo)" mode="aspectFill" @click="preview(n.photo)" />
      </view>

      <!-- 新增节点 -->
      <view class="node-form" v-if="editable">
        <text class="form-title">添加节点</text>
        <picker :range="stages" @change="onStage">
          <view class="field"><text class="label">阶段</text><text class="value">{{ stageLabel }}</text></view>
        </picker>
        <picker mode="date" :value="nodeForm.date" @change="onDate">
          <view class="field"><text class="label">日期</text><text class="value">{{ nodeForm.date || '请选择' }}</text></view>
        </picker>
        <view class="field">
          <text class="label">地点</text>
          <input class="input" v-model="nodeForm.location" placeholder="作业地点" />
        </view>
        <view class="field">
          <text class="label">备注</text>
          <input class="input" v-model="nodeForm.remark" placeholder="如：施用有机肥 20kg" />
        </view>
        <view class="photo-row">
          <button class="btn ghost small" @click="choosePhoto">{{ nodeForm.tempPath ? '重新拍照' : '拍照 / 选图' }}</button>
          <image v-if="nodeForm.tempPath" class="thumb small" :src="nodeForm.tempPath" mode="aspectFill" />
        </view>
        <button class="btn green" @click="addNode" :loading="adding">保存节点</button>
      </view>
    </view>

    <!-- 操作 -->
    <view class="actions" v-if="!isNew && editable">
      <button class="btn" @click="doSubmit" :loading="submitting">提交审验</button>
      <text class="muted hint">提交后不能再修改，等待质检审核</text>
    </view>
    <view class="actions" v-if="status === 'on_sale'">
      <button class="btn green" @click="goQrcode">查看溯源二维码</button>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import {
  getProduct,
  createProduct,
  updateProduct,
  submitProduct,
  deleteNode,
  uploadNode,
  uploadCover,
  request,
  fullUrl,
} from '@/api/index';

const categories = ['蔬菜', '水果', '茶叶', '粮油', '其他'];
const stages = ['种植', '施肥', '采摘', '包装'];
const stageKeys = ['planting', 'fertilizing', 'picking', 'packaging'];
const stageMap = { planting: '种植', fertilizing: '施肥', picking: '采摘', packaging: '包装' };

const id = ref(null);
const isNew = computed(() => !id.value);
const status = ref('draft');
const nodes = ref([]);
const saving = ref(false);
const adding = ref(false);
const submitting = ref(false);

const form = reactive({ name: '', category: '', origin: '', spec: '', price: '', stock: '' });
const cover = ref('');
const nodeForm = reactive({
  stageIdx: 0,
  date: '',
  location: '',
  remark: '',
  tempPath: '',
});

const locked = computed(() => !['draft', 'rejected'].includes(status.value) && !isNew.value);
const editable = computed(() => ['draft', 'rejected'].includes(status.value));

const stageLabel = computed(() => stages[nodeForm.stageIdx]);
const stageText = (s) => stageMap[s] || s;
const statusText = (s) =>
  ({ draft: '草稿', pending: '待审核', on_sale: '已上架', rejected: '已驳回', off_shelf: '已下架' }[s] || s);

onLoad(async (opt) => {
  if (opt.id) {
    id.value = Number(opt.id);
    await load();
  }
});

async function load() {
  const data = await getProduct(id.value);
  Object.assign(form, {
    name: data.product.name,
    category: data.product.category,
    origin: data.product.origin,
    spec: data.product.spec || '',
    price: String(data.product.price),
    stock: String(data.product.stock ?? 100),
  });
  cover.value = data.product.cover || '';
  status.value = data.product.status;
  nodes.value = data.nodes;
}

function onCategory(e) {
  form.category = categories[Number(e.detail.value)];
}

async function save() {
  if (!form.name || !form.category || !form.origin) {
    return uni.showToast({ title: '品名、品类、产地必填', icon: 'none' });
  }
  saving.value = true;
  try {
    const payload = {
      ...form,
      price: Number(form.price) || 0,
      stock: Number(form.stock) >= 0 && form.stock !== '' ? Number(form.stock) : 100,
    };
    if (isNew.value) {
      const res = await createProduct(payload);
      id.value = res.id;
      status.value = 'draft';
      uni.showToast({ title: '已创建，继续添加节点', icon: 'none' });
    } else {
      await updateProduct(id.value, payload);
      uni.showToast({ title: '已保存', icon: 'success' });
      await load();
    }
  } finally {
    saving.value = false;
  }
}

function onStage(e) {
  nodeForm.stageIdx = Number(e.detail.value);
}
function onDate(e) {
  nodeForm.date = e.detail.value;
}

function chooseCover() {
  if (!id.value) return uni.showToast({ title: '请先保存产品', icon: 'none' });
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    success: async (res) => {
      uni.showLoading({ title: '上传中' });
      try {
        const data = await uploadCover(id.value, res.tempFilePaths[0]);
        cover.value = data.cover;
        uni.showToast({ title: '已上传', icon: 'success' });
      } finally {
        uni.hideLoading();
      }
    },
  });
}

function choosePhoto() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    success: (res) => {
      nodeForm.tempPath = res.tempFilePaths[0];
    },
  });
}

async function addNode() {
  if (!nodeForm.date || !nodeForm.location) {
    return uni.showToast({ title: '请填写日期和地点', icon: 'none' });
  }
  adding.value = true;
  try {
    const payload = {
      productId: String(id.value),
      stage: stageKeys[nodeForm.stageIdx],
      happenedAt: `${nodeForm.date} 08:00:00`,
      location: nodeForm.location,
      operator: (uni.getStorageSync('user') || {}).realName || '',
      remark: nodeForm.remark,
    };
    if (nodeForm.tempPath) {
      await uploadNode(payload, nodeForm.tempPath);
    } else {
      await request({ url: '/api/nodes', method: 'POST', data: payload });
    }
    uni.showToast({ title: '节点已添加', icon: 'success' });
    nodeForm.date = '';
    nodeForm.location = '';
    nodeForm.remark = '';
    nodeForm.tempPath = '';
    await load();
  } finally {
    adding.value = false;
  }
}

async function removeNode(n) {
  const ok = await new Promise((resolve) =>
    uni.showModal({
      title: '删除节点',
      content: `确定删除「${stageText(n.stage)}」节点？`,
      success: (r) => resolve(r.confirm),
    })
  );
  if (!ok) return;
  await deleteNode(n.id);
  await load();
}

async function doSubmit() {
  if (!nodes.value.length) {
    return uni.showToast({ title: '请先添加至少 1 个节点', icon: 'none' });
  }
  submitting.value = true;
  try {
    await submitProduct(id.value);
    uni.showToast({ title: '已提交审验', icon: 'success' });
    setTimeout(() => uni.navigateBack(), 600);
  } finally {
    submitting.value = false;
  }
}

function preview(p) {
  uni.previewImage({ urls: [fullUrl(p)] });
}

function goQrcode() {
  uni.navigateTo({ url: `/pages/farmer/qrcode?id=${id.value}` });
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.section { font-size: 30rpx; font-weight: bold; color: #18263a; }
.field { display: flex; align-items: center; padding: 22rpx 0; border-bottom: 1rpx solid #eef1f4; }
.label { width: 110rpx; color: #6b7685; font-size: 26rpx; }
.input { flex: 1; height: 52rpx; font-size: 28rpx; }
.value { flex: 1; font-size: 28rpx; color: #18263a; }
.status { display: block; margin-top: 20rpx; text-align: center; }
.tip { display: block; margin: 12rpx 0 20rpx; }
.node { padding: 20rpx 0; border-bottom: 1rpx solid #eef1f4; }
.stage { font-size: 28rpx; font-weight: bold; color: #18263a; }
.line { display: block; margin-top: 6rpx; }
.del { font-size: 24rpx; color: #c0392b; }
.thumb { width: 180rpx; height: 180rpx; border-radius: 10rpx; margin-top: 12rpx; }
.cover-img { width: 300rpx; height: 300rpx; border-radius: 12rpx; margin-top: 16rpx; display: block; }
.thumb.small { width: 120rpx; height: 120rpx; margin-top: 0; }
.node-form { margin-top: 24rpx; padding-top: 20rpx; border-top: 2rpx dashed #d8e1ea; }
.form-title { display: block; font-size: 28rpx; font-weight: bold; color: #2f7d5d; margin-bottom: 8rpx; }
.photo-row { display: flex; align-items: center; gap: 20rpx; margin: 20rpx 0; }
.actions { padding: 10rpx 24rpx 0; }
.hint { display: block; text-align: center; margin-top: 12rpx; }
</style>