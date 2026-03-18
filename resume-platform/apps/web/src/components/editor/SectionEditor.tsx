'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { X, Plus, Trash2, GripVertical } from 'lucide-react'

// 区块编辑弹窗
interface SectionEditorProps {
  section: {
    id: string
    type: string
    title: string
    items: any[]
  }
  onSave: (items: any[]) => void
  onClose: () => void
}

export function SectionEditor({ section, onSave, onClose }: SectionEditorProps) {
  const [items, setItems] = useState(section.items)

  const updateItem = (index: number, field: string, value: string) => {
    const newItems = [...items]
    newItems[index] = { ...newItems[index], [field]: value }
    setItems(newItems)
  }

  const addItem = () => {
    const newItem = getEmptyItem(section.type)
    setItems([...items, newItem])
  }

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-2xl max-h-[90vh] bg-white rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">{section.title}</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-4 overflow-auto max-h-[calc(90vh-140px)]">
          {section.type === 'basic' && (
            <BasicInfoEditor items={items} updateItem={updateItem} />
          )}
          {section.type === 'experience' && (
            <ExperienceEditor items={items} updateItem={updateItem} removeItem={removeItem} addItem={addItem} />
          )}
          {section.type === 'education' && (
            <EducationEditor items={items} updateItem={updateItem} removeItem={removeItem} addItem={addItem} />
          )}
          {section.type === 'project' && (
            <ProjectEditor items={items} updateItem={updateItem} removeItem={removeItem} addItem={addItem} />
          )}
          {section.type === 'skill' && (
            <SkillEditor items={items} updateItem={updateItem} removeItem={removeItem} addItem={addItem} />
          )}
          {section.type === 'custom' && (
            <CustomEditor items={items} updateItem={updateItem} removeItem={removeItem} addItem={addItem} />
          )}
        </div>

        <div className="flex items-center justify-end gap-2 p-4 border-t bg-gray-50">
          <Button variant="outline" onClick={onClose}>取消</Button>
          <Button onClick={() => onSave(items)} className="bg-blue-500 hover:bg-blue-600">保存</Button>
        </div>
      </div>
    </div>
  )
}

// 基本信息
function BasicInfoEditor({ items, updateItem }: { items: any[]; updateItem: (i: number, f: string, v: string) => void }) {
  const info = items[0] || {}
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>姓名</Label>
          <Input value={info.name || ''} onChange={(e) => updateItem(0, 'name', e.target.value)} placeholder="请输入姓名" />
        </div>
        <div>
          <Label>求职意向</Label>
          <Input value={info.jobTitle || ''} onChange={(e) => updateItem(0, 'jobTitle', e.target.value)} placeholder="如：产品经理" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>手机号</Label>
          <Input value={info.phone || ''} onChange={(e) => updateItem(0, 'phone', e.target.value)} placeholder="请输入手机号" />
        </div>
        <div>
          <Label>邮箱</Label>
          <Input value={info.email || ''} onChange={(e) => updateItem(0, 'email', e.target.value)} placeholder="请输入邮箱" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>现居地</Label>
          <Input value={info.location || ''} onChange={(e) => updateItem(0, 'location', e.target.value)} placeholder="如：北京市朝阳区" />
        </div>
        <div>
          <Label>工作年限</Label>
          <Input value={info.experience || ''} onChange={(e) => updateItem(0, 'experience', e.target.value)} placeholder="如：3年" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>最高学历</Label>
          <Input value={info.education || ''} onChange={(e) => updateItem(0, 'education', e.target.value)} placeholder="如：本科" />
        </div>
        <div>
          <Label>个人网站</Label>
          <Input value={info.website || ''} onChange={(e) => updateItem(0, 'website', e.target.value)} placeholder="如：GitHub/博客链接" />
        </div>
      </div>
      <div>
        <Label>个人简介</Label>
        <textarea
          value={info.summary || ''}
          onChange={(e) => updateItem(0, 'summary', e.target.value)}
          placeholder="用2-3句话介绍自己的核心竞争力"
          className="w-full min-h-[100px] px-3 py-2 border rounded-lg text-sm resize-none"
        />
      </div>
    </div>
  )
}

// 工作经历
function ExperienceEditor({ items, updateItem, removeItem, addItem }: any) {
  return (
    <div className="space-y-6">
      {items.map((item: any, index: number) => (
        <div key={index} className="relative border rounded-lg p-4">
          {items.length > 1 && (
            <Button variant="ghost" size="sm" className="absolute top-2 right-2 text-red-500" onClick={() => removeItem(index)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <Label>公司名称</Label>
              <Input value={item.company || ''} onChange={(e) => updateItem(index, 'company', e.target.value)} placeholder="请输入公司名称" />
            </div>
            <div>
              <Label>职位</Label>
              <Input value={item.position || ''} onChange={(e) => updateItem(index, 'position', e.target.value)} placeholder="请输入职位" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <Label>入职时间</Label>
              <Input value={item.startDate || ''} onChange={(e) => updateItem(index, 'startDate', e.target.value)} placeholder="如：2022.03" />
            </div>
            <div>
              <Label>离职时间</Label>
              <Input value={item.endDate || ''} onChange={(e) => updateItem(index, 'endDate', e.target.value)} placeholder="如：2024.06 或 在职" />
            </div>
          </div>
          <div>
            <Label>工作内容（每行一条，可使用 STAR 法则）</Label>
            <textarea
              value={item.description || ''}
              onChange={(e) => updateItem(index, 'description', e.target.value)}
              placeholder="- 负责xx产品的xx功能，从0到1搭建...
- 带领团队完成xx项目，提升效率xx%...
- 获得xx奖项/认可..."
              className="w-full min-h-[120px] px-3 py-2 border rounded-lg text-sm resize-none"
            />
          </div>
        </div>
      ))}
      <Button variant="outline" onClick={addItem} className="w-full">
        <Plus className="h-4 w-4 mr-2" /> 添加工作经历
      </Button>
    </div>
  )
}

// 教育经历
function EducationEditor({ items, updateItem, removeItem, addItem }: any) {
  return (
    <div className="space-y-6">
      {items.map((item: any, index: number) => (
        <div key={index} className="relative border rounded-lg p-4">
          {items.length > 1 && (
            <Button variant="ghost" size="sm" className="absolute top-2 right-2 text-red-500" onClick={() => removeItem(index)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <Label>学校名称</Label>
              <Input value={item.school || ''} onChange={(e) => updateItem(index, 'school', e.target.value)} placeholder="请输入学校名称" />
            </div>
            <div>
              <Label>专业</Label>
              <Input value={item.major || ''} onChange={(e) => updateItem(index, 'major', e.target.value)} placeholder="请输入专业" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <Label>学历</Label>
              <Input value={item.degree || ''} onChange={(e) => updateItem(index, 'degree', e.target.value)} placeholder="本科/硕士/博士" />
            </div>
            <div>
              <Label>入学时间</Label>
              <Input value={item.startDate || ''} onChange={(e) => updateItem(index, 'startDate', e.target.value)} placeholder="如：2018.09" />
            </div>
            <div>
              <Label>毕业时间</Label>
              <Input value={item.endDate || ''} onChange={(e) => updateItem(index, 'endDate', e.target.value)} placeholder="如：2022.06" />
            </div>
          </div>
          <div>
            <Label>在校经历（选填）</Label>
            <textarea
              value={item.activities || ''}
              onChange={(e) => updateItem(index, 'activities', e.target.value)}
              placeholder="社团活动、竞赛获奖、科研项目等..."
              className="w-full min-h-[80px] px-3 py-2 border rounded-lg text-sm resize-none"
            />
          </div>
        </div>
      ))}
      <Button variant="outline" onClick={addItem} className="w-full">
        <Plus className="h-4 w-4 mr-2" /> 添加教育经历
      </Button>
    </div>
  )
}

// 项目经历
function ProjectEditor({ items, updateItem, removeItem, addItem }: any) {
  return (
    <div className="space-y-6">
      {items.map((item: any, index: number) => (
        <div key={index} className="relative border rounded-lg p-4">
          {items.length > 1 && (
            <Button variant="ghost" size="sm" className="absolute top-2 right-2 text-red-500" onClick={() => removeItem(index)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <Label>项目名称</Label>
              <Input value={item.name || ''} onChange={(e) => updateItem(index, 'name', e.target.value)} placeholder="请输入项目名称" />
            </div>
            <div>
              <Label>担任角色</Label>
              <Input value={item.role || ''} onChange={(e) => updateItem(index, 'role', e.target.value)} placeholder="如：核心开发/负责人" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <Label>开始时间</Label>
              <Input value={item.startDate || ''} onChange={(e) => updateItem(index, 'startDate', e.target.value)} placeholder="如：2023.01" />
            </div>
            <div>
              <Label>结束时间</Label>
              <Input value={item.endDate || ''} onChange={(e) => updateItem(index, 'endDate', e.target.value)} placeholder="如：2023.06 或 进行中" />
            </div>
          </div>
          <div className="mb-4">
            <Label>技术栈（用逗号分隔）</Label>
            <Input value={item.tech || ''} onChange={(e) => updateItem(index, 'tech', e.target.value)} placeholder="如：React, Node.js, PostgreSQL" />
          </div>
          <div>
            <Label>项目描述（含背景、职责、成果）</Label>
            <textarea
              value={item.description || ''}
              onChange={(e) => updateItem(index, 'description', e.target.value)}
              placeholder="项目背景：...
个人职责：...
项目成果：..."
              className="w-full min-h-[120px] px-3 py-2 border rounded-lg text-sm resize-none"
            />
          </div>
        </div>
      ))}
      <Button variant="outline" onClick={addItem} className="w-full">
        <Plus className="h-4 w-4 mr-2" /> 添加项目经历
      </Button>
    </div>
  )
}

// 专业技能
function SkillEditor({ items, updateItem, removeItem, addItem }: any) {
  return (
    <div className="space-y-4">
      {items.map((item: any, index: number) => (
        <div key={index} className="flex items-center gap-2">
          <Input
            value={item.name || ''}
            onChange={(e) => updateItem(index, 'name', e.target.value)}
            placeholder="如：JavaScript、React、Node.js"
            className="flex-1"
          />
          <select
            value={item.level || ''}
            onChange={(e) => updateItem(index, 'level', e.target.value)}
            className="w-32 px-3 py-2 border rounded-lg text-sm"
          >
            <option value="">熟练度</option>
            <option value="精通">精通</option>
            <option value="熟练">熟练</option>
            <option value="了解">了解</option>
          </select>
          {items.length > 1 && (
            <Button variant="ghost" size="sm" onClick={() => removeItem(index)} className="text-red-500">
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      ))}
      <Button variant="outline" onClick={addItem} className="w-full">
        <Plus className="h-4 w-4 mr-2" /> 添加技能
      </Button>
    </div>
  )
}

// 自定义板块
function CustomEditor({ items, updateItem, removeItem, addItem }: any) {
  return (
    <div className="space-y-4">
      {items.map((item: any, index: number) => (
        <div key={index} className="border rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <Input
              value={item.title || ''}
              onChange={(e) => updateItem(index, 'title', e.target.value)}
              placeholder="标题"
              className="font-medium"
            />
            {items.length > 1 && (
              <Button variant="ghost" size="sm" onClick={() => removeItem(index)} className="text-red-500">
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
          <textarea
            value={item.content || ''}
            onChange={(e) => updateItem(index, 'content', e.target.value)}
            placeholder="自由填写内容..."
            className="w-full min-h-[80px] px-3 py-2 border rounded-lg text-sm resize-none"
          />
        </div>
      ))}
      <Button variant="outline" onClick={addItem} className="w-full">
        <Plus className="h-4 w-4 mr-2" /> 添加内容
      </Button>
    </div>
  )
}

// 获取空项模板
function getEmptyItem(type: string): any {
  const templates: Record<string, any> = {
    basic: { name: '', phone: '', email: '', location: '', jobTitle: '', experience: '', education: '', website: '', summary: '' },
    experience: { company: '', position: '', startDate: '', endDate: '', description: '' },
    education: { school: '', major: '', degree: '', startDate: '', endDate: '', activities: '' },
    project: { name: '', role: '', startDate: '', endDate: '', tech: '', description: '' },
    skill: { name: '', level: '' },
    custom: { title: '', content: '' },
  }
  return templates[type] || {}
}
