import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/jwt'
import crypto from 'crypto'
import axios from 'axios'
import { nanoid } from 'nanoid'
import { Plan } from '@prisma/client'

// 价格配置
const PLANS: Record<string, { amount: number; plan: Plan; duration: number; name: string }> = {
  PRO_MONTHLY: { amount: 2900, plan: 'PRO', duration: 1, name: 'Pro月度会员' },
  PRO_YEARLY: { amount: 19900, plan: 'PRO', duration: 12, name: 'Pro年度会员' },
  ENTERPRISE: { amount: 299900, plan: 'ENTERPRISE', duration: 12, name: '企业版年度' },
}

// 微信支付签名
function wxPaySign(params: Record<string, string>, key: string): string {
  const sortedKeys = Object.keys(params).sort()
  const str = sortedKeys.map(k => `${k}=${params[k]}`).join('&') + `&key=${key}`
  return crypto.createHash('md5').update(str).digest('hex').toUpperCase()
}

export async function handleOrder(method: string, path: string[], request: NextRequest) {
  // POST /create - 创建订单
  if (method === 'POST' && path[0] === 'create') {
    return createOrder(request)
  }

  // GET / - 获取订单列表
  if (method === 'GET' && path.length === 0) {
    return getOrderList(request)
  }

  // GET /:orderNo/status - 查询订单状态
  if (method === 'GET' && path.length === 2 && path[1] === 'status') {
    return getOrderStatus(request, path[0])
  }

  // POST /wx-notify - 微信支付回调
  if (method === 'POST' && path[0] === 'wx-notify') {
    return wxNotify(request)
  }

  return NextResponse.json({ code: 404, message: '路由不存在' }, { status: 404 })
}

// 创建订单（微信支付）
async function createOrder(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const body = await request.json()
  const { planKey, payMethod = 'WECHAT' } = body
  const { userId } = userPayload as { userId: string }

  const planConfig = PLANS[planKey]
  if (!planConfig) {
    return NextResponse.json({ code: 400, message: '无效的套餐' }, { status: 400 })
  }

  const orderNo = `RP${Date.now()}${nanoid(6).toUpperCase()}`

  // 创建订单记录
  const order = await prisma.order.create({
    data: {
      userId,
      orderNo,
      amount: planConfig.amount,
      plan: planConfig.plan,
      duration: planConfig.duration,
      payMethod,
    }
  })

  if (payMethod === 'WECHAT') {
    // 调用微信统一下单API
    const params: Record<string, string> = {
      appid: process.env.WX_APPID || '',
      mch_id: process.env.WX_MCH_ID || '',
      nonce_str: nanoid(32),
      body: planConfig.name,
      out_trade_no: orderNo,
      total_fee: planConfig.amount.toString(),
      spbill_create_ip: request.headers.get('x-forwarded-for') || '127.0.0.1',
      notify_url: `${process.env.API_URL}/api/v1/orders/wx-notify`,
      trade_type: 'NATIVE', // 扫码支付，小程序用JSAPI
      time_expire: new Date(Date.now() + 30 * 60 * 1000).toISOString().replace(/[-:T]/g, '').slice(0, 14),
    }
    params.sign = wxPaySign(params, process.env.WX_PAY_KEY || '')

    // 构建XML
    const xml = `<xml>${Object.entries(params).map(([k, v]) => `<${k}>${v}</${k}>`).join('')}</xml>`

    try {
      const wxRes = await axios.post(
        'https://api.mch.weixin.qq.com/pay/unifiedorder',
        xml,
        { headers: { 'Content-Type': 'text/xml' } }
      )
      // 解析返回的code_url
      const codeUrlMatch = wxRes.data.match(/<code_url>(.*?)<\/code_url>/)
      const codeUrl = codeUrlMatch ? codeUrlMatch[1] : null

      return NextResponse.json({
        code: 200,
        data: { orderId: order.id, orderNo, codeUrl, amount: planConfig.amount }
      })
    } catch (err) {
      return NextResponse.json({ code: 500, message: '创建支付订单失败' }, { status: 500 })
    }
  }

  return NextResponse.json({ code: 200, data: { orderId: order.id, orderNo } })
}

// 微信支付回调
async function wxNotify(request: NextRequest) {
  const body = await request.text()
  const resultCodeMatch = body.match(/<result_code>(.*?)<\/result_code>/)
  const outTradeNoMatch = body.match(/<out_trade_no>(.*?)<\/out_trade_no>/)
  const transIdMatch = body.match(/<transaction_id>(.*?)<\/transaction_id>/)

  if (resultCodeMatch?.[1] === 'SUCCESS' && outTradeNoMatch?.[1]) {
    const orderNo = outTradeNoMatch[1]
    const transId = transIdMatch?.[1]

    const order = await prisma.order.findUnique({ where: { orderNo } })
    if (order && order.status === 'PENDING') {
      // 更新订单状态
      await prisma.order.update({
        where: { orderNo },
        data: { status: 'PAID', payTransId: transId, paidAt: new Date() }
      })

      // 更新用户会员
      const expiredAt = new Date()
      expiredAt.setMonth(expiredAt.getMonth() + order.duration)
      await prisma.user.update({
        where: { id: order.userId },
        data: {
          plan: order.plan,
          planExpiredAt: expiredAt,
          aiQuotaLimit: order.plan === 'PRO' ? 999999 : 3,
        }
      })
    }
  }

  return new NextResponse('<xml><return_code>SUCCESS</return_code><return_msg>OK</return_msg></xml>', {
    headers: { 'Content-Type': 'text/xml' }
  })
}

// 查询订单状态
async function getOrderStatus(request: NextRequest, orderNo: string) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { userId } = userPayload as { userId: string }
  const order = await prisma.order.findFirst({
    where: { orderNo, userId }
  })

  if (!order) {
    return NextResponse.json({ code: 404, message: '订单不存在' }, { status: 404 })
  }

  return NextResponse.json({ code: 200, data: { status: order.status, paidAt: order.paidAt } })
}

// 获取订单列表
async function getOrderList(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { userId } = userPayload as { userId: string }
  const orders = await prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' }
  })

  return NextResponse.json({ code: 200, data: orders })
}
