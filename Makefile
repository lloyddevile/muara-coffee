.PHONY: build frontend run dev-frontend backend-build icons

# Build frontend (PWA) lalu binary backend ke backend/bin/muara-server
build: frontend backend-build

frontend:
	cd frontend && npm install && npm run build

backend-build:
	cd backend && go build -o bin/muara-server ./cmd/server

# Jalankan server (butuh frontend/dist sudah di-build)
run:
	cd backend && go run ./cmd/server

# Dev server frontend dengan proxy /api ke http://localhost:3000
dev-frontend:
	cd frontend && npm run dev

# Regenerasi ikon PWA
icons:
	cd frontend && node scripts/generate-icons.mjs
