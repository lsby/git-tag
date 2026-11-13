import { JSON参数解析插件, 常用接口返回器, 接口, 接口逻辑 } from '@lsby/net-core'
import { Left, Right } from '@lsby/ts-fp-data'
import { z } from 'zod'
import { kysely插件 } from '../../../../global/plugin'
import { 检查登录 } from '../../../../interface-logic/check/check-login-jwt'

let 接口路径 = '/api/project/repo/update-info' as const
let 接口方法 = 'post' as const

let 接口逻辑实现 = 接口逻辑
  .空逻辑()
  .绑定(检查登录)
  .绑定(
    接口逻辑.构造(
      [
        new JSON参数解析插件(
          z.object({
            id: z.string(),
            full_name: z
              .string()
              .min(1)
              .regex(/^[A-Za-z0-9_.-]+$/)
              .optional(),
            description: z.string().optional(),
            is_private: z.boolean().optional(),
          }),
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
          .selectAll()
          .where('id', '=', 参数.json.id)
          .where('user_id', '=', 用户id)
          .executeTakeFirst()
        if (仓库 === undefined) return new Left('仓库不存在' as const)

        let 配置 = await 数据库
          .selectFrom('git_provider_config')
          .selectAll()
          .where('id', '=', 仓库.provider_id)
          .where('user_id', '=', 用户id)
          .where('provider_type', '=', 'GitHub')
          .executeTakeFirst()
        if (配置 === undefined) return new Left('服务商配置不存在' as const)

        let 名称部分 = 仓库.full_name.split('/')
        let 所有者 = 名称部分[0]
        let 旧名称 = 名称部分[1]
        if (名称部分.length !== 2 || 所有者 === undefined || 所有者 === '' || 旧名称 === undefined || 旧名称 === '') {
          throw new Error('仓库完整名称无效')
        }
        let 响应 = await fetch(
          `https://api.github.com/repos/${encodeURIComponent(所有者)}/${encodeURIComponent(旧名称)}`,
          {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${配置.token}`,
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              name: 参数.json.full_name,
              description: 参数.json.description,
              private: 参数.json.is_private,
            }),
          },
        )
        if (响应.status !== 200) {
          await _log.error('GitHub API 错误:', await 响应.text())
          return new Left('同步到 GitHub 失败' as const)
        }
        let 结果 = z
          .object({
            name: z
              .string()
              .min(1)
              .regex(/^[A-Za-z0-9_.-]+$/),
            full_name: z.string().min(1),
            html_url: z.string().url(),
            description: z.string().nullable(),
            private: z.boolean(),
          })
          .parse(await 响应.json())
        if (结果.full_name.toLowerCase() !== `${所有者}/${结果.name}`.toLowerCase()) {
          throw new Error('GitHub 返回的仓库名称与所有者不一致')
        }
        await 数据库
          .updateTable('git_repo')
          .set({
            full_name: 结果.full_name,
            url: 结果.html_url,
            description: 结果.description ?? '',
            is_private: 结果.private ? 1 : 0,
          })
          .where('id', '=', 参数.json.id)
          .where('user_id', '=', 用户id)
          .execute()
        return new Right({ success: true, ...结果 })
      },
    ),
  )

let 接口错误类型描述 = z.enum(['未登录', '用户不存在', '仓库不存在', '服务商配置不存在', '同步到 GitHub 失败'])
let 接口正确类型描述 = z.object({
  success: z.boolean(),
  name: z.string(),
  full_name: z.string(),
  html_url: z.string(),
  description: z.string().nullable(),
  private: z.boolean(),
})
export default new 接口(接口路径, 接口方法, 接口逻辑实现, new 常用接口返回器(接口错误类型描述, 接口正确类型描述))
