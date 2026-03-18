import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/jwt'
import { z } from 'zod'
import { nanoid } from 'nanoid'
import { Language } from '@prisma/client'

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

export async function handleResume(method: string, path: string[], request: NextRequest) {
  // GET / - 获取简历列表
  if (method === 'GET' && path.length === 0) {
    return getResumeList(request)
  }

  // POST / - 创建简历
  if (method === 'POST' && path.length === 0) {
    return createResume(request)
  }

  // GET /:id - 获取简历详情
  if (method === 'GET' && path.length === 1) {
    return getResumeDetail(request, path[0])
  }

  // PUT /:id - 更新简历
  if (method === 'PUT' && path.length === 1) {
    return updateResume(request, path[0])
  }

  // DELETE /:id - 删除简历
  if (method === 'DELETE' && path.length === 1) {
    return deleteResume(request, path[0])
  }

  // POST /:id/copy - 复制简历
  if (method === 'POST' && path.length === 2 && path[1] === 'copy') {
    return copyResume(request, path[0])
  }

  // POST /:id/share - 分享简历
  if (method === 'POST' && path.length === 2 && path[1] === 'share') {
    return shareResume(request, path[0])
  }

  // GET /public/:token - 公开简历访问
  if (method === 'GET' && path.length === 2 && path[0] === 'public') {
    return getPublicResume(path[1])
  }

  return NextResponse.json({ code: 404, message: '路由不存在' }, { status: 404 })
}

// 获取用户简历列表
async function getResumeList(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { userId } = userPayload as { userId: string }
  const resumes = await prisma.resume.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    include: { template: { select: { name: true, thumbnail: true } } }
  })

  return NextResponse.json({ code: 200, data: resumes })
}

// 创建简历
async function createResume(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const body = await request.json()
  const result = createResumeSchema.safeParse(body)

  if (!result.success) {
    return NextResponse.json(
      { code: 400, message: result.error.errors[0].message },
      { status: 400 }
    )
  }

  const { userId } = userPayload as { userId: string }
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

  return NextResponse.json({ code: 200, message: '创建成功', data: resume })
}

// 获取简历详情
async function getResumeDetail(request: NextRequest, id: string) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { userId } = userPayload as { userId: string }
  const resume = await prisma.resume.findFirst({
    where: { id, userId },
    include: { template: true }
  })

  if (!resume) {
    return NextResponse.json({ code: 404, message: '简历不存在' }, { status: 404 })
  }

  return NextResponse.json({ code: 200, data: resume })
}

// 更新简历
async function updateResume(request: NextRequest, id: string) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const body = await request.json()
  const result = updateResumeSchema.safeParse(body)

  if (!result.success) {
    return NextResponse.json(
      { code: 400, message: result.error.errors[0].message },
      { status: 400 }
    )
  }

  const { userId } = userPayload as { userId: string }
  const resume = await prisma.resume.updateMany({
    where: { id, userId },
    data: result.data
  })

  if (!resume.count) {
    return NextResponse.json({ code: 404, message: '简历不存在' }, { status: 404 })
  }

  return NextResponse.json({ code: 200, message: '保存成功' })
}

// 删除简历
async function deleteResume(request: NextRequest, id: string) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { userId } = userPayload as { userId: string }
  await prisma.resume.deleteMany({ where: { id, userId } })

  return NextResponse.json({ code: 200, message: '删除成功' })
}

// 复制简历
async function copyResume(request: NextRequest, id: string) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { userId } = userPayload as { userId: string }
  const original = await prisma.resume.findFirst({ where: { id, userId } })

  if (!original) {
    return NextResponse.json({ code: 404, message: '简历不存在' }, { status: 404 })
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

  return NextResponse.json({ code: 200, message: '复制成功', data: resume })
}

// 分享简历（生成公开链接）
async function shareResume(request: NextRequest, id: string) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { userId } = userPayload as { userId: string }
  const resume = await prisma.resume.findFirst({ where: { id, userId } })

  if (!resume) {
    return NextResponse.json({ code: 404, message: '简历不存在' }, { status: 404 })
  }

  const shareToken = nanoid(12)
  await prisma.resume.update({
    where: { id },
    data: { isPublic: true, shareToken }
  })

  return NextResponse.json({
    code: 200,
    message: '分享链接已生成',
    data: { shareUrl: `${process.env.SITE_URL}/share/${shareToken}` }
  })
}

// 公开简历访问
async function getPublicResume(token: string) {
  const resume = await prisma.resume.findFirst({
    where: { shareToken: token, isPublic: true },
    include: { template: true }
  })

  if (!resume) {
    return NextResponse.json({ code: 404, message: '简历不存在或已下架' }, { status: 404 })
  }

  return NextResponse.json({ code: 200, data: resume })
}
