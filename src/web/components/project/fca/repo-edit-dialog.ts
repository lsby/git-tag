import { API管理器 } from '../../../global/manager/api-manager'
import { 显示模态框 } from '../../../global/manager/modal-manager'
import { 成功提示, 错误提示 } from '../../../global/manager/toast-manager'
import { 创建元素 } from '../../../global/tools/create-element'
import { 主要按钮, 普通按钮 } from '../../general/base/base-button'
import { 普通输入框 } from '../../general/form/form-input'
import { 仓库卡片数据 } from './repo-card'

export function 展示编辑仓库弹窗(仓库: 仓库卡片数据, 保存后: (数据: 仓库卡片数据) => void): void {
  let [所有者, 原名称] = 仓库.fullName.split('/')
  if (所有者 === undefined || 原名称 === undefined) throw new Error('仓库完整名称无效')
  let 容器 = 创建元素('div', { style: { display: 'flex', flexDirection: 'column', gap: '16px' } })
  let 名称 = new 普通输入框({ 值: 原名称, 可访问名称: '仓库名称' })
  let 简介 = new 普通输入框({ 值: 仓库.description, 可访问名称: '仓库简介' })
  容器.append(
    创建元素('div', { textContent: `所有者：${所有者}` }),
    创建元素('div', { textContent: '仓库名称' }),
    名称,
    创建元素('div', { textContent: '仓库简介（留空可清除）' }),
    简介,
    创建元素('div', {
      textContent: '保存会直接修改 GitHub 仓库；修改名称会改变仓库地址。',
      style: { color: 'var(--次要文字颜色)' },
    }),
  )
  let 按钮行 = 创建元素('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: '8px' } })
  let 取消 = new 普通按钮({ 文本: '取消', 点击处理函数: async (): Promise<void> => await 句柄.关闭() })
  let 保存 = new 主要按钮({
    文本: '保存到 GitHub',
    点击处理函数: async (): Promise<void> => {
      let 新名称 = 名称.获得值().trim()
      if (/^[\w.-]+$/.test(新名称) === false || 新名称 === '.' || 新名称 === '..' || 新名称.length > 100) {
        错误提示('仓库名称须为 1 到 100 个英文字母、数字、短横线、下划线或点，不能为单独的点')
        return
      }
      取消.设置禁用(true)
      try {
        let 结果 = await API管理器.请求postJson并处理错误('/api/project/repo/update-info', {
          id: 仓库.id,
          full_name: 新名称,
          description: 简介.获得值(),
        })
        仓库.fullName = 结果.full_name
        仓库.url = 结果.html_url
        仓库.description = 结果.description ?? ''
        仓库.isPrivate = 结果.private
        保存后(仓库)
        成功提示('仓库已更新到 GitHub')
        await 句柄.关闭()
      } finally {
        取消.设置禁用(false)
      }
    },
  })
  按钮行.append(取消, 保存)
  容器.append(按钮行)
  let 句柄 = 显示模态框({ 标题: '编辑仓库', 可关闭: true, 宽度: 'min(500px, calc(100vw - 32px))' }, 容器)
}
