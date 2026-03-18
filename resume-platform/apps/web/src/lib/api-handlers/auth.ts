import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sign, getCurrentUser } from '@/lib/jwt'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import axios from 'axios'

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

export async function handleAuth(method: string, path: string[], request: NextRequest) {
  const [action] = path

  // POST /register - 注册
  if (method === 'POST' && action === 'register') {
    return register(request)
  }

  // POST /login - 登录
  if (method === 'POST' && action === 'login') {
    return login(request)
  }

  // POST /send-code - 发送验证码
  if (method === 'POST' && action === 'send-code') {
    return sendCode(request)
  }

  // POST /wechat-login - 微信登录
  if (method === 'POST' && action === 'wechat-login') {
    return wechatLogin(request)
  }

  // GET /me - 获取当前用户
  if (method === 'GET' && action === 'me') {
    return getCurrentUserHandler(request)
  }

  return NextResponse.json({ code: 404, message: '路由不存在' }, { status: 404 })
}

// 发送短信验证码
async function sendCode(request: NextRequest) {
  const body = await request.json()
  const { phone } = body

  if (!/^1[3-9]\d{9}$/.test(phone)) {
    return NextResponse.json({ code: 400, message: '手机号格式不正确' }, { status: 400 })
  }

  // 生成6位验证码
  const smsCode = Math.floor(100000 + Math.random() * 900000).toString()

  // TODO: 接入阿里云短信服务
  // 开发环境直接返回验证码
  if (process.env.NODE_ENV === 'development') {
    return NextResponse.json({ code: 200, message: '验证码已发送', debug_code: smsCode })
  }

  return NextResponse.json({ code: 200, message: '验证码已发送' })
}

// 手机号注册
async function register(request: NextRequest) {
  const body = await request.json()
  const result = registerSchema.safeParse(body)

  if (!result.success) {
    return NextResponse.json(
      { code: 400, message: result.error.errors[0].message },
      { status: 400 }
    )
  }

  const { phone, password, name } = result.data

  const exists = await prisma.user.findUnique({ where: { phone } })
  if (exists) {
    return NextResponse.json({ code: 409, message: '该手机号已注册' }, { status: 409 })
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({
    data: { phone, passwordHash, name: name || `用户${phone.slice(-4)}` }
  })

  const token = await sign({ userId: user.id, phone: user.phone })

  return NextResponse.json({
    code: 200,
    message: '注册成功',
    data: {
      token,
      user: { id: user.id, name: user.name, phone: user.phone, plan: user.plan }
    }
  })
}

// 手机号登录
async function login(request: NextRequest) {
  const body = await request.json()
  const result = loginSchema.safeParse(body)

  if (!result.success) {
    return NextResponse.json({ code: 400, message: '参数错误' }, { status: 400 })
  }

  const { phone, password } = result.data
  const user = await prisma.user.findUnique({ where: { phone } })

  if (!user || !user.passwordHash) {
    return NextResponse.json({ code: 401, message: '手机号或密码错误' }, { status: 401 })
  }

  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) {
    return NextResponse.json({ code: 401, message: '手机号或密码错误' }, { status: 401 })
  }

  const token = await sign({ userId: user.id, phone: user.phone })

  return NextResponse.json({
    code: 200,
    message: '登录成功',
    data: {
      token,
      user: { id: user.id, name: user.name, phone: user.phone, plan: user.plan, avatar: user.avatar }
    }
  })
}

// 微信小程序登录
async function wechatLogin(request: NextRequest) {
  const body = await request.json()
  const result = wxLoginSchema.safeParse(body)

  if (!result.success) {
    return NextResponse.json({ code: 400, message: '参数错误' }, { status: 400 })
  }

  const { code } = result.data

  try {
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
      return NextResponse.json({ code: 400, message: '微信登录失败' }, { status: 400 })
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

    const token = await sign({ userId: user.id })

    return NextResponse.json({
      code: 200,
      message: '登录成功',
      data: {
        token,
        user: { id: user.id, name: user.name, plan: user.plan, avatar: user.avatar }
      }
    })
  } catch (error) {
    return NextResponse.json({ code: 500, message: '微信登录失败' }, { status: 500 })
  }
}

// 获取当前用户信息
async function getCurrentUserHandler(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { userId } = userPayload as { userId: string }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true, name: true, email: true, phone: true,
      avatar: true, plan: true, planExpiredAt: true,
      aiQuotaUsed: true, aiQuotaLimit: true, createdAt: true,
      _count: { select: { resumes: true } }
    }
  })

  if (!user) {
    return NextResponse.json({ code: 404, message: '用户不存在' }, { status: 404 })
  }

  return NextResponse.json({ code: 200, data: user })
}
