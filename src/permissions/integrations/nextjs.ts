// ============================================
// Next.js 集成
// ============================================

import type {
  User,
  Action,
  Resource,
  PermissionContext,
  CustomAction,
} from '../core/types'
import { getPermissionEngine } from '../core/engine'

/**
 * 权限检查失败错误
 */
export class PermissionDeniedError extends Error {
  constructor(
    public action: Action | CustomAction,
    public resource: Resource | string,
    message?: string
  ) {
    super(
      message || `Permission denied: cannot "${action}" on "${resource}"`
    )
    this.name = 'PermissionDeniedError'
  }
}

/**
 * 检查权限并抛出异常（用于 Server Actions）
 */
export async function requirePermission(
  user: User | null,
  action: Action | CustomAction,
  resource: Resource | string,
  ctx?: PermissionContext
): Promise<void> {
  const engine = getPermissionEngine()
  const result = await engine.can(user, action, resource, ctx)

  if (!result.allowed) {
    throw new PermissionDeniedError(action, resource, result.reason)
  }
}

/**
 * Server Action 权限装饰器工厂
 * 注意：TypeScript 装饰器目前是实验性功能
 * 这里使用高阶函数作为替代方案
 */
export function withPermission<T extends (...args: any[]) => Promise<any>>(
  action: Action | CustomAction,
  resource: Resource | string,
  getContext?: (...args: Parameters<T>) => PermissionContext | Promise<PermissionContext>,
  handler: T
): T {
  return (async (...args: Parameters<T>) => {
    // 从第一个参数获取用户（假设是 Next.js Server Action 约定）
    // 或者从 session 获取
    const { getCurrentUser } = await import('@/lib/session')
    const user = await getCurrentUser()

    const ctx = getContext ? await getContext(...args) : undefined

    await requirePermission(user, action, resource, ctx)

    return handler(...args)
  }) as T
}

/**
 * 创建权限检查的 Server Action 包装器
 */
export function createSecureAction<
  T extends (...args: any[]) => Promise<any>
>(options: {
  action: Action | CustomAction
  resource: Resource | string
  getContext?: (...args: Parameters<T>) => PermissionContext | Promise<PermissionContext>
}) {
  return function <T extends (...args: any[]) => Promise<any>>(handler: T): T {
    return (async (...args: Parameters<T>) => {
      const { getCurrentUser } = await import('@/lib/session')
      const user = await getCurrentUser()

      const ctx = options.getContext
        ? await options.getContext(...args)
        : undefined

      await requirePermission(user, options.action, options.resource, ctx)

      return handler(...args)
    }) as T
  }
}

/**
 * Next.js Middleware 权限检查
 */
export interface MiddlewarePermissionConfig {
  [pathPattern: string]: {
    action?: Action | CustomAction
    resource?: Resource | string
    redirect?: string
  }
}

/**
 * 创建权限检查的中间件辅助函数
 */
export function createPermissionMiddleware(
  config: MiddlewarePermissionConfig
) {
  return async (
    request: Request,
    pathname: string
  ): Promise<{ allowed: boolean; redirect?: string }> => {
    // 查找匹配的路径配置
    const matchedPath = Object.keys(config).find((pattern) => {
      // 简单的通配符匹配
      const regex = new RegExp(
        '^' + pattern.replace(/\*/g, '.*').replace(/:/g, '') + '$'
      )
      return regex.test(pathname)
    })

    if (!matchedPath) {
      return { allowed: true }
    }

    const pathConfig = config[matchedPath]

    // 这里需要从 request 中获取用户信息
    // 由于 Next.js Middleware 的限制，需要从 cookies 或 header 中获取
    // 这里简化处理

    return {
      allowed: false, // 默认拒绝，需要实际实现
      redirect: pathConfig.redirect,
    }
  }
}

/**
 * 服务端组件权限检查 Hook
 */
export async function useServerPermission(
  user: User | null,
  action: Action | CustomAction,
  resource: Resource | string,
  ctx?: PermissionContext
) {
  const engine = getPermissionEngine()
  return engine.can(user, action, resource, ctx)
}

/**
 * 快捷权限检查函数（用于 Server Components）
 */
export async function can(
  user: User | null,
  action: Action | CustomAction,
  resource: Resource | string,
  ctx?: PermissionContext
) {
  const engine = getPermissionEngine()
  const result = await engine.can(user, action, resource, ctx)
  return result.allowed
}

/**
 * 快捷权限检查否定函数
 */
export async function cannot(
  user: User | null,
  action: Action | CustomAction,
  resource: Resource | string,
  ctx?: PermissionContext
) {
  return !(await can(user, action, resource, ctx))
}
