#!/bin/bash
cd "$(dirname "$0")/../.."
echo "--- current branch ---"
git branch --show-current 2>/dev/null
echo "--- uncommitted ---"
git status --short 2>/dev/null
echo "--- recent commits ---"
git log --oneline -3 2>/dev/null
