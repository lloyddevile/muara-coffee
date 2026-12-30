package handlers

import (
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"

	"muara-coffee/backend/internal/auth"
	"muara-coffee/backend/internal/config"
	"muara-coffee/backend/internal/models"
	"muara-coffee/backend/internal/realtime"
)

// Handler holds shared dependencies for all HTTP handlers.
type Handler struct {
	Pool *pgxpool.Pool
	Cfg  config.Config
	Hub  *realtime.Hub
}

func New(pool *pgxpool.Pool, cfg config.Config, hub *realtime.Hub) *Handler {
	return &Handler{Pool: pool, Cfg: cfg, Hub: hub}
}

type appErr struct {
	Status int
	Msg    string
}

func (e *appErr) Error() string { return e.Msg }

func errf(status int, format string, args ...any) *appErr {
	return &appErr{Status: status, Msg: fmt.Sprintf(format, args...)}
}

func abort(c *gin.Context, status int, msg string, args ...any) {
	if len(args) > 0 {
		msg = fmt.Sprintf(msg, args...)
	}
	c.AbortWithStatusJSON(status, gin.H{"error": msg})
}

func abortErr(c *gin.Context, err error) {
	var ae *appErr
	if errors.As(err, &ae) {
		abort(c, ae.Status, ae.Msg)
		return
	}
	log.Printf("internal error: %v", err)
	abort(c, http.StatusInternalServerError, "Terjadi kesalahan pada server.")
}

func parseIDParam(c *gin.Context) (int64, bool) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		abort(c, http.StatusBadRequest, "ID tidak valid.")
		return 0, false
	}
	return id, true
}

// ---------------------------------------------------------------------------
// Auth middleware and handlers
// ---------------------------------------------------------------------------

// RequireAuth validates the staff JWT (Authorization header, or ?token= for SSE).
// If roles are given, the user's role must be one of them.
func (h *Handler) RequireAuth(roles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		token := ""
		if hdr := c.GetHeader("Authorization"); strings.HasPrefix(hdr, "Bearer ") {
			token = strings.TrimSpace(strings.TrimPrefix(hdr, "Bearer "))
		}
		if token == "" {
			token = c.Query("token")
		}
		claims, err := auth.ParseToken(h.Cfg.JWTSecret, token)
		if err != nil {
			abort(c, http.StatusUnauthorized, "Sesi tidak valid atau sudah berakhir. Silakan login kembali.")
			return
		}
		if len(roles) > 0 && !slices.Contains(roles, claims.Role) {
			abort(c, http.StatusForbidden, "Anda tidak memiliki akses ke halaman ini.")
			return
		}
		c.Set("claims", claims)
		c.Next()
	}
}

func claimsOf(c *gin.Context) *auth.Claims {
	v, _ := c.Get("claims")
	claims, _ := v.(*auth.Claims)
	return claims
}

type loginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

func (h *Handler) Login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		abort(c, http.StatusBadRequest, "Format permintaan tidak valid.")
		return
	}
	username := strings.ToLower(strings.TrimSpace(req.Username))
	var u models.User
	err := h.Pool.QueryRow(c.Request.Context(),
		`SELECT id, name, username, password_hash, role, created_at FROM users WHERE username = $1`,
		username).Scan(&u.ID, &u.Name, &u.Username, &u.PasswordHash, &u.Role, &u.CreatedAt)
	if err != nil || bcrypt.CompareHashAndPassword([]byte(u.PasswordHash), []byte(req.Password)) != nil {
		abort(c, http.StatusUnauthorized, "Username atau password salah.")
		return
	}
	token, err := auth.GenerateToken(h.Cfg.JWTSecret, u)
	if err != nil {
		abortErr(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"token": token, "user": u})
}

func (h *Handler) Me(c *gin.Context) {
	claims := claimsOf(c)
	if claims == nil {
		abort(c, http.StatusUnauthorized, "Sesi tidak valid.")
		return
	}
	var u models.User
	err := h.Pool.QueryRow(c.Request.Context(),
		`SELECT id, name, username, role, created_at FROM users WHERE id = $1`, claims.UserID).
		Scan(&u.ID, &u.Name, &u.Username, &u.Role, &u.CreatedAt)
	if err != nil {
		abort(c, http.StatusUnauthorized, "Akun tidak ditemukan.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"user": u})
}

func (h *Handler) Health(c *gin.Context) {
	if err := h.Pool.Ping(c.Request.Context()); err != nil {
		abort(c, http.StatusServiceUnavailable, "Database tidak tersedia.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "ok", "time": time.Now()})
}

// ---------------------------------------------------------------------------
// Server-Sent Events
// ---------------------------------------------------------------------------

// StreamStaffEvents streams real-time events for the logged-in staff role.
func (h *Handler) StreamStaffEvents(c *gin.Context) {
	claims := claimsOf(c)
	if claims == nil {
		abort(c, http.StatusUnauthorized, "Sesi tidak valid.")
		return
	}
	var audiences []string
	switch claims.Role {
	case models.RoleAdmin:
		audiences = []string{realtime.AudAdmin}
	case models.RoleCashier:
		audiences = []string{realtime.AudCashier}
	case models.RoleBarista:
		audiences = []string{realtime.AudBarista}
	default:
		abort(c, http.StatusForbidden, "Peran tidak dikenal.")
		return
	}
	h.stream(c, audiences...)
}

// StreamPublicEvents streams public events (menu stock updates) for customers.
func (h *Handler) StreamPublicEvents(c *gin.Context) {
	h.stream(c, realtime.AudPublic)
}

func (h *Handler) stream(c *gin.Context, audiences ...string) {
	w := c.Writer
	w.Header().Set("Content-Type", "text/event-stream; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache, no-transform")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)
	flusher, ok := w.(http.Flusher)
	if !ok {
		return
	}

	ch, cancel := h.Hub.Subscribe(audiences...)
	defer cancel()

	fmt.Fprint(w, ": connected\n\n")
	flusher.Flush()

	ping := time.NewTicker(20 * time.Second)
	defer ping.Stop()

	for {
		select {
		case <-c.Request.Context().Done():
			return
		case ev := <-ch:
			payload, err := json.Marshal(ev)
			if err != nil {
				continue
			}
			fmt.Fprintf(w, "data: %s\n\n", payload)
			flusher.Flush()
		case <-ping.C:
			fmt.Fprint(w, ": ping\n\n")
			flusher.Flush()
		}
	}
}

// ---------------------------------------------------------------------------
// Order query helpers
// ---------------------------------------------------------------------------

const orderColumns = `id, order_code, table_id, table_number, customer_name, payment_method, status,
	total_amount, unique_code, payable_amount, qr_payload, payment_reference, verified_by,
	paid_at, forwarded_at, completed_at, canceled_at, expires_at, created_at, updated_at`

type rowScanner interface {
	Scan(dest ...any) error
}

func scanOrder(s rowScanner) (*models.Order, error) {
	o := &models.Order{Items: []models.OrderItem{}}
	err := s.Scan(
		&o.ID, &o.OrderCode, &o.TableID, &o.TableNumber, &o.CustomerName, &o.PaymentMethod, &o.Status,
		&o.TotalAmount, &o.UniqueCode, &o.PayableAmount, &o.QRPayload, &o.PaymentReference, &o.VerifiedBy,
		&o.PaidAt, &o.ForwardedAt, &o.CompletedAt, &o.CanceledAt, &o.ExpiresAt, &o.CreatedAt, &o.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	return o, nil
}

func (h *Handler) getOrderByID(c *gin.Context, id int64) (*models.Order, error) {
	o, err := scanOrder(h.Pool.QueryRow(c.Request.Context(), `SELECT `+orderColumns+` FROM orders WHERE id = $1`, id))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, errf(http.StatusNotFound, "Pesanan tidak ditemukan.")
		}
		return nil, err
	}
	if err := h.attachItems(c, []*models.Order{o}); err != nil {
		return nil, err
	}
	return o, nil
}

func (h *Handler) getOrderByCode(c *gin.Context, code string) (*models.Order, error) {
	o, err := scanOrder(h.Pool.QueryRow(c.Request.Context(), `SELECT `+orderColumns+` FROM orders WHERE order_code = $1`, code))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, errf(http.StatusNotFound, "Pesanan tidak ditemukan.")
		}
		return nil, err
	}
	if err := h.attachItems(c, []*models.Order{o}); err != nil {
		return nil, err
	}
	return o, nil
}

func (h *Handler) queryOrders(c *gin.Context, sql string, args ...any) ([]*models.Order, error) {
	rows, err := h.Pool.Query(c.Request.Context(), sql, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	orders := []*models.Order{}
	for rows.Next() {
		o, err := scanOrder(rows)
		if err != nil {
			return nil, err
		}
		orders = append(orders, o)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if err := h.attachItems(c, orders); err != nil {
		return nil, err
	}
	return orders, nil
}

func (h *Handler) attachItems(c *gin.Context, orders []*models.Order) error {
	if len(orders) == 0 {
		return nil
	}
	ids := make([]int64, 0, len(orders))
	byID := make(map[int64]*models.Order, len(orders))
	for _, o := range orders {
		ids = append(ids, o.ID)
		byID[o.ID] = o
		o.Items = []models.OrderItem{}
	}
	rows, err := h.Pool.Query(c.Request.Context(),
		`SELECT id, order_id, menu_id, menu_name, price, quantity, notes, subtotal
		 FROM order_items WHERE order_id = ANY($1) ORDER BY id ASC`, ids)
	if err != nil {
		return err
	}
	defer rows.Close()
	for rows.Next() {
		var it models.OrderItem
		if err := rows.Scan(&it.ID, &it.OrderID, &it.MenuID, &it.MenuName, &it.Price, &it.Quantity, &it.Notes, &it.Subtotal); err != nil {
			return err
		}
		if o, ok := byID[it.OrderID]; ok {
			o.Items = append(o.Items, it)
		}
	}
	return rows.Err()
}
