package config

import (
	"bufio"
	"os"
	"strconv"
	"strings"
)

// Config holds runtime configuration read from environment variables.
type Config struct {
	Port               string
	DatabaseURL        string
	JWTSecret          string
	QRISListenerSecret string
	FrontendDist       string
	OrderExpiryMinutes int
	TimeZone           string
}

func Load() Config {
	loadDotEnv(".env")
	loadDotEnv("../.env")

	cfg := Config{
		Port:               getEnv("PORT", "3000"),
		DatabaseURL:        getEnv("DATABASE_URL", "postgres://muara:muara@127.0.0.1:5432/muara?sslmode=disable"),
		JWTSecret:          getEnv("JWT_SECRET", "muara-coffee-dev-secret-change-me"),
		QRISListenerSecret: getEnv("QRIS_LISTENER_SECRET", "muara-listener-secret"),
		FrontendDist:       getEnv("FRONTEND_DIST", "../frontend/dist"),
		OrderExpiryMinutes: getEnvInt("ORDER_EXPIRY_MINUTES", 10),
		TimeZone:           getEnv("APP_TIMEZONE", "Asia/Jakarta"),
	}
	return cfg
}

func getEnv(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

func getEnvInt(key string, fallback int) int {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		if n, err := strconv.Atoi(v); err == nil && n > 0 {
			return n
		}
	}
	return fallback
}

// loadDotEnv loads KEY=VALUE lines from a file without overriding existing env vars.
func loadDotEnv(path string) {
	f, err := os.Open(path)
	if err != nil {
		return
	}
	defer f.Close()
	sc := bufio.NewScanner(f)
	for sc.Scan() {
		line := strings.TrimSpace(sc.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		key, val, ok := strings.Cut(line, "=")
		if !ok {
			continue
		}
		key = strings.TrimSpace(key)
		val = strings.Trim(strings.TrimSpace(val), `"'`)
		if key != "" && os.Getenv(key) == "" {
			_ = os.Setenv(key, val)
		}
	}
}
