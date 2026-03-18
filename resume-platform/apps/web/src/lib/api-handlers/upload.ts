import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/jwt'
import { nanoid } from 'nanoid'

export async function handleUpload(method: string, path: string[], request: NextRequest) {
  // POST / - 上传文件
  if (method === 'POST' && path.length === 0) {
    return uploadFile(request)
  }

  return NextResponse.json({ code: 404, message: '路由不存在' }, { status: 404 })
}

// 文件上传（Vercel 推荐使用 Vercel Blob 或外部存储服务）
async function uploadFile(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ code: 400, message: '没有上传文件' }, { status: 400 })
    }

    // 限制文件大小 10MB
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ code: 400, message: '文件大小不能超过10MB' }, { status: 400 })
    }

    // 允许的文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ code: 400, message: '不支持的文件类型' }, { status: 400 })
    }

    // 在 Vercel 环境中，推荐使用以下方式之一：
    // 1. Vercel Blob (需要安装 @vercel/blob)
    // 2. Cloudflare R2
    // 3. AWS S3
    // 4. 阿里云 OSS

    // 示例：使用 Vercel Blob（需要配置 BLOB_READ_WRITE_TOKEN）
    // import { put } from '@vercel/blob'
    // const blob = await put(`uploads/${nanoid()}-${file.name}`, file, {
    //   access: 'public',
    // })
    // return NextResponse.json({ code: 200, data: { url: blob.url, key: blob.pathname } })

    // 示例：使用阿里云 OSS（需要安装 ali-oss）
    // import OSS from 'ali-oss'
    // const client = new OSS({
    //   region: process.env.OSS_REGION || 'oss-cn-hangzhou',
    //   bucket: process.env.OSS_BUCKET || 'resume-files',
    //   accessKeyId: process.env.OSS_ACCESS_KEY_ID || '',
    //   accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET || '',
    // })
    // const ext = file.name.split('.').pop() || 'jpg'
    // const key = `uploads/${new Date().toISOString().slice(0, 10)}/${nanoid(16)}.${ext}`
    // const buffer = Buffer.from(await file.arrayBuffer())
    // const result = await client.put(key, buffer)
    // return NextResponse.json({ code: 200, data: { url: result.url, key } })

    // 临时方案：返回 base64（仅用于开发测试，不适合生产环境）
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const base64 = buffer.toString('base64')
    const dataUrl = `data:${file.type};base64,${base64}`

    // 注意：这种方式不适用于大文件，仅作演示
    // 生产环境请使用对象存储服务

    return NextResponse.json({
      code: 200,
      data: {
        url: dataUrl,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
        message: '文件已转换为 base64，生产环境请配置对象存储服务'
      }
    })
  } catch (error: any) {
    console.error('Upload error:', error)
    return NextResponse.json({ code: 500, message: '上传失败' }, { status: 500 })
  }
}
