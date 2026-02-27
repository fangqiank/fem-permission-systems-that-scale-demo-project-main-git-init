// ============================================
// 核心类型定义
// ============================================

/**
 * 用户角色类型
 */
export type Role = 'viewer' | 'editor' | 'author' | 'admin'

/**
 * 扩展角色类型（允许自定义）
 */
export type CustomRole = string

/**
 * 权限操作类型
 */
export type Action = 'create' | 'read' | 'update' | 'delete' | 'list'

/**
 * 扩展操作类型（允许自定义）
 */
export type CustomAction = string

/**
 * 资源类型
 */
export type Resource = 'project' | 'document' | 'user'

/**
 * 扩展资源类型（允许自定义）
 */
export type CustomResource = string

/**
 * 用户信息接口
 */
export interface User {
  id: string
  name: string
  email: string
  role: Role | CustomRole
  department?: string
  [key: string]: any // 允许扩展属性
}

/**
 * 资源接口
 */
export interface ResourceEntity {
  id: string
  ownerId?: string
  department?: string | null
  isLocked?: boolean
  status?: string
  [key: string]: any // 允许扩展属性
}

/**
 * 权限上下文 - 用于传递额外的检查信息
 */
export interface PermissionContext {
  resource?: ResourceEntity
  resourceType?: Resource | CustomResource
  [key: string]: any
}

/**
 * 权限检查结果
 */
export interface PermissionResult {
  allowed: boolean
  reason?: string
  rule?: string // 匹配的规则名称
}

/**
 * 角色层次配置
 */
export interface RoleLevelConfig {
  level: number
}

/**
 * 基于角色的权限配置
 */
export interface RolePermissions {
  [role: string]: Action[] | CustomAction[]
}

/**
 * 属性检查函数类型
 */
export type AttributeChecker = (
  user: User,
  resource: ResourceEntity,
  ctx?: PermissionContext
) => boolean | Promise<boolean>

/**
 * 基于属性的权限配置
 */
export interface AttributePermissions {
  [attributeName: string]: AttributeChecker
}

/**
 * 自定义权限规则
 */
export interface CustomRule {
  [action: string]: (
    user: User,
    resource: ResourceEntity,
    ctx?: PermissionContext
  ) => boolean | Promise<boolean>
}

/**
 * 单个资源的权限配置
 */
export interface ResourcePermissions {
  roles?: RolePermissions
  attributes?: AttributePermissions
  custom?: CustomRule
}

/**
 * 权限配置接口
 */
export interface PermissionConfig {
  roles: {
    [role: string]: RoleLevelConfig
  }
  resources: {
    [resource: string]: ResourcePermissions
  }
}

/**
 * 权限引擎接口
 */
export interface IPermissionEngine {
  /**
   * 检查用户是否有权限执行操作
   */
  can(
    user: User | null,
    action: Action | CustomAction,
    resource: Resource | CustomResource,
    ctx?: PermissionContext
  ): Promise<PermissionResult>

  /**
   * 检查多个权限（返回第一个失败的结果或成功）
   */
  canAll(
    user: User | null,
    checks: Array<{
      action: Action | CustomAction
      resource: Resource | CustomResource
      ctx?: PermissionContext
    }>
  ): Promise<PermissionResult>

  /**
   * 过滤数组，只返回用户有权限的项目
   */
  filter<T extends ResourceEntity>(
    user: User | null,
    items: T[],
    action: Action | CustomAction,
    resourceType: Resource | CustomResource
  ): Promise<T[]>

  /**
   * 更新配置
   */
  updateConfig(config: Partial<PermissionConfig>): void

  /**
   * 获取当前配置
   */
  getConfig(): PermissionConfig
}
