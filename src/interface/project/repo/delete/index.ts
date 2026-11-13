import { JSON参数解析插件, 常用接口返回器, 接口, 接口逻辑 } from '@lsby/net-core'
import { Left, Right } from '@lsby/ts-fp-data'
import { z } from 'zod'
import { kysely插件 } from '../../../../global/plugin'
import { 检查登录 } from '../../../../interface-logic/check/check-login-jwt'

let 接口路径 = '/api/project/repo/delete' as const
let 接口方法 = 'post' as const

let 接口逻辑实现 = 接口逻辑
  .空逻辑()
  .绑定(检查登录)
  .绑定(
    接口逻辑.构造(
      [
        new JSON参数解析插件(
          z.object({ id: z.string(), deleteRemote: z.boolean(), confirmationFullName: z.string().optional() }),
          {},
        ),
        kysely插件,
      ],
      async (参数, 逻辑附加参数, 请求附加参数) => {
        let _log = 请求附加参数.log.extend(接口路径)
        let 用户id = 逻辑附加参数.userId
        let 数据库 = 参数.kysely.获得句柄()
        let 仓库 = await 数据库
          .selectFrom('git_repo')
          .where('id', '=', 参数.json.id)
          .where('user_id', '=', 用户id)
          .selectAll()
          .executeTakeFirst()
        if (仓库 === undefined) return new Left('仓库不存在' as const)

        if (参数.json.deleteRemote === true) {
          if (参数.json.confirmationFullName !== 仓库.full_name) return new Left('确认的仓库名称不匹配' as const)
          let 配置 = await 数据库
            .selectFrom('git_provider_config')
            .where('id', '=', 仓库.provider_id)
            .where('user_id', '=', 用户id)
            .where('provider_type', '=', 'GitHub')
            .selectAll()
            .executeTakeFirst()
          if (配置 === undefined) return new Left('服务商配置不存在' as const)
          let 名称部分 = 仓库.full_name.split('/')
          let 所有者 = 名称部分[0]
          let 名称 = 名称部分[1]
          if (名称部分.length !== 2 || 所有者 === undefined || 所有者 === '' || 名称 === undefined || 名称 === '') {
            throw new Error('仓库完整名称无效')
          }
          let 响应 = await fetch(
            `https://api.github.com/repos/${encodeURIComponent(所有者)}/${encodeURIComponent(名称)}`,
            {
              method: 'DELETE',
              headers: {
                Authorization: `Bearer ${配置.token}`,
                Accept: 'application/vnd.github+json',
                'X-GitHub-Api-Version': '2022-11-28',
              },
            },
          )
          if (响应.status !== 204) {
            await _log.error('GitHub API 删除失败:', await 响应.text())
            return new Left('删除远程仓库失败，请检查 Token 是否具有 delete_repo 权限' as const)
          }
        }
        await 数据库.deleteFrom('git_repo').where('id', '=', 参数.json.id).where('user_id', '=', 用户id).execute()
        return new Right({ success: true })
      },
    ),
  )

let 接口错误类型描述 = z.enum([
  '未登录',
  '用户不存在',
  '仓库不存在',
  '服务商配置不存在',
  '确认的仓库名称不匹配',
  '删除远程仓库失败，请检查 Token 是否具有 delete_repo 权限',
])
let 接口正确类型描述 = z.object({ success: z.boolean() })
export default new 接口(接口路径, 接口方法, 接口逻辑实现, new 常用接口返回器(接口错误类型描述, 接口正确类型描述))
