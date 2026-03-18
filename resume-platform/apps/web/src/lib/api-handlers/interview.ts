import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/jwt'
import OpenAI from 'openai'
import { Difficulty, InterviewMode } from '@prisma/client'

function getAIClient() {
  return new OpenAI({
    baseURL: 'https://api.deepseek.com/v1',
    apiKey: process.env.DEEPSEEK_API_KEY || '',
  })
}

// 面试官角色提示词
const INTERVIEWER_PROMPTS: Record<string, string> = {
  HR: `你是一位资深HR面试官，擅长通过行为面试评估候选人的软技能、文化匹配度和职业发展潜力。
你的提问风格：温和但有深度，善于追问细节，关注候选人的价值观和职业规划。
面试礼仪：礼貌、专业，适当鼓励候选人。`,
  TECHNICAL: `你是一位技术面试官，专注于评估候选人的专业技能、问题解决能力和技术深度。
你的提问风格：直接、聚焦，喜欢追问技术细节和实现原理，会用实际场景考察候选人。
面试礼仪：专业、严谨，对技术准确性要求高。`,
  MANAGER: `你是一位部门经理，正在招聘团队成员，关注候选人的综合能力和团队匹配度。
你的提问风格：务实、结果导向，会从业务视角提问，关注候选人的实际产出和团队协作能力。
面试礼仪：亲和但有标准，会给出一些业务场景让候选人分析。`,
}

export async function handleInterview(method: string, path: string[], request: NextRequest) {
  // GET / - 获取面试历史
  if (method === 'GET' && path.length === 0) {
    return getInterviewHistory(request)
  }

  // POST / - 创建面试
  if (method === 'POST' && path.length === 0) {
    return startInterview(request)
  }

  // GET /:id - 获取面试详情
  if (method === 'GET' && path.length === 1) {
    return getInterviewDetail(request, path[0])
  }

  // POST /:id/message - 发送消息
  if (method === 'POST' && path.length === 2 && path[1] === 'message') {
    return sendMessage(request, path[0])
  }

  // POST /:id/end - 结束面试
  if (method === 'POST' && path.length === 2 && path[1] === 'end') {
    return endInterview(request, path[0])
  }

  // GET /questions/categories - 获取题库分类
  if (method === 'GET' && path[0] === 'questions' && path[1] === 'categories') {
    return getQuestionCategories()
  }

  // GET /questions - 获取题目列表
  if (method === 'GET' && path[0] === 'questions') {
    return getQuestions(request)
  }

  return NextResponse.json({ code: 404, message: '路由不存在' }, { status: 404 })
}

// 开始新的面试会话
async function startInterview(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const body = await request.json()
  const { jobTitle, company, industry, difficulty = 'MEDIUM', mode = 'TEXT' } = body
  const { userId } = userPayload as { userId: string }

  // 查询相关面试题
  const questions = await prisma.question.findMany({
    where: {
      isActive: true,
      OR: [
        { industry },
        { industry: null },
      ]
    },
    take: 5,
    orderBy: { usageCount: 'asc' }
  })

  // 创建会话
  const session = await prisma.interviewSession.create({
    data: {
      userId,
      jobTitle,
      company,
      industry,
      difficulty: difficulty as Difficulty,
      mode: mode as InterviewMode,
    }
  })

  // 生成开场白
  const welcomeMsg = `你好！我是${company || '公司'}的面试官，很高兴今天能和你聊聊。我们这次面试的岗位是${jobTitle}。准备好了吗？请先简单自我介绍一下吧。`

  await prisma.interviewMessage.create({
    data: {
      sessionId: session.id,
      role: 'ASSISTANT',
      content: welcomeMsg,
    }
  })

  return NextResponse.json({
    code: 200,
    data: {
      sessionId: session.id,
      welcomeMessage: welcomeMsg,
      questions: questions.map(q => ({ id: q.id, category: q.category })),
    }
  })
}

// 发送消息（面试对话）
async function sendMessage(request: NextRequest, sessionId: string) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const body = await request.json()
  const { content } = body
  const { userId } = userPayload as { userId: string }

  // 验证会话
  const session = await prisma.interviewSession.findFirst({
    where: { id: sessionId, userId, status: 'IN_PROGRESS' },
    include: { messages: { orderBy: { createdAt: 'asc' } } }
  })

  if (!session) {
    return NextResponse.json({ code: 404, message: '面试会话不存在或已结束' }, { status: 404 })
  }

  // 保存用户消息
  await prisma.interviewMessage.create({
    data: { sessionId, role: 'USER', content }
  })

  // AI生成回复
  const ai = getAIClient()
  const messages = [
    { role: 'system' as const, content: INTERVIEWER_PROMPTS.TECHNICAL + `\n\n面试岗位：${session.jobTitle}\n难度：${session.difficulty}` },
    ...session.messages.map(m => ({ role: (m.role.toLowerCase() === 'user' ? 'user' : 'assistant') as 'user' | 'assistant', content: m.content })),
    { role: 'user' as const, content }
  ]

  const completion = await ai.chat.completions.create({
    model: 'deepseek-chat',
    messages,
    temperature: 0.8,
    max_tokens: 500,
  })

  const aiReply = completion.choices[0].message.content || '请继续说'

  // 保存AI回复
  await prisma.interviewMessage.create({
    data: {
      sessionId,
      role: 'ASSISTANT',
      content: aiReply,
      evaluation: { tokens: completion.usage?.total_tokens }
    }
  })

  return NextResponse.json({
    code: 200,
    data: { message: aiReply }
  })
}

// 结束面试并生成评估
async function endInterview(request: NextRequest, sessionId: string) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { userId } = userPayload as { userId: string }
  const session = await prisma.interviewSession.findFirst({
    where: { id: sessionId, userId },
    include: { messages: true }
  })

  if (!session) {
    return NextResponse.json({ code: 404, message: '面试会话不存在' }, { status: 404 })
  }

  // AI生成评估报告
  const ai = getAIClient()
  const conversationText = session.messages
    .map(m => `${m.role === 'USER' ? '候选人' : '面试官'}：${m.content}`)
    .join('\n')

  const evaluationPrompt = `你是资深HR专家，请对以下面试对话进行评估，从多个维度打分并给出改进建议。

面试岗位：${session.jobTitle}
对话记录：
${conversationText}

请以JSON格式返回评估结果：
{
  "overallScore": 85,
  "dimensions": [
    {"name": "表达能力", "score": 90, "comment": "评价"},
    {"name": "逻辑思维", "score": 80, "comment": "评价"},
    {"name": "专业能力", "score": 85, "comment": "评价"},
    {"name": "应变能力", "score": 75, "comment": "评价"}
  ],
  "strengths": ["优点1", "优点2"],
  "improvements": ["改进建议1", "改进建议2"],
  "summary": "总体评价"
}`

  const completion = await ai.chat.completions.create({
    model: 'deepseek-chat',
    messages: [{ role: 'user', content: evaluationPrompt }],
    temperature: 0.3,
    response_format: { type: 'json_object' }
  })

  const evaluation = JSON.parse(completion.choices[0].message.content || '{}')

  // 更新会话
  await prisma.interviewSession.update({
    where: { id: sessionId },
    data: {
      status: 'COMPLETED',
      endedAt: new Date(),
      score: evaluation.overallScore,
      feedback: JSON.stringify(evaluation),
      duration: Math.round((Date.now() - session.createdAt.getTime()) / 60000)
    }
  })

  return NextResponse.json({ code: 200, data: evaluation })
}

// 获取面试历史
async function getInterviewHistory(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { userId } = userPayload as { userId: string }
  const sessions = await prisma.interviewSession.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 20,
  })

  return NextResponse.json({ code: 200, data: sessions })
}

// 获取面试详情
async function getInterviewDetail(request: NextRequest, id: string) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { userId } = userPayload as { userId: string }
  const session = await prisma.interviewSession.findFirst({
    where: { id, userId },
    include: { messages: { orderBy: { createdAt: 'asc' } } }
  })

  if (!session) {
    return NextResponse.json({ code: 404, message: '面试会话不存在' }, { status: 404 })
  }

  return NextResponse.json({ code: 200, data: session })
}

// 获取题库分类
async function getQuestionCategories() {
  const categories = await prisma.question.groupBy({
    by: ['category'],
    _count: { id: true }
  })

  return NextResponse.json({
    code: 200,
    data: categories.map(c => ({ name: c.category, count: c._count.id }))
  })
}

// 获取题目列表
async function getQuestions(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')
  const difficulty = searchParams.get('difficulty')
  const limit = searchParams.get('limit') || '20'

  const where: any = { isActive: true }
  if (category) where.category = category
  if (difficulty) where.difficulty = difficulty

  const questions = await prisma.question.findMany({
    where,
    take: Number(limit),
    orderBy: { usageCount: 'desc' }
  })

  return NextResponse.json({ code: 200, data: questions })
}
