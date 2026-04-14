.PHONY: help install dev migrate seed build docker-up docker-down docker-logs clean reset

# ── Colors ────────────────────────────────────────────────
GREEN  := \033[0;32m
YELLOW := \033[0;33m
CYAN   := \033[0;36m
RESET  := \033[0m

help: ## Show this help
	@echo "$(CYAN)FinTrack — available commands$(RESET)"
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  $(GREEN)%-18s$(RESET) %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install: ## Install all dependencies
	@echo "$(YELLOW)Installing backend deps...$(RESET)"
	cd backend && npm install
	@echo "$(YELLOW)Installing frontend deps...$(RESET)"
	cd frontend && npm install
	@echo "$(GREEN)Done!$(RESET)"

setup: ## Copy .env files (run once after clone)
	@[ -f backend/.env ] || cp backend/.env.example backend/.env && echo "$(GREEN)Created backend/.env$(RESET)"
	@[ -f frontend/.env ] || cp frontend/.env.example frontend/.env && echo "$(GREEN)Created frontend/.env$(RESET)"
	@echo "$(YELLOW)Edit backend/.env with your DB credentials before running 'make migrate'$(RESET)"

migrate: ## Run database migrations
	@echo "$(YELLOW)Running migrations...$(RESET)"
	cd backend && node src/config/migrate.js
	@echo "$(GREEN)Migrations complete$(RESET)"

seed: ## Seed database with demo data
	@echo "$(YELLOW)Seeding demo data...$(RESET)"
	cd backend && node src/config/seed.js
	@echo "$(GREEN)Seed complete — login: demo@fintrack.app / Demo@1234$(RESET)"

dev: ## Start both servers in parallel (requires concurrently)
	@command -v concurrently >/dev/null 2>&1 || npm install -g concurrently
	concurrently \
		--names "API,WEB" \
		--prefix-colors "cyan,green" \
		"cd backend && npm run dev" \
		"cd frontend && npm run dev"

dev-backend: ## Start backend only
	cd backend && npm run dev

dev-frontend: ## Start frontend only
	cd frontend && npm run dev

build: ## Build frontend for production
	cd frontend && npm run build

docker-up: ## Start full stack with Docker
	docker compose up -d --build
	@echo "$(GREEN)Stack running at http://localhost$(RESET)"

docker-down: ## Stop Docker stack
	docker compose down

docker-logs: ## Tail Docker logs
	docker compose logs -f

docker-migrate: ## Run migrations inside Docker
	docker exec fintrack_api node src/config/migrate.js

docker-seed: ## Seed DB inside Docker
	docker exec fintrack_api node src/config/seed.js

clean: ## Remove node_modules and build artifacts
	rm -rf backend/node_modules frontend/node_modules frontend/dist
	@echo "$(GREEN)Cleaned$(RESET)"

reset: ## Drop DB, re-migrate, re-seed (DESTRUCTIVE)
	@echo "$(YELLOW)WARNING: This will destroy all data!$(RESET)"
	@read -p "Type RESET to confirm: " confirm && [ "$$confirm" = "RESET" ] || exit 1
	cd backend && node -e "require('./src/config/database').query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;').then(() => process.exit())"
	$(MAKE) migrate
	$(MAKE) seed

lint: ## Run ESLint on frontend
	cd frontend && npx eslint src --ext .js,.jsx

.DEFAULT_GOAL := help
