'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { 
  Sparkles, 
  ArrowLeft,
  Check,
  Crown,
  Briefcase,
  GraduationCap,
  Palette,
  Code,
  TrendingUp,
  BookOpen,
  Heart
} from 'lucide-react'
import toast from 'react-hot-toast'
import axios from 'axios'

interface Template {
  id: string
  name: string
  description: string
  thumbnail?: string
  category: string
  industry: string[]
  isPremium: boolean
  usageCount: number
}

const categoryIcons: Record<string, any> = {
  IT: Code,
  FINANCE: TrendingUp,
  MARKETING: Briefcase,
  DESIGN: Palette,
  EDUCATION: BookOpen,
  MEDICAL: Heart,
  GENERAL: Briefcase,
}

const categories = [
  { key: 'ALL', name: '全部', icon: Sparkles },
  { key: 'IT', name: '互联网/技术', icon: Code },
  { key: 'FINANCE', name: '金融/银行', icon: TrendingUp },
  { key: 'MARKETING', name: '市场/运营', icon: Briefcase },
  { key: 'DESIGN', name: '设计/创意', icon: Palette },
  { key: 'EDUCATION', name: '教育/培训', icon: BookOpen },
]

export default function TemplatesPage() {
  const router = useRouter()
  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('ALL')
  const [userPlan, setUserPlan] = useState('FREE')

  useEffect(() => {
    fetchTemplates()
    fetchUserInfo()
  }, [activeCategory])

  const fetchTemplates = async () => {
    setLoading(true)
    try {
      const params: any = {}
      if (activeCategory !== 'ALL') params.category = activeCategory
      const res = await axios.get('/api/v1/templates', { params })
      setTemplates(res.data.data)
    } catch (err) {
      toast.error('加载模板失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchUserInfo = async () => {
    try {
      const token = localStorage.getItem('token')
      if (token) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
        const res = await axios.get('/api/v1/auth/me')
        setUserPlan(res.data.data.plan)
      }
    } catch (err) {
      // 未登录
    }
  }

  const useTemplate = async (template: Template) => {
    if (template.isPremium && userPlan === 'FREE') {
      toast.error('该模板需要 Pro 会员，请先升级')
      router.push('/pricing')
      return
    }

    const token = localStorage.getItem('token')
    if (!token) {
      toast.error('请先登录')
      router.push('/auth')
      return
    }

    try {
      const res = await axios.post('/api/v1/resumes', {
        title: `我的简历 - ${template.name}`,
        templateId: template.id,
        language: 'ZH'
      })
      toast.success('已使用模板创建简历')
      router.push(`/editor/${res.data.data.id}`)
    } catch (err) {
      toast.error('创建失败')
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
              <span className="text-xl font-bold">模板中心</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/dashboard">
              <Button variant="outline" size="sm">我的简历</Button>
            </Link>
            <Link href="/pricing">
              <Button size="sm" className="bg-blue-500 hover:bg-blue-600">
                {userPlan === 'FREE' ? '升级会员' : '会员中心'}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* 分类筛选 */}
        <div className="flex flex-wrap gap-2 mb-8">
          {categories.map(({ key, name, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveCategory(key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                activeCategory === key
                  ? 'bg-blue-500 text-white shadow-md'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border'
              }`}
            >
              <Icon className="h-4 w-4" />
              {name}
            </button>
          ))}
        </div>

        {/* 模板网格 */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="bg-white rounded-xl border p-4 animate-pulse">
                <div className="aspect-[3/4] bg-gray-200 rounded-lg mb-4" />
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {templates.map((template) => (
              <div
                key={template.id}
                className="group bg-white rounded-xl border overflow-hidden hover:shadow-xl transition-all"
              >
                {/* 缩略图 */}
                <div className="relative aspect-[3/4] bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden">
                  {template.thumbnail ? (
                    <img
                      src={template.thumbnail}
                      alt={template.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <div className="w-16 h-16 mx-auto mb-2 rounded-xl bg-gradient-to-br from-blue-100 to-cyan-100 flex items-center justify-center">
                          <Sparkles className="h-8 w-8 text-blue-400" />
                        </div>
                        <p className="text-gray-400 text-sm">{template.name}</p>
                      </div>
                    </div>
                  )}
                  
                  {/* Premium 标签 */}
                  {template.isPremium && (
                    <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 bg-gradient-to-r from-yellow-400 to-orange-400 text-white text-xs font-medium rounded-full">
                      <Crown className="h-3 w-3" />
                      Pro
                    </div>
                  )}

                  {/* 悬停遮罩 */}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Button
                      onClick={() => useTemplate(template)}
                      className="bg-white text-gray-900 hover:bg-gray-100"
                    >
                      使用此模板
                    </Button>
                  </div>
                </div>

                {/* 信息 */}
                <div className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-gray-900">{template.name}</h3>
                  </div>
                  <p className="text-sm text-gray-500 mb-3 line-clamp-2">{template.description}</p>
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>{template.usageCount.toLocaleString()} 次使用</span>
                    <span className="px-2 py-1 bg-gray-100 rounded">
                      {template.category === 'IT' ? '技术' : 
                       template.category === 'FINANCE' ? '金融' : 
                       template.category === 'MARKETING' ? '市场' : 
                       template.category === 'DESIGN' ? '设计' : '通用'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {templates.length === 0 && !loading && (
          <div className="text-center py-16">
            <Sparkles className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">暂无模板</h3>
            <p className="text-gray-500">该分类下暂时没有模板</p>
          </div>
        )}
      </div>
    </div>
  )
}
