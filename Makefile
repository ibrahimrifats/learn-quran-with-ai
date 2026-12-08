# One set of commands for humans, AI agents and CI. Run from the repo root.
# The web app lives in apps/web; every target runs there.

WEB := apps/web

.PHONY: help setup dev lint typecheck test check build start db-push agent-skills openspec

help: ## List the commands
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  make %-14s %s\n", $$1, $$2}'

setup: ## Install dependencies
	cd $(WEB) && pnpm install

dev: ## Run the app at http://localhost:3000
	cd $(WEB) && pnpm dev

lint: ## ESLint, including the architecture rules
	cd $(WEB) && pnpm lint

typecheck: ## TypeScript (generates Next.js route types first)
	cd $(WEB) && pnpm typecheck

test: ## Unit tests (Vitest)
	cd $(WEB) && pnpm test

check: lint typecheck test ## Everything a pull request must pass

build: ## Production build (shows which pages are static)
	cd $(WEB) && pnpm build

start: ## Serve the production build
	cd $(WEB) && pnpm start

db-push: ## Push pending SQL migrations to the linked Supabase project
	cd $(WEB) && pnpm db:push

agent-skills: ## Install the recommended third-party AI skills (on your machine only)
	./scripts/install-agent-skills.sh

openspec: ## Show planned and active OpenSpec changes
	npx -y @fission-ai/openspec@2.1.0 list
