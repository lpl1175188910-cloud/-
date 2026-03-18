import { FastifyInstance } from 'fastify'
import { multipart } from '@fastify/multipart'
import OSS from 'ali-oss'
import { nanoid } from 'nanoid'

export default async function uploadRoutes(app: FastifyInstance) {
  // 文件上传（阿里云OSS）
  app.post('/', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const data = await request.file()
    if (!data) return reply.code(400).send({ code: 400, message: '没有上传文件' })

    // 限制文件大小 10MB
    if (data.file.bytesRead > 10 * 1024 * 1024) {
      return reply.code(400).send({ code: 400, message: '文件大小不能超过10MB' })
    }

    // 允许的文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
    if (!allowedTypes.includes(data.mimetype || '')) {
      return reply.code(400).send({ code: 400, message: '不支持的文件类型' })
    }

    try {
      const client = new OSS({
        region: process.env.OSS_REGION || 'oss-cn-hangzhou',
        bucket: process.env.OSS_BUCKET || 'resume-files',
        accessKeyId: process.env.OSS_ACCESS_KEY_ID || '',
        accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET || '',
      })

      const ext = data.filename?.split('.').pop() || 'jpg'
      const key = `uploads/${new Date().toISOString().slice(0, 10)}/${nanoid(16)}.${ext}`
      const buffer = await data.toBuffer()

      const result = await client.put(key, buffer)
      return reply.send({
        code: 200,
        data: { url: result.url, key }
      })
    } catch (err) {
      return reply.code(500).send({ code: 500, message: '上传失败' })
    }
  })
}
