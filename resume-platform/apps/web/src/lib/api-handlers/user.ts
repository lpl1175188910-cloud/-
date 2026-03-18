import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/jwt'

export async function handleUser(method: string, path: string[], request: NextRequest) {
  // GET /profile - 获取用户资料
  if (method === 'GET' && path[0] === 'profile') {
    return getProfile(request)
  }

  // PUT /profile - 更新用户资料
  if (method === 'PUT' && path[0] === 'profile') {
    return updateProfile(request)
  }

  // GET /applications - 获取求职申请记录
  if (method === 'GET' && path[0] === 'applications') {
    return getApplications(request)
  }

  // POST /applications - 添加求职申请
  if (method === 'POST' && path[0] === 'applications') {
    return addApplication(request)
  }

  // PUT /applications/:id - 更新求职申请状态
  if (method === 'PUT' && path[0] === 'applications' && path.length === 2) {
    return updateApplication(request, path[1])
  }

  // DELETE /applications/:id - 删除求职申请
  if (method === 'DELETE' && path[0] === 'applications' && path.length === 2) {
    return deleteApplication(request, path[1])
  }

  return NextResponse.json({ code: 404, message: '路由不存在' }, { status: 404 })
}

// 获取用户资料
async function getProfile(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { userId } = userPayload as { userId: string }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true, name: true, email: true, phone: true,
      avatar: true, plan: true, planExpiredAt: true,
      aiQuotaUsed: true, aiQuotaLimit: true, createdAt: true,
      _count: { select: { resumes: true, interviews: true } }
    }
  })

  return NextResponse.json({ code: 200, data: user })
}

// 更新用户资料
async function updateProfile(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const body = await request.json()
  const { name, avatar, email } = body
  const { userId } = userPayload as { userId: string }

  const user = await prisma.user.update({
    where: { id: userId },
    data: { name, avatar, email }
  })

  return NextResponse.json({ code: 200, data: { id: user.id, name: user.name, avatar: user.avatar } })
}

// 获取求职申请记录
async function getApplications(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { userId } = userPayload as { userId: string }
  const applications = await prisma.jobApplication.findMany({
    where: { userId },
    orderBy: { appliedAt: 'desc' }
  })

  return NextResponse.json({ code: 200, data: applications })
}

// 添加求职申请
async function addApplication(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const body = await request.json()
  const { company, jobTitle, jobUrl, salary } = body
  const { userId } = userPayload as { userId: string }

  const app = await prisma.jobApplication.create({
    data: { userId, company, jobTitle, jobUrl, salary }
  })

  return NextResponse.json({ code: 200, data: app })
}

// 更新求职申请状态
async function updateApplication(request: NextRequest, id: string) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const body = await request.json()
  const { status, notes } = body
  const { userId } = userPayload as { userId: string }

  const result = await prisma.jobApplication.updateMany({
    where: { id, userId },
    data: { status, notes }
  })

  if (!result.count) {
    return NextResponse.json({ code: 404, message: '记录不存在' }, { status: 404 })
  }

  return NextResponse.json({ code: 200, message: '更新成功' })
}

// 删除求职申请
async function deleteApplication(request: NextRequest, id: string) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { userId } = userPayload as { userId: string }
  await prisma.jobApplication.deleteMany({ where: { id, userId } })

  return NextResponse.json({ code: 200, message: '删除成功' })
}
