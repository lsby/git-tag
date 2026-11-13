import { 显示模态框 } from '../../../global/manager/modal-manager'
import { 创建元素 } from '../../../global/tools/create-element'
import { 主要按钮, 普通按钮 } from '../../general/base/base-button'
import { 普通输入框 } from '../../general/form/form-input'

export function 显示仓库删除确认(数量: number, 完整名称?: string): Promise<{ 确认: boolean; 同步删除远程: boolean }> {
  return new Promise((resolve) => {
    let 已结束 = false
    let 容器 = 创建元素('div', { style: { display: 'flex', flexDirection: 'column', gap: '16px' } })
    容器.append(
      创建元素('div', {
        textContent: 完整名称 === undefined ? `删除选中的 ${数量} 个仓库记录？` : `删除 ${完整名称}？`,
      }),
      创建元素('div', {
        textContent: '默认只删除软件中的记录，不删除本地克隆文件夹。下次同步时会重新导入；长期不显示请使用“隐藏仓库”。',
        style: { color: 'var(--次要文字颜色)' },
      }),
    )
    let 勾选框 = 创建元素('input', { type: 'checkbox', checked: false })
    let 确认区域 = 创建元素('div', { style: { display: 'none' } })
    let 确认输入 = new 普通输入框({ 占位符: 完整名称 ?? '', 可访问名称: '输入完整仓库名称以确认删除' })
    确认区域.append(
      创建元素('p', {
        textContent: `此操作将删除 GitHub 上的真实仓库。请输入 ${完整名称 ?? ''} 确认。`,
        style: { color: 'var(--错误颜色)' },
      }),
      确认输入,
    )
    if (数量 === 1 && 完整名称 !== undefined) {
      let 标签 = 创建元素('label', { style: { display: 'flex', alignItems: 'center', gap: '8px' } })
      标签.append(勾选框, document.createTextNode('同时删除 GitHub 仓库'))
      容器.append(标签, 确认区域)
    } else {
      容器.append(创建元素('div', { textContent: '批量删除仅处理软件中的记录。' }))
    }
    let 完成 = async (确认: boolean): Promise<void> => {
      if (已结束 === true) return
      if (确认 === true && 勾选框.checked === true && 确认输入.获得值() !== 完整名称) return
      已结束 = true
      await 句柄.关闭()
      resolve({ 确认, 同步删除远程: 确认 === true && 勾选框.checked === true })
    }
    let 确定 = new 主要按钮({
      文本: '删除软件记录',
      自动加载: false,
      点击处理函数: async (): Promise<void> => await 完成(true),
    })
    let 更新确认 = (): void => {
      确认区域.style.display = 勾选框.checked === true ? 'block' : 'none'
      确定.设置文本(勾选框.checked === true ? '同时删除 GitHub 仓库' : '删除软件记录')
      确定.设置禁用(勾选框.checked === true && 确认输入.获得值() !== 完整名称)
    }
    勾选框.onchange = 更新确认
    确认输入.监听发出事件('输入', 更新确认)
    let 按钮行 = 创建元素('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: '8px' } })
    按钮行.append(
      new 普通按钮({ 文本: '取消', 自动加载: false, 点击处理函数: async (): Promise<void> => await 完成(false) }),
      确定,
    )
    容器.append(按钮行)
    let 句柄 = 显示模态框(
      {
        标题: '删除仓库',
        宽度: 'min(500px, calc(100vw - 32px))',
        可关闭: true,
        关闭回调: (): void => {
          if (已结束 === false) {
            已结束 = true
            resolve({ 确认: false, 同步删除远程: false })
          }
        },
      },
      容器,
    )
  })
}
