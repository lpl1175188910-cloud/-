# Vercel 零成本部署 - 已完成配置

## ✅ 已完成改造

### 1. API Routes 迁移
- 路径：`apps/web/src/app/api/v1/[[...path]]/route.ts`
- 支持：GET / POST / PUT / DELETE / PATCH
- 自动路由到对应模块

### 2. 数据库配置
- Prisma 适配 Vercel Postgres（连接池模式）
- 自动读取 `POSTGRES_PRISMA_URL` 环境变量

### 3. Redis 配置
- 支持 Upstash Redis
- 环境变量：`REDIS_URL`

### 4. JWT 认证
- 使用 `jose` 库（Edge Runtime 兼容）
- 环境变量：`JWT_SECRET`

---

## 🚀 一键部署步骤

### 步骤 1：推送代码到 GitHub

```bash
cd /Users/lpl/.qclaw/workspace/resume-platform
git init
git add .
git commit -m "Ready for Vercel deploy"
git remote add origin https://github.com/YOUR_USERNAME/resume-platform.git
git push -u origin main
```

### 步骤 2：Vercel 创建项目

1. 访问 https://vercel.com/new
2. 导入 GitHub 仓库
3. 框架预设选择 **Next.js**
4. 根目录：`apps/web`
5. 点击 **Deploy**

### 步骤 3：创建数据库

**Vercel Postgres：**
1. Vercel Dashboard → Storage → Create Database
2. 选择 **Postgres** → **Hobby** Plan（免费）
3. 连接到项目
4. 环境变量自动注入

**Upstash Redis：**
1. 访问 https://console.upstash.com
2. Create Database → Redis → Free Tier
3. 复制 `REDIS_URL`（格式：`rediss://...`）
4. 添加到 Vercel Environment Variables

### 步骤 4：配置环境变量

在 Vercel Dashboard → Project → Settings → Environment Variables 添加：

```
# 必需
JWT_SECRET=your_random_secret_key_min_32_chars

# AI 服务（至少配置一个）
OPENAI_API_KEY=sk-xxx
DEEPSEEK_API_KEY=xxx
QWEN_API_KEY=xxx

# 可选（没有则对应功能不可用）
WX_APPID=xxx                    # 微信小程序登录
WX_SECRET=xxx
SMS_ACCESS_KEY=xxx              # 阿里云短信
SMS_SECRET=xxx
```

### 步骤 5：数据库迁移

```bash
# 本地执行（需要安装 Vercel CLI）
npm i -g vercel
vercel login
vercel link  # 选择项目
vercel env pull .env.local  # 拉取环境变量

# 执行迁移
cd apps/web
npx prisma db push
```

或在 Vercel Dashboard → Storage → Postgres → Quickstart 中点击 "Create Tables"

### 步骤 6：重新部署

```bash
vercel --prod
```

或点击 Vercel Dashboard 中的 **Redeploy**

---

## 📁 改造后的项目结构

```
resume-platform/
├── apps/
│   └── web/
│       ├── src/
│       │   ├── app/
│       │   │   ├── api/
│       │   │   │   └── v1/
│       │   │   │       └── [[...path]]/
│       │   │   │           └── route.ts    # API 入口
│       │   │   └── ...                     # 前端页面
│       │   └── lib/
│       │       ├── prisma.ts               # 数据库连接
│       │       ├── redis.ts                # Redis 连接
│       │       ├── jwt.ts                  # JWT 工具
│       │       └── api-handlers/           # API 路由实现
│       │           ├── auth.ts
│       │           ├── resume.ts
│       │           ├── template.ts
│       │           ├── ai.ts
│       │           ├── interview.ts
│       │           ├── order.ts
│       │           ├── user.ts
│       │           └── upload.ts
│       ├── prisma/
│       │   └── schema.prisma               # 数据库 Schema
│       └── package.json
└── ...
```

---

## 🔧 本地开发

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量
cp apps/web/.env.example apps/web/.env.local
# 编辑 .env.local 填入你的配置

# 3. 数据库迁移
npx prisma db push

# 4. 启动开发服务器
npm run dev
```

访问 http://localhost:3000

---

## ⚠️ 免费额度限制

| 服务 | 免费额度 | 超限后 |
|------|---------|--------|
| Vercel Hobby | 100GB 流量/月 | 需要升级 Pro |
| Vercel Postgres | 60 天有效期 | 迁移到 Supabase 或付费 |
| Upstash Redis | 10,000 请求/天 | 暂停服务 |
| Serverless Function | 10s 超时 | 不适合长任务 |

---

## 🐛 常见问题

### 1. 部署后 API 404
检查 `vercel.json` 中的 `rewrites` 配置，确保 `/api/v1/*` 路由正确。

### 2. 数据库连接失败
确认 `POSTGRES_PRISMA_URL` 环境变量已设置，且格式正确。

### 3. JWT 验证失败
确保 `JWT_SECRET` 长度 >= 32 字符，且生产环境和本地一致。

### 4. 微信支付无法使用
Vercel Hobby 不支持微信支付回调（需要备案域名），建议：
- 使用 Stripe（国际支付）
- 或后期购买域名后迁移到阿里云

---

## 📞 需要帮助？

查看详细文档：
- `VERCEL_ZERO_COST.md` - 零成本方案说明
- `VERCEL_DEPLOY.md` - 完整部署指南（含独立后端方案）
