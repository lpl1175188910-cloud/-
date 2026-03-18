'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  ArrowLeft,
  ShoppingBag,
  CheckCircle,
  Clock,
  XCircle,
  AlertCircle,
  RefreshCw,
  ExternalLink
} from 'lucide-react'
import toast from 'react-hot-toast'
import axios from 'axios'

interface Order {
  id: string
  orderNo: string
  amount: number
  plan: string
  duration: number
  status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED'
  payMethod?: string
  paidAt?: string
  createdAt: string
}

export default function OrdersPage() {
  const router = useRouter()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/auth')
      return
    }
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    fetchOrders()
  }, [router])

  const fetchOrders = async () => {
    try {
      const res = await axios.get('/api/v1/orders')
      setOrders(res.data.data || [])
    } catch (err) {
      toast.error('加载订单失败')
    } finally {
      setLoading(false)
    }
  }

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'PAID':
        return {
          icon: CheckCircle,
          label: '已支付',
          color: 'text-green-600 bg-green-50',
        }
      case 'PENDING':
        return {
          icon: Clock,
          label: '待支付',
          color: 'text-yellow-600 bg-yellow-50',
        }
      case 'FAILED':
        return {
          icon: XCircle,
          label: '支付失败',
          color: 'text-red-600 bg-red-50',
        }
      case 'REFUNDED':
        return {
          icon: AlertCircle,
          label: '已退款',
          color: 'text-gray-600 bg-gray-50',
        }
      default:
        return {
          icon: Clock,
          label: status,
          color: 'text-gray-600 bg-gray-50',
        }
    }
  }

  const formatPrice = (cents: number) => {
    return (cents / 100).toFixed(2)
  }

  const getPlanName = (plan: string) => {
    const names: Record<string, string> = {
      PRO: 'Pro会员',
      PRO_MONTHLY: 'Pro月度',
      PRO_YEARLY: 'Pro年度',
      ENTERPRISE: '企业版',
      FREE: '免费版',
    }
    return names[plan] || plan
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
                <ShoppingBag className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold">我的订单</span>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={fetchOrders}>
            <RefreshCw className="h-4 w-4 mr-1" />
            刷新
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-xl border p-6 animate-pulse">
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
          ) : orders.length === 0 ? (
            <Card>
              <CardContent className="py-16 text-center">
                <ShoppingBag className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">暂无订单</h3>
                <p className="text-gray-500 mb-6">购买会员后，这里会显示您的订单记录</p>
                <Link href="/pricing">
                  <Button className="bg-blue-500 hover:bg-blue-600">
                    查看套餐
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const statusConfig = getStatusConfig(order.status)
                const StatusIcon = statusConfig.icon
                
                return (
                  <Card key={order.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center">
                            <ShoppingBag className="h-6 w-6 text-blue-500" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold">{getPlanName(order.plan)}</h3>
                              <span className={`text-xs px-2 py-0.5 rounded-full ${statusConfig.color}`}>
                                <StatusIcon className="h-3 w-3 inline mr-1" />
                                {statusConfig.label}
                              </span>
                            </div>
                            <div className="text-sm text-gray-500">
                              订单号: {order.orderNo}
                            </div>
                            <div className="text-sm text-gray-500">
                              {new Date(order.createdAt).toLocaleString('zh-CN')}
                            </div>
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <div className="text-2xl font-bold text-gray-900">
                            ¥{formatPrice(order.amount)}
                          </div>
                          {order.duration > 0 && (
                            <div className="text-sm text-gray-500">
                              {order.duration}个月
                            </div>
                          )}
                          
                          {order.status === 'PENDING' && (
                            <Link href={`/payment?orderNo=${order.orderNo}`}>
                              <Button size="sm" className="mt-2 bg-blue-500 hover:bg-blue-600">
                                继续支付
                              </Button>
                            </Link>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}

          {/* 底部提示 */}
          <div className="mt-8 text-center text-sm text-gray-400">
            <p>如有疑问，请联系客服</p>
          </div>
        </div>
      </div>
    </div>
  )
}
