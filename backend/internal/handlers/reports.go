package handlers

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	"muara-coffee/backend/internal/models"
)

type topItemRow struct {
	MenuName string `json:"menu_name"`
	Quantity int    `json:"quantity"`
	Revenue  int    `json:"revenue"`
}

// DailyReport returns daily revenue recap split by payment method. All values
// come from the price snapshots stored in orders and order_items.
func (h *Handler) DailyReport(c *gin.Context) {
	ctx := c.Request.Context()
	loc, err := time.LoadLocation(h.Cfg.TimeZone)
	if err != nil {
		loc = time.FixedZone("WIB", 7*3600)
	}
	day := time.Now().In(loc)
	if dateStr := c.Query("date"); dateStr != "" {
		parsed, err := time.ParseInLocation("2006-01-02", dateStr, loc)
		if err != nil {
			abort(c, http.StatusBadRequest, "Format tanggal harus YYYY-MM-DD.")
			return
		}
		day = parsed
	}
	start := time.Date(day.Year(), day.Month(), day.Day(), 0, 0, 0, 0, loc)
	end := start.AddDate(0, 0, 1)

	orders, err := h.queryOrders(c,
		`SELECT `+orderColumns+` FROM orders
		 WHERE paid_at >= $1 AND paid_at < $2 AND status NOT IN ('EXPIRED', 'CANCELED')
		 ORDER BY paid_at ASC`, start, end)
	if err != nil {
		abortErr(c, err)
		return
	}

	var (
		totalRevenue      int
		qrisRevenue       int
		cashRevenue       int
		qrisTransactions  int
		cashTransactions  int
		itemsSold         int
	)
	for _, o := range orders {
		totalRevenue += o.PayableAmount
		if o.PaymentMethod == models.MethodQRIS {
			qrisRevenue += o.PayableAmount
			qrisTransactions++
		} else {
			cashRevenue += o.PayableAmount
			cashTransactions++
		}
		for _, it := range o.Items {
			itemsSold += it.Quantity
		}
	}

	topItems := []topItemRow{}
	rows, err := h.Pool.Query(ctx,
		`SELECT oi.menu_name, SUM(oi.quantity)::int, SUM(oi.subtotal)::int
		 FROM order_items oi
		 JOIN orders o ON o.id = oi.order_id
		 WHERE o.paid_at >= $1 AND o.paid_at < $2 AND o.status NOT IN ('EXPIRED', 'CANCELED')
		 GROUP BY oi.menu_name
		 ORDER BY SUM(oi.quantity) DESC, SUM(oi.subtotal) DESC
		 LIMIT 5`, start, end)
	if err != nil {
		abortErr(c, err)
		return
	}
	defer rows.Close()
	for rows.Next() {
		var r topItemRow
		if err := rows.Scan(&r.MenuName, &r.Quantity, &r.Revenue); err != nil {
			abortErr(c, err)
			return
		}
		topItems = append(topItems, r)
	}
	if err := rows.Err(); err != nil {
		abortErr(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"date":               start.Format("2006-01-02"),
		"timezone":           h.Cfg.TimeZone,
		"total_transactions": len(orders),
		"total_revenue":      totalRevenue,
		"qris_revenue":       qrisRevenue,
		"qris_transactions":  qrisTransactions,
		"cash_revenue":       cashRevenue,
		"cash_transactions":  cashTransactions,
		"items_sold":         itemsSold,
		"top_items":          topItems,
		"orders":             orders,
	})
}
