import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/jwt'
import OpenAI from 'openai'

// 支持多家AI提供商
function getAIClient(provider: string = 'deepseek') {
  const configs: Record<string, { baseURL: string; apiKey: string }> = {
    deepseek: {
      baseURL: 'https://api.deepseek.com/v1',
      apiKey: process.env.DEEPSEEK_API_KEY || '',
    },
    openai: {
      baseURL: 'https://api.openai.com/v1',
      apiKey: process.env.OPENAI_API_KEY || '',
    },
    qwen: {
      baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      apiKey: process.env.QWEN_API_KEY || '',
    },
    zhipu: {
      baseURL: 'https://open.bigmodel.cn/api/paas/v4',
      apiKey: process.env.ZHIPU_API_KEY || '',
    },
  }
  const config = configs[provider] || configs.deepseek
  return new OpenAI({ baseURL: config.baseURL, apiKey: config.apiKey })
}

// STAR法则优化提示词
const STAR_OPTIMIZE_PROMPT = `你是一位专业的简历优化专家，擅长用STAR法则（Situation情境、Task任务、Action行动、Result结果）重写简历内容。

请将以下工作经历/项目经历按照STAR法则进行优化：
1. 量化成果（使用具体数字、百分比）
2. 突出个人贡献和价值
3. 使用强动词开头
4. 适配ATS系统关键词
5. 保持简洁专业

原始内容：
{content}

目标岗位：{jobTitle}

请直接输出优化后的内容，不需要解释。`

// ATS评分提示词
const ATS_SCORE_PROMPT = `你是ATS（简历筛选系统）专家。请分析以下简历内容，给出ATS适配评分（0-100分）和优化建议。

简历内容：
{content}

目标岗位：{jobTitle}

请以JSON格式返回：
{
  "score": 85,
  "issues": ["问题1", "问题2"],
  "suggestions": ["建议1", "建议2"],
  "keywords": ["关键词1", "关键词2"],
  "missingKeywords": ["缺失关键词1"]
}`

// 面试问题生成提示词
const INTERVIEW_QUESTION_PROMPT = `你是一位资深HR和面试官。根据以下简历和目标岗位，生成10个最可能被问到的面试问题，包含HR问题、行为面试题和专业技能题。

简历摘要：{resumeSummary}
目标岗位：{jobTitle}
公司类型：{companyType}

请以JSON格式返回：
{
  "questions": [
    {
      "type": "HR|BEHAVIORAL|TECHNICAL",
      "question": "问题内容",
      "tip": "答题技巧",
      "starExample": "STAR法则示例答案"
    }
  ]
}`

export async function handleAI(method: string, path: string[], request: NextRequest) {
  // POST /optimize - STAR优化
  if (method === 'POST' && path[0] === 'optimize') {
    return optimize(request)
  }

  // POST /ats-score - ATS评分
  if (method === 'POST' && path[0] === 'ats-score') {
    return atsScore(request)
  }

  // POST /translate - 翻译
  if (method === 'POST' && path[0] === 'translate') {
    return translate(request)
  }

  // POST /interview-questions - 生成面试题
  if (method === 'POST' && path[0] === 'interview-questions') {
    return generateInterviewQuestions(request)
  }

  // POST /chat/stream - AI流式对话（面试模拟）
  if (method === 'POST' && path[0] === 'chat' && path[1] === 'stream') {
    return chatStream(request)
  }

  return NextResponse.json({ code: 404, message: '路由不存在' }, { status: 404 })
}

// AI优化简历内容（STAR法则）
async function optimize(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const body = await request.json()
  const { resumeId, content, jobTitle, type = 'STAR_REWRITE', provider = 'deepseek' } = body
  const { userId } = userPayload as { userId: string }

  // 检查配额
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) {
    return NextResponse.json({ code: 404, message: '用户不存在' }, { status: 404 })
  }

  if (user.plan === 'FREE' && user.aiQuotaUsed >= user.aiQuotaLimit) {
    return NextResponse.json({
      code: 403,
      message: '今日AI优化次数已用完，升级Pro版享受无限次优化',
      upgradeUrl: '/pricing'
    }, { status: 403 })
  }

  const ai = getAIClient(provider)
  let prompt = ''
  let model = 'deepseek-chat'

  if (provider === 'openai') model = 'gpt-4o-mini'
  else if (provider === 'qwen') model = 'qwen-plus'
  else if (provider === 'zhipu') model = 'glm-4-flash'

  if (type === 'STAR_REWRITE') {
    prompt = STAR_OPTIMIZE_PROMPT
      .replace('{content}', JSON.stringify(content))
      .replace('{jobTitle}', jobTitle || '通用岗位')
  } else if (type === 'ATS_OPTIMIZE') {
    prompt = ATS_SCORE_PROMPT
      .replace('{content}', JSON.stringify(content))
      .replace('{jobTitle}', jobTitle || '通用岗位')
  }

  const completion = await ai.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 2000,
  })

  const optimizedContent = completion.choices[0].message.content
  const tokensUsed = completion.usage?.total_tokens || 0

  // 保存优化记录
  if (resumeId) {
    await prisma.resumeOptimization.create({
      data: {
        resumeId,
        type,
        original: content,
        optimized: { text: optimizedContent },
        aiModel: `${provider}/${model}`,
        tokensUsed,
      }
    })
  }

  // 更新配额
  await prisma.user.update({
    where: { id: userId },
    data: { aiQuotaUsed: { increment: 1 } }
  })

  return NextResponse.json({
    code: 200,
    data: {
      optimized: optimizedContent,
      tokensUsed,
      quotaRemaining: user.aiQuotaLimit - user.aiQuotaUsed - 1
    }
  })
}

// ATS评分
async function atsScore(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const body = await request.json()
  const { content, jobTitle, provider = 'deepseek' } = body
  const ai = getAIClient(provider)

  const prompt = ATS_SCORE_PROMPT
    .replace('{content}', JSON.stringify(content))
    .replace('{jobTitle}', jobTitle || '通用岗位')

  const completion = await ai.chat.completions.create({
    model: provider === 'openai' ? 'gpt-4o-mini' : 'deepseek-chat',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    response_format: { type: 'json_object' },
  })

  const result = JSON.parse(completion.choices[0].message.content || '{}')
  return NextResponse.json({ code: 200, data: result })
}

// 生成面试问题
async function generateInterviewQuestions(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const body = await request.json()
  const { resumeSummary, jobTitle, companyType = '互联网', provider = 'deepseek' } = body
  const ai = getAIClient(provider)

  const prompt = INTERVIEW_QUESTION_PROMPT
    .replace('{resumeSummary}', resumeSummary)
    .replace('{jobTitle}', jobTitle)
    .replace('{companyType}', companyType)

  const completion = await ai.chat.completions.create({
    model: provider === 'openai' ? 'gpt-4o-mini' : 'deepseek-chat',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.8,
    response_format: { type: 'json_object' },
  })

  const result = JSON.parse(completion.choices[0].message.content || '{}')
  return NextResponse.json({ code: 200, data: result })
}

// AI简历翻译（中英互译）
async function translate(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const body = await request.json()
  const { content, targetLang = 'EN', provider = 'deepseek' } = body
  const ai = getAIClient(provider)

  const langMap: Record<string, string> = { EN: '英文', ZH: '中文' }
  const prompt = `你是专业的简历翻译专家。请将以下简历内容翻译成${langMap[targetLang]}，保持专业性和准确性，适配${targetLang === 'EN' ? '外企' : '国内'}招聘习惯。

原始内容（JSON格式）：
${JSON.stringify(content)}

请直接返回翻译后的JSON，保持相同的数据结构。`

  const completion = await ai.chat.completions.create({
    model: provider === 'openai' ? 'gpt-4o-mini' : 'deepseek-chat',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
  })

  return NextResponse.json({
    code: 200,
    data: { translated: completion.choices[0].message.content }
  })
}

// AI流式对话（面试模拟） - Vercel Serverless 不支持流式响应，改为普通响应
async function chatStream(request: NextRequest) {
  const userPayload = await getCurrentUser()
  if (!userPayload) {
    return NextResponse.json({ code: 401, message: '未登录' }, { status: 401 })
  }

  const body = await request.json()
  const { messages, systemPrompt, provider = 'deepseek' } = body
  const ai = getAIClient(provider)

  const completion = await ai.chat.completions.create({
    model: provider === 'openai' ? 'gpt-4o-mini' : 'deepseek-chat',
    messages: [
      { role: 'system', content: systemPrompt || '你是一位专业的面试官' },
      ...messages
    ],
    temperature: 0.8,
  })

  return NextResponse.json({
    code: 200,
    data: { message: completion.choices[0].message.content }
  })
}
