import { FastifyInstance } from 'fastify'
import { PrismaClient } from '@prisma/client'
import axios from 'axios'
import crypto from 'crypto'

const prisma = new PrismaClient()

export default async function wechatRoutes(app: FastifyInstance) {
  // 微信服务号消息验证
  app.get('/callback', async (request, reply) => {
    const { signature, timestamp, nonce, echostr } = request.query as any
    const token = process.env.WX_TOKEN || 'resume_platform_token'
    const str = [token, timestamp, nonce].sort().join('')
    const hash = crypto.createHash('sha1').update(str).digest('hex')
    if (hash === signature) {
      return reply.send(echostr)
    }
    return reply.code(403).send('Forbidden')
  })

  // 获取微信JS-SDK配置
  app.get('/jssdk-config', async (request, reply) => {
    const { url } = request.query as { url: string }
    // 获取access_token
    const tokenRes = await axios.get('https://api.weixin.qq.com/cgi-bin/token', {
      params: {
        grant_type: 'client_credential',
        appid: process.env.WX_APPID,
        secret: process.env.WX_SECRET,
      }
    })
    const accessToken = tokenRes.data.access_token

    // 获取jsapi_ticket
    const ticketRes = await axios.get('https://api.weixin.qq.com/cgi-bin/ticket/getticket', {
      params: { access_token: accessToken, type: 'jsapi' }
    })
    const ticket = ticketRes.data.ticket

    // 生成签名
    const nonceStr = crypto.randomBytes(16).toString('hex')
    const timestamp = Math.floor(Date.now() / 1000).toString()
    const str = `jsapi_ticket=${ticket}&noncestr=${nonceStr}&timestamp=${timestamp}&url=${url}`
    const signature = crypto.createHash('sha1').update(str).digest('hex')

    return reply.send({
      code: 200,
      data: {
        appId: process.env.WX_APPID,
        timestamp,
        nonceStr,
        signature,
      }
    })
  })
}
