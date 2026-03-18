import { NextRequest, NextResponse } from 'next/server'
import { handleAuth } from '@/lib/api-handlers/auth'
import { handleResume } from '@/lib/api-handlers/resume'
import { handleTemplate } from '@/lib/api-handlers/template'
import { handleAI } from '@/lib/api-handlers/ai'
import { handleInterview } from '@/lib/api-handlers/interview'
import { handleOrder } from '@/lib/api-handlers/order'
import { handleUser } from '@/lib/api-handlers/user'
import { handleUpload } from '@/lib/api-handlers/upload'
import { handleWechat } from '@/lib/api-handlers/wechat'

// API 路由映射
const routeHandlers: Record<string, any> = {
  auth: handleAuth,
  resumes: handleResume,
  templates: handleTemplate,
  ai: handleAI,
  interview: handleInterview,
  orders: handleOrder,
  user: handleUser,
  upload: handleUpload,
  wechat: handleWechat,
}

export async function GET(request: NextRequest, { params }: { params: { path?: string[] } }) {
  const path = params?.path || []
  return routeRequest('GET', path, request)
}

export async function POST(request: NextRequest, { params }: { params: { path?: string[] } }) {
  const path = params?.path || []
  return routeRequest('POST', path, request)
}

export async function PUT(request: NextRequest, { params }: { params: { path?: string[] } }) {
  const path = params?.path || []
  return routeRequest('PUT', path, request)
}

export async function DELETE(request: NextRequest, { params }: { params: { path?: string[] } }) {
  const path = params?.path || []
  return routeRequest('DELETE', path, request)
}

export async function PATCH(request: NextRequest, { params }: { params: { path?: string[] } }) {
  const path = params?.path || []
  return routeRequest('PATCH', path, request)
}

async function routeRequest(method: string, path: string[], request: NextRequest) {
  try {
    // 路由格式: /api/v1/{module}/{action}
    const [module, ...rest] = path
    const handler = routeHandlers[module]

    if (!handler) {
      return NextResponse.json(
        { code: 404, message: `模块 ${module} 不存在` },
        { status: 404 }
      )
    }

    // 调用对应的处理器
    return await handler(method, rest, request)
  } catch (error: any) {
    console.error('API Error:', error)
    return NextResponse.json(
      { code: 500, message: error.message || '服务器内部错误' },
      { status: 500 }
    )
  }
}

// 禁用 Vercel 缓存，确保实时数据
export const dynamic = 'force-dynamic'
