'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { 
  FileText, 
  Plus, 
  Sparkles, 
  Settings, 
  LogOut,
  User,
  ChevronRight,
  MoreHorizontal,
  Copy,
  Trash2,
  Share2,
  Download
} from 'lucide-react'
import toast from 'react-hot-toast'
import axios from 'axios'

interface Resume {
  id: string
  title: string
  updatedAt: string
  template?: { name: string; thumbnail?: string }
  status: string
}

interface User {
  id: string
  name: string
  phone?: string
  email?: string
  avatar?: string
  plan: string
  aiQuotaUsed: number
  aiQuotaLimit: number
  _count?: { resumes: number }
}

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [resumes, setResumes] = useState<Resume[]>([])
  const [loading, setLoading] = useState(true)
  const [menuOpen, setMenuOpen] = useState<string | null>(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/auth')
      return
    }
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    fetchData()
  }, [router])

  const fetchData = async () => {
    try {
      const [userRes, resumesRes] = await Promise.all([
        axios.get('/api/v1/auth/me'),
        axios.get('/api/v1/resumes')
      ])
      setUser(userRes.data.data)
      setResumes(resumesRes.data.data)
    } catch (err: any) {
      if (err.response?.status === 401) {
        localStorage.removeItem('token')
        router.push('/auth')
      }
      toast.error('加载失败')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    router.push('/')
  }

  const createResume = async () => {
    try {
      const res = await axios.post('/api/v1/resumes', {
        title: '我的简历',
        language: 'ZH'
      })
      router.push(`/editor/${res.data.data.id}`)
    } catch (err) {
      toast.error('创建失败')
    }
  }

  const duplicateResume = async (id: string) => {
    try {
      await axios.post(`/api/v1/resumes/${id}/duplicate`)
      toast.success('复制成功')
      fetchData()
    } catch (err) {
      toast.error('复制失败')
    }
    setMenuOpen(null)
  }

  const deleteResume = async (id: string) => {
    if (!confirm('确定要删除这份简历吗？')) return
    try {
      await axios.delete(`/api/v1/resumes/${id}`)
      toast.success('删除成功')
      fetchData()
    } catch (err) {
      toast.error('删除失败')
    }
    setMenuOpen(null)
  }

  const shareResume = async (id: string) => {
    try {
      const res = await axios.post(`/api/v1/resumes/${id}/share`)
      navigator.clipboard.writeText(res.data.data.shareUrl)
      toast.success('分享链接已复制')
    } catch (err) {
      toast.error('分享失败')
    }
    setMenuOpen(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-50 w-full border-b bg-white">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold">简历AI</span>
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 text-sm text-gray-600">
              <span>AI优化次数: {user?.aiQuotaUsed}/{user?.aiQuotaLimit}</span>
              {user?.plan === 'FREE' && (
                <Link href="/pricing" className="text-blue-500 hover:underline">
                  升级
                </Link>
              )}
            </div>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-400 to-cyan-300 flex items-center justify-center text-white font-medium">
                {user?.name?.[0] || 'U'}
              </div>
              <span className="hidden md:block text-sm font-medium">{user?.name}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid gap-8 lg:grid-cols-4">
          {/* 侧边栏 */}
          <aside className="lg:col-span-1">
            <div className="space-y-4">
              <div className="rounded-xl border bg-white p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="h-16 w-16 rounded-full bg-gradient-to-br from-blue-400 to-cyan-300 flex items-center justify-center text-white text-2xl font-bold">
                    {user?.name?.[0] || 'U'}
                  </div>
                  <div>
                    <h3 className="font-semibold">{user?.name}</h3>
                    <p className="text-sm text-gray-500">{user?.phone || user?.email}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between py-2 border-t">
                  <span className="text-sm text-gray-600">当前套餐</span>
                  <span className={`text-sm font-medium px-2 py-1 rounded ${
                    user?.plan === 'PRO' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {user?.plan === 'FREE' ? '免费版' : user?.plan === 'PRO' ? 'Pro版' : '企业版'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-gray-600">简历数量</span>
                  <span className="text-sm font-medium">{user?._count?.resumes || 0}</span>
                </div>
              </div>

              <nav className="rounded-xl border bg-white p-2">
                <Link href="/dashboard" className="flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-50 text-blue-700">
                  <FileText className="h-5 w-5" />
                  <span className="font-medium">我的简历</span>
                </Link>
                <Link href="/templates" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-600 hover:bg-gray-50">
                  <Sparkles className="h-5 w-5" />
                  <span className="font-medium">模板中心</span>
                </Link>
                <Link href="/interview" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-600 hover:bg-gray-50">
                  <User className="h-5 w-5" />
                  <span className="font-medium">面试模拟</span>
                </Link>
                <Link href="/settings" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-600 hover:bg-gray-50">
                  <Settings className="h-5 w-5" />
                  <span className="font-medium">账号设置</span>
                </Link>
              </nav>
            </div>
          </aside>

          {/* 主内容区 */}
          <main className="lg:col-span-3">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold">我的简历</h1>
                <p className="text-gray-500">管理和编辑你的简历</p>
              </div>
              <Button onClick={createResume} className="bg-blue-500 hover:bg-blue-600">
                <Plus className="h-4 w-4 mr-2" />
                新建简历
              </Button>
            </div>

            {resumes.length === 0 ? (
              <div className="rounded-xl border bg-white p-12 text-center">
                <div className="mx-auto h-20 w-20 rounded-full bg-blue-50 flex items-center justify-center mb-4">
                  <FileText className="h-10 w-10 text-blue-400" />
                </div>
                <h3 className="text-lg font-semibold mb-2">还没有简历</h3>
                <p className="text-gray-500 mb-6">创建你的第一份简历，开启求职之旅</p>
                <Button onClick={createResume} className="bg-blue-500 hover:bg-blue-600">
                  <Plus className="h-4 w-4 mr-2" />
                  创建简历
                </Button>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {resumes.map((resume) => (
                  <div
                    key={resume.id}
                    className="group rounded-xl border bg-white p-4 hover:shadow-lg transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-blue-100 to-cyan-100 flex items-center justify-center">
                          <FileText className="h-6 w-6 text-blue-500" />
                        </div>
                        <div>
                          <h3 className="font-semibold">{resume.title}</h3>
                          <p className="text-sm text-gray-500">
                            {new Date(resume.updatedAt).toLocaleDateString('zh-CN')} 更新
                          </p>
                        </div>
                      </div>
                      <div className="relative">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setMenuOpen(menuOpen === resume.id ? null : resume.id)}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                        {menuOpen === resume.id && (
                          <>
                            <div className="fixed inset-0" onClick={() => setMenuOpen(null)} />
                            <div className="absolute right-0 top-full mt-1 w-40 rounded-lg border bg-white shadow-lg py-1 z-10">
                              <button
                                onClick={() => duplicateResume(resume.id)}
                                className="flex items-center gap-2 w-full px-4 py-2 text-sm hover:bg-gray-50"
                              >
                                <Copy className="h-4 w-4" />
                                复制
                              </button>
                              <button
                                onClick={() => shareResume(resume.id)}
                                className="flex items-center gap-2 w-full px-4 py-2 text-sm hover:bg-gray-50"
                              >
                                <Share2 className="h-4 w-4" />
                                分享
                              </button>
                              <button
                                onClick={() => deleteResume(resume.id)}
                                className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                                删除
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-600">
                        {resume.template?.name || '默认模板'}
                      </span>
                      <Link href={`/editor/${resume.id}`}>
                        <Button size="sm" variant="outline">
                          编辑
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
