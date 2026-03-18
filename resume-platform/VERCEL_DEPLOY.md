# Vercel 部署指南

## 架构说明

本项目采用 **Vercel 部署前端 + 独立后端** 的架构：

```
┌─────────────────┐      ┌──────────────────┐      ┌──────────────┐
│   Vercel        │      │   后端服务器      │      │   数据库     │
│   (Next.js)     │ ────▶│   (Fastify)      │ ────▶│  PostgreSQL  │
│   静态前端       │      │   阿里云/腾讯云   │      │   Redis      │
└─────────────────┘      └──────────────────┘      └──────────────┘
```

## 1. 部署后端服务

后端需要部署到支持 Node.js 的服务器（阿里云/腾讯云/AWS等），不能部署到 Vercel。

### 1.1 服务器准备

- 购买阿里云/腾讯云 ECS（建议 2核4G起步）
- 安装 Docker + Docker Compose
- 开放端口：3001（后端API）、5432（PostgreSQL，仅内网）

### 1.2 服务器部署脚本

```bash
# 在服务器上执行
mkdir -p /opt/resume-platform
cd /opt/resume-platform

# 创建 docker-compose.yml
cat > docker-compose.yml << 'EOF'
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: resume-db
    environment:
      POSTGRES_USER: resume
      POSTGRES_PASSWORD: your_strong_password
      POSTGRES_DB: resume_platform
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - resume-network
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    container_name: resume-redis
    volumes:
      - redis_data:/data
    networks:
      - resume-network
    restart: unless-stopped

  backend:
    image: node:20-alpine
    container_name: resume-backend
    working_dir: /app
    environment:
      DATABASE_URL: postgresql://resume:your_strong_password@postgres:5432/resume_platform
      REDIS_URL: redis://redis:6379
      JWT_SECRET: your_jwt_secret_key
      WX_APPID: your_wechat_appid
      WX_SECRET: your_wechat_secret
      WX_MCH_ID: your_wechat_mch_id
      WX_PAY_KEY: your_wechat_pay_key
      OPENAI_API_KEY: your_openai_key
      API_URL: https://your-backend-domain.com
    ports:
      - "3001:3001"
    networks:
      - resume-network
    restart: unless-stopped
    command: sh -c "npm install && npm run db:migrate && npm start"

volumes:
  postgres_data:
  redis_data:

networks:
  resume-network:
    driver: bridge
EOF

# 启动服务
docker-compose up -d
```

### 1.3 配置域名和 HTTPS

```bash
# 安装 Nginx
sudo apt update && sudo apt install nginx certbot python3-certbot-nginx

# 配置 Nginx
cat > /etc/nginx/sites-available/resume-api << 'EOF'
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

sudo ln -s /etc/nginx/sites-available/resume-api /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# 配置 HTTPS
sudo certbot --nginx -d api.yourdomain.com
```

## 2. 部署前端到 Vercel

### 2.1 准备代码

```bash
# 在项目根目录创建 vercel.json
cat > vercel.json << 'EOF'
{
  "buildCommand": "cd apps/web && npm run build",
  "outputDirectory": "apps/web/.next",
  "framework": "nextjs",
  "rewrites": [
    {
      "source": "/api/v1/:path*",
      "destination": "https://your-backend-domain.com/api/v1/:path*"
    }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "X-XSS-Protection",
          "value": "1; mode=block"
        }
      ]
    }
  ]
}
EOF
```

### 2.2 Vercel 部署步骤

1. **推送代码到 GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/yourusername/resume-platform.git
   git push -u origin main
   ```

2. **在 Vercel 导入项目**
   - 登录 https://vercel.com
   - 点击 "Add New Project"
   - 导入 GitHub 仓库
   - 选择框架预设为 "Next.js"
   - 根目录保持默认（`./`）

3. **配置环境变量**
   在 Vercel Dashboard → Project Settings → Environment Variables 中添加：

   | 变量名 | 值 | 环境 |
   |--------|-----|------|
   | `NEXT_PUBLIC_API_URL` | `https://api.yourdomain.com` | Production |
   | `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | Development |

4. **部署**
   - 点击 "Deploy"
   - 等待构建完成（约 2-3 分钟）

## 3. 配置更新

### 3.1 修改 API 代理配置

当前前端使用 `/api/[...path]/route.ts` 代理后端请求，在 Vercel 部署时需要修改：

```typescript
// apps/web/src/lib/api.ts
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})
```

### 3.2 更新前端 API 调用

所有 API 调用改为直接使用环境变量配置的地址，不再走 Next.js API Route：

```typescript
// 修改前
await axios.get('/api/v1/resumes')

// 修改后（Vercel部署时）
await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/resumes`)
```

## 4. 自动部署配置

### 4.1 GitHub Actions（可选）

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Deploy to server
        uses: appleboy/ssh-action@master
        with:
          host: ${{ secrets.SERVER_HOST }}
          username: ${{ secrets.SERVER_USER }}
          key: ${{ secrets.SSH_KEY }}
          script: |
            cd /opt/resume-platform
            docker-compose pull
            docker-compose up -d
            docker system prune -f
```

## 5. 成本估算

| 服务 | 配置 | 月费用 |
|------|------|--------|
| Vercel Pro | 前端托管 | $20/月 |
| 阿里云 ECS | 2核4G | ~¥100/月 |
| 阿里云 RDS | PostgreSQL | ~¥50/月 |
| 域名 | .com | ~¥60/年 |
| **总计** | | ~¥250/月 |

## 6. 检查清单

- [ ] 后端服务器已购买并配置 Docker
- [ ] 数据库已创建并运行
- [ ] 后端 API 可通过域名访问
- [ ] 微信支付回调域名已配置
- [ ] 短信服务已开通
- [ ] AI API Key 已配置
- [ ] GitHub 仓库已创建
- [ ] Vercel 项目已导入
- [ ] 环境变量已配置
- [ ] 前端部署成功
- [ ] 端到端测试通过

## 7. 常见问题

### Q: 微信支付回调怎么配置？
A: 在微信支付商户后台设置回调 URL：`https://api.yourdomain.com/api/v1/orders/wx-notify`

### Q: 文件上传怎么处理？
A: 需要配置阿里云 OSS 或腾讯云 COS，在 `server/src/routes/upload.ts` 中修改配置。

### Q: 如何更新部署？
A: 前端：推送到 GitHub 自动部署；后端：SSH 到服务器执行 `docker-compose up -d`
