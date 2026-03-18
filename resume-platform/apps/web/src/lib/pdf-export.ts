import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

/**
 * 将 HTML 元素导出为 PDF
 * @param element - 要导出的 HTML 元素
 * @param filename - 下载的文件名
 */
export async function exportToPDF(
  element: HTMLElement | null, 
  filename: string = 'resume.pdf'
): Promise<void> {
  if (!element) {
    throw new Error('No element provided')
  }

  // 创建一个临时的克隆元素用于渲染
  const clone = element.cloneNode(true) as HTMLElement
  
  // 设置克隆元素的样式以确保正确渲染
  clone.style.width = '210mm' // A4 宽度
  clone.style.minHeight = '297mm' // A4 高度
  clone.style.position = 'absolute'
  clone.style.left = '-9999px'
  clone.style.top = '0'
  clone.style.backgroundColor = '#ffffff'
  clone.style.padding = '20px'
  
  // 将克隆元素添加到 DOM 中
  document.body.appendChild(clone)
  
  try {
    // 使用 html2canvas 渲染
    const canvas = await html2canvas(clone, {
      scale: 2, // 提高分辨率
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
    })
    
    // 创建 PDF
    const imgWidth = 210 // A4 宽度 (mm)
    const pageHeight = 297 // A4 高度 (mm)
    const imgHeight = (canvas.height * imgWidth) / canvas.width
    
    const pdf = new jsPDF('p', 'mm', 'a4')
    
    // 如果内容超过一页，处理多页
    let heightLeft = imgHeight
    let position = 0
    
    pdf.addImage(
      canvas.toDataURL('image/png'), 
      'PNG', 
      0, 
      position, 
      imgWidth, 
      imgHeight
    )
    
    heightLeft -= pageHeight
    
    while (heightLeft > 0) {
      position = heightLeft - imgHeight
      pdf.addPage()
      pdf.addImage(
        canvas.toDataURL('image/png'), 
        'PNG', 
        0, 
        position, 
        imgWidth, 
        imgHeight
      )
      heightLeft -= pageHeight
    }
    
    // 下载 PDF
    pdf.save(filename)
  } finally {
    // 清理克隆元素
    document.body.removeChild(clone)
  }
}

/**
 * 将 HTML 元素导出为图片
 * @param element - 要导出的 HTML 元素
 * @param filename - 下载的文件名
 * @param format - 图片格式 (png, jpeg)
 */
export async function exportToImage(
  element: HTMLElement | null,
  filename: string = 'resume.png',
  format: 'png' | 'jpeg' = 'png'
): Promise<void> {
  if (!element) {
    throw new Error('No element provided')
  }

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    allowTaint: true,
    backgroundColor: '#ffffff',
    logging: false,
  })

  const link = document.createElement('a')
  link.download = filename
  link.href = canvas.toDataURL(`image/${format}`, 1.0)
  link.click()
}
