// ============================================
// React 组件和 Hooks
// ============================================

'use client'

import { useState, useEffect, type ReactNode } from 'react'
import type {
  User,
  Action,
  Resource,
  PermissionContext,
  CustomAction,
} from '../core/types'

/**
 * 权限检查结果类型
 */
export interface PermissionCheckResult {
  allowed: boolean
  loading: boolean
}

/**
 * usePermission Hook
 * 用于在客户端组件中检查权限
 */
export function usePermission(
  user: User | null,
  action: Action | CustomAction,
  resource: Resource | string,
  ctx?: PermissionContext,
  initialCheck = false
) {
  const [allowed, setAllowed] = useState<boolean>(initialCheck)
  const [loading, setLoading] = useState<boolean>(true)

  useEffect(() => {
    let cancelled = false

    async function checkPermission() {
      setLoading(true)

      try {
        // 调用服务端 API 进行权限检查
        const response = await fetch('/api/permissions/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action,
            resource,
            userId: user?.id,
            ctx,
          }),
        })

        if (!cancelled) {
          if (response.ok) {
            const data = await response.json()
            setAllowed(data.allowed)
          } else {
            setAllowed(false)
          }
        }
      } catch {
        if (!cancelled) {
          setAllowed(false)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    if (user) {
      checkPermission()
    } else {
      setAllowed(false)
      setLoading(false)
    }

    return () => {
      cancelled = true
    }
  }, [user, action, resource, JSON.stringify(ctx)])

  return { allowed, loading }
}

/**
 * Permission 组件属性
 */
export interface PermissionProps {
  user: User | null
  action: Action | CustomAction
  resource: Resource | string
  ctx?: PermissionContext
  fallback?: ReactNode
  children: ReactNode
  initialCheck?: boolean
}

/**
 * Permission 组件
 * 根据权限条件渲染子组件
 */
export function Permission({
  user,
  action,
  resource,
  ctx,
  fallback = null,
  children,
  initialCheck = false,
}: PermissionProps) {
  const { allowed, loading } = usePermission(
    user,
    action,
    resource,
    ctx,
    initialCheck
  )

  if (loading) {
    return fallback
  }

  return allowed ? <>{children}</> : <>{fallback}</>
}

/**
 * MatchPermissions 组件
 * 渲染第一个匹配权限的子组件
 */
export interface MatchPermissionsItem {
  user: User | null
  action: Action | CustomAction
  resource: Resource | string
  ctx?: PermissionContext
  children: ReactNode
}

export interface MatchPermissionsProps {
  items: MatchPermissionsItem[]
  fallback?: ReactNode
}

export function MatchPermissions({
  items,
  fallback = null,
}: MatchPermissionsProps) {
  // 简化实现：使用第一个有权限的项
  // 实际实现可能需要并行检查所有权限
  const [matchedIndex, setMatchedIndex] = useState<number | -1>(-1)
  const [loading, setLoading] = useState<boolean>(true)

  useEffect(() => {
    let cancelled = false

    async function checkPermissions() {
      setLoading(true)

      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        try {
          const response = await fetch('/api/permissions/check', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: item.action,
              resource: item.resource,
              userId: item.user?.id,
              ctx: item.ctx,
            }),
          })

          if (response.ok) {
            const data = await response.json()
            if (data.allowed && !cancelled) {
              setMatchedIndex(i)
              setLoading(false)
              return
            }
          }
        } catch {
          continue
        }
      }

      if (!cancelled) {
        setMatchedIndex(-1)
        setLoading(false)
      }
    }

    checkPermissions()

    return () => {
      cancelled = true
    }
  }, [items])

  if (loading) {
    return <>{fallback}</>
  }

  if (matchedIndex >= 0) {
    return <>{items[matchedIndex].children}</>
  }

  return <>{fallback}</>
}

/**
 * 权限检查按钮
 * 根据权限显示/禁用按钮
 */
export interface PermissionButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  user: User | null
  action: Action | CustomAction
  resource: Resource | string
  ctx?: PermissionContext
  children: ReactNode
  hideWhenDenied?: boolean // 无权限时隐藏而不是禁用
}

export function PermissionButton({
  user,
  action,
  resource,
  ctx,
  children,
  hideWhenDenied = false,
  disabled: propsDisabled,
  ...props
}: PermissionButtonProps) {
  const { allowed, loading } = usePermission(user, action, resource, ctx)

  if (loading) {
    return <button {...props} disabled>
      {children}
    </button>
  }

  if (!allowed && hideWhenDenied) {
    return null
  }

  return (
    <button {...props} disabled={propsDisabled || !allowed}>
      {children}
    </button>
  )
}
