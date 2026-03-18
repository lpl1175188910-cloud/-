import { FastifyInstance } from 'fastify'
import { PrismaClient, Language, ResumeStatus } from '@prisma/client'
import { z } from 'zod'
import { nanoid } from 'nanoid'

const prisma = new PrismaClient()

const createResumeSchema = z.object({
  title: z.string().min(1).max(100),
  templateId: z.string().optional(),
  language: z.enum(['ZH', 'EN']).default('ZH'),
})

const updateResumeSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  content: z.any().optional(),
  templateId: z.string().optional(),
})

export default async function resumeRoutes(app: FastifyInstance) {
  // 获取用户简历列表
  app.get('/', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { userId } = request.user as { userId: string }
    const resumes = await prisma.resume.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: { template: { select: { name: true, thumbnail: true } } }
    })
    return reply.send({ code: 200, data: resumes })
  })

  // 创建简历
  app.post('/', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const result = createResumeSchema.safeParse(request.body)
    if (!result.success) {
      return reply.code(400).send({ code: 400, message: result.error.errors[0].message })
    }
    const { userId } = request.user as { userId: string }
    const { title, templateId, language } = result.data
    const resume = await prisma.resume.create({
      data: {
        userId,
        title,
        templateId,
        language: language as Language,
        content: { sections: [] }
      }
    })
    return reply.send({ code: 200, message: '创建成功', data: resume })
  })

  // 获取简历详情
  app.get('/:id', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const { userId } = request.user as { userId: string }
    const resume = await prisma.resume.findFirst({
      where: { id, userId },
      include: { template: true }
    })
    if (!resume) {
      return reply.code(404).send({ code: 404, message: '简历不存在' })
    }
    return reply.send({ code: 200, data: resume })
  })

  // 更新简历
  app.put('/:id', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const { userId } = request.user as { userId: string }
    const result = updateResumeSchema.safeParse(request.body)
    if (!result.success) {
      return reply.code(400).send({ code: 400, message: result.error.errors[0].message })
    }
    const resume = await prisma.resume.updateMany({
      where: { id, userId },
      data: result.data
    })
    if (!resume.count) {
      return reply.code(404).send({ code: 404, message: '简历不存在' })
    }
    return reply.send({ code: 200, message: '保存成功' })
  })

  // 删除简历
  app.delete('/:id', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const { userId } = request.user as { userId: string }
    await prisma.resume.deleteMany({ where: { id, userId } })
    return reply.send({ code: 200, message: '删除成功' })
  })

  // 复制简历
  app.post('/:id/duplicate', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const { userId } = request.user as { userId: string }
    const original = await prisma.resume.findFirst({ where: { id, userId } })
    if (!original) {
      return reply.code(404).send({ code: 404, message: '简历不存在' })
    }
    const resume = await prisma.resume.create({
      data: {
        userId,
        title: original.title + ' (副本)',
        templateId: original.templateId,
        language: original.language,
        content: original.content,
      }
    })
    return reply.send({ code: 200, message: '复制成功', data: resume })
  })

  // 分享简历（生成公开链接）
  app.post('/:id/share', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const { userId } = request.user as { userId: string }
    const resume = await prisma.resume.findFirst({ where: { id, userId } })
    if (!resume) {
      return reply.code(404).send({ code: 404, message: '简历不存在' })
    }
    const shareToken = nanoid(12)
    await prisma.resume.update({
      where: { id },
      data: { isPublic: true, shareToken }
    })
    return reply.send({
      code: 200,
      message: '分享链接已生成',
      data: { shareUrl: `${process.env.SITE_URL}/share/${shareToken}` }
    })
  })

  // 公开简历访问
  app.get('/public/:token', async (request, reply) => {
    const { token } = request.params as { token: string }
    const resume = await prisma.resume.findFirst({
      where: { shareToken: token, isPublic: true },
      include: { template: true }
    })
    if (!resume) {
      return reply.code(404).send({ code: 404, message: '简历不存在或已下架' })
    }
    return reply.send({ code: 200, data: resume })
  })
}
