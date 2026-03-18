import { FastifyInstance } from 'fastify'
import { PrismaClient } from '@prisma/client'
import crypto from 'crypto'
import axios from 'axios'
import { nanoid } from 'nanoid'

const prisma = new PrismaClient()

// 价格配置
const PLANS = {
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

export default async function orderRoutes(app: FastifyInstance) {
  // 创建订单（微信支付）
  app.post('/create', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { userId } = request.user as { userId: string }
    const { planKey, payMethod = 'WECHAT' } = request.body as any

    const planConfig = PLANS[planKey as keyof typeof PLANS]
    if (!planConfig) {
      return reply.code(400).send({ code: 400, message: '无效的套餐' })
    }

    const orderNo = `RP${Date.now()}${nanoid(6).toUpperCase()}`

    // 创建订单记录
    const order = await prisma.order.create({
      data: {
        userId,
        orderNo,
        amount: planConfig.amount,
        plan: planConfig.plan as any,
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
        spbill_create_ip: request.ip,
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

        return reply.send({
          code: 200,
          data: { orderId: order.id, orderNo, codeUrl, amount: planConfig.amount }
        })
      } catch (err) {
        return reply.code(500).send({ code: 500, message: '创建支付订单失败' })
      }
    }

    return reply.send({ code: 200, data: { orderId: order.id, orderNo } })
  })

  // 微信支付回调
  app.post('/wx-notify', async (request, reply) => {
    const body = request.body as string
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

    return reply.send('<xml><return_code>SUCCESS</return_code><return_msg>OK</return_msg></xml>')
  })

  // 查询订单状态
  app.get('/:orderNo/status', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { userId } = request.user as { userId: string }
    const { orderNo } = request.params as { orderNo: string }
    const order = await prisma.order.findFirst({
      where: { orderNo, userId }
    })
    if (!order) return reply.code(404).send({ code: 404, message: '订单不存在' })
    return reply.send({ code: 200, data: { status: order.status, paidAt: order.paidAt } })
  })

  // 获取订单列表
  app.get('/', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { userId } = request.user as { userId: string }
    const orders = await prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    })
    return reply.send({ code: 200, data: orders })
  })
}
