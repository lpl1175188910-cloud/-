'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Sparkles, 
  ArrowLeft,
  Send,
  Loader2,
  User,
  Bot,
  Play,
  CheckCircle,
  Clock,
  Target,
  Briefcase,
  Star,
  MessageSquare
} from 'lucide-react'
import toast from 'react-hot-toast'
import axios from 'axios'

interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
  evaluation?: any
}

interface Session {
  id: string
  jobTitle: string
  company?: string
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'
  status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED'
  score?: number
  createdAt: string
}

export default function InterviewPage() {
  const router = useRouter()
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)
  const [jobTitle, setJobTitle] = useState('')
  const [company, setCompany] = useState('')
  const [difficulty, setDifficulty] = useState<'EASY' | 'MEDIUM' | 'HARD'>('MEDIUM')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    fetchSessions()
  }, [])

  const fetchSessions = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        router.push('/auth')
        return
      }
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
      const res = await axios.get('/api/v1/interview/history')
      setSessions(res.data.data || [])
    } catch (err) {
      console.error('获取面试记录失败', err)
      setSessions([])
    } finally {
      setLoading(false)
    }
  }

  const createSession = async () => {
    if (!jobTitle.trim()) {
      toast.error('请输入目标岗位')
      return
    }
    setCreating(true)
    try {
      const res = await axios.post('/api/v1/interview/start', {
        jobTitle,
        company,
        difficulty
      })
      router.push(`/interview/${res.data.data.sessionId}`)
    } catch (err: any) {
      toast.error(err.response?.data?.message || '创建失败')
    } finally {
      setCreating(false)
    }
  }

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'EASY': return 'bg-green-100 text-green-700'
      case 'HARD': return 'bg-red-100 text-red-700'
      default: return 'bg-yellow-100 text-yellow-700'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-700'
      case 'ABANDONED': return 'bg-gray-100 text-gray-700'
      default: return 'bg-blue-100 text-blue-700'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-50 w-full border-b bg-white shadow-sm">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="flex items-center gap-2 text-gray-500 hover:text-gray-900">
              <ArrowLeft className="h-5 w-5" />
              <span>返回</span>
            </Link>
            <div className="h-6 w-px bg-gray-200" />
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold">AI 面试模拟</span>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* 开始面试卡片 */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Play className="h-5 w-5 text-blue-500" />
                开始新的模拟面试
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1 block">目标岗位 *</label>
                    <Input
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="如：高级前端工程师"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1 block">目标公司（选填）</label>
                    <Input
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="如：字节跳动"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">面试难度</label>
                  <div className="flex gap-2">
                    {[
                      { key: 'EASY', label: '初级', desc: '1-3年经验' },
                      { key: 'MEDIUM', label: '中级', desc: '3-5年经验' },
                      { key: 'HARD', label: '高级', desc: '5年+经验' }
                    ].map(({ key, label, desc }) => (
                      <button
                        key={key}
                        onClick={() => setDifficulty(key as any)}
                        className={`flex-1 p-3 rounded-lg border text-center transition-all ${
                          difficulty === key
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="font-medium">{label}</div>
                        <div className="text-xs text-gray-500">{desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <Button 
                  onClick={createSession}
                  disabled={creating || !jobTitle.trim()}
                  className="w-full bg-blue-500 hover:bg-blue-600 h-12"
                >
                  {creating ? (
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  ) : (
                    <Play className="h-5 w-5 mr-2" />
                  )}
                  开始模拟面试
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* 历史记录 */}
          <div>
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Clock className="h-5 w-5 text-gray-500" />
              历史记录
            </h2>
            
            {loading ? (
              <div className="grid gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-xl border p-4 animate-pulse">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 bg-gray-200 rounded-lg" />
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded w-1/3 mb-2" />
                        <div className="h-3 bg-gray-200 rounded w-1/4" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : sessions.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <MessageSquare className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">暂无面试记录</h3>
                  <p className="text-gray-500 mb-6">开始你的第一次模拟面试，提升面试技巧</p>
                  <Button onClick={() => setShowNew(true)} className="bg-blue-500 hover:bg-blue-600">
                    立即开始
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {sessions.map((session) => (
                  <Card key={session.id} className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-blue-100 to-cyan-100 flex items-center justify-center">
                          <Briefcase className="h-6 w-6 text-blue-500" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold">{session.jobTitle}</h3>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${getDifficultyColor(session.difficulty)}`}>
                              {session.difficulty === 'EASY' ? '初级' : session.difficulty === 'MEDIUM' ? '中级' : '高级'}
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(session.status)}`}>
                              {session.status === 'COMPLETED' ? '已完成' : session.status === 'ABANDONED' ? '已放弃' : '进行中'}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            {session.company && <span>{session.company}</span>}
                            <span>{new Date(session.createdAt).toLocaleDateString('zh-CN')}</span>
                            {session.score && (
                              <span className="flex items-center gap-1">
                                <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />
                                {session.score}分
                              </span>
                            )}
                          </div>
                        </div>
                        <Button variant="outline" size="sm">
                          继续
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* 面试技巧 */}
          <div className="mt-12">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Target className="h-5 w-5 text-gray-500" />
              面试技巧
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { title: 'STAR法则', desc: '用Situation-Task-Action-Result结构回答行为问题', icon: Star },
                { title: '提前准备', desc: '了解公司背景、岗位要求和常见问题', icon: CheckCircle },
                { title: '模拟练习', desc: '多进行模拟面试，熟悉面试节奏', icon: MessageSquare },
              ].map(({ title, desc, icon: Icon }) => (
                <Card key={title}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center">
                        <Icon className="h-5 w-5 text-blue-500" />
                      </div>
                      <div>
                        <h3 className="font-medium mb-1">{title}</h3>
                        <p className="text-sm text-gray-500">{desc}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
