import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import rateLimit from '@fastify/rate-limit'
import multipart from '@fastify/multipart'
import { PrismaClient } from '@prisma/client'
import dotenv from 'dotenv'

// 路由
import authRoutes from './routes/auth'
import resumeRoutes from './routes/resume'
import templateRoutes from './routes/template'
import aiRoutes from './routes/ai'
import interviewRoutes from './routes/interview'
import orderRoutes from './routes/order'
import userRoutes from './routes/user'
import uploadRoutes from './routes/upload'
import wxRoutes from './routes/wechat'

dotenv.config()

export const prisma = new PrismaClient()

const app = Fastify({
  logger: {
    level: process.env.NODE_ENV === 'production' ? 'warn' : 'info',
    transport: process.env.NODE_ENV !== 'production' ? {
      target: 'pino-pretty',
      options: { colorize: true }
    } : undefined
  }
})

async function bootstrap() {
  // 插件注册
  await app.register(cors, {
    origin: [
      'http://localhost:3000',
      'https://jianliai.com',
      'https://www.jianliai.com',
    ],
    credentials: true,
  })

  await app.register(jwt, {
    secret: process.env.JWT_SECRET || 'resume-platform-secret-2024',
    sign: { expiresIn: '7d' }
  })

  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
    errorResponseBuilder: () => ({
      code: 429,
      message: '请求过于频繁，请稍后再试'
    })
  })

  await app.register(multipart, {
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB
  })

  // 认证装饰器
  app.decorate('authenticate', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
    } catch (err) {
      reply.code(401).send({ code: 401, message: '未授权，请先登录' })
    }
  })

  // 注册路由
  await app.register(authRoutes, { prefix: '/api/v1/auth' })
  await app.register(resumeRoutes, { prefix: '/api/v1/resumes' })
  await app.register(templateRoutes, { prefix: '/api/v1/templates' })
  await app.register(aiRoutes, { prefix: '/api/v1/ai' })
  await app.register(interviewRoutes, { prefix: '/api/v1/interview' })
  await app.register(orderRoutes, { prefix: '/api/v1/orders' })
  await app.register(userRoutes, { prefix: '/api/v1/user' })
  await app.register(uploadRoutes, { prefix: '/api/v1/upload' })
  await app.register(wxRoutes, { prefix: '/api/v1/wechat' })

  // 健康检查
  app.get('/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  }))

  // 全局错误处理
  app.setErrorHandler((error, request, reply) => {
    app.log.error(error)
    if (error.validation) {
      return reply.code(400).send({
        code: 400,
        message: '参数错误',
        details: error.validation
      })
    }
    reply.code(error.statusCode || 500).send({
      code: error.statusCode || 500,
      message: error.message || '服务器内部错误'
    })
  })

  const port = parseInt(process.env.PORT || '3001')
  const host = process.env.HOST || '0.0.0.0'

  await app.listen({ port, host })
  console.log(`🚀 Server running at http://${host}:${port}`)
}

bootstrap().catch((err) => {
  console.error('启动失败:', err)
  process.exit(1)
})
