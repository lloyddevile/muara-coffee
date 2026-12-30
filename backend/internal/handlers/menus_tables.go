package handlers

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"

	"muara-coffee/backend/internal/models"
	"muara-coffee/backend/internal/realtime"
)

// ---------------------------------------------------------------------------
// Menus
// ---------------------------------------------------------------------------

const menuColumns = `id, name, category, description, price, is_available, created_at, updated_at`

func scanMenu(s rowScanner) (*models.Menu, error) {
	m := &models.Menu{}
	err := s.Scan(&m.ID, &m.Name, &m.Category, &m.Description, &m.Price, &m.IsAvailable, &m.CreatedAt, &m.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return m, nil
}

func (h *Handler) queryMenus(c *gin.Context) ([]*models.Menu, error) {
	rows, err := h.Pool.Query(c.Request.Context(), `SELECT `+menuColumns+` FROM menus ORDER BY id ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	menus := []*models.Menu{}
	for rows.Next() {
		m, err := scanMenu(rows)
		if err != nil {
			return nil, err
		}
		menus = append(menus, m)
	}
	return menus, rows.Err()
}

// PublicMenus returns all menus with real-time availability for customers.
func (h *Handler) PublicMenus(c *gin.Context) {
	menus, err := h.queryMenus(c)
	if err != nil {
		abortErr(c, err)
		return
	}
	c.Header("Cache-Control", "no-store")
	c.JSON(http.StatusOK, gin.H{"menus": menus})
}

// AdminMenus returns all menus for staff.
func (h *Handler) AdminMenus(c *gin.Context) {
	h.PublicMenus(c)
}

type menuRequest struct {
	Name        string `json:"name"`
	Category    string `json:"category"`
	Description string `json:"description"`
	Price       int    `json:"price"`
	IsAvailable *bool  `json:"is_available"`
}

func (h *Handler) CreateMenu(c *gin.Context) {
	var req menuRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		abort(c, http.StatusBadRequest, "Format permintaan tidak valid.")
		return
	}
	name := strings.TrimSpace(req.Name)
	category := strings.TrimSpace(req.Category)
	desc := strings.TrimSpace(req.Description)
	if name == "" || utf8.RuneCountInString(name) > 80 {
		abort(c, http.StatusBadRequest, "Nama menu wajib diisi (maksimal 80 karakter).")
		return
	}
	if category == "" {
		category = "Lainnya"
	}
	if utf8.RuneCountInString(category) > 40 {
		abort(c, http.StatusBadRequest, "Kategori maksimal 40 karakter.")
		return
	}
	if utf8.RuneCountInString(desc) > 240 {
		abort(c, http.StatusBadRequest, "Deskripsi maksimal 240 karakter.")
		return
	}
	if req.Price < 0 || req.Price > 100000000 {
		abort(c, http.StatusBadRequest, "Harga tidak valid.")
		return
	}
	available := true
	if req.IsAvailable != nil {
		available = *req.IsAvailable
	}
	m, err := scanMenu(h.Pool.QueryRow(c.Request.Context(),
		`INSERT INTO menus (name, category, description, price, is_available)
		 VALUES ($1, $2, $3, $4, $5) RETURNING `+menuColumns,
		name, category, desc, req.Price, available))
	if err != nil {
		abortErr(c, err)
		return
	}
	h.Hub.Broadcast(realtime.Event{Type: realtime.EventMenuUpdated, Data: m}, realtime.AudPublic, realtime.AudCashier, realtime.AudBarista)
	c.JSON(http.StatusCreated, gin.H{"menu": m})
}

func (h *Handler) UpdateMenu(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	var req menuRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		abort(c, http.StatusBadRequest, "Format permintaan tidak valid.")
		return
	}
	name := strings.TrimSpace(req.Name)
	category := strings.TrimSpace(req.Category)
	desc := strings.TrimSpace(req.Description)
	if name == "" || utf8.RuneCountInString(name) > 80 {
		abort(c, http.StatusBadRequest, "Nama menu wajib diisi (maksimal 80 karakter).")
		return
	}
	if category == "" {
		category = "Lainnya"
	}
	if utf8.RuneCountInString(category) > 40 {
		abort(c, http.StatusBadRequest, "Kategori maksimal 40 karakter.")
		return
	}
	if utf8.RuneCountInString(desc) > 240 {
		abort(c, http.StatusBadRequest, "Deskripsi maksimal 240 karakter.")
		return
	}
	if req.Price < 0 || req.Price > 100000000 {
		abort(c, http.StatusBadRequest, "Harga tidak valid.")
		return
	}
	available := true
	if req.IsAvailable != nil {
		available = *req.IsAvailable
	}
	m, err := scanMenu(h.Pool.QueryRow(c.Request.Context(),
		`UPDATE menus SET name = $2, category = $3, description = $4, price = $5, is_available = $6, updated_at = now()
		 WHERE id = $1 RETURNING `+menuColumns,
		id, name, category, desc, req.Price, available))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			abort(c, http.StatusNotFound, "Menu tidak ditemukan.")
			return
		}
		abortErr(c, err)
		return
	}
	h.Hub.Broadcast(realtime.Event{Type: realtime.EventMenuUpdated, Data: m}, realtime.AudPublic, realtime.AudCashier, realtime.AudBarista)
	c.JSON(http.StatusOK, gin.H{"menu": m})
}

func (h *Handler) DeleteMenu(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	tag, err := h.Pool.Exec(c.Request.Context(), `DELETE FROM menus WHERE id = $1`, id)
	if err != nil {
		abortErr(c, err)
		return
	}
	if tag.RowsAffected() == 0 {
		abort(c, http.StatusNotFound, "Menu tidak ditemukan.")
		return
	}
	h.Hub.Broadcast(realtime.Event{Type: realtime.EventMenuUpdated, Data: gin.H{"id": id, "deleted": true}},
		realtime.AudPublic, realtime.AudCashier, realtime.AudBarista)
	c.JSON(http.StatusOK, gin.H{"deleted": true})
}

type availabilityRequest struct {
	IsAvailable *bool `json:"is_available"`
}

// ToggleMenuAvailability lets the cashier mark a menu as Habis / Tersedia in one click.
func (h *Handler) ToggleMenuAvailability(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	var req availabilityRequest
	if err := c.ShouldBindJSON(&req); err != nil || req.IsAvailable == nil {
		abort(c, http.StatusBadRequest, "Field is_available wajib diisi.")
		return
	}
	m, err := scanMenu(h.Pool.QueryRow(c.Request.Context(),
		`UPDATE menus SET is_available = $2, updated_at = now() WHERE id = $1 RETURNING `+menuColumns,
		id, *req.IsAvailable))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			abort(c, http.StatusNotFound, "Menu tidak ditemukan.")
			return
		}
		abortErr(c, err)
		return
	}
	h.Hub.Broadcast(realtime.Event{Type: realtime.EventMenuUpdated, Data: m}, realtime.AudPublic, realtime.AudCashier, realtime.AudBarista)
	c.JSON(http.StatusOK, gin.H{"menu": m})
}

// ---------------------------------------------------------------------------
// Tables & QR tokens
// ---------------------------------------------------------------------------

const tableColumns = `id, table_number, qr_token, is_active, created_at`

func scanTable(s rowScanner) (*models.Table, error) {
	t := &models.Table{}
	if err := s.Scan(&t.ID, &t.TableNumber, &t.QRToken, &t.IsActive, &t.CreatedAt); err != nil {
		return nil, err
	}
	return t, nil
}

func randomHex(nBytes int) (string, error) {
	b := make([]byte, nBytes)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}

// PublicTableByToken resolves a table from the QR token scanned by a customer.
func (h *Handler) PublicTableByToken(c *gin.Context) {
	token := strings.TrimSpace(c.Param("token"))
	var id int64
	var tableNumber string
	err := h.Pool.QueryRow(c.Request.Context(),
		`SELECT id, table_number FROM tables WHERE qr_token = $1 AND is_active = TRUE`, token).
		Scan(&id, &tableNumber)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			abort(c, http.StatusNotFound, "QR meja tidak valid atau tidak aktif. Silakan scan ulang QR di meja atau hubungi kasir.")
			return
		}
		abortErr(c, err)
		return
	}
	c.Header("Cache-Control", "no-store")
	c.JSON(http.StatusOK, gin.H{"table": gin.H{"id": id, "table_number": tableNumber}})
}

func (h *Handler) queryTables(ctx context.Context) ([]*models.Table, error) {
	rows, err := h.Pool.Query(ctx, `SELECT `+tableColumns+` FROM tables ORDER BY LENGTH(table_number), table_number, id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	tables := []*models.Table{}
	for rows.Next() {
		t, err := scanTable(rows)
		if err != nil {
			return nil, err
		}
		tables = append(tables, t)
	}
	return tables, rows.Err()
}

func (h *Handler) AdminTables(c *gin.Context) {
	tables, err := h.queryTables(c.Request.Context())
	if err != nil {
		abortErr(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"tables": tables})
}

type tableRequest struct {
	TableNumber string `json:"table_number"`
	IsActive    *bool  `json:"is_active"`
}

func (h *Handler) CreateTable(c *gin.Context) {
	var req tableRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		abort(c, http.StatusBadRequest, "Format permintaan tidak valid.")
		return
	}
	number := strings.TrimSpace(req.TableNumber)
	if number == "" || utf8.RuneCountInString(number) > 10 {
		abort(c, http.StatusBadRequest, "Nomor meja wajib diisi (maksimal 10 karakter).")
		return
	}
	token, err := randomHex(8)
	if err != nil {
		abortErr(c, err)
		return
	}
	t, err := scanTable(h.Pool.QueryRow(c.Request.Context(),
		`INSERT INTO tables (table_number, qr_token) VALUES ($1, $2) RETURNING `+tableColumns, number, token))
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			abort(c, http.StatusConflict, "Nomor meja %s sudah ada.", number)
			return
		}
		abortErr(c, err)
		return
	}
	c.JSON(http.StatusCreated, gin.H{"table": t})
}

func (h *Handler) UpdateTable(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	var req tableRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		abort(c, http.StatusBadRequest, "Format permintaan tidak valid.")
		return
	}
	number := strings.TrimSpace(req.TableNumber)
	if number == "" || utf8.RuneCountInString(number) > 10 {
		abort(c, http.StatusBadRequest, "Nomor meja wajib diisi (maksimal 10 karakter).")
		return
	}
	active := true
	if req.IsActive != nil {
		active = *req.IsActive
	}
	t, err := scanTable(h.Pool.QueryRow(c.Request.Context(),
		`UPDATE tables SET table_number = $2, is_active = $3 WHERE id = $1 RETURNING `+tableColumns, id, number, active))
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			abort(c, http.StatusConflict, "Nomor meja %s sudah ada.", number)
			return
		}
		if errors.Is(err, pgx.ErrNoRows) {
			abort(c, http.StatusNotFound, "Meja tidak ditemukan.")
			return
		}
		abortErr(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"table": t})
}

func (h *Handler) RegenerateTableToken(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	token, err := randomHex(8)
	if err != nil {
		abortErr(c, err)
		return
	}
	t, err := scanTable(h.Pool.QueryRow(c.Request.Context(),
		`UPDATE tables SET qr_token = $2 WHERE id = $1 RETURNING `+tableColumns, id, token))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			abort(c, http.StatusNotFound, "Meja tidak ditemukan.")
			return
		}
		abortErr(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"table": t})
}

func (h *Handler) DeleteTable(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	tag, err := h.Pool.Exec(c.Request.Context(), `DELETE FROM tables WHERE id = $1`, id)
	if err != nil {
		abortErr(c, err)
		return
	}
	if tag.RowsAffected() == 0 {
		abort(c, http.StatusNotFound, "Meja tidak ditemukan.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"deleted": true})
}
