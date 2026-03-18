'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { 
  Sparkles, 
  ArrowLeft,
  Check,
  Crown,
  Zap,
  Loader2,
  Wallet
} from 'lucide-react'
import toast from 'react-hot-toast'
import axios from 'axios'

interface Plan {
  key: string
  name: string
  price: number
  originalPrice?: number
  duration: string
  features: string[]
  popular?: boolean
}

const plans: Plan[] = [
  {
    key: 'FREE',
    name: '免费版',
    price: 0,
    duration: '永久',
    features: [
      '3 次 AI 优化',
      '3 份简历',
      '基础模板',
      '简历评分',
    ],
  },
  {
    key: 'PRO_MONTHLY',
    name: 'Pro 月度',
    price: 29,
    originalPrice: 39,
    duration: '1个月',
    popular: true,
    features: [
      '无限 AI 优化',
      '无限简历',
      '全部模板',
      'AI 面试模拟',
      'PDF 导出',
      '一对一指导',
      '优先客服',
    ],
  },
  {
    key: 'PRO_YEARLY',
    name: 'Pro 年度',
    price: 199,
    originalPrice: 399,
    duration: '12个月',
    features: [
      'Pro 月度全部功能',
      '专属简历顾问',
      '定制化模板',
      '面试辅导',
      '职场咨询',
      '年费专属优惠',
    ],
  },
]

export default function PricingPage() {
  const [loading, setLoading] = useState<string | null>(null)

  const handleSubscribe = async (planKey: string) => {
    if (planKey === 'FREE') {
      router.push('/dashboard')
      return
    }

    setLoading(planKey)
    try {
      const res = await axios.post('/api/v1/orders/create', {
        planKey,
        payMethod: 'WECHAT'
      })

      const { codeUrl, orderNo } = res.data.data

      if (codeUrl) {
        // 展示二维码（可以通过弹窗或新页面展示）
        window.open(`/payment?codeUrl=${encodeURIComponent(codeUrl)}&orderNo=${orderNo}`, '_blank')
      } else {
        toast.success('订单创建成功')
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || '创建订单失败')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-sm">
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
              <span className="text-xl font-bold">会员套餐</span>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            选择你的<span className="text-blue-600">专属套餐</span>
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            升级会员，解锁全部功能，让你的简历脱颖而出
          </p>
        </div>

        {/* 套餐卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {plans.map((plan) => (
            <Card 
              key={plan.key}
              className={`relative flex flex-col ${
                plan.popular 
                  ? 'border-blue-500 shadow-xl shadow-blue-100 scale-105 z-10' 
                  : 'border-gray-200'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <span className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white text-sm font-medium px-4 py-1 rounded-full flex items-center gap-1">
                    <Crown className="h-3 w-3" />
                    最受欢迎
                  </span>
                </div>
              )}
              
              <CardHeader className="text-center pb-4">
                <CardTitle className="text-xl font-bold">{plan.name}</CardTitle>
                <CardDescription>{plan.duration}</CardDescription>
              </CardHeader>
              
              <CardContent className="flex-1">
                <div className="text-center mb-6">
                  <span className="text-4xl font-bold text-gray-900">
                    ¥{plan.price}
                  </span>
                  {plan.originalPrice && (
                    <span className="text-lg text-gray-400 line-through ml-2">
                      ¥{plan.originalPrice}
                    </span>
                  )}
                </div>
                
                <ul className="space-y-3">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-600">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              
              <CardFooter>
                <Button 
                  className={`w-full ${
                    plan.popular 
                      ? 'bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600' 
                      : ''
                  }`}
                  variant={plan.popular ? 'default' : 'outline'}
                  onClick={() => handleSubscribe(plan.key)}
                  disabled={loading !== null}
                >
                  {loading === plan.key ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : plan.price === 0 ? (
                    '免费试用'
                  ) : (
                    <>
                      <Wallet className="h-4 w-4 mr-2" />
                      立即订阅
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        {/* FAQ */}
        <div className="mt-16 max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-8">常见问题</h2>
          <div className="grid gap-6">
            {[
              {
                q: '订阅后可以取消吗？',
                a: '可以随时取消，取消后会员权限将持续到订阅期满。'
              },
              {
                q: '支持哪些支付方式？',
                a: '目前支持微信支付、支付宝，企业用户请联系客服。'
              },
              {
                q: '我可以同时创建多份简历吗？',
                a: 'Pro 会员可以创建无限份简历，免费版限制 3 份。'
              },
            ].map(({ q, a }, i) => (
              <div key={i} className="bg-white rounded-xl p-6 shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-2">{q}</h3>
                <p className="text-gray-600">{a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
