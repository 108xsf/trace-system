<script>
export default {
  onLaunch() {
    console.log('农产品溯源系统 启动');
  },
};
</script>

<style>
/* 全局样式 */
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

/* 防止 H5 下 input / 弹性子项撑破容器 */
input,
textarea,
uni-input,
uni-textarea {
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}

.card {
  background: #fff;
  border-radius: 16rpx;
  padding: 28rpx;
  margin: 20rpx 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(24, 38, 58, 0.06);
  box-sizing: border-box;
  max-width: calc(100% - 48rpx);
}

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

.btn.small {
  height: 60rpx;
  line-height: 60rpx;
  font-size: 26rpx;
  padding: 0 24rpx;
  display: inline-block;
  width: auto;
}

.muted {
  color: #6b7685;
  font-size: 24rpx;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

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
</style>