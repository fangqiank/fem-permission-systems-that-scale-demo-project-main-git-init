# CLAUDE.md

## 项目概述

这是一个基于 Next.js 的文档管理演示应用，用于教学三种权限控制模式：
- **RBAC**（Role-Based Access Control - 角色基础访问控制）
- **ABAC**（Attribute-Based Access Control - 属性基础访问控制）
- **ReBAC**（Relationship-Based Access Control - 关系基础访问控制）

## 技术栈

| 分类 | 技术 |
|------|------|
| 框架 | Next.js 16.1.1 + React 19.2.3 |
| 语言 | TypeScript 5 |
| 数据库 | PostgreSQL + Drizzle ORM 0.45.1 |
| UI | shadcn/ui + Tailwind CSS 4 |
| 表单 | React Hook Form + Zod 4.3.5 |
| 其他 | next-themes, sonner, lucide-react |

## 核心数据模型

### Users（用户）
```typescript
{
  id: uuid
  email: string (unique)
  name: string
  department: string        // 部门
  role: enum                // viewer | editor | author | admin
  createdAt, updatedAt
}
```

### Projects（项目）
```typescript
{
  id: uuid
  name: string
  description: string
  ownerId: uuid (→ User.id)
  department: string | null  // null = 跨部门项目
  createdAt, updatedAt
}
```

### Documents（文档）
```typescript
{
  id: uuid
  title: string
  content: string
  status: enum               // draft | published | archived
  isLocked: boolean
  projectId: uuid (→ Project.id)
  creatorId: uuid (→ User.id)
  lastEditedById: uuid (→ User.id)
  createdAt, updatedAt
}
```

## 项目结构

```
src/
├── actions/           # 服务端操作（Server Actions）
│   ├── auth.ts       # 登录、登出
│   ├── documents.ts  # 文档 CRUD
│   └── projects.ts   # 项目 CRUD
├── app/              # Next.js App Router 页面
│   ├── (dashboard)/  # 仪表板布局组
│   ├── login/        # 登录页
│   └── layout.tsx    # 根布局
├── dal/              # 数据访问层
│   ├── documents/    # 文档查询和变更
│   ├── projects/     # 项目查询和变更
│   └── users/        # 用户查询和变更
├── drizzle/          # 数据库相关
│   ├── schema/       # 实体架构定义
│   ├── db.ts         # 数据库连接
│   └── seed.ts       # 种子数据
├── components/       # React 组件
│   └── ui/          # shadcn/ui 组件
├── schemas/          # Zod 验证模式
├── lib/              # 工具函数
├── hooks/            # 自定义 React Hooks
├── permissions/      # 权限系统模块（可复用）
│   ├── core/         # 核心引擎和类型
│   ├── rbac/         # RBAC 实现
│   ├── abac/         # ABAC 实现
│   ├── rebac/        # ReBAC 实现
│   └── integrations/ # 框架集成（Next.js/React/Drizzle）
└── data/             # 配置
    └── env/          # 环境变量验证
```

## 权限规则

### 项目权限
| 操作 | Viewer | Editor | Author | Admin |
|------|--------|--------|--------|-------|
| 查看项目 | ✅ | ✅ | ✅ | ✅ |
| 创建项目 | ❌ | ❌ | ❌ | ✅ |
| 编辑项目 | ❌ | ❌ | ❌ | ✅ |
| 删除项目 | ❌ | ❌ | ❌ | ✅ |

### 文档权限
| 操作 | Viewer | Editor | Author | Admin |
|------|--------|--------|--------|-------|
| 查看文档 | ✅ | ✅ | ✅ | ✅ |
| 创建文档 | ❌ | ❌ | ✅ | ✅ |
| 编辑文档 | ❌ | ✅ | ✅ | ✅ |
| 删除文档 | ❌ | ❌ | ❌ | ✅ |

## 部门隔离规则

1. 用户只能看到**自己部门**的项目
2. `department: null` 的项目对所有用户可见（跨部门项目）
3. 所有操作都需要认证（Cookie-based 会话）
4. 会话有效期：7 天

## 认证机制

- 基于 Cookie 的会话管理
- Cookie 名称：`session_user_id`
- 安全设置：HTTP-only、Secure、SameSite=lax
- 核心函数：`getCurrentUser()` - 获取当前登录用户

## 关键文件说明

| 文件 | 作用 |
|------|------|
| `src/lib/session.ts` | 会话管理核心逻辑 |
| `src/actions/auth.ts` | 认证相关 Server Actions |
| `src/actions/documents.ts` | 文档 CRUD 操作 |
| `src/actions/projects.ts` | 项目 CRUD 操作 |
| `src/dal/**/*.ts` | 数据访问层，封装数据库操作 |
| `src/drizzle/schema/*.ts` | 数据库表结构定义 |
| `src/data/env/server.ts` | 环境变量验证 |

## 架构模式

- **分层架构**：Action → DAL → Database
- **Server Components**：优先使用 React Server Components
- **类型安全**：全栈 TypeScript + Zod 验证
- **错误处理**：使用 `tryFn` 辅助函数统一处理

## 数据库操作

```bash
# 生成迁移
drizzle-kit generate

# 执行迁移
drizzle-kit migrate

# 打开 Drizzle Studio
drizzle-kit studio

# 填充种子数据
tsx src/drizzle/seed.ts
```

## 环境变量

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=password
DB_NAME=demo-app-2
```

## 权限系统模块 (`src/permissions/`)

项目包含一个可复用的权限系统模块，支持 RBAC、ABAC、ReBAC 三种权限控制模式。

### 目录结构

```
src/permissions/
├── core/                    # 核心引擎
│   ├── types.ts            # 类型定义
│   ├── config.ts           # 配置 Schema
│   └── engine.ts           # 权限引擎
├── rbac/                   # RBAC 检查器
│   └── role-checker.ts
├── abac/                   # ABAC 检查器
│   └── attribute-checker.ts
├── rebac/                  # ReBAC 检查器
│   └── relation-checker.ts
├── integrations/           # 框架集成
│   ├── nextjs.ts           # Next.js Server Actions
│   ├── react.tsx           # React 组件和 Hooks
│   └── drizzle.ts          # Drizzle ORM 辅助
├── config.ts               # 默认配置
└── index.ts                # 导出入口
```

### 使用示例

#### 1. Server Actions 中的权限检查

```typescript
// src/actions/documents.ts
import { requirePermission } from '@/permissions'
import { getCurrentUser } from '@/lib/session'

export async function updateDocumentAction(id: string, data: any) {
  const user = await getCurrentUser()

  // 检查权限，无权限则抛出异常
  await requirePermission(user, 'update', 'document', {
    resource: { id, isLocked: false }
  })

  // 业务逻辑...
}
```

#### 2. Server Components 中的权限检查

```typescript
import { can } from '@/permissions'
import { getCurrentUser } from '@/lib/session'

export default async function DocumentPage({ params }) {
  const user = await getCurrentUser()
  const canEdit = await can(user, 'update', 'document', {
    resource: document
  })

  return (
    <div>
      {canEdit && <EditButton />}
    </div>
  )
}
```

#### 3. React 客户端组件

```typescript
'use client'
import { Permission, usePermission } from '@/permissions'

export function DocumentActions({ document, user }) {
  // 使用 Hook
  const { allowed } = usePermission(user, 'delete', 'document', {
    resource: document
  })

  return (
    <>
      {/* 使用组件 */}
      <Permission user={user} action="edit" resource="document" ctx={{ resource: document }}>
        <EditButton />
      </Permission>

      {allowed && <DeleteButton />}
    </>
  )
}
```

#### 4. Drizzle 查询过滤

```typescript
import { createPermissionQuery } from '@/permissions'

const user = await getCurrentUser()
const query = createPermissionQuery(user)

// 过滤项目列表
const accessibleProjects = query.filterProjects(allProjects)

// 过滤文档列表
const accessibleDocs = query.filterDocuments(allDocs, accessibleProjectIds)
```

### 自定义权限配置

```typescript
// src/permissions/config.ts
import { definePermissionConfig } from '@/permissions'

export const permissionConfig = definePermissionConfig({
  roles: {
    admin: { level: 100 },
    custom_role: { level: 75 },
  },
  resources: {
    custom_resource: {
      roles: {
        viewer: ['read'],
        admin: ['read', 'create', 'update', 'delete'],
      },
      attributes: {
        customCheck: (user, resource) => {
          // 自定义检查逻辑
          return user.id === resource.ownerId
        }
      }
    }
  }
})
```

### 复用到其他项目

将 `src/permissions/` 目录复制到目标项目，然后：

```typescript
// 导入使用
import {
  getPermissionEngine,
  requirePermission,
  Permission
} from '@/permissions'

// 自定义配置
import { permissionConfig } from '@/permissions/config'
```

需要确保目标项目有以下依赖：
- `drizzle-orm`（如使用 Drizzle 集成）
- React（如使用 React 集成）
- Next.js（如使用 Next.js 集成）
