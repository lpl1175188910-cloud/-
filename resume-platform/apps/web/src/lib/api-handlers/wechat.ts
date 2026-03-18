import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'
import crypto from 'crypto'

export async function handleWechat(method: string, path: string[], request: NextRequest) {
  // GET /qrcode - 获取小程序二维码
  if (method === 'GET' && path[0] === 'qrcode') {
    return getQrcode(request)
  }

  // GET /callback - 微信服务号消息验证
  if (method === 'GET' && path[0] === 'callback') {
    return wechatCallback(request)
  }

  // GET /jssdk-config - 获取微信JS-SDK配置
  if (method === 'GET' && path[0] === 'jssdk-config') {
    return getJssdkConfig(request)
  }

  return NextResponse.json({ code: 404, message: '路由不存在' }, { status: 404 })
}

// 获取小程序二维码
async function getQrcode(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const scene = searchParams.get('scene') || ''
  const page = searchParams.get('page') || 'pages/index/index'

  try {
    // 获取 access_token
    const tokenRes = await axios.get('https://api.weixin.qq.com/cgi-bin/token', {
      params: {
        grant_type: 'client_credential',
        appid: process.env.WX_APPID,
        secret: process.env.WX_SECRET,
      }
    })

    const accessToken = tokenRes.data.access_token
    if (!accessToken) {
      return NextResponse.json({ code: 500, message: '获取 access_token 失败' }, { status: 500 })
    }

    // 生成小程序码（Unlimited QR Code）
    const qrcodeRes = await axios.post(
      `https://api.weixin.qq.com/wxa/getwxacodeunlimit?access_token=${accessToken}`,
      {
        scene,
        page,
        width: 430,
      },
      { responseType: 'arraybuffer' }
    )

    // 返回图片
    return new NextResponse(qrcodeRes.data, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=86400'
      }
    })
  } catch (error) {
    console.error('Get qrcode error:', error)
    return NextResponse.json({ code: 500, message: '生成二维码失败' }, { status: 500 })
  }
}

// 微信服务号消息验证
async function wechatCallback(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const signature = searchParams.get('signature') || ''
  const timestamp = searchParams.get('timestamp') || ''
  const nonce = searchParams.get('nonce') || ''
  const echostr = searchParams.get('echostr') || ''

  const token = process.env.WX_TOKEN || 'resume_platform_token'
  const str = [token, timestamp, nonce].sort().join('')
  const hash = crypto.createHash('sha1').update(str).digest('hex')

  if (hash === signature) {
    return new NextResponse(echostr)
  }

  return new NextResponse('Forbidden', { status: 403 })
}

// 获取微信JS-SDK配置
async function getJssdkConfig(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const url = searchParams.get('url')

  if (!url) {
    return NextResponse.json({ code: 400, message: '缺少 url 参数' }, { status: 400 })
  }

  try {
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

    return NextResponse.json({
      code: 200,
      data: {
        appId: process.env.WX_APPID,
        timestamp,
        nonceStr,
        signature,
      }
    })
  } catch (error) {
    console.error('Get jssdk config error:', error)
    return NextResponse.json({ code: 500, message: '获取配置失败' }, { status: 500 })
  }
}
