import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { 
  FileText, 
  Sparkles, 
  Users, 
  Zap, 
  CheckCircle, 
  ArrowRight,
  Star,
  Play
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* 导航栏 */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold">简历AI</span>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <Link href="#features" className="text-sm font-medium text-gray-600 hover:text-gray-900">
              功能介绍
            </Link>
            <Link href="#templates" className="text-sm font-medium text-gray-600 hover:text-gray-900">
              模板中心
            </Link>
            <Link href="#pricing" className="text-sm font-medium text-gray-600 hover:text-gray-900">
              价格方案
            </Link>
            <Link href="/dashboard" className="text-sm font-medium text-gray-600 hover:text-gray-900">
              控制台
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/auth/login">
              <Button variant="ghost" size="sm">登录</Button>
            </Link>
            <Link href="/dashboard">
              <Button size="sm" className="bg-blue-500 hover:bg-blue-600">
                免费开始
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero区域 */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50 via-white to-white py-20 lg:py-32">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMtOS45NDEgMC0xOCA4LjA1OS0xOCAxOHM4LjA1OSAxOCAxOCAxOCAxOC04LjA1OSAxOC0xOC04LjA1OS0xOC0xOC0xOHptMCAzMmMtNy43MzIgMC0xNC02LjI2OC0xNC0xNHM2LjI2OC0xNCAxNC0xNCAxNCA2LjI2OCAxNCAxNC02LjI2OCAxNC0xNCAxNHoiIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iLjAyIi8+PC9nPjwvc3ZnPg==')] opacity-50"></div>
        
        <div className="container relative mx-auto px-4">
          <div className="mx-auto max-w-4xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-white/50 px-4 py-1.5 text-sm backdrop-blur">
              <Sparkles className="h-4 w-4 text-blue-500" />
              <span>AI驱动 · 智能优化 · 面试无忧</span>
            </div>
            <h1 className="mb-6 text-4xl font-bold tracking-tight text-gray-900 md:text-6xl lg:text-7xl">
              打造让HR
              <span className="bg-gradient-to-r from-blue-500 to-cyan-400 bg-clip-text text-transparent">
                眼前一亮
              </span>
              的简历
            </h1>
            <p className="mx-auto mb-8 max-w-2xl text-lg text-gray-600 md:text-xl">
              基于AI技术，智能优化简历内容，自动适配ATS系统，提供面试模拟指导。已帮助
              <span className="font-semibold text-blue-500">10万+</span>
              求职者拿到offer
            </p>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/dashboard">
                <Button size="lg" className="h-12 px-8 bg-blue-500 hover:bg-blue-600 text-lg">
                  立即免费创建
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Button size="lg" variant="outline" className="h-12 px-8 text-lg">
                <Play className="mr-2 h-4 w-4" />
                观看演示
              </Button>
            </div>
            
            {/* 用户评价 */}
            <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
              <div className="flex -space-x-2">
                {[1,2,3,4,5].map((i) => (
                  <div key={i} className="h-10 w-10 rounded-full border-2 border-white bg-gradient-to-br from-blue-400 to-cyan-300"></div>
                ))}
              </div>
              <div className="text-sm text-gray-600">
                <span className="font-semibold text-gray-900">10,000+</span> 用户正在使用
              </div>
              <div className="flex items-center gap-1 text-yellow-500">
                {[1,2,3,4,5].map((i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
            </div>
          </div>
          
          {/* 产品截图 */}
          <div className="mt-16 mx-auto max-w-5xl">
            <div className="relative rounded-2xl border bg-white shadow-2xl overflow-hidden">
              <div className="flex items-center gap-2 border-b px-4 py-3 bg-gray-50">
                <div className="h-3 w-3 rounded-full bg-red-400"></div>
                <div className="h-3 w-3 rounded-full bg-yellow-400"></div>
                <div className="h-3 w-3 rounded-full bg-green-400"></div>
              </div>
              <div className="aspect-video bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center">
                <div className="text-center">
                  <FileText className="mx-auto h-24 w-24 text-blue-300 mb-4" />
                  <p className="text-gray-500">简历编辑器预览</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 功能介绍 */}
      <section id="features" className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 md:text-4xl">
              为什么选择我们？
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              完整解决方案，助你求职一路畅通
            </p>
          </div>
          
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Sparkles,
                title: 'AI智能优化',
                description: '基于STAR法则自动重写简历内容，量化工作成果，让HR一眼看到你的价值',
                color: 'blue'
              },
              {
                icon: Zap,
                title: 'ATS智能适配',
                description: '自动检测并优化简历关键词，提升通过率至90%以上，告别简历石沉大海',
                color: 'cyan'
              },
              {
                icon: FileText,
                title: '50+行业模板',
                description: '覆盖互联网、金融、咨询等热门行业，专业的排版设计让简历更出众',
                color: 'blue'
              },
              {
                icon: Users,
                title: 'AI模拟面试',
                description: '真实模拟面试场景，AI智能评估答题表现，提供针对性改进建议',
                color: 'cyan'
              },
              {
                icon: CheckCircle,
                title: '一键导出',
                description: '支持PDF、Word、图片等多种格式，适配各种投递场景',
                color: 'blue'
              },
              {
                icon: Zap,
                title: '中英双语',
                description: '专业翻译团队+AI双重校对，简历一键切换中英文版本',
                color: 'cyan'
              }
            ].map((feature, index) => (
              <div 
                key={index}
                className="group rounded-2xl border bg-white p-6 shadow-sm transition-all hover:shadow-lg hover:border-blue-200"
              >
                <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl bg-${feature.color}-50 text-${feature.color}-500 mb-4`}>
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="mb-2 text-xl font-semibold text-gray-900">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 统计数据 */}
      <section className="py-16 bg-blue-600 text-white">
        <div className="container mx-auto px-4">
          <div className="grid gap-8 md:grid-cols-4">
            {[
              { number: '10,000+', label: '服务用户' },
              { number: '95%', label: '简历通过率' },
              { number: '50+', label: '行业模板' },
              { number: '4.9/5', label: '用户评分' }
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl font-bold md:text-5xl">{stat.number}</div>
                <div className="mt-2 text-blue-200">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 价格方案 */}
      <section id="pricing" className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 md:text-4xl">
              简单透明的定价
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              选择适合你的方案，开启求职成功之路
            </p>
          </div>
          
          <div className="mx-auto grid gap-8 max-w-4xl md:grid-cols-3">
            {/* 免费版 */}
            <div className="rounded-2xl border bg-white p-6 shadow-sm">
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-gray-900">免费版</h3>
                <div className="mt-2 text-3xl font-bold">¥0<span className="text-sm font-normal text-gray-500">/永久</span></div>
              </div>
              <ul className="space-y-3 mb-6">
                {['3套基础模板', '1次AI优化/天', 'PDF导出', '基础面试题库'].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {item}
                  </li>
                ))}
              </ul>
              <Button className="w-full" variant="outline">免费开始</Button>
            </div>
            
            {/* Pro版 */}
            <div className="relative rounded-2xl border-2 border-blue-500 bg-white p-6 shadow-lg">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <span className="bg-blue-500 text-white text-sm px-3 py-1 rounded-full">最受欢迎</span>
              </div>
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Pro版</h3>
                <div className="mt-2 text-3xl font-bold">¥29<span className="text-sm font-normal text-gray-500">/月</span></div>
              </div>
              <ul className="space-y-3 mb-6">
                {['全部50+模板', '无限AI优化', 'AI模拟面试', '面试题库完整版', '简历托管', '优先客服'].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="h-4 w-4 text-blue-500" />
                    {item}
                  </li>
                ))}
              </ul>
              <Button className="w-full bg-blue-500 hover:bg-blue-600">立即升级</Button>
            </div>
            
            {/* 企业版 */}
            <div className="rounded-2xl border bg-white p-6 shadow-sm">
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-gray-900">企业版</h3>
                <div className="mt-2 text-3xl font-bold">¥2999<span className="text-sm font-normal text-gray-500">/年</span></div>
              </div>
              <ul className="space-y-3 mb-6">
                {['团队5人无限使用', '企业模板定制', '批量简历筛选', '人才库管理', 'API接入', '专属客服'].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {item}
                  </li>
                ))}
              </ul>
              <Button className="w-full" variant="outline">联系我们</Button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-gray-900">
            准备好让HR眼前一亮了吗？
          </h2>
          <p className="mt-4 text-lg text-gray-600 mb-8">
            免费创建你的第一份AI简历
          </p>
          <Link href="/dashboard">
            <Button size="lg" className="h-12 px-8 bg-blue-500 hover:bg-blue-600 text-lg">
              立即开始
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* 页脚 */}
      <footer className="border-t bg-gray-50 py-12">
        <div className="container mx-auto px-4">
          <div className="grid gap-8 md:grid-cols-4">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
                <span className="text-xl font-bold">简历AI</span>
              </div>
              <p className="text-sm text-gray-600">
                AI驱动的智能简历平台，帮你打造满分简历
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">产品</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li><Link href="#" className="hover:text-blue-500">AI简历优化</Link></li>
                <li><Link href="#" className="hover:text-blue-500">面试模拟</Link></li>
                <li><Link href="#" className="hover:text-blue-500">模板中心</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">公司</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li><Link href="#" className="hover:text-blue-500">关于我们</Link></li>
                <li><Link href="#" className="hover:text-blue-500">联系我们</Link></li>
                <li><Link href="#" className="hover:text-blue-500">隐私政策</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">关注我们</h4>
              <div className="flex gap-4">
                <a href="#" className="text-gray-400 hover:text-blue-500">微信</a>
                <a href="#" className="text-gray-400 hover:text-blue-500">微博</a>
                <a href="#" className="text-gray-400 hover:text-blue-500">抖音</a>
              </div>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t text-center text-sm text-gray-500">
            © 2024 简历AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
