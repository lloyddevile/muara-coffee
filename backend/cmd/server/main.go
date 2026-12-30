package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"
	_ "time/tzdata"

	"github.com/gin-gonic/gin"

	"muara-coffee/backend/internal/config"
	"muara-coffee/backend/internal/database"
	"muara-coffee/backend/internal/handlers"
	"muara-coffee/backend/internal/models"
	"muara-coffee/backend/internal/realtime"
)

func main() {
	cfg := config.Load()

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	pool, err := database.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("gagal terhubung ke database: %v", err)
	}
	defer pool.Close()

	if err := database.Migrate(ctx, pool); err != nil {
		log.Fatalf("gagal menjalankan migrasi: %v", err)
	}
	if err := database.Seed(ctx, pool); err != nil {
		log.Fatalf("gagal mengisi data awal: %v", err)
	}

	hub := realtime.NewHub()
	h := handlers.New(pool, cfg, hub)

	if os.Getenv("GIN_MODE") == "" {
		gin.SetMode(gin.ReleaseMode)
	}
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())

	api := r.Group("/api")
	api.GET("/health", h.Health)
	api.POST("/auth/login", h.Login)
	api.GET("/auth/me", h.RequireAuth(), h.Me)

	// Customer (public, no login)
	pub := api.Group("/public")
	pub.GET("/table/:token", h.PublicTableByToken)
	pub.GET("/menus", h.PublicMenus)
	pub.POST("/orders", h.CreateOrder)
	pub.GET("/orders/:code", h.PublicGetOrder)
	pub.GET("/events", h.StreamPublicEvents)

	// QRIS listener webhook (API key protected)
	api.POST("/webhooks/qris-listener", h.QRISWebhook)

	// Real-time stream for staff
	api.GET("/events", h.RequireAuth(), h.StreamStaffEvents)

	// Staff menus (any role)
	api.GET("/menus", h.RequireAuth(models.RoleCashier, models.RoleBarista, models.RoleAdmin), h.AdminMenus)

	// Cashier (Gatekeeper)
	cashier := api.Group("", h.RequireAuth(models.RoleCashier, models.RoleAdmin))
	cashier.GET("/cashier/orders", h.CashierOrders)
	cashier.POST("/orders/:id/verify", h.VerifyPayment)
	cashier.PUT("/orders/:id/items", h.ReviseOrderItems)
	cashier.POST("/orders/:id/cancel", h.CancelOrder)
	cashier.POST("/orders/:id/forward", h.ForwardOrder)
	cashier.PATCH("/menus/:id/availability", h.ToggleMenuAvailability)

	// Barista
	barista := api.Group("", h.RequireAuth(models.RoleBarista, models.RoleAdmin))
	barista.GET("/barista/queue", h.BaristaQueue)
	barista.POST("/orders/:id/complete", h.CompleteOrder)

	// Admin / Owner
	admin := api.Group("/admin", h.RequireAuth(models.RoleAdmin))
	admin.POST("/menus", h.CreateMenu)
	admin.PUT("/menus/:id", h.UpdateMenu)
	admin.DELETE("/menus/:id", h.DeleteMenu)
	admin.GET("/tables", h.AdminTables)
	admin.POST("/tables", h.CreateTable)
	admin.PUT("/tables/:id", h.UpdateTable)
	admin.POST("/tables/:id/regenerate-token", h.RegenerateTableToken)
	admin.DELETE("/tables/:id", h.DeleteTable)
	admin.GET("/reports/daily", h.DailyReport)

	// Background job: auto-expire unpaid orders after the payment window.
	h.StartExpiryWorker(ctx)

	dist := cfg.FrontendDist
	if abs, err := filepath.Abs(dist); err == nil {
		dist = abs
	}
	serveFrontend(r, dist)

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           r,
		ReadHeaderTimeout: 10 * time.Second,
	}
	go func() {
		log.Printf("Muara Coffee server berjalan di http://localhost:%s (frontend: %s)", cfg.Port, dist)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server error: %v", err)
		}
	}()

	<-ctx.Done()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx)
}

// serveFrontend serves the built React SPA and falls back to index.html for
// client-side routes. /api/* paths always return JSON 404 when unmatched.
func serveFrontend(r *gin.Engine, dist string) {
	indexPath := filepath.Join(dist, "index.html")
	_, statErr := os.Stat(indexPath)
	hasDist := statErr == nil

	r.NoRoute(func(c *gin.Context) {
		path := c.Request.URL.Path
		if path == "/api" || strings.HasPrefix(path, "/api/") {
			c.JSON(http.StatusNotFound, gin.H{"error": "Endpoint tidak ditemukan."})
			return
		}
		if c.Request.Method != http.MethodGet && c.Request.Method != http.MethodHead {
			c.JSON(http.StatusNotFound, gin.H{"error": "Endpoint tidak ditemukan."})
			return
		}
		if !hasDist {
			c.String(http.StatusOK, "Frontend belum di-build. Jalankan: cd frontend && npm run build")
			return
		}
		clean := filepath.Clean("/" + path)
		filePath := filepath.Join(dist, filepath.FromSlash(clean))
		if info, err := os.Stat(filePath); err == nil && !info.IsDir() {
			c.File(filePath)
			return
		}
		c.File(indexPath)
	})
}
