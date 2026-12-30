package handlers

import (
	"crypto/subtle"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"

	"muara-coffee/backend/internal/models"
	"muara-coffee/backend/internal/realtime"
)

type qrisWebhookRequest struct {
	Amount     any    `json:"amount"`
	Reference  string `json:"reference"`
	MerchantID string `json:"merchant_id"`
}

// parseAmount accepts JSON numbers or numeric strings like "25005" / "25005.00".
func parseAmount(v any) (int, bool) {
	switch t := v.(type) {
	case json.Number:
		if n, err := strconv.ParseInt(t.String(), 10, 64); err == nil {
			return int(n), true
		}
		if f, err := t.Float64(); err == nil {
			return int(f + 0.5), true
		}
	case float64:
		if t != float64(int64(t)) {
			return 0, false
		}
		return int(t), true
	case string:
		s := strings.TrimSpace(t)
		s = strings.TrimSuffix(strings.TrimSuffix(s, ".00"), ",00")
		s = strings.ReplaceAll(s, ".", "")
		s = strings.ReplaceAll(s, ",", "")
		s = strings.ReplaceAll(strings.TrimSpace(s), "Rp", "")
		s = strings.TrimSpace(s)
		if n, err := strconv.Atoi(s); err == nil {
			return n, true
		}
	}
	return 0, false
}

// QRISWebhook receives payment notifications from the Android QRIS listener phone.
// It is protected by the X-Listener-Secret (or X-API-Key) header.
func (h *Handler) QRISWebhook(c *gin.Context) {
	secret := c.GetHeader("X-Listener-Secret")
	if secret == "" {
		secret = c.GetHeader("X-API-Key")
	}
	if subtle.ConstantTimeCompare([]byte(secret), []byte(h.Cfg.QRISListenerSecret)) != 1 {
		abort(c, http.StatusUnauthorized, "Secret listener tidak valid.")
		return
	}

	var req qrisWebhookRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		abort(c, http.StatusBadRequest, "Format permintaan tidak valid.")
		return
	}
	amount, ok := parseAmount(req.Amount)
	if !ok || amount <= 0 {
		abort(c, http.StatusBadRequest, "Nominal pembayaran tidak valid.")
		return
	}
	reference := strings.TrimSpace(req.Reference)
	if len(reference) > 120 {
		reference = reference[:120]
	}

	ctx := c.Request.Context()
	var orderID int64
	err := h.Pool.QueryRow(ctx,
		`UPDATE orders SET status = $2, paid_at = now(), payment_reference = $3, updated_at = now()
		 WHERE id = (
		     SELECT id FROM orders
		     WHERE status = 'WAITING_PAYMENT' AND payment_method = 'QRIS' AND payable_amount = $1
		     ORDER BY created_at ASC
		     LIMIT 1
		     FOR UPDATE SKIP LOCKED
		 )
		 RETURNING id`,
		amount, models.StatusPaidAuto, reference).Scan(&orderID)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			// Idempotent retry: same reference already processed.
			if reference != "" {
				var existingID int64
				err2 := h.Pool.QueryRow(ctx,
					`SELECT id FROM orders WHERE payment_reference = $1 AND status NOT IN ('EXPIRED', 'CANCELED')
					 ORDER BY paid_at DESC LIMIT 1`, reference).Scan(&existingID)
				if err2 == nil {
					c.JSON(http.StatusOK, gin.H{"status": "duplicate", "message": "Notifikasi sudah pernah diproses."})
					return
				}
			}
			abort(c, http.StatusNotFound, "Tidak ada pesanan QRIS yang menunggu pembayaran dengan nominal tersebut.")
			return
		}
		abortErr(c, err)
		return
	}

	order, err := h.getOrderByID(c, orderID)
	if err != nil {
		abortErr(c, err)
		return
	}
	h.Hub.Broadcast(realtime.Event{Type: realtime.EventOrderPaid, Data: order}, realtime.AudCashier, realtime.AudAdmin)
	c.JSON(http.StatusOK, gin.H{"status": "paid", "order": order})
}
