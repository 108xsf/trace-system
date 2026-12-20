<script>
export default {
  onLaunch() {
    console.log('农产品溯源系统 V2 启动');
  },
};
</script>

<style>
/* 全局基础 */
page,
uni-page-body {
  background-color: #f5f7fa;
  color: #333d4a;
  font-size: 28rpx;
  width: 100%;
  max-width: 100%;
  overflow-x: hidden;
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

input,
textarea,
uni-input,
uni-textarea {
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}

/* 卡片 */
.card {
  background: #fff;
  border-radius: 16rpx;
  padding: 28rpx;
  margin: 20rpx 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(24, 38, 58, 0.06);
  box-sizing: border-box;
  max-width: calc(100% - 48rpx);
}

/* 按钮 */
.btn {
  height: 84rpx;
  line-height: 84rpx;
  border-radius: 12rpx;
  text-align: center;
  font-size: 30rpx;
  background: #18263a;
  color: #fff;
  width: 100%;
  box-sizing: border-box;
}
.btn.ghost {
  background: #fff;
  color: #18263a;
  border: 1rpx solid #d8e1ea;
}
.btn.green {
  background: #2f7d5d;
}
.btn.danger {
  background: #c0392b;
}
.btn.small {
  height: 60rpx;
  line-height: 60rpx;
  font-size: 26rpx;
  padding: 0 24rpx;
  display: inline-block;
  width: auto;
}

/* 文字 */
.muted {
  color: #6b7685;
  font-size: 24rpx;
}
.price {
  color: #c0392b;
  font-weight: bold;
  font-size: 32rpx;
}
.section {
  font-size: 30rpx;
  font-weight: bold;
  color: #18263a;
}

/* 布局 */
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.goods {
  display: flex;
  gap: 20rpx;
  align-items: center;
}
.cover {
  width: 180rpx;
  height: 180rpx;
  border-radius: 12rpx;
  background: #eef1f4;
  flex-shrink: 0;
}
.cover.small {
  width: 120rpx;
  height: 120rpx;
}

/* 表单 */
.field {
  display: flex;
  align-items: center;
  padding: 22rpx 0;
  border-bottom: 1rpx solid #eef1f4;
}
.field .label {
  width: 130rpx;
  color: #6b7685;
  font-size: 26rpx;
  flex-shrink: 0;
}
.input-line {
  flex: 1;
  width: auto;
  height: 52rpx;
  font-size: 28rpx;
}

/* 状态标签 */
.tag {
  display: inline-block;
  padding: 4rpx 16rpx;
  border-radius: 100rpx;
  font-size: 22rpx;
  white-space: nowrap;
}
.tag.draft { background: #eef1f4; color: #6b7685; }
.tag.pending { background: #fff4e0; color: #a56b12; }
.tag.on_sale { background: #e9f1ec; color: #2f7d5d; }
.tag.rejected { background: #fdecec; color: #c0392b; }
.tag.off_shelf { background: #eef1f4; color: #6b7685; }
.tag.unpaid { background: #fff4e0; color: #a56b12; }
.tag.paid { background: #e8f0fb; color: #1e3c78; }
.tag.shipped { background: #e9f1ec; color: #2f7d5d; }
.tag.done { background: #eef1f4; color: #6b7685; }
.tag.cancelled { background: #fdecec; color: #c0392b; }

.empty {
  text-align: center;
  padding: 100rpx 0;
  color: #6b7685;
  font-size: 26rpx;
}
</style>