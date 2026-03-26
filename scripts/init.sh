#!/usr/bin/env bash
# Template initialization script.
# Run this after creating a new repo from the template to replace
# placeholder names with your own project values.
#
# Usage: ./scripts/init.sh

set -euo pipefail

# Ensure we're running from the repo root
if [[ ! -f "turbo.json" ]]; then
  echo "Error: Run this script from the repository root."
  exit 1
fi

echo "Chrome Extension Starter — Project Setup"
echo "========================================="
echo ""

# --- Gather input ---
read -rp "Extension name (e.g., Tab Manager Pro): " EXT_NAME
if [[ -z "$EXT_NAME" ]]; then
  echo "Error: Extension name is required."
  exit 1
fi

read -rp "Description: " EXT_DESC
if [[ -z "$EXT_DESC" ]]; then
  EXT_DESC="A Chrome extension built with React, TypeScript, and Vite"
fi

read -rp "Package scope in kebab-case (e.g., tab-manager): " SCOPE
if [[ -z "$SCOPE" ]]; then
  echo "Error: Package scope is required."
  exit 1
fi

read -rp "Author name (for LICENSE): " AUTHOR
if [[ -z "$AUTHOR" ]]; then
  AUTHOR="$SCOPE"
fi

YEAR=$(date +%Y)

echo ""
echo "Will apply:"
echo "  Extension name:  $EXT_NAME"
echo "  Description:     $EXT_DESC"
echo "  Package scope:   @$SCOPE/*"
echo "  License:         Copyright (c) $YEAR $AUTHOR"
echo ""
read -rp "Continue? (Y/n): " CONFIRM
if [[ "$CONFIRM" =~ ^[Nn]$ ]]; then
  echo "Aborted."
  exit 0
fi

# --- Portable sed: works on both macOS and Linux ---
do_sed() {
  local pattern="$1"
  local file="$2"
  sed -i.bak "$pattern" "$file" && rm -f "$file.bak"
}

echo ""
echo "Updating files..."

# --- manifest.json ---
MANIFEST="apps/extension/src/manifest.json"
do_sed "s|Chrome Extension Starter|$EXT_NAME|g" "$MANIFEST"
do_sed "s|A minimal Chrome extension starter template|$EXT_DESC|g" "$MANIFEST"
do_sed "s|Extension Starter|$EXT_NAME|g" "$MANIFEST"

# --- Root package.json ---
do_sed "s|chrome-extension-starter|$SCOPE|g" "package.json"
do_sed "s|@extension-starter/|@$SCOPE/|g" "package.json"

# --- Extension package.json ---
do_sed "s|@extension-starter/|@$SCOPE/|g" "apps/extension/package.json"

# --- Shared package.json ---
do_sed "s|@extension-starter/|@$SCOPE/|g" "packages/shared/package.json"

# --- tsconfig.json ---
do_sed "s|@extension-starter/|@$SCOPE/|g" "tsconfig.json"

# --- vitest.config.ts ---
do_sed "s|@extension-starter/|@$SCOPE/|g" "vitest.config.ts"

# --- Source files ---
do_sed "s|Extension Starter|$EXT_NAME|g" "apps/extension/src/popup/Popup.tsx"
do_sed "s|\[Extension Starter\]|[$EXT_NAME]|g" "apps/extension/src/content/index.ts"
do_sed "s|data-extension-starter|data-$SCOPE|g" "apps/extension/src/content/index.ts"
do_sed "s|@extension-starter/|@$SCOPE/|g" "packages/shared/src/index.ts"

# --- LICENSE ---
do_sed "s|Copyright (c) 2026|Copyright (c) $YEAR $AUTHOR|g" "LICENSE"

# --- README.md ---
do_sed "s|# Chrome Extension Starter|# $EXT_NAME|g" "README.md"
do_sed "s|chrome-extension-starter|$SCOPE|g" "README.md"
do_sed "s|@extension-starter/|@$SCOPE/|g" "README.md"

# --- DEVELOPMENT.md ---
do_sed "s|@extension-starter/|@$SCOPE/|g" "DEVELOPMENT.md"

echo "Done replacing placeholders."

# --- Optionally reinitialize git ---
echo ""
read -rp "Reinitialize git history? (y/N): " REINIT_GIT
if [[ "$REINIT_GIT" =~ ^[Yy]$ ]]; then
  rm -rf .git
  git init
  git add .
  git commit -m "Initial commit"
  echo "Git reinitialized."
fi

# --- Self-destruct ---
rm -rf scripts/
echo ""
echo "Setup complete! Run 'pnpm install' to get started."
