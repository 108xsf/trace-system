# 农产品溯源系统 · 本地版（V1）

基于 uni-app + Node.js + MySQL 的农产品溯源系统第一版。
**本版不依赖域名、不依赖云服务、不依赖小程序**，全部在本地运行。

---

## 一、这一版做了什么

完全按 V1 需求实现的最小闭环：

```
农户建档 → 添加溯源节点（可传照片）→ 提交审验
        → 质检审核：通过 / 驳回（必填原因）
        → 通过后：弹出二维码 + 固定溯源 ID
        → 手机 APP 扫码 / 任意端输入 ID → 查看溯源档案
```

具体功能：

| 模块 | 内容 |
|---|---|
| 登录 | 账号密码登录，JWT 鉴权，按角色进入不同首页 |
| 农户端 | 我的产品列表、新建/编辑产品、添加节点（含照片）、删除节点、提交审验、查看二维码 |
| 质检端 | 待审列表、查看节点与照片、通过（自动生成固定 ID 并弹码）、驳回（必填原因）、下架 |
| 溯源查询 | 溯源 ID 搜索栏、扫码入口（APP）、时间线展示、最近查询记录 |
| 消息 | 审核结果与驳回原因推送到农户端 |

**没有做的（留到第二版）**：购物车、订单、物流、资讯文章、微信小程序、云端部署。

---

## 二、技术栈

| 层 | 选型 |
|---|---|
| 前端 | uni-app（Vue 3 + Vite），一套代码出 H5 与 APP |
| 后端 | Node.js 24 + Express 5 |
| 数据库 | MySQL 8.0（InnoDB / utf8mb4） |
| 数据访问 | mysql2 + 参数化 SQL（无 ORM，安装快、无引擎下载） |
| 鉴权 | JWT + 角色中间件 |
| 二维码 | qrcode（服务端生成，内容 = 固定 ID） |
| 图片 | 本地磁盘 `server/uploads/`，Express 静态托管 |

> 说明：文档里的 Prisma 是可选升级方案；本版用 mysql2 直连，装依赖只要 8 秒，避免 Prisma 引擎从境外下载卡住。

---

## 三、目录结构

```
E:\Qshuju\trace-system\
├── server\                    后端
│   ├── src\
│   │   ├── app.js             入口（监听 0.0.0.0:3000）
│   │   ├── db.js              MySQL 连接池
│   │   ├── auth.js            JWT 与角色中间件
│   │   ├── utils\tracecode.js 溯源编码 + 校验位
│   │   └── routes\
│   │       ├── auth.js        登录
│   │       ├── products.js    建档/送审/通过/驳回/下架/二维码
│   │       ├── nodes.js       节点增删查 + 照片上传
│   │       ├── trace.js       公开溯源查询
│   │       └── messages.js    站内消息
│   ├── sql\
│   │   ├── schema.sql         建库建表
│   │   ├── init.js            一键初始化
│   │   └── seed.js            演示数据（3 账号 + 3 产品 + 9 节点）
│   ├── uploads\               节点照片（本地磁盘）
│   └── .env                   数据库与 JWT 配置
└── web\                       前端（uni-app）
    └── src\
        ├── pages\
        │   ├── login\         登录
        │   ├── farmer\        农户：list / edit / qrcode
        │   ├── auditor\       质检：list / detail
        │   └── trace\         溯源：index（搜索）/ result（档案）
        ├── api\               config / request / index
        ├── pages.json
        ├── manifest.json      APP 打包配置（已开 http 明文）
        └── App.vue
```

---

## 四、启动步骤

### 1. 确认 MySQL 已启动

phpstudy 里启动 **MySQL 8.0**（服务名 MySQL80），端口 3306。
`server/.env` 中默认账号密码为 `root / root`，如不同请修改。

### 2. 启动后端

```powershell
cd E:\Qshuju\trace-system\server
npm install              # 首次
npm run init-db          # 建库建表（只跑一次）
npm run seed             # 演示数据（可重复跑）
npm run dev              # 启动，看到 "后端已启动" 即成功
```

访问 <http://127.0.0.1:3000/api/health> 应返回 `{"code":0,...}`。

### 3. 启动前端

```powershell
cd E:\Qshuju\trace-system\web
npm install              # 首次，约 3 分钟
npm run dev:h5           # 启动
```

浏览器打开 <http://localhost:5173>。

### 4. 演示账号

| 账号 | 密码 | 角色 |
|---|---|---|
| farmer1 | 123456 | 农户 |
| auditor1 | 123456 | 质检 |
| admin | 123456 | 管理员 |

---

## 五、完整演示流程（答辩可直接照做）

1. **农户**：`farmer1` 登录 → 点某个草稿产品 → 添加节点（选阶段/日期/地点，可拍照）→ **提交审验**
2. **质检**：换 `auditor1` 登录 → 待审核列表 → 进入 → 查看节点和照片 → **审核通过**
3. **弹码**：通过后自动弹出 **二维码 + 固定溯源 ID**，可复制
4. **查询**：点「不登录」→ 溯源查询页 → 粘贴 ID → 查看时间线
5. **扫码**：打包 APP 后，在 APP 内点「扫码查询」直接扫第 3 步的二维码

已验证的输出示例：

```
溯源码：SC2026122000016
审验状态：已通过（李质检 · 2026-12-20 15:51:31）
节点：种植 2026-09-10 / 施肥 2026-10-05 / 采摘 2026-11-20
```

---

## 六、关键设计说明（答辩会用）

### 1. 二维码内容是纯 ID，不是网址

```
二维码内容 = SC2026122000016
```

因此**不需要域名、不需要 HTTPS、不需要备案**。代价是：手机系统相机扫码只会显示一串文字，必须用 APP 内的扫码功能识别。

### 2. 固定 ID 在「审核通过」时才生成

- 编码规则：`SC` + 日期 8 位 + 流水 4 位 + 校验位 1 位，例如 `SC 2026 1220 0001 6`
- 校验位用 ISO 7064 MOD 11-2，输错一位即校验失败
- 生成时机：质检点「通过」→ 事务内写状态、写审验记录、发消息、生成编码
- 唯一性：数据库 `UNIQUE KEY uk_trace_code` 兜底，冲突自动重试

### 3. 状态机

```
draft（草稿）→ pending（待审）→ on_sale（已上架）
                    ↘ rejected（驳回）→ pending
on_sale → off_shelf（下架）→ pending
```

越序操作在服务端直接拒绝，不依赖前端按钮隐藏。

### 4. 权限边界

- 农户只能看/改自己的产品，只能给草稿或驳回状态加节点
- 质检不能改农户节点，只能决定通过/驳回/下架
- 公开溯源接口只返回 `on_sale` 的产品，未上架返回 403

### 5. 图片走本地磁盘

`multer` 存到 `server/uploads/`，数据库只存相对路径 `/uploads/xxx.jpg`，
前端拼 `BASE_URL` 访问。第二版换成 OSS 时，只改上传函数，业务代码不变。

---

## 七、打包 Android APP（实现「APP 内扫码」）

前端代码已兼容 APP 端，只有扫码按钮在 APP 下才显示。

1. **改后端地址**（手机要能访问电脑）：
   打开 `web/src/api/config.js`，把 `127.0.0.1` 改成电脑局域网 IP：

   ```js
   export const BASE_URL = 'http://192.168.15.153:3000';
   ```

   （本机 IP 实测为 192.168.15.153；换网络后在 PowerShell 执行 `ipconfig` 查看）

2. **用 HBuilderX 打开项目**：`E:\HBuilderX\HBuilderX.exe` → 文件 → 打开目录 → 选 `E:\Qshuju\trace-system\web`

3. **填 AppID**：双击 `manifest.json` → 基础配置 → 点「重新获取」生成 DCloud AppID（需登录 DCloud 账号）

4. **确认已开 http 明文**：manifest → App 常用其他设置 → 已勾选「允许 http 明文传输」
   （`manifest.json` 中已写入 `usesCleartextTraffic: true`）

5. **云打包**：发行 → 原生 App-云打包 → 选 Android → 使用公共测试证书 → 打包
   产出 APK 后传到手机安装

6. **手机与电脑连同一 WiFi**，打开 APP 扫码即可

> 注意：手机访问 `http://192.168.x.x:3000`，Windows 防火墙可能拦截。
> 若扫码后提示连不上，请在「Windows 防火墙 → 允许应用」中放行 Node.js，或临时关闭防火墙测试。

---

## 八、接口清单

| 方法 | 路径 | 角色 | 说明 |
|---|---|---|---|
| POST | /api/auth/login | 公开 | 登录 |
| GET | /api/auth/me | 登录 | 当前用户 |
| GET | /api/products | 登录 | 产品列表（农户看自己） |
| POST | /api/products | 农户 | 建档 |
| GET | /api/products/:id | 登录 | 详情 + 节点 + 审验记录 |
| PUT | /api/products/:id | 农户 | 修改（仅草稿/驳回） |
| POST | /api/products/:id/submit | 农户 | 送审 |
| POST | /api/products/:id/approve | 质检 | 通过并生成固定 ID |
| POST | /api/products/:id/reject | 质检 | 驳回（必填原因） |
| POST | /api/products/:id/off-shelf | 质检 | 下架 |
| GET | /api/products/:id/qrcode | 登录 | 二维码 PNG |
| POST | /api/nodes | 农户 | 新增节点（可带照片） |
| GET | /api/nodes?productId= | 登录 | 节点列表 |
| DELETE | /api/nodes/:id | 农户 | 删除节点 |
| GET | /api/trace/:code | 公开 | 按 ID 查溯源 |
| GET | /api/messages | 登录 | 消息列表 |
| PUT | /api/messages/:id/read | 登录 | 标记已读 |

---

## 九、常见问题

| 现象 | 原因 | 处理 |
|---|---|---|
| 前端报「连接不上后端」 | 后端未启动 / 端口被占 | `cd server && npm run dev`；检查 3000 端口 |
| 登录报 1045 | .env 数据库密码不对 | 改成 phpstudy 里 MySQL 8.0 的实际密码 |
| 二维码打不开 | 产品还没审核通过 | 先走质检通过流程 |
| 手机 APP 连不上 | BASE_URL 还是 127.0.0.1 / 防火墙 | 改成局域网 IP，放行 Node.js |
| 中文乱码 | 库字符集不是 utf8mb4 | 重新执行 `npm run init-db` |
| 端口 5173 被占 | 之前的前端没关 | 结束 node 进程或改 `vite.config.js` 端口 |

---

## 十、版本规划

| 版本 | 内容 |
|---|---|
| **V1（本版）** | 本地运行、纯 ID 二维码、本地图片、ID 搜索、APP 扫码 |
| V2 | 换云端数据库 + 对象存储，二维码改带域名的 URL，可直接用相机扫 |
| V3 | 购物车、订单、物流、资讯、后台管理补齐 |

> V2 只需改两处：`config.js` 的 `BASE_URL`、后端二维码内容由「纯 ID」改为「URL」。
> 业务代码和数据库结构不用动。