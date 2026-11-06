#!/bin/bash
set -e

# Install Claude Code
npm install -g @anthropic-ai/claude-code@latest

# Point Claude Code at Ollama Cloud (key comes from the Codespaces secret)
cat >> ~/.bashrc << 'EOF'

# Claude Code + Ollama Cloud
export ANTHROPIC_BASE_URL=https://ollama.com
export ANTHROPIC_AUTH_TOKEN="$OLLAMA_API_KEY"
export ANTHROPIC_API_KEY=""
alias cc='claude --model gpt-oss:120b-cloud'
EOF