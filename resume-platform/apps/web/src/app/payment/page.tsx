'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { 
  ArrowLeft,
  QrCode,
  Loader2,
  CheckCircle,
  XCircle,
  RefreshCw
} from 'lucide-react'
import toast from 'react-hot-toast'
import axios from 'axios'

export default function PaymentPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const codeUrl = searchParams.get('codeUrl')
  const orderNo = searchParams.get('orderNo')
  
  const [status, setStatus] = useState<'pending' | 'paid' | 'failed'>('pending')
  const [checking, setChecking] = useState(false)
  const [countdown, setCountdown] = useState(0)

  useEffect(() => {
    if (!codeUrl || !orderNo) {
      toast.error('参数错误')
      router.push('/pricing')
      return
    }

    // 轮询检查支付状态
    const interval = setInterval(async () => {
      try {
        const res = await axios.get(`/api/v1/orders/${orderNo}/status`)
        if (res.data.data.status === 'PAID') {
          setStatus('paid')
          clearInterval(interval)
          toast.success('支付成功！')
        }
      } catch (err) {
        // 忽略查询错误
      }
    }, 3000)

    // 30分钟超时
    const timeout = setTimeout(() => {
      if (status === 'pending') {
        setStatus('failed')
        clearInterval(interval)
      }
    }, 30 * 60 * 1000)

    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [codeUrl, orderNo, status, router])

  // 30分钟倒计时显示
  useEffect(() => {
    if (status !== 'pending') return
    
    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(interval)
          setStatus('failed')
          return 0
        }
        return prev - 1
      })
    }, 1000)

    // 初始化30分钟
    setCountdown(30 * 60)

    return () => clearInterval(interval)
  }, [status])

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const handleRefresh = async () => {
    setChecking(true)
    try {
      const res = await axios.get(`/api/v1/orders/${orderNo}/status`)
      if (res.data.data.status === 'PAID') {
        setStatus('paid')
        toast.success('支付成功！')
      } else {
        toast.error('尚未支付')
      }
    } catch (err) {
      toast.error('查询失败')
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="pt-8">
          {status === 'pending' && (
            <>
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 mb-4">
                  <QrCode className="h-8 w-8 text-blue-500" />
                </div>
                <h1 className="text-xl font-bold">扫码支付</h1>
                <p className="text-gray-500 mt-1">
                  请使用微信扫描二维码完成支付
                </p>
              </div>

              {/* 二维码 */}
              <div className="bg-white p-4 rounded-xl border-2 border-dashed border-gray-200 mb-6">
                {codeUrl ? (
                  <div className="flex justify-center">
                    {/* 实际项目中这里应该用 qrcode 库生成二维码 */}
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(codeUrl)}`}
                      alt="支付二维码"
                      className="w-48 h-48"
                    />
                  </div>
                ) : (
                  <div className="h-48 flex items-center justify-center text-gray-400">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                )}
              </div>

              {/* 倒计时 */}
              <div className="text-center mb-6">
                <p className="text-sm text-gray-500">
                  订单号: {orderNo}
                </p>
                <p className="text-lg font-medium text-orange-500 mt-2">
                  剩余支付时间: {formatTime(countdown)}
                </p>
              </div>

              {/* 操作按钮 */}
              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={handleRefresh}
                  disabled={checking}
                >
                  {checking ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <RefreshCw className="h-4 w-4 mr-2" />
                  )}
                  刷新状态
                </Button>
                <Link href="/pricing" className="flex-1">
                  <Button variant="outline" className="w-full">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    返回
                  </Button>
                </Link>
              </div>
            </>
          )}

          {status === 'paid' && (
            <div className="text-center py-8">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-100 mb-4">
                <CheckCircle className="h-10 w-10 text-green-500" />
              </div>
              <h1 className="text-2xl font-bold text-green-600 mb-2">
                支付成功！
              </h1>
              <p className="text-gray-500 mb-8">
                感谢您的订阅，会员权益已开通
              </p>
              <div className="flex gap-3">
                <Link href="/dashboard" className="flex-1">
                  <Button className="w-full bg-blue-500 hover:bg-blue-600">
                    前往控制台
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {status === 'failed' && (
            <div className="text-center py-8">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-red-100 mb-4">
                <XCircle className="h-10 w-10 text-red-500" />
              </div>
              <h1 className="text-2xl font-bold text-red-600 mb-2">
                支付超时
              </h1>
              <p className="text-gray-500 mb-8">
                二维码已过期，请重新下单
              </p>
              <div className="flex gap-3">
                <Link href="/pricing" className="flex-1">
                  <Button className="w-full bg-blue-500 hover:bg-blue-600">
                    重新下单
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
