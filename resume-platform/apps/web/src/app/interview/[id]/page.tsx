'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { 
  ArrowLeft, 
  Send, 
  Loader2, 
  User, 
  Bot, 
  StopCircle,
  CheckCircle,
  Star,
  Lightbulb,
  MessageSquare
} from 'lucide-react'
import toast from 'react-hot-toast'
import axios from 'axios'

interface Message {
  role: 'user' | 'assistant'
  content: string
  evaluation?: {
    score?: number
    comment?: string
  }
}

interface Session {
  id: string
  jobTitle: string
  company?: string
  difficulty: string
  status: string
  score?: number
}

export default function InterviewSessionPage() {
  const params = useParams()
  const router = useRouter()
  const [session, setSession] = useState<Session | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [ended, setEnded] = useState(false)
  const [evaluation, setEvaluation] = useState<any>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/auth')
      return
    }
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    initSession()
  }, [params.id])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const initSession = async () => {
    try {
      // 获取会话信息
      const res = await axios.get(`/api/v1/interview/history`)
      const found = res.data.data?.find((s: any) => s.id === params.id)
      if (found) {
        setSession(found)
      } else {
        // 新建会话
        const startRes = await axios.post('/api/v1/interview/start', {
          jobTitle: '模拟面试',
          difficulty: 'MEDIUM'
        })
        const welcomeMsg = { role: 'assistant' as const, content: startRes.data.data.welcomeMessage }
        setMessages([welcomeMsg])
        setSession({ 
          id: startRes.data.data.sessionId, 
          jobTitle: '模拟面试',
          difficulty: 'MEDIUM',
          status: 'IN_PROGRESS'
        })
      }
    } catch (err: any) {
      toast.error('初始化失败')
      router.push('/interview')
    }
  }

  const sendMessage = async () => {
    if (!input.trim() || loading) return
    
    const userMsg: Message = { role: 'user', content: input }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await axios.post(`/api/v1/interview/${session?.id}/message`, {
        content: input
      })
      const aiMsg: Message = { role: 'assistant', content: res.data.data.message }
      setMessages(prev => [...prev, aiMsg])
    } catch (err: any) {
      toast.error('发送失败')
    } finally {
      setLoading(false)
    }
  }

  const endInterview = async () => {
    if (!confirm('确定要结束面试吗？')) return
    
    setLoading(true)
    try {
      const res = await axios.post(`/api/v1/interview/${session?.id}/end`)
      setEnded(true)
      setEvaluation(res.data.data)
    } catch (err: any) {
      toast.error('结束失败')
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-50 w-full border-b bg-white shadow-sm">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-4">
            <Link href="/interview" className="flex items-center gap-2 text-gray-500 hover:text-gray-900">
              <ArrowLeft className="h-5 w-5" />
              <span>退出</span>
            </Link>
            <div className="h-6 w-px bg-gray-200" />
            <div>
              <h1 className="font-semibold">{session?.jobTitle || '面试模拟'}</h1>
              <p className="text-xs text-gray-500">
                {session?.company && `${session.company} · `}
                {session?.difficulty === 'EASY' ? '初级' : session?.difficulty === 'MEDIUM' ? '中级' : '高级'}
              </p>
            </div>
          </div>
          
          {!ended && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={endInterview}
              className="text-red-500 border-red-200 hover:bg-red-50"
            >
              <StopCircle className="h-4 w-4 mr-1" />
              结束面试
            </Button>
          )}
        </div>
      </header>

      {/* 面试结果 */}
      {ended && evaluation && (
        <div className="bg-white border-b p-4">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-4 mb-4">
              <div className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-cyan-500">
                {evaluation.overallScore}
              </div>
              <div>
                <div className="text-sm text-gray-500">综合得分</div>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map(i => (
                    <Star 
                      key={i} 
                      className={`h-4 w-4 ${i <= Math.round(evaluation.overallScore/20) ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`} 
                    />
                  ))}
                </div>
              </div>
            </div>
            
            {evaluation.dimensions && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                {evaluation.dimensions.map((dim: any, i: number) => (
                  <div key={i} className="bg-gray-50 rounded-lg p-3">
                    <div className="text-sm text-gray-500">{dim.name}</div>
                    <div className="text-xl font-semibold text-blue-600">{dim.score}分</div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              {evaluation.strengths && (
                <div className="bg-green-50 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-green-700 font-medium mb-2">
                    <CheckCircle className="h-4 w-4" />
                    优点
                  </div>
                  <ul className="space-y-1 text-gray-600">
                    {evaluation.strengths.map((s: string, i: number) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              )}
              {evaluation.improvements && (
                <div className="bg-yellow-50 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-yellow-700 font-medium mb-2">
                    <Lightbulb className="h-4 w-4" />
                    改进建议
                  </div>
                  <ul className="space-y-1 text-gray-600">
                    {evaluation.improvements.map((s: string, i: number) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 消息列表 */}
      <div className="flex-1 overflow-auto p-4">
        <div className="max-w-3xl mx-auto space-y-4">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                msg.role === 'user' 
                  ? 'bg-gradient-to-br from-blue-400 to-cyan-300' 
                  : 'bg-gradient-to-br from-purple-400 to-pink-300'
              }`}>
                {msg.role === 'user' ? (
                  <User className="h-5 w-5 text-white" />
                ) : (
                  <Bot className="h-5 w-5 text-white" />
                )}
              </div>
              <div className={`flex-1 max-w-[80%] ${msg.role === 'user' ? 'text-right' : ''}`}>
                <div className={`inline-block px-4 py-3 rounded-2xl ${
                  msg.role === 'user'
                    ? 'bg-blue-500 text-white rounded-tr-sm'
                    : 'bg-white border shadow-sm rounded-tl-sm'
                }`}>
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            </div>
          ))}
          
          {loading && (
            <div className="flex gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-purple-400 to-pink-300">
                <Bot className="h-5 w-5 text-white" />
              </div>
              <div className="bg-white border shadow-sm rounded-2xl rounded-tl-sm px-4 py-3">
                <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* 输入框 */}
      {!ended && (
        <div className="border-t bg-white p-4">
          <div className="max-w-3xl mx-auto">
            <div className="flex gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="输入你的回答..."
                className="flex-1 min-h-[44px] max-h-32 px-4 py-2 border rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={1}
              />
              <Button 
                onClick={sendMessage} 
                disabled={!input.trim() || loading}
                className="bg-blue-500 hover:bg-blue-600 px-6"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-gray-400 mt-2 text-center">
              按 Enter 发送，Shift + Enter 换行
            </p>
          </div>
        </div>
      )}

      {/* 结束后的操作 */}
      {ended && (
        <div className="border-t bg-white p-4">
          <div className="max-w-3xl mx-auto flex justify-center gap-4">
            <Button variant="outline" onClick={() => router.push('/interview')}>
              返回列表
            </Button>
            <Button onClick={() => window.location.reload()} className="bg-blue-500 hover:bg-blue-600">
              再来一次
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
