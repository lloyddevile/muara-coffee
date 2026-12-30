package database

import (
	"context"
	"crypto/rand"
	"embed"
	"encoding/hex"
	"fmt"
	"sort"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"

	"muara-coffee/backend/internal/qris"
)

//go:embed migrations/*.sql
var migrationFS embed.FS

// Connect opens a PostgreSQL connection pool.
func Connect(ctx context.Context, url string) (*pgxpool.Pool, error) {
	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		return nil, fmt.Errorf("membuka koneksi database: %w", err)
	}
	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, fmt.Errorf("ping database: %w", err)
	}
	return pool, nil
}

// Migrate runs all embedded SQL migration files in name order. Every migration
// is idempotent (CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS).
func Migrate(ctx context.Context, pool *pgxpool.Pool) error {
	entries, err := migrationFS.ReadDir("migrations")
	if err != nil {
		return err
	}
	names := make([]string, 0, len(entries))
	for _, e := range entries {
		if !e.IsDir() && strings.HasSuffix(e.Name(), ".sql") {
			names = append(names, e.Name())
		}
	}
	sort.Strings(names)
	for _, name := range names {
		sqlBytes, err := migrationFS.ReadFile("migrations/" + name)
		if err != nil {
			return err
		}
		if _, err := pool.Exec(ctx, string(sqlBytes)); err != nil {
			return fmt.Errorf("migrasi %s: %w", name, err)
		}
	}
	return nil
}

type seedUser struct {
	name, username, password, role string
}

type seedMenu struct {
	name, category, description string
	price                       int
	available                   bool
}

// Seed inserts initial staff accounts, tables, menus, and default settings.
// Existing rows are left untouched.
func Seed(ctx context.Context, pool *pgxpool.Pool) error {
	// Staff accounts
	users := []seedUser{
		{"Owner Muara", "admin", "admin123", "admin"},
		{"Kasir Muara", "kasir", "kasir123", "cashier"},
		{"Barista Muara", "barista", "barista123", "barista"},
	}
	for _, u := range users {
		var exists bool
		if err := pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM users WHERE username = $1)`, u.username).Scan(&exists); err != nil {
			return err
		}
		if exists {
			continue
		}
		hash, err := bcrypt.GenerateFromPassword([]byte(u.password), bcrypt.DefaultCost)
		if err != nil {
			return err
		}
		if _, err := pool.Exec(ctx,
			`INSERT INTO users (name, username, password_hash, role) VALUES ($1, $2, $3, $4)`,
			u.name, u.username, string(hash), u.role); err != nil {
			return err
		}
	}

	// Tables 1..8
	var tableCount int
	if err := pool.QueryRow(ctx, `SELECT COUNT(*) FROM tables`).Scan(&tableCount); err != nil {
		return err
	}
	if tableCount == 0 {
		for i := 1; i <= 8; i++ {
			token, err := randomHex(8)
			if err != nil {
				return err
			}
			if _, err := pool.Exec(ctx,
				`INSERT INTO tables (table_number, qr_token) VALUES ($1, $2)`,
				fmt.Sprintf("%d", i), token); err != nil {
				return err
			}
		}
	}

	// Menus
	var menuCount int
	if err := pool.QueryRow(ctx, `SELECT COUNT(*) FROM menus`).Scan(&menuCount); err != nil {
		return err
	}
	if menuCount == 0 {
		menus := []seedMenu{
			{"Kopi Susu Muara", "Kopi", "Espresso, susu segar, dan gula aren khas Muara.", 22000, true},
			{"Americano", "Kopi", "Double shot espresso dengan air panas.", 18000, true},
			{"Cappuccino", "Kopi", "Espresso, susu steam, dan busa susu tebal.", 25000, true},
			{"Caffe Latte", "Kopi", "Espresso lembut dengan susu steam.", 26000, true},
			{"Es Kopi Susu Gula Aren", "Kopi", "Kopi susu dingin dengan gula aren.", 24000, true},
			{"Matcha Latte", "Non-Kopi", "Matcha Jepang dengan susu segar.", 28000, true},
			{"Chocolate", "Non-Kopi", "Cokelat pekat dengan susu segar.", 26000, true},
			{"Red Velvet Latte", "Non-Kopi", "Latte red velvet creamy.", 28000, false},
			{"Lemon Tea", "Non-Kopi", "Teh lemon segar panas atau dingin.", 18000, true},
			{"Es Teh Manis", "Non-Kopi", "Teh melati manis dengan es.", 12000, true},
			{"Croissant Butter", "Makanan", "Croissant renyah dengan mentega.", 22000, true},
			{"Roti Bakar Cokelat", "Makanan", "Roti bakar isi cokelat lumer.", 18000, true},
			{"Kentang Goreng", "Makanan", "Kentang goreng renyah dengan saus.", 20000, true},
			{"Air Mineral", "Lainnya", "Air mineral botol 600 ml.", 8000, true},
		}
		for _, m := range menus {
			if _, err := pool.Exec(ctx,
				`INSERT INTO menus (name, category, description, price, is_available) VALUES ($1, $2, $3, $4, $5)`,
				m.name, m.category, m.description, m.price, m.available); err != nil {
				return err
			}
		}
	}

	// Default QRIS static payload setting
	if _, err := pool.Exec(ctx,
		`INSERT INTO settings (key, value) VALUES ('qris_static_payload', $1) ON CONFLICT (key) DO NOTHING`,
		qris.BuildStatic(qris.DefaultMerchant)); err != nil {
		return err
	}
	return nil
}

func randomHex(nBytes int) (string, error) {
	b := make([]byte, nBytes)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}
