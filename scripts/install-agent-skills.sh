#!/usr/bin/env bash
# Installs the third-party AI skills recommended for this project.
#
# They install on YOUR machine (global, -g), not into the repo: their code
# stays with their authors, under their own licenses, and stays up to date.
# The project's own skills are already in .agents/skills/.
#
# Each skill is code your AI agent will follow. Skim a repo before trusting
# it, as you would any dependency. All repos below were checked to exist and
# are MIT or Apache-2.0 licensed.
set -euo pipefail

SKILLS_CLI="skills@1.9.0"

install() {
  local repo="$1" skills="$2"
  echo "→ ${repo}: ${skills}"
  npx -y "$SKILLS_CLI" add "$repo" --skill "$skills" --global --yes
}

# Harness upkeep: audits AGENTS.md, skills and sensors as the repo grows.
install adobe/ai-repo-harness-guide "harness-inspect"

# Security: multi-phase audit in which separate agents try to disprove each finding.
install cloudflare/security-audit-skill "security-audit"

# Speed and SEO: Lighthouse-based audits and Core Web Vitals fixes.
install addyosmani/web-quality-skills "web-quality-audit,core-web-vitals,seo,accessibility"
install cloudflare/skills "web-perf"

# Engineering discipline: debugging, test-first and verify-before-done.
install obra/superpowers "systematic-debugging,test-driven-development,verification-before-completion"

echo
echo "Done. Optional for Claude Code: the Chrome DevTools plugin (Lighthouse from the agent):"
echo "  /plugin marketplace add ChromeDevTools/chrome-devtools-mcp"
echo "  /plugin install chrome-devtools-mcp@chrome-devtools-plugins"
