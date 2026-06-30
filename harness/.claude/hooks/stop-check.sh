#!/bin/bash
# Stop Hook — session 结束时自动跑 typecheck + build
# 不通过则阻断，防止带着错误结束 session
# 参考：ganimjeong/Harness-for-claude 的 stop-check 模式

set -e
cd "$(dirname "$0")/../.."

echo "[harness] stop-check: 运行类型检查..."
npx vue-tsc -b 2>&1 || { echo "[harness] ❌ vue-tsc 类型检查失败"; exit 1; }

echo "[harness] stop-check: 运行 build..."
pnpm build 2>&1 || { echo "[harness] ❌ build 失败"; exit 1; }

echo "[harness] ✅ stop-check 全部通过"
