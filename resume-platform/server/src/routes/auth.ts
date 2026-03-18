import { FastifyInstance } from 'fastify'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import axios from 'axios'

const prisma = new PrismaClient()

const registerSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
  password: z.string().min(6, '密码至少6位'),
  name: z.string().optional(),
  code: z.string().length(6, '验证码为6位'),
})

const loginSchema = z.object({
  phone: z.string(),
  password: z.string(),
})

const wxLoginSchema = z.object({
  code: z.string(),
})

export default async function authRoutes(app: FastifyInstance) {
  // 发送短信验证码
  app.post('/send-code', {
    config: { rateLimit: { max: 5, timeWindow: '1 minute' } }
  }, async (request, reply) => {
    const { phone } = request.body as { phone: string }
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      return reply.code(400).send({ code: 400, message: '手机号格式不正确' })
    }
    // 生成6位验证码
    const smsCode = Math.floor(100000 + Math.random() * 900000).toString()
    // TODO: 接入阿里云短信服务
    // 开发环境直接返回验证码
    if (process.env.NODE_ENV === 'development') {
      return reply.send({ code: 200, message: '验证码已发送', debug_code: smsCode })
    }
    return reply.send({ code: 200, message: '验证码已发送' })
  })

  // 手机号注册
  app.post('/register', async (request, reply) => {
    const result = registerSchema.safeParse(request.body)
    if (!result.success) {
      return reply.code(400).send({ code: 400, message: result.error.errors[0].message })
    }
    const { phone, password, name } = result.data
    const exists = await prisma.user.findUnique({ where: { phone } })
    if (exists) {
      return reply.code(409).send({ code: 409, message: '该手机号已注册' })
    }
    const passwordHash = await bcrypt.hash(password, 10)
    const user = await prisma.user.create({
      data: { phone, passwordHash, name: name || `用户${phone.slice(-4)}` }
    })
    const token = app.jwt.sign({ userId: user.id, phone: user.phone })
    return reply.send({
      code: 200,
      message: '注册成功',
      data: {
        token,
        user: { id: user.id, name: user.name, phone: user.phone, plan: user.plan }
      }
    })
  })

  // 手机号登录
  app.post('/login', async (request, reply) => {
    const result = loginSchema.safeParse(request.body)
    if (!result.success) {
      return reply.code(400).send({ code: 400, message: '参数错误' })
    }
    const { phone, password } = result.data
    const user = await prisma.user.findUnique({ where: { phone } })
    if (!user || !user.passwordHash) {
      return reply.code(401).send({ code: 401, message: '手机号或密码错误' })
    }
    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) {
      return reply.code(401).send({ code: 401, message: '手机号或密码错误' })
    }
    const token = app.jwt.sign({ userId: user.id, phone: user.phone })
    return reply.send({
      code: 200,
      message: '登录成功',
      data: {
        token,
        user: { id: user.id, name: user.name, phone: user.phone, plan: user.plan, avatar: user.avatar }
      }
    })
  })

  // 微信小程序登录
  app.post('/wx-login', async (request, reply) => {
    const result = wxLoginSchema.safeParse(request.body)
    if (!result.success) {
      return reply.code(400).send({ code: 400, message: '参数错误' })
    }
    const { code } = result.data
    // 换取 openid
    const wxRes = await axios.get('https://api.weixin.qq.com/sns/jscode2session', {
      params: {
        appid: process.env.WX_APPID,
        secret: process.env.WX_SECRET,
        js_code: code,
        grant_type: 'authorization_code',
      }
    })
    const { openid, unionid, errcode } = wxRes.data
    if (errcode) {
      return reply.code(400).send({ code: 400, message: '微信登录失败' })
    }
    // 查找或创建用户
    let user = await prisma.user.findUnique({ where: { wxOpenId: openid } })
    if (!user) {
      user = await prisma.user.create({
        data: {
          wxOpenId: openid,
          wxUnionId: unionid,
          name: '微信用户',
        }
      })
    }
    const token = app.jwt.sign({ userId: user.id })
    return reply.send({
      code: 200,
      message: '登录成功',
      data: {
        token,
        user: { id: user.id, name: user.name, plan: user.plan, avatar: user.avatar }
      }
    })
  })

  // 获取当前用户信息
  app.get('/me', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { userId } = request.user as { userId: string }
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, name: true, email: true, phone: true,
        avatar: true, plan: true, planExpiredAt: true,
        aiQuotaUsed: true, aiQuotaLimit: true, createdAt: true,
        _count: { select: { resumes: true } }
      }
    })
    if (!user) return reply.code(404).send({ code: 404, message: '用户不存在' })
    return reply.send({ code: 200, data: user })
  })
}
