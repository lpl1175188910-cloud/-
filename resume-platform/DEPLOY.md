# 🚀 Vercel 零成本部署指南

## ✅ 改造完成

项目已完全改造为 Vercel Serverless 架构，可以零成本部署。

### 已完成的工作

| 项目 | 状态 | 文件 |
|------|------|------|
| API 入口路由 | ✅ | `apps/web/src/app/api/v1/[[...path]]/route.ts` |
| 认证模块 | ✅ | `apps/web/src/lib/api-handlers/auth.ts` |
| 简历模块 | ✅ | `apps/web/src/lib/api-handlers/resume.ts` |
| 模板模块 | ✅ | `apps/web/src/lib/api-handlers/template.ts` |
| AI 模块 | ✅ | `apps/web/src/lib/api-handlers/ai.ts` |
| 面试模块 | ✅ | `apps/web/src/lib/api-handlers/interview.ts` |
| 订单模块 | ✅ | `apps/web/src/lib/api-handlers/order.ts` |
| 用户模块 | ✅ | `apps/web/src/lib/api-handlers/user.ts` |
| 上传模块 | ✅ | `apps/web/src/lib/api-handlers/upload.ts` |
| 微信模块 | ✅ | `apps/web/src/lib/api-handlers/wechat.ts` |
| Prisma 配置 | ✅ | `apps/web/prisma/schema.prisma` |
| 数据库连接 | ✅ | `apps/web/src/lib/prisma.ts` |
| Redis 连接 | ✅ | `apps/web/src/lib/redis.ts` |
| JWT 工具 | ✅ | `apps/web/src/lib/jwt.ts` |
| package.json | ✅ | 已添加所有依赖和脚本 |
| vercel.json | ✅ | 部署配置 |
| .env.example | ✅ | 环境变量模板 |

---

## 📋 部署步骤（15 分钟）

### 第 1 步：推送到 GitHub

```bash
cd /Users/lpl/.qclaw/workspace/resume-platform

# 初始化 git（如果还没有）
git init
git add .
git commit -m "Ready for Vercel deploy"

# 创建 GitHub 仓库后推送
git remote add origin https://github.com/YOUR_USERNAME/resume-platform.git
git branch -M main
git push -u origin main
```

### 第 2 步：Vercel 导入项目

1. 访问 **https://vercel.com/new**
2. 点击 **Import Git Repository**
3. 选择你的 GitHub 仓库
4. 配置：
   - **Framework Preset**: Next.js
   - **Root Directory**: `apps/web`
   - **Build Command**: `prisma generate && next build`
   - **Output Directory**: `.next`
5. 点击 **Deploy**（先不要配置环境变量，部署会失败，正常）

### 第 3 步：创建数据库

**Vercel Postgres（免费）：**

1. 进入 Vercel Dashboard → **Storage**
2. 点击 **Create Database** → **Postgres**
3. 选择 **Hobby** Plan（免费）
4. 区域选择 **Hong Kong (hkg1)**
5. 点击 **Create**
6. 创建后，点击 **Connect to Project**，选择你的项目

环境变量会自动注入，包括：
- `POSTGRES_URL`
- `POSTGRES_PRISMA_URL`
- `POSTGRES_URL_NON_POOLING`

### 第 4 步：创建 Redis

**Upstash Redis（免费）：**

1. 访问 **https://console.upstash.com**
2. 点击 **Create Database**
3. 选择 **Free Tier**
4. 名称：`resume-redis`
5. 区域：**APAC (Hong Kong)**
6. 创建后复制 `REDIS_URL`（格式：`rediss://default:xxx@xxx.upstash.io:6379`）

### 第 5 步：配置环境变量

在 Vercel Dashboard → 你的项目 → **Settings** → **Environment Variables** 中添加：

```bash
# Redis（必填）
REDIS_URL=rediss://default:xxx@xxx.upstash.io:6379

# JWT 密钥（必填，随机32位字符串）
JWT_SECRET=your_random_secret_key_min_32_characters

# AI 服务（至少配置一个）
OPENAI_API_KEY=sk-xxx
# 或
DEEPSEEK_API_KEY=sk-xxx
```

**可选变量：**
```bash
# 微信小程序
WX_APPID=xxx
WX_SECRET=xxx

# 微信支付（需要备案域名，免费方案不支持）
WX_MCH_ID=
WX_PAY_KEY=
```

### 第 6 步：执行数据库迁移

```bash
# 安装 Vercel CLI
npm i -g vercel

# 登录
vercel login

# 关联项目
cd /Users/lpl/.qclaw/workspace/resume-platform/apps/web
vercel link

# 拉取环境变量
vercel env pull .env.local

# 执行迁移
npx prisma db push
```

### 第 7 步：重新部署

```bash
vercel --prod
```

或在 Vercel Dashboard 中点击 **Redeploy**

---

## ✅ 验证部署

部署成功后访问：

| 页面 | URL | 功能 |
|------|-----|------|
| 首页 | `https://your-app.vercel.app` | Landing Page |
| 登录 | `/auth` | 用户认证 |
| 控制台 | `/dashboard` | 简历管理 |
| 编辑器 | `/editor/[id]` | 简历编辑 |
| 模板 | `/templates` | 模板选择 |

---

## ⚠️ 免费额度限制

| 服务 | 免费额度 | 超限处理 |
|------|---------|---------|
| Vercel | 100GB 流量/月 | 升级 Pro ($20/月) |
| Vercel Postgres | 60 天有效期 | 迁移到 Supabase |
| Upstash Redis | 10,000 请求/天 | 暂停服务 |
| Serverless Function | 10s 超时 | 不适合长任务 |

---

## 🔧 本地开发

```bash
cd /Users/lpl/.qclaw/workspace/resume-platform/apps/web

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env.local
# 编辑 .env.local

# 数据库迁移
npx prisma db push

# 启动开发服务器
npm run dev
```

---

## 🐛 常见问题

### 部署失败：Prisma Client 未生成
确保 `vercel.json` 中的 `buildCommand` 包含 `prisma generate`

### API 500 错误
检查环境变量是否正确配置，特别是 `POSTGRES_PRISMA_URL`

### JWT 验证失败
确保 `JWT_SECRET` 长度 >= 32 字符

### 微信支付不可用
免费方案不支持微信支付回调，建议使用 Stripe 或购买域名后迁移

---

## 📞 下一步

1. **配置域名**：购买域名 → Vercel 添加域名 → 备案 → 开通微信支付
2. **监控告警**：Vercel Analytics + Upstash 监控
3. **扩展功能**：小程序开发、更多 AI 能力

---

**部署完成后告诉我，我帮你测试验证！**
