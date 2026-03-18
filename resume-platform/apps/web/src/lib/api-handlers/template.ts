import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function handleTemplate(method: string, path: string[], request: NextRequest) {
  // GET / - 获取模板列表
  if (method === 'GET' && path.length === 0) {
    return getTemplateList(request)
  }

  // GET /:id - 获取模板详情
  if (method === 'GET' && path.length === 1) {
    return getTemplateDetail(path[0])
  }

  // GET /categories/list - 获取模板分类
  if (method === 'GET' && path.length === 2 && path[0] === 'categories' && path[1] === 'list') {
    return getCategories()
  }

  return NextResponse.json({ code: 404, message: '路由不存在' }, { status: 404 })
}

// 获取模板列表
async function getTemplateList(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')
  const isPremium = searchParams.get('isPremium')

  const where: any = { isActive: true }
  if (category) where.category = category
  if (isPremium !== null) where.isPremium = isPremium === 'true'

  const templates = await prisma.template.findMany({
    where,
    orderBy: [{ sortOrder: 'asc' }, { usageCount: 'desc' }],
    select: {
      id: true, name: true, description: true, thumbnail: true,
      category: true, industry: true, isPremium: true, usageCount: true, config: true
    }
  })

  return NextResponse.json({ code: 200, data: templates })
}

// 获取模板详情
async function getTemplateDetail(id: string) {
  const template = await prisma.template.findUnique({ where: { id } })

  if (!template) {
    return NextResponse.json({ code: 404, message: '模板不存在' }, { status: 404 })
  }

  // 增加使用次数
  await prisma.template.update({
    where: { id },
    data: { usageCount: { increment: 1 } }
  })

  return NextResponse.json({ code: 200, data: template })
}

// 获取模板分类
function getCategories() {
  const categories = [
    { key: 'IT', name: '互联网/技术', icon: '💻' },
    { key: 'FINANCE', name: '金融/银行', icon: '💰' },
    { key: 'MARKETING', name: '市场/运营', icon: '📈' },
    { key: 'DESIGN', name: '设计/创意', icon: '🎨' },
    { key: 'EDUCATION', name: '教育/培训', icon: '📚' },
    { key: 'MEDICAL', name: '医疗/健康', icon: '🏥' },
    { key: 'GENERAL', name: '通用模板', icon: '📄' },
  ]

  return NextResponse.json({ code: 200, data: categories })
}
