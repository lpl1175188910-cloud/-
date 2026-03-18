# 零成本部署方案（Vercel + Serverless）

## 架构

```
Vercel (Next.js 前端 + API Routes)
    ↓
Vercel Serverless Functions (后端 API)
    ↓
Vercel Postgres (数据库)
    ↓
Upstash Redis (缓存)
```

**费用：$0/月**（在免费额度内）

---

## 1. 创建 Vercel Postgres 数据库

```bash
# 安装 Vercel CLI
npm i -g vercel

# 登录
vercel login

# 创建数据库（在 Vercel Dashboard 中操作更简单）
# 1. 进入 https://vercel.com/dashboard
# 2. 点击 Storage → Create Database → Postgres
# 3. 选择 Hobby Plan（免费）
# 4. 连接到你的项目
```

免费额度：
- 60 天有效期
- 每月 256 MB 存储
- 每月 5000 次查询

---

## 2. 创建 Upstash Redis

```bash
# 1. 访问 https://console.upstash.com
# 2. 创建新的 Redis 数据库
# 3. 选择 Free Tier
# 4. 复制连接字符串
```

免费额度：
- 10,000 请求/天
- 256 MB 存储

---

## 3. 修改后端为 Serverless

### 3.1 创建 API 路由适配器

```typescript
// apps/web/src/app/api/[[...slug]]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createServer } from '@/lib/server'

// 初始化 Fastify 应用
const app = createServer()

// 处理所有请求
export async function GET(request: NextRequest) {
  return handleRequest(request)
}

export async function POST(request: NextRequest) {
  return handleRequest(request)
}

export async function PUT(request: NextRequest) {
  return handleRequest(request)
}

export async function DELETE(request: NextRequest) {
  return handleRequest(request)
}

async function handleRequest(request: NextRequest) {
  const url = new URL(request.url)
  const path = url.pathname.replace('/api/', '')
  
  // 转发到 Fastify 处理
  const response = await app.inject({
    method: request.method,
    url: `/api/v1${path}`,
    headers: Object.fromEntries(request.headers),
    body: request.method !== 'GET' ? await request.text() : undefined,
  })

  return new NextResponse(response.body, {
    status: response.statusCode,
    headers: response.headers,
  })
}
```

### 3.2 修改数据库连接（Prisma 适配 Serverless）

```prisma
// server/prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
  previewFeatures = ["driverAdapters"]
}

datasource db {
  provider = "postgresql"
  url = env("POSTGRES_PRISMA_URL") // uses connection pooling
  directUrl = env("POSTGRES_URL_NON_POOLING") // uses a direct connection
}
```

```typescript
// server/src/lib/prisma.ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = global as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma || new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

---

## 4. 配置环境变量

在 Vercel Dashboard → Settings → Environment Variables 中添加：

```
# 数据库（Vercel Postgres 自动生成）
POSTGRES_URL=
POSTGRES_PRISMA_URL=
POSTGRES_URL_NON_POOLING=
POSTGRES_USER=
POSTGRES_HOST=
POSTGRES_PASSWORD=
POSTGRES_DATABASE=

# Redis
REDIS_URL=rediss://default:xxx@xxx.upstash.io:6379

# JWT
JWT_SECRET=your_random_secret_key

# 微信（可选，没有的话支付功能不能用）
WX_APPID=
WX_SECRET=
WX_MCH_ID=
WX_PAY_KEY=

# AI
OPENAI_API_KEY=sk-xxx
DEEPSEEK_API_KEY=

# 其他
NEXT_PUBLIC_APP_URL=https://your-project.vercel.app
```

---

## 5. 修改项目配置

### 5.1 更新 package.json

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "prisma generate && next build",
    "start": "next start",
    "db:push": "prisma db push",
    "db:migrate": "prisma migrate dev",
    "postinstall": "prisma generate"
  }
}
```

### 5.2 更新 next.config.js

```javascript
// apps/web/next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client'],
  },
}

module.exports = nextConfig
```

### 5.3 创建 vercel.json

```json
{
  "buildCommand": "cd apps/web && npm run build",
  "outputDirectory": "apps/web/.next",
  "framework": "nextjs",
  "installCommand": "npm install",
  "rewrites": [
    {
      "source": "/api/v1/:path*",
      "destination": "/api/:path*"
    }
  ]
}
```

---

## 6. 一键部署脚本

```bash
#!/bin/bash
# deploy.sh - 一键部署到 Vercel

echo "🚀 开始零成本部署..."

# 1. 检查 vercel CLI
if ! command -v vercel &> /dev/null; then
    echo "安装 Vercel CLI..."
    npm i -g vercel
fi

# 2. 登录 Vercel
echo "请登录 Vercel..."
vercel login

# 3. 创建项目
echo "创建 Vercel 项目..."
vercel --confirm

# 4. 创建 Postgres 数据库
echo "请在浏览器中创建 Postgres 数据库："
echo "https://vercel.com/dashboard/stores"
echo "点击 'Create Database' → 'Postgres' → 'Hobby'"
read -p "创建完成后按回车继续..."

# 5. 创建 Upstash Redis
echo "请在浏览器中创建 Redis 数据库："
echo "https://console.upstash.com"
echo "点击 'Create Database' → 选择 'Free Tier'"
read -p "创建完成后按回车继续..."

# 6. 配置环境变量
echo "请在 Vercel Dashboard 中配置环境变量："
echo "https://vercel.com/dashboard"
echo "进入项目 → Settings → Environment Variables"
echo ""
echo "需要配置的变量："
echo "- JWT_SECRET (随机字符串)"
echo "- OPENAI_API_KEY"
echo "- REDIS_URL (从 Upstash 复制)"
read -p "配置完成后按回车继续..."

# 7. 数据库迁移
echo "执行数据库迁移..."
vercel env pull .env.local
npx prisma db push

# 8. 部署
echo "🚀 部署到生产环境..."
vercel --prod

echo "✅ 部署完成！"
echo "访问地址：https://$(vercel inspect --json | jq -r '.name').vercel.app"
```

---

## 7. 限制说明

| 功能 | 免费方案限制 | 解决方案 |
|------|-------------|---------|
| **微信支付回调** | Vercel 函数 10s 超时 | 用 Webhook 队列，或升级 Pro |
| **PDF 生成** | 内存限制 1024MB | 简化模板，或客户端生成 |
| **文件上传** | 无持久存储 | 用 Cloudinary 免费版 |
| **数据库** | 60 天后需续期 | 手动续期或迁移到 Supabase |
| **API 响应时间** | 冷启动 1-3s | 使用 Vercel Edge Functions |

---

## 8. 替代方案对比

| 方案 | 费用 | 复杂度 | 适合场景 |
|------|------|--------|---------|
| **Vercel + Postgres** | $0 | 低 | 原型/MVP/小用户量 |
| **Supabase** | $0 | 中 | 需要 Auth + DB + Storage |
| **Railway** | $5/月起 | 低 | 长期运行，简单部署 |
| **Render** | $0 | 低 | 免费额度更宽松 |

---

## 9. 快速开始

```bash
# 1. 复制这个脚本并运行
curl -fsSL https://raw.githubusercontent.com/yourname/resume-platform/main/deploy-zero-cost.sh | bash

# 或者手动步骤：
# 1. 推送到 GitHub
# 2. 登录 vercel.com 导入项目
# 3. 创建 Postgres 和 Redis
# 4. 配置环境变量
# 5. 点击 Deploy
```

**预计时间：15 分钟完成部署**
