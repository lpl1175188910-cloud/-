'use client'

import { useState, useCallback, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SectionEditor } from '@/components/editor/SectionEditor'
import {
  ArrowLeft,
  Save,
  Download,
  Eye,
  Wand2,
  Loader2,
  Plus,
  Trash2,
  GripVertical,
  X,
  FileText,
  User,
  Briefcase,
  GraduationCap,
  Rocket,
  Zap,
  Edit2,
} from 'lucide-react'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import toast from 'react-hot-toast'
import axios from 'axios'

// 简历数据类型
interface ResumeData {
  id: string
  title: string
  content: {
    sections: Section[]
  }
  templateId?: string
}

interface Section {
  id: string
  type: 'basic' | 'experience' | 'education' | 'project' | 'skill' | 'custom'
  title: string
  items: any[]
}

const sectionIcons: Record<string, any> = {
  basic: User,
  experience: Briefcase,
  education: GraduationCap,
  project: Rocket,
  skill: Zap,
  custom: Edit2,
}

// 可拖拽区块组件
function SortableSection({ 
  section, 
  onEdit, 
  onDelete 
}: { 
  section: Section
  onEdit: (section: Section) => void
  onDelete: (id: string) => void 
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id })
  const style = { transform: CSS.Transform.toString(transform), transition }
  const Icon = sectionIcons[section.type] || FileText

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group border rounded-xl bg-white transition-all ${
        isDragging ? 'shadow-xl opacity-50 scale-[1.02]' : 'shadow-sm hover:shadow-md'
      }`}
    >
      <div className="flex items-center gap-4 p-4">
        <button 
          {...attributes} 
          {...listeners} 
          className="cursor-grab hover:bg-gray-100 p-2 rounded-lg transition-colors"
        >
          <GripVertical className="h-5 w-5 text-gray-400" />
        </button>
        
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50">
          <Icon className="h-6 w-6 text-blue-500" />
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900">{section.title}</h3>
          <p className="text-sm text-gray-500 truncate">
            {getSectionSummary(section)}
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => onEdit(section)}
            className="opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Edit2 className="h-4 w-4 mr-1" />
            编辑
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => onDelete(section.id)} 
            className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

// 获取区块摘要
function getSectionSummary(section: Section): string {
  if (section.type === 'basic' && section.items[0]) {
    const info = section.items[0]
    return [info.name, info.jobTitle, info.phone].filter(Boolean).join(' · ') || '未填写'
  }
  if (section.type === 'skill') {
    return section.items.length > 0 
      ? section.items.map((s: any) => s.name).filter(Boolean).slice(0, 3).join('、') + (section.items.length > 3 ? '...' : '')
      : '暂无技能'
  }
  return section.items.length > 0 ? `${section.items.length} 条记录` : '暂无内容'
}

// AI优化面板
function AIPanel({ 
  content, 
  onApply, 
  targetJob, 
  setTargetJob 
}: {
  content: any
  onApply: (optimized: string) => void
  targetJob: string
  setTargetJob: (job: string) => void
}) {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState('')
  const [score, setScore] = useState<number | null>(null)

  const handleOptimize = async (type: 'STAR' | 'ATS') => {
    if (!content) {
      toast.error('请先选择要优化的内容')
      return
    }
    setLoading(true)
    setScore(null)
    try {
      const res = await axios.post('/api/v1/ai/optimize', {
        content,
        jobTitle: targetJob || '通用岗位',
        type: type === 'STAR' ? 'STAR_REWRITE' : 'ATS_OPTIMIZE'
      })
      
      if (type === 'ATS') {
        // 尝试解析 ATS 评分结果
        try {
          const parsed = JSON.parse(res.data.data.optimized)
          setScore(parsed.score)
          setResult(JSON.stringify(parsed, null, 2))
        } catch {
          setResult(res.data.data.optimized)
        }
      } else {
        setResult(res.data.data.optimized)
      }
      toast.success('优化完成')
    } catch (err: any) {
      toast.error(err.response?.data?.message || '优化失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b bg-gradient-to-r from-blue-500 to-cyan-500 text-white">
        <h3 className="font-semibold flex items-center gap-2">
          <Wand2 className="h-4 w-4" />
          AI 智能助手
        </h3>
        <p className="text-xs text-blue-100 mt-1">让简历更出色</p>
      </div>
      
      <div className="p-4 space-y-4 flex-1 overflow-auto">
        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">目标岗位</label>
          <input
            type="text"
            value={targetJob}
            onChange={(e) => setTargetJob(e.target.value)}
            placeholder="如：产品经理、前端工程师"
            className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button 
            onClick={() => handleOptimize('STAR')} 
            disabled={loading} 
            className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Zap className="h-4 w-4 mr-1" />}
            STAR优化
          </Button>
          <Button 
            onClick={() => handleOptimize('ATS')} 
            disabled={loading} 
            variant="outline"
            className="border-blue-500 text-blue-500 hover:bg-blue-50"
          >
            <Eye className="h-4 w-4 mr-1" />
            ATS评分
          </Button>
        </div>

        {score !== null && (
          <div className="text-center py-4">
            <div className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-cyan-500">
              {score}
            </div>
            <p className="text-sm text-gray-500 mt-1">ATS 适配分数</p>
          </div>
        )}

        {result && (
          <div className="mt-4">
            <label className="text-sm font-medium text-gray-700 mb-1 block">优化结果</label>
            <div className="border rounded-lg p-3 bg-gray-50 text-sm whitespace-pre-wrap max-h-64 overflow-auto">
              {result}
            </div>
            <Button onClick={() => onApply(result)} size="sm" className="mt-2 w-full bg-blue-500 hover:bg-blue-600">
              应用优化结果
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

export default function EditorPage() {
  const params = useParams()
  const router = useRouter()
  const [resume, setResume] = useState<ResumeData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('edit')
  const [showAIPanel, setShowAIPanel] = useState(false)
  const [targetJob, setTargetJob] = useState('')
  const [editingSection, setEditingSection] = useState<Section | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    }
    fetchResume()
  }, [params.id])

  const fetchResume = async () => {
    try {
      const res = await axios.get(`/api/v1/resumes/${params.id}`)
      setResume(res.data.data)
    } catch (err: any) {
      if (err.response?.status === 401) {
        router.push('/auth')
      } else {
        toast.error('加载失败')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!resume) return
    setSaving(true)
    try {
      await axios.put(`/api/v1/resumes/${params.id}`, { 
        title: resume.title,
        content: resume.content 
      })
      toast.success('保存成功')
    } catch (err) {
      toast.error('保存失败')
    } finally {
      setSaving(false)
    }
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (over && active.id !== over.id && resume) {
      const oldIndex = resume.content.sections.findIndex(s => s.id === active.id)
      const newIndex = resume.content.sections.findIndex(s => s.id === over.id)
      setResume({
        ...resume,
        content: {
          ...resume.content,
          sections: arrayMove(resume.content.sections, oldIndex, newIndex)
        }
      })
    }
  }

  const addSection = (type: Section['type']) => {
    const sectionTemplates: Record<string, Section> = {
      basic: { id: Date.now().toString(), type: 'basic', title: '基本信息', items: [{ name: '', phone: '', email: '', location: '', jobTitle: '' }] },
      experience: { id: Date.now().toString(), type: 'experience', title: '工作经历', items: [] },
      education: { id: Date.now().toString(), type: 'education', title: '教育经历', items: [] },
      project: { id: Date.now().toString(), type: 'project', title: '项目经历', items: [] },
      skill: { id: Date.now().toString(), type: 'skill', title: '专业技能', items: [] },
      custom: { id: Date.now().toString(), type: 'custom', title: '自定义板块', items: [] },
    }
    setResume({
      ...resume!,
      content: {
        ...resume!.content,
        sections: [...resume!.content.sections, sectionTemplates[type]]
      }
    })
    toast.success('已添加' + sectionTemplates[type].title)
  }

  const deleteSection = (id: string) => {
    const section = resume?.content.sections.find(s => s.id === id)
    setResume({
      ...resume!,
      content: {
        ...resume!.content,
        sections: resume!.content.sections.filter(s => s.id !== id)
      }
    })
    toast.success('已删除' + section?.title)
  }

  const updateSection = (id: string, items: any[]) => {
    setResume({
      ...resume!,
      content: {
        ...resume!.content,
        sections: resume!.content.sections.map(s => 
          s.id === id ? { ...s, items } : s
        )
      }
    })
    setEditingSection(null)
    toast.success('保存成功')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-blue-500 mx-auto mb-4" />
          <p className="text-gray-500">加载中...</p>
        </div>
      </div>
    )
  }

  if (!resume) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">简历不存在</h2>
          <p className="text-gray-500 mb-6">该简历可能已被删除或您没有访问权限</p>
          <Button onClick={() => router.push('/dashboard')} className="bg-blue-500 hover:bg-blue-600">
            返回列表
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部工具栏 */}
      <header className="sticky top-0 z-40 w-full border-b bg-white shadow-sm">
        <div className="flex items-center justify-between px-4 h-16">
          <div className="flex items-center gap-4">
            <Link 
              href="/dashboard" 
              className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
              <span className="hidden sm:inline">返回</span>
            </Link>
            <div className="h-6 w-px bg-gray-200" />
            <input
              type="text"
              value={resume.title}
              onChange={(e) => setResume({ ...resume, title: e.target.value })}
              className="text-lg font-semibold bg-transparent border-none outline-none focus:ring-0 w-48"
              placeholder="简历标题"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              variant={showAIPanel ? "default" : "outline"} 
              size="sm" 
              onClick={() => setShowAIPanel(!showAIPanel)}
              className={showAIPanel ? "bg-blue-500 hover:bg-blue-600" : ""}
            >
              <Wand2 className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">AI优化</span>
            </Button>
            <Button variant="outline" size="sm">
              <Eye className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">预览</span>
            </Button>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">导出PDF</span>
            </Button>
            <Button 
              size="sm" 
              onClick={handleSave} 
              disabled={saving} 
              className="bg-blue-500 hover:bg-blue-600 min-w-[80px]"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Save className="h-4 w-4 mr-1" />
                  保存
                </>
              )}
            </Button>
          </div>
        </div>
      </header>

      <div className="flex h-[calc(100vh-64px)]">
        {/* 左侧编辑区 */}
        <div className={`flex-1 overflow-auto p-6 transition-all ${showAIPanel ? 'mr-80' : ''}`}>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-6">
              <TabsTrigger value="edit">内容编辑</TabsTrigger>
              <TabsTrigger value="style">样式设置</TabsTrigger>
            </TabsList>

            <TabsContent value="edit" className="space-y-4">
              {resume.content.sections.length === 0 ? (
                <div className="text-center py-16">
                  <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">开始创建你的简历</h3>
                  <p className="text-gray-500 mb-6">点击下方按钮添加板块</p>
                </div>
              ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  <SortableContext items={resume.content.sections.map(s => s.id)} strategy={verticalListSortingStrategy}>
                    {resume.content.sections.map((section) => (
                      <SortableSection
                        key={section.id}
                        section={section}
                        onEdit={setEditingSection}
                        onDelete={deleteSection}
                      />
                    ))}
                  </SortableContext>
                </DndContext>
              )}

              {/* 添加板块 */}
              <div className="border-2 border-dashed rounded-xl p-6 bg-white">
                <p className="text-sm text-gray-500 mb-4 text-center">添加新板块</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {[
                    { type: 'basic' as const, label: '基本信息', icon: User, emoji: '👤' },
                    { type: 'experience' as const, label: '工作经历', icon: Briefcase, emoji: '💼' },
                    { type: 'education' as const, label: '教育经历', icon: GraduationCap, emoji: '🎓' },
                    { type: 'project' as const, label: '项目经历', icon: Rocket, emoji: '🚀' },
                    { type: 'skill' as const, label: '专业技能', icon: Zap, emoji: '⚡' },
                    { type: 'custom' as const, label: '自定义', icon: Edit2, emoji: '📝' },
                  ].map(({ type, label, emoji }) => (
                    <Button 
                      key={type} 
                      variant="outline" 
                      size="sm" 
                      onClick={() => addSection(type)}
                      className="hover:border-blue-500 hover:text-blue-500"
                    >
                      <span className="mr-1">{emoji}</span>
                      {label}
                    </Button>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="style">
              <div className="bg-white rounded-xl border p-6">
                <h3 className="font-semibold mb-4">模板选择</h3>
                <p className="text-gray-500 text-sm">模板选择功能开发中，敬请期待...</p>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* 右侧 AI 面板 */}
        {showAIPanel && (
          <div className="fixed right-0 top-16 bottom-0 w-80 border-l bg-white shadow-xl z-30">
            <button
              onClick={() => setShowAIPanel(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"
            >
              <X className="h-5 w-5" />
            </button>
            <AIPanel
              content={editingSection?.items}
              targetJob={targetJob}
              setTargetJob={setTargetJob}
              onApply={(optimized) => {
                toast.success('已应用优化结果')
                setShowAIPanel(false)
              }}
            />
          </div>
        )}
      </div>

      {/* 区块编辑弹窗 */}
      {editingSection && (
        <SectionEditor
          section={editingSection}
          onSave={(items) => updateSection(editingSection.id, items)}
          onClose={() => setEditingSection(null)}
        />
      )}
    </div>
  )
}
