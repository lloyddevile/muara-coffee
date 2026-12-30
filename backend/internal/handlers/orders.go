package handlers

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"log"
	"math/big"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"

	"muara-coffee/backend/internal/models"
	"muara-coffee/backend/internal/qris"
	"muara-coffee/backend/internal/realtime"
)

type orderItemInput struct {
	MenuID   int64  `json:"menu_id"`
	Quantity int    `json:"quantity"`
	Notes    string `json:"notes"`
}

type createOrderRequest struct {
	QRToken       string           `json:"qr_token"`
	CustomerName  string           `json:"customer_name"`
	PaymentMethod string           `json:"payment_method"`
	Items         []orderItemInput `json:"items"`
}

type reviseOrderRequest struct {
	Items []orderItemInput `json:"items"`
}

type querier interface {
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
}

func normalizeItems(inputs []orderItemInput) ([]orderItemInput, *appErr) {
	if len(inputs) == 0 {
		return nil, errf(http.StatusBadRequest, "Pesanan harus berisi minimal satu menu.")
	}
	if len(inputs) > 50 {
		return nil, errf(http.StatusBadRequest, "Jumlah item pesanan terlalu banyak.")
	}
	out := make([]orderItemInput, 0, len(inputs))
	for _, in := range inputs {
		if in.MenuID <= 0 {
			return nil, errf(http.StatusBadRequest, "Menu tidak valid.")
		}
		if in.Quantity < 1 || in.Quantity > 20 {
			return nil, errf(http.StatusBadRequest, "Jumlah tiap menu harus antara 1 dan 20.")
		}
		notes := strings.TrimSpace(in.Notes)
		if utf8.RuneCountInString(notes) > 160 {
			return nil, errf(http.StatusBadRequest, "Catatan maksimal 160 karakter.")
		}
		out = append(out, orderItemInput{MenuID: in.MenuID, Quantity: in.Quantity, Notes: notes})
	}
	return out, nil
}

// buildSnapshot validates menus and builds order item snapshots with current
// menu name and price. Prices are copied into order_items so later menu price
// changes never alter historical orders.
func (h *Handler) buildSnapshot(ctx context.Context, q querier, inputs []orderItemInput) ([]models.OrderItem, int, *appErr) {
	normalized, aerr := normalizeItems(inputs)
	if aerr != nil {
		return nil, 0, aerr
	}
	ids := make([]int64, 0, len(normalized))
	seen := make(map[int64]bool, len(normalized))
	for _, in := range normalized {
		if !seen[in.MenuID] {
			seen[in.MenuID] = true
			ids = append(ids, in.MenuID)
		}
	}
	rows, err := q.Query(ctx, `SELECT id, name, price, is_available FROM menus WHERE id = ANY($1)`, ids)
	if err != nil {
		return nil, 0, errf(http.StatusInternalServerError, "Gagal memuat data menu.")
	}
	defer rows.Close()
	type menuInfo struct {
		name      string
		price     int
		available bool
	}
	menus := make(map[int64]menuInfo, len(ids))
	for rows.Next() {
		var id int64
		var m menuInfo
		if err := rows.Scan(&id, &m.name, &m.price, &m.available); err != nil {
			return nil, 0, errf(http.StatusInternalServerError, "Gagal membaca data menu.")
		}
		menus[id] = m
	}
	if err := rows.Err(); err != nil {
		return nil, 0, errf(http.StatusInternalServerError, "Gagal membaca data menu.")
	}

	items := make([]models.OrderItem, 0, len(normalized))
	total := 0
	for _, in := range normalized {
		m, ok := menus[in.MenuID]
		if !ok {
			return nil, 0, errf(http.StatusBadRequest, "Ada menu yang tidak ditemukan. Muat ulang halaman lalu coba lagi.")
		}
		if !m.available {
			return nil, 0, errf(http.StatusConflict, "Menu %s sedang habis. Hapus dari pesanan untuk melanjutkan.", m.name)
		}
		subtotal := m.price * in.Quantity
		total += subtotal
		menuID := in.MenuID
		items = append(items, models.OrderItem{
			MenuID:   &menuID,
			MenuName: m.name,
			Price:    m.price,
			Quantity: in.Quantity,
			Notes:    in.Notes,
			Subtotal: subtotal,
		})
	}
	if total <= 0 {
		return nil, 0, errf(http.StatusBadRequest, "Total pesanan tidak valid.")
	}
	return items, total, nil
}

func (h *Handler) qrisBasePayload(ctx context.Context, tx pgx.Tx) (string, error) {
	var base string
	err := tx.QueryRow(ctx, `SELECT value FROM settings WHERE key = 'qris_static_payload'`).Scan(&base)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return "", err
	}
	if strings.TrimSpace(base) == "" {
		base = qris.BuildStatic(qris.DefaultMerchant)
	}
	return base, nil
}

// pickUniqueCode chooses a unique payment code (1..999) that is not used by any
// active WAITING_PAYMENT QRIS order and does not make the payable amount
// collide with another active QRIS order.
func (h *Handler) pickUniqueCode(ctx context.Context, tx pgx.Tx, total int) (int, error) {
	rows, err := tx.Query(ctx,
		`SELECT unique_code, payable_amount FROM orders
		 WHERE status = 'WAITING_PAYMENT' AND payment_method = 'QRIS'`)
	if err != nil {
		return 0, err
	}
	defer rows.Close()
	usedCode := map[int]bool{}
	usedPayable := map[int]bool{}
	for rows.Next() {
		var code, payable int
		if err := rows.Scan(&code, &payable); err != nil {
			return 0, err
		}
		usedCode[code] = true
		usedPayable[payable] = true
	}
	if err := rows.Err(); err != nil {
		return 0, err
	}
	free := make([]int, 0, 999)
	for c := 1; c <= 999; c++ {
		if !usedCode[c] && !usedPayable[total+c] {
			free = append(free, c)
		}
	}
	if len(free) == 0 {
		return 0, errf(http.StatusServiceUnavailable, "Kode unik QRIS sedang penuh. Silakan coba lagi beberapa saat lagi.")
	}
	n, err := rand.Int(rand.Reader, big.NewInt(int64(len(free))))
	if err != nil {
		return 0, err
	}
	return free[n.Int64()], nil
}

const orderCodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

func generateOrderCode() (string, error) {
	b := make([]byte, 6)
	max := big.NewInt(int64(len(orderCodeAlphabet)))
	for i := range b {
		n, err := rand.Int(rand.Reader, max)
		if err != nil {
			return "", err
		}
		b[i] = orderCodeAlphabet[n.Int64()]
	}
	return "MC-" + string(b), nil
}

func nullableInt(p *int) any {
	if p == nil {
		return nil
	}
	return *p
}

// CreateOrder creates a new dine-in order for a table identified by its QR token.
func (h *Handler) CreateOrder(c *gin.Context) {
	ctx := c.Request.Context()
	var req createOrderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		abort(c, http.StatusBadRequest, "Format permintaan tidak valid.")
		return
	}
	qrToken := strings.TrimSpace(req.QRToken)
	name := strings.TrimSpace(req.CustomerName)
	method := strings.ToUpper(strings.TrimSpace(req.PaymentMethod))

	if qrToken == "" {
		abort(c, http.StatusBadRequest, "QR meja tidak ditemukan. Scan ulang QR yang ada di meja.")
		return
	}
	if name == "" || utf8.RuneCountInString(name) > 60 {
		abort(c, http.StatusBadRequest, "Nama pemesan wajib diisi (maksimal 60 karakter).")
		return
	}
	if method != models.MethodQRIS && method != models.MethodCash {
		abort(c, http.StatusBadRequest, "Metode pembayaran harus QRIS atau CASH.")
		return
	}

	var tableID int64
	var tableNumber string
	err := h.Pool.QueryRow(ctx,
		`SELECT id, table_number FROM tables WHERE qr_token = $1 AND is_active = TRUE`, qrToken).
		Scan(&tableID, &tableNumber)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			abort(c, http.StatusNotFound, "Meja tidak ditemukan atau QR tidak aktif. Silakan scan ulang QR di meja.")
			return
		}
		abortErr(c, err)
		return
	}

	items, total, aerr := h.buildSnapshot(ctx, h.Pool, req.Items)
	if aerr != nil {
		abortErr(c, aerr)
		return
	}

	var orderID int64
	const maxAttempts = 6
	for attempt := 0; attempt < maxAttempts; attempt++ {
		id, err := h.insertOrder(ctx, tableID, tableNumber, name, method, items, total)
		if err == nil {
			orderID = id
			break
		}
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" && attempt < maxAttempts-1 {
			// Unique code or order code collision: pick again.
			continue
		}
		abortErr(c, err)
		return
	}

	order, err := h.getOrderByID(c, orderID)
	if err != nil {
		abortErr(c, err)
		return
	}
	h.Hub.Broadcast(realtime.Event{Type: realtime.EventOrderNew, Data: order}, realtime.AudCashier, realtime.AudAdmin)
	c.JSON(http.StatusCreated, gin.H{"order": order})
}

func (h *Handler) insertOrder(ctx context.Context, tableID int64, tableNumber, customerName, method string, items []models.OrderItem, total int) (int64, error) {
	tx, err := h.Pool.Begin(ctx)
	if err != nil {
		return 0, err
	}
	defer tx.Rollback(ctx)

	expiresAt := time.Now().Add(time.Duration(h.Cfg.OrderExpiryMinutes) * time.Minute)
	status := models.StatusWaitingCash
	payable := total
	var uniqueCode *int
	qrPayload := ""

	if method == models.MethodQRIS {
		status = models.StatusWaitingPayment
		base, err := h.qrisBasePayload(ctx, tx)
		if err != nil {
			return 0, err
		}
		code, err := h.pickUniqueCode(ctx, tx, total)
		if err != nil {
			return 0, err
		}
		uniqueCode = &code
		payable = total + code
		payload, err := qris.BuildDynamic(base, payable)
		if err != nil {
			return 0, fmt.Errorf("membuat QRIS dinamis: %w", err)
		}
		qrPayload = payload
	}

	orderCode, err := generateOrderCode()
	if err != nil {
		return 0, err
	}

	var id int64
	err = tx.QueryRow(ctx,
		`INSERT INTO orders (order_code, table_id, table_number, customer_name, payment_method, status,
		                     total_amount, unique_code, payable_amount, qr_payload, expires_at)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
		 RETURNING id`,
		orderCode, tableID, tableNumber, customerName, method, status, total, nullableInt(uniqueCode), payable, qrPayload, expiresAt,
	).Scan(&id)
	if err != nil {
		return 0, err
	}

	for _, it := range items {
		if _, err := tx.Exec(ctx,
			`INSERT INTO order_items (order_id, menu_id, menu_name, price, quantity, notes, subtotal)
			 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
			id, it.MenuID, it.MenuName, it.Price, it.Quantity, it.Notes, it.Subtotal); err != nil {
			return 0, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return 0, err
	}
	return id, nil
}

// PublicGetOrder returns the status of an order by its public order code.
func (h *Handler) PublicGetOrder(c *gin.Context) {
	code := strings.ToUpper(strings.TrimSpace(c.Param("code")))
	order, err := h.getOrderByCode(c, code)
	if err != nil {
		abortErr(c, err)
		return
	}
	// Public response: never expose internal payment reference.
	order.PaymentReference = ""
	c.JSON(http.StatusOK, gin.H{"order": order, "server_time": time.Now()})
}

// CashierOrders returns waiting and paid orders for the cashier dashboard.
func (h *Handler) CashierOrders(c *gin.Context) {
	orders, err := h.queryOrders(c,
		`SELECT `+orderColumns+` FROM orders
		 WHERE status IN ('WAITING_PAYMENT', 'WAITING_CASH', 'PAID_AUTO', 'PAID_MANUAL')
		 ORDER BY created_at ASC`)
	if err != nil {
		abortErr(c, err)
		return
	}
	waiting := []*models.Order{}
	paid := []*models.Order{}
	for _, o := range orders {
		switch o.Status {
		case models.StatusWaitingPayment, models.StatusWaitingCash:
			waiting = append(waiting, o)
		case models.StatusPaidAuto, models.StatusPaidManual:
			paid = append(paid, o)
		}
	}
	var queuedCount int
	if err := h.Pool.QueryRow(c.Request.Context(),
		`SELECT COUNT(*) FROM orders WHERE status = 'QUEUED_BARISTA'`).Scan(&queuedCount); err != nil {
		abortErr(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"waiting": waiting, "paid": paid, "queued_count": queuedCount, "server_time": time.Now()})
}

// BaristaQueue returns forwarded orders in FIFO order (oldest forwarded first).
func (h *Handler) BaristaQueue(c *gin.Context) {
	orders, err := h.queryOrders(c,
		`SELECT `+orderColumns+` FROM orders
		 WHERE status = 'QUEUED_BARISTA'
		 ORDER BY forwarded_at ASC NULLS FIRST, id ASC`)
	if err != nil {
		abortErr(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"orders": orders, "server_time": time.Now()})
}

// VerifyPayment marks a waiting order as paid manually (cash or QRIS fallback).
func (h *Handler) VerifyPayment(c *gin.Context) {
	ctx := c.Request.Context()
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	claims := claimsOf(c)

	tx, err := h.Pool.Begin(ctx)
	if err != nil {
		abortErr(c, err)
		return
	}
	defer tx.Rollback(ctx)

	o, err := scanOrder(tx.QueryRow(ctx, `SELECT `+orderColumns+` FROM orders WHERE id = $1 FOR UPDATE`, id))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			abort(c, http.StatusNotFound, "Pesanan tidak ditemukan.")
			return
		}
		abortErr(c, err)
		return
	}
	switch o.Status {
	case models.StatusWaitingCash, models.StatusWaitingPayment:
		// allowed
	case models.StatusPaidAuto:
		abort(c, http.StatusConflict, "Pesanan ini sudah lunas otomatis via QRIS.")
		return
	case models.StatusPaidManual:
		abort(c, http.StatusConflict, "Pesanan ini sudah ditandai lunas.")
		return
	default:
		abort(c, http.StatusConflict, "Pesanan dengan status %s tidak bisa diverifikasi pembayarannya.", o.Status)
		return
	}

	if _, err := tx.Exec(ctx,
		`UPDATE orders SET status = $2, paid_at = now(), verified_by = $3, updated_at = now() WHERE id = $1`,
		id, models.StatusPaidManual, claims.UserID); err != nil {
		abortErr(c, err)
		return
	}
	if err := tx.Commit(ctx); err != nil {
		abortErr(c, err)
		return
	}

	order, err := h.getOrderByID(c, id)
	if err != nil {
		abortErr(c, err)
		return
	}
	h.Hub.Broadcast(realtime.Event{Type: realtime.EventOrderPaid, Data: order}, realtime.AudCashier, realtime.AudAdmin)
	c.JSON(http.StatusOK, gin.H{"order": order})
}

// ReviseOrderItems lets the cashier change items or notes before forwarding to the barista.
func (h *Handler) ReviseOrderItems(c *gin.Context) {
	ctx := c.Request.Context()
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	var req reviseOrderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		abort(c, http.StatusBadRequest, "Format permintaan tidak valid.")
		return
	}

	tx, err := h.Pool.Begin(ctx)
	if err != nil {
		abortErr(c, err)
		return
	}
	defer tx.Rollback(ctx)

	o, err := scanOrder(tx.QueryRow(ctx, `SELECT `+orderColumns+` FROM orders WHERE id = $1 FOR UPDATE`, id))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			abort(c, http.StatusNotFound, "Pesanan tidak ditemukan.")
			return
		}
		abortErr(c, err)
		return
	}
	switch o.Status {
	case models.StatusWaitingPayment, models.StatusWaitingCash, models.StatusPaidAuto, models.StatusPaidManual:
		// allowed
	default:
		abort(c, http.StatusConflict, "Pesanan sudah diteruskan ke barista atau selesai, jadi tidak bisa direvisi.")
		return
	}

	items, total, aerr := h.buildSnapshot(ctx, tx, req.Items)
	if aerr != nil {
		abortErr(c, aerr)
		return
	}

	uniqueCode := o.UniqueCode
	payable := total
	qrPayload := o.QRPayload

	if o.PaymentMethod == models.MethodQRIS {
		if o.Status == models.StatusWaitingPayment {
			code := 0
			if uniqueCode != nil {
				var taken bool
				if err := tx.QueryRow(ctx,
					`SELECT EXISTS(SELECT 1 FROM orders WHERE status = 'WAITING_PAYMENT' AND payment_method = 'QRIS'
					 AND payable_amount = $1 AND id <> $2)`, total+*uniqueCode, id).Scan(&taken); err != nil {
					abortErr(c, err)
					return
				}
				if !taken {
					code = *uniqueCode
				}
			}
			if code == 0 {
				newCode, err := h.pickUniqueCode(ctx, tx, total)
				if err != nil {
					abortErr(c, err)
					return
				}
				code = newCode
			}
			uniqueCode = &code
			payable = total + code
			base, err := h.qrisBasePayload(ctx, tx)
			if err != nil {
				abortErr(c, err)
				return
			}
			payload, err := qris.BuildDynamic(base, payable)
			if err != nil {
				abortErr(c, err)
				return
			}
			qrPayload = payload
		} else if uniqueCode != nil {
			payable = total + *uniqueCode
		}
	}

	if _, err := tx.Exec(ctx, `DELETE FROM order_items WHERE order_id = $1`, id); err != nil {
		abortErr(c, err)
		return
	}
	for _, it := range items {
		if _, err := tx.Exec(ctx,
			`INSERT INTO order_items (order_id, menu_id, menu_name, price, quantity, notes, subtotal)
			 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
			id, it.MenuID, it.MenuName, it.Price, it.Quantity, it.Notes, it.Subtotal); err != nil {
			abortErr(c, err)
			return
		}
	}
	if _, err := tx.Exec(ctx,
		`UPDATE orders SET total_amount = $2, unique_code = $3, payable_amount = $4, qr_payload = $5, updated_at = now()
		 WHERE id = $1`,
		id, total, nullableInt(uniqueCode), payable, qrPayload); err != nil {
		abortErr(c, err)
		return
	}
	if err := tx.Commit(ctx); err != nil {
		abortErr(c, err)
		return
	}

	order, err := h.getOrderByID(c, id)
	if err != nil {
		abortErr(c, err)
		return
	}
	h.Hub.Broadcast(realtime.Event{Type: realtime.EventOrderUpdated, Data: order}, realtime.AudCashier, realtime.AudAdmin)
	c.JSON(http.StatusOK, gin.H{"order": order})
}

// CancelOrder cancels an order that has not been forwarded to the barista yet.
func (h *Handler) CancelOrder(c *gin.Context) {
	ctx := c.Request.Context()
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	tx, err := h.Pool.Begin(ctx)
	if err != nil {
		abortErr(c, err)
		return
	}
	defer tx.Rollback(ctx)

	o, err := scanOrder(tx.QueryRow(ctx, `SELECT `+orderColumns+` FROM orders WHERE id = $1 FOR UPDATE`, id))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			abort(c, http.StatusNotFound, "Pesanan tidak ditemukan.")
			return
		}
		abortErr(c, err)
		return
	}
	switch o.Status {
	case models.StatusWaitingPayment, models.StatusWaitingCash, models.StatusPaidAuto, models.StatusPaidManual:
		// allowed
	case models.StatusQueuedBarista:
		abort(c, http.StatusConflict, "Pesanan sudah diteruskan ke barista dan tidak bisa dibatalkan.")
		return
	default:
		abort(c, http.StatusConflict, "Pesanan dengan status %s tidak bisa dibatalkan.", o.Status)
		return
	}
	if _, err := tx.Exec(ctx,
		`UPDATE orders SET status = $2, canceled_at = now(), updated_at = now() WHERE id = $1`,
		id, models.StatusCanceled); err != nil {
		abortErr(c, err)
		return
	}
	if err := tx.Commit(ctx); err != nil {
		abortErr(c, err)
		return
	}
	order, err := h.getOrderByID(c, id)
	if err != nil {
		abortErr(c, err)
		return
	}
	h.Hub.Broadcast(realtime.Event{Type: realtime.EventOrderCanceled, Data: order}, realtime.AudCashier, realtime.AudAdmin)
	c.JSON(http.StatusOK, gin.H{"order": order})
}

// ForwardOrder sends a paid order to the barista queue (FIFO by forwarded_at).
func (h *Handler) ForwardOrder(c *gin.Context) {
	ctx := c.Request.Context()
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	tx, err := h.Pool.Begin(ctx)
	if err != nil {
		abortErr(c, err)
		return
	}
	defer tx.Rollback(ctx)

	o, err := scanOrder(tx.QueryRow(ctx, `SELECT `+orderColumns+` FROM orders WHERE id = $1 FOR UPDATE`, id))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			abort(c, http.StatusNotFound, "Pesanan tidak ditemukan.")
			return
		}
		abortErr(c, err)
		return
	}
	switch o.Status {
	case models.StatusPaidAuto, models.StatusPaidManual:
		// allowed
	case models.StatusWaitingPayment, models.StatusWaitingCash:
		abort(c, http.StatusConflict, "Pesanan belum lunas. Verifikasi pembayaran terlebih dahulu.")
		return
	case models.StatusQueuedBarista:
		abort(c, http.StatusConflict, "Pesanan sudah diteruskan ke barista.")
		return
	default:
		abort(c, http.StatusConflict, "Pesanan dengan status %s tidak bisa diteruskan.", o.Status)
		return
	}
	if _, err := tx.Exec(ctx,
		`UPDATE orders SET status = $2, forwarded_at = now(), updated_at = now() WHERE id = $1`,
		id, models.StatusQueuedBarista); err != nil {
		abortErr(c, err)
		return
	}
	if err := tx.Commit(ctx); err != nil {
		abortErr(c, err)
		return
	}
	order, err := h.getOrderByID(c, id)
	if err != nil {
		abortErr(c, err)
		return
	}
	h.Hub.Broadcast(realtime.Event{Type: realtime.EventOrderForwarded, Data: order},
		realtime.AudBarista, realtime.AudCashier, realtime.AudAdmin)
	c.JSON(http.StatusOK, gin.H{"order": order})
}

// CompleteOrder marks a barista queue order as completed.
func (h *Handler) CompleteOrder(c *gin.Context) {
	ctx := c.Request.Context()
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	tx, err := h.Pool.Begin(ctx)
	if err != nil {
		abortErr(c, err)
		return
	}
	defer tx.Rollback(ctx)

	o, err := scanOrder(tx.QueryRow(ctx, `SELECT `+orderColumns+` FROM orders WHERE id = $1 FOR UPDATE`, id))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			abort(c, http.StatusNotFound, "Pesanan tidak ditemukan.")
			return
		}
		abortErr(c, err)
		return
	}
	if o.Status != models.StatusQueuedBarista {
		abort(c, http.StatusConflict, "Pesanan dengan status %s tidak ada di antrean barista.", o.Status)
		return
	}
	if _, err := tx.Exec(ctx,
		`UPDATE orders SET status = $2, completed_at = now(), updated_at = now() WHERE id = $1`,
		id, models.StatusCompleted); err != nil {
		abortErr(c, err)
		return
	}
	if err := tx.Commit(ctx); err != nil {
		abortErr(c, err)
		return
	}
	order, err := h.getOrderByID(c, id)
	if err != nil {
		abortErr(c, err)
		return
	}
	h.Hub.Broadcast(realtime.Event{Type: realtime.EventOrderCompleted, Data: order},
		realtime.AudBarista, realtime.AudCashier, realtime.AudAdmin)
	c.JSON(http.StatusOK, gin.H{"order": order})
}

// StartExpiryWorker runs a background job that expires unpaid orders after the
// payment window (default 10 minutes).
func (h *Handler) StartExpiryWorker(ctx context.Context) {
	go func() {
		ticker := time.NewTicker(5 * time.Second)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				h.expireOverdueOrders(ctx)
			}
		}
	}()
}

func (h *Handler) expireOverdueOrders(parent context.Context) {
	ctx, cancel := context.WithTimeout(parent, 10*time.Second)
	defer cancel()

	rows, err := h.Pool.Query(ctx,
		`UPDATE orders SET status = $1, updated_at = now()
		 WHERE status IN ($2, $3) AND expires_at IS NOT NULL AND expires_at < now()
		 RETURNING `+orderColumns,
		models.StatusExpired, models.StatusWaitingPayment, models.StatusWaitingCash)
	if err != nil {
		log.Printf("expire orders: %v", err)
		return
	}
	var expired []*models.Order
	for rows.Next() {
		o, err := scanOrder(rows)
		if err != nil {
			log.Printf("expire orders scan: %v", err)
			break
		}
		expired = append(expired, o)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		log.Printf("expire orders rows: %v", err)
		return
	}
	for _, o := range expired {
		// The partial unique index only covers WAITING_PAYMENT rows, so the
		// unique code is released as soon as the order becomes EXPIRED.
		h.Hub.Broadcast(realtime.Event{Type: realtime.EventOrderExpired, Data: o}, realtime.AudCashier, realtime.AudAdmin)
	}
}
