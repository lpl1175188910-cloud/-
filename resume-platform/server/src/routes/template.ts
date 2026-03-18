import { FastifyInstance } from 'fastify'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export default async function templateRoutes(app: FastifyInstance) {
  // 获取模板列表
  app.get('/', async (request, reply) => {
    const { category, isPremium } = request.query as any
    const where: any = { isActive: true }
    if (category) where.category = category
    if (isPremium !== undefined) where.isPremium = isPremium === 'true'

    const templates = await prisma.template.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { usageCount: 'desc' }],
      select: {
        id: true, name: true, description: true, thumbnail: true,
        category: true, industry: true, isPremium: true, usageCount: true, config: true
      }
    })
    return reply.send({ code: 200, data: templates })
  })

  // 获取模板详情
  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const template = await prisma.template.findUnique({ where: { id } })
    if (!template) return reply.code(404).send({ code: 404, message: '模板不存在' })
    await prisma.template.update({ where: { id }, data: { usageCount: { increment: 1 } } })
    return reply.send({ code: 200, data: template })
  })

  // 获取模板分类
  app.get('/categories/list', async (request, reply) => {
    const categories = [
      { key: 'IT', name: '互联网/技术', icon: '💻' },
      { key: 'FINANCE', name: '金融/银行', icon: '💰' },
      { key: 'MARKETING', name: '市场/运营', icon: '📈' },
      { key: 'DESIGN', name: '设计/创意', icon: '🎨' },
      { key: 'EDUCATION', name: '教育/培训', icon: '📚' },
      { key: 'MEDICAL', name: '医疗/健康', icon: '🏥' },
      { key: 'GENERAL', name: '通用模板', icon: '📄' },
    ]
    return reply.send({ code: 200, data: categories })
  })
}
