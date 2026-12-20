# 农产品溯源系统（本地版 V2.1）

基于 uni-app + Node.js + MySQL 的农产品溯源系统。
**不依赖域名、不依赖云服务、不依赖微信小程序**，全部本地运行。

---

## 一、功能总览

### V1 已有
农户建档 → 添加溯源节点（含照片）→ 提交审验 → 质检通过/驳回 → 生成**固定溯源 ID** 与二维码 → 手机 APP 扫码 / 搜索栏输入 ID 查看溯源档案。

### V2 新增

| 模块 | 内容 |
|---|---|
| 账号体系 | 普通用户注册、农户注册（前台自助）；**质检账号只能由管理端创建** |
| 商品展示 | 商品**实物图**上传与展示（列表卡片、详情页大图） |
| 购物车 | 加购、改数量、删除、合计 |
| 订单 | 下单、模拟支付、取消（退回库存）、确认收货、状态筛选 |
| 物流 | 管理端填写承运商与运单号发货，买家端查看物流 |
| 资讯 | 助农文章列表与详情；管理端发布、编辑、删除 |
| 后台管理 | 数据统计、用户管理（建号/启停）、商品总览与下架、订单发货、资讯管理 |

### V2.1 调整（按评审反馈）

| 位置 | 变更 |
|---|---|
| 商品详情 | 实物图改为等比完整显示（`aspectFit`，420rpx 高），不再裁切 |
| 商品详情 | 「生产过程」区块换成**购买规格**（规格卡片 + 数量选择）与**商品评论**（评分/平均分/列表） |
| 购物车 | 加入购物车后**自动进入购物车页**；每件商品有「去付款」「取消商品」 |
| 购物车 | 底部固定栏常驻**合计件数 / 总价 / 全部购买**（页面滚动时位置不变） |
| 订单流转 | 下单 → **待付款** → 点「确认支付」弹二次确认 → 支付成功 → **待发货** |
| 订单流转 | 待发货同步到**农户端「订单发货」页**，农户填写物流并发货 → 买家**待收货** |
| 订单流转 | 买家「确认收货」后才进入**已完成**，完成后可评价商品 |
| 发货主体 | 由管理员改为**该商品的农户**（管理员保留代发能力） |

---

## 二、技术栈

| 层 | 选型 |
|---|---|
| 前端 | uni-app（Vue 3 + Vite），一套代码出 H5 与 APP |
| 后端 | Node.js 24 + Express 5 |
| 数据库 | MySQL 8.0（InnoDB / utf8mb4），9 张表 |
| 数据访问 | mysql2 + 参数化 SQL（无 ORM，装依赖快、无引擎下载） |
| 鉴权 | JWT + 角色中间件（farmer / auditor / buyer / admin） |
| 二维码 | qrcode（服务端生成，内容 = 固定 ID） |
| 图片 | 本地磁盘 `server/uploads/`（节点照片、商品实物图、资讯封面共用） |

---

## 三、数据库结构（10 张表）

| 表 | 作用 |
|---|---|
| users | 用户，角色 farmer / auditor / buyer / admin |
| products | 商品主表，含 trace_code、cover、stock、状态机 |
| trace_nodes | 溯源节点（阶段/时间/地点/操作人/备注/照片） |
| audit_records | 审验记录（结论、驳回原因、审验人） |
| messages | 站内消息（驳回通知、审核结果） |
| cart | 购物车 |
| orders | 订单（含商品快照、收货信息、状态） |
| logistics | 物流（承运商、运单号、状态） |
| articles | 资讯文章 |
| comments | 商品评论（评分、内容、关联订单，一单一评） |

> 已有 V1 数据库时执行 `npm run migrate:v2` 增量升级，不会丢数据。

---

## 四、启动步骤

### 1. 数据库
phpstudy 启动 **MySQL 8.0**（服务名 MySQL80，端口 3306）。
`server/.env` 默认 `root / root`，如不一致请修改。

### 2. 后端
```powershell
cd /d E:\Qshuju\trace-system\server
npm install
npm run init-db      # 全新安装：建库建表（V1 升级用 npm run migrate:v2）
npm run seed         # 演示账号 + 商品 + 资讯（可重复执行）
npm run dev
```

### 3. 前端
```powershell
cd /d E:\Qshuju\trace-system\web
npm install
npm run dev:h5
```
打开 <http://localhost:5173>

### 4. 演示账号

| 账号 | 密码 | 角色 | 说明 |
|---|---|---|---|
| buyer1 | 123456 | 普通用户 | 商城、购物车、订单 |
| farmer1 | 123456 | 农户 | 建档、节点、申请上架 |
| auditor1 | 123456 | 质检 | 审核、发码、下架 |
| admin | 123456 | 管理员 | 后台全部功能、创建质检账号 |

> 质检账号不开放注册，用 admin 登录 → 用户管理 → 创建账号。

---

## 五、演示流程

### A. 农户上架（含实物图）
1. `farmer1` 登录 → 新建产品 → 填品名/品类/产地/价格/库存
2. 保存后 → **实物图**区域「选择图片上传」
3. 添加溯源节点（阶段、日期、地点、备注、拍照）
4. 提交审验

### B. 质检审核发码
1. `auditor1` 登录 → 待审核 → 进入详情
2. 查看节点与照片 → **审核通过**
3. 弹出**二维码 + 固定溯源 ID**；驳回则必须填原因

### C. 买家下单与支付
1. `buyer1` 登录 → 商城（卡片显示实物图）→ 详情（规格 + 评论）
2. 加入购物车 → **自动跳到购物车页**
3. 购物车里「去付款」单件，或点底部「全部购买」→ 填收货信息 → 提交
4. 自动进入「待付款」，点**确认支付** → 弹窗二次确认 → 购买成功 → 进入**待发货**

### D. 农户发货（本版发货主体是农户）
1. `farmer1` 登录 → 我的产品 → 右上角「订单发货」
2. 「待发货」列表里填承运商 + 运单号 → 发货
3. 买家端订单同步为**待收货**，显示物流信息
4. 买家点「确认收货」→ 订单**已完成** → 可点「评价」打分写评论

### E. 扫码 / 搜索溯源
- 手机 APP：扫码查询 → 自动跳转档案
- 任意端：溯源查询页输入 ID

---

## 六、关键设计

### 1. 二维码内容是纯 ID
`SC2026122000016`，不含网址，因此不需要域名/HTTPS/备案。
代价：系统相机扫出来是文本，必须用 APP 内扫码。

### 2. 固定 ID 在审核通过时生成
`SC + 日期8位 + 流水4位 + 校验位1位`，校验位用 ISO 7064 MOD 11-2，输错一位即报错。
数据库 `UNIQUE KEY uk_trace_code` 兜底，冲突自动重试。

### 3. 状态机
```
draft → pending → on_sale → off_shelf → pending
                ↘ rejected → pending
```
越序操作由服务端拒绝。

### 4. 权限边界
- 农户：只能管自己的产品与节点；送审后不可再改
- 质检：不能改农户节点，只能通过/驳回/下架
- 买家：只能看已上架商品；公开溯源只返回 on_sale
- 管理员：可建号、管商品与订单，但同样不改农户节点

### 5. 库存与订单一致性
下单时 `SELECT ... FOR UPDATE` 锁行、校验库存、扣减；取消订单退回库存，全部在事务内完成。

### 6. 图片统一走本地磁盘
multer 存 `server/uploads/`，数据库只存 `/uploads/xxx.jpg`，
前端拼 `BASE_URL`。换 OSS 时只改上传工具，业务代码不动。

---

## 七、接口一览

| 方法 | 路径 | 角色 | 说明 |
|---|---|---|---|
| POST | /api/auth/login | 公开 | 登录 |
| POST | /api/auth/register | 公开 | 注册（farmer / buyer） |
| GET | /api/auth/me | 登录 | 当前用户 |
| GET | /api/products/public | 公开 | 商城商品（仅 on_sale） |
| GET | /api/products | 登录 | 农户我的产品 / 质检列表 |
| POST | /api/products | 农户 | 建档 |
| GET | /api/products/:id | 登录 | 详情 + 节点 + 审验 |
| PUT | /api/products/:id | 农户 | 修改（草稿/驳回） |
| POST | /api/products/:id/cover | 农户 | 上传实物图 |
| POST | /api/products/:id/submit | 农户 | 送审 |
| POST | /api/products/:id/approve | 质检 | 通过并发码 |
| POST | /api/products/:id/reject | 质检 | 驳回 |
| POST | /api/products/:id/off-shelf | 质检/管理员 | 下架 |
| GET | /api/products/:id/qrcode | 登录 | 二维码 PNG |
| POST | /api/nodes | 农户 | 新增节点（含照片） |
| GET | /api/nodes?productId= | 登录 | 节点列表 |
| DELETE | /api/nodes/:id | 农户 | 删除节点 |
| GET | /api/trace/:code | 公开 | 按 ID 溯源 |
| GET | /api/cart | 买家 | 购物车 |
| POST | /api/cart | 买家 | 加购 |
| PUT | /api/cart/:id | 买家 | 改数量 |
| DELETE | /api/cart/:id | 买家 | 删除 |
| POST | /api/orders | 买家 | 下单 |
| GET | /api/orders | 买家 | 我的订单 |
| GET | /api/orders/:id | 买家 | 订单详情 |
| POST | /api/orders/:id/pay | 买家 | 模拟支付 |
| POST | /api/orders/:id/cancel | 买家 | 取消（退库存） |
| POST | /api/orders/:id/confirm | 买家 | 确认收货 |
| GET | /api/orders/admin/all | 管理员/质检 | 全部订单 |
| POST | /api/orders/:id/ship | 管理员 | 发货 + 写物流 |
| GET | /api/articles | 公开 | 资讯列表 |
| GET | /api/articles/:id | 公开 | 资讯详情 |
| POST/PUT/DELETE | /api/articles(/:id) | 管理员 | 资讯增改删 |
| GET | /api/admin/stats | 管理员 | 统计 |
| GET | /api/admin/users | 管理员 | 用户列表 |
| POST | /api/admin/users | 管理员 | 创建账号（含质检） |
| PUT | /api/admin/users/:id/status | 管理员 | 启停账号 |
| GET | /api/admin/products | 管理员 | 商品总览 |
| GET | /api/orders/farmer/mine | 农户 | 自家商品订单（发货用） |
| POST | /api/orders/:id/ship | 农户/管理员 | 发货并写物流+通知买家 |
| GET | /api/comments?productId= | 公开 | 商品评论 + 平均分 |
| POST | /api/comments | 买家 | 提交评价（需已完成订单） |
| GET | /api/messages | 登录 | 消息列表 |

---

## 八、打包 Android APP（APP 内扫码）

1. 改 `web/src/api/config.js`：
   ```js
   export const BASE_URL = 'http://192.168.15.153:3000';
   ```
   （换成你电脑当前局域网 IP，`ipconfig` 查看）
2. 用 `E:\HBuilderX\HBuilderX.exe` 打开 `E:\Qshuju\trace-system\web`
3. `manifest.json` → 基础配置 → 重新获取 DCloud AppID（需登录 DCloud 账号）
4. 确认已开「允许 http 明文传输」（manifest 中已写 `usesCleartextTraffic: true`）
5. 发行 → 原生 App-云打包 → Android → 公共测试证书 → 打包
6. 手机与电脑同一 WiFi，安装 APK 后扫码

> 手机连不上：多半是 Windows 防火墙拦了 Node.js，需放行一次。

---

## 九、常见问题

| 现象 | 原因 | 处理 |
|---|---|---|
| 前端报连不上后端 | 后端未启动 | `cd server && npm run dev` |
| 登录报 1045 | .env 密码不对 | 改成 phpstudy 中 MySQL 8.0 的密码 |
| 注册提示账号已存在 | 用户名重复 | 换一个 |
| 商城没有商品 | 没有 on_sale 商品 | 走一遍农户送审 + 质检通过 |
| 实物图不显示 | 上传失败或路径问题 | 检查 `server/uploads/` 是否有文件 |
| 订单无法发货 | 订单不是「已支付」 | 先用买家账号支付 |
| 手机 APP 连不上 | BASE_URL 还是 127.0.0.1 | 改局域网 IP + 放行防火墙 |
| 中文乱码 | 库字符集不是 utf8mb4 | 重新执行 init-db |

---

## 十、版本规划

| 版本 | 状态 | 内容 |
|---|---|---|
| V1 | 已完成 | 本地运行、纯 ID 二维码、本地图片、ID 搜索、APP 扫码 |
| V2 | 已完成 | 注册体系、实物图、购物车、订单、物流、资讯、后台管理 |
| **V2.1** | **已完成** | 购物车交互重做、订单状态闭环（农户发货）、规格与评论、实物图不裁切 |
| V3 | 待做 | 云端部署（域名 + OSS + HTTPS），二维码改 URL 可直接用相机扫 |