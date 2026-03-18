import { FastifyInstance } from 'fastify'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export default async function userRoutes(app: FastifyInstance) {
  // 获取用户资料
  app.get('/profile', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { userId } = request.user as { userId: string }
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, name: true, email: true, phone: true,
        avatar: true, plan: true, planExpiredAt: true,
        aiQuotaUsed: true, aiQuotaLimit: true, createdAt: true,
        _count: { select: { resumes: true, interviews: true } }
      }
    })
    return reply.send({ code: 200, data: user })
  })

  // 更新用户资料
  app.put('/profile', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { userId } = request.user as { userId: string }
    const { name, avatar, email } = request.body as any

    const user = await prisma.user.update({
      where: { id: userId },
      data: { name, avatar, email }
    })
    return reply.send({ code: 200, data: { id: user.id, name: user.name, avatar: user.avatar } })
  })

  // 求职申请记录
  app.get('/applications', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { userId } = request.user as { userId: string }
    const applications = await prisma.jobApplication.findMany({
      where: { userId },
      orderBy: { appliedAt: 'desc' }
    })
    return reply.send({ code: 200, data: applications })
  })

  // 添加求职申请
  app.post('/applications', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { userId } = request.user as { userId: string }
    const { company, jobTitle, jobUrl, salary } = request.body as any

    const app = await prisma.jobApplication.create({
      data: { userId, company, jobTitle, jobUrl, salary }
    })
    return reply.send({ code: 200, data: app })
  })

  // 更新求职申请状态
  app.put('/applications/:id', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { userId } = request.user as { userId: string }
    const { id } = request.params as { id: string }
    const { status, notes } = request.body as any

    const result = await prisma.jobApplication.updateMany({
      where: { id, userId },
      data: { status, notes }
    })
    if (!result.count) return reply.code(404).send({ code: 404, message: '记录不存在' })
    return reply.send({ code: 200, message: '更新成功' })
  })

  // 删除求职申请
  app.delete('/applications/:id', {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    const { userId } = request.user as { userId: string }
    const { id } = request.params as { id: string }

    await prisma.jobApplication.deleteMany({ where: { id, userId } })
    return reply.send({ code: 200, message: '删除成功' })
  })
}
