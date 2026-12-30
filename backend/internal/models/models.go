package models

import "time"

// Order statuses.
const (
	StatusWaitingPayment  = "WAITING_PAYMENT"
	StatusWaitingCash     = "WAITING_CASH"
	StatusPaidAuto        = "PAID_AUTO"
	StatusPaidManual      = "PAID_MANUAL"
	StatusQueuedBarista   = "QUEUED_BARISTA"
	StatusCompleted       = "COMPLETED"
	StatusExpired         = "EXPIRED"
	StatusCanceled        = "CANCELED"
)

// Payment methods.
const (
	MethodQRIS = "QRIS"
	MethodCash = "CASH"
)

// Staff roles.
const (
	RoleCashier = "cashier"
	RoleBarista = "barista"
	RoleAdmin   = "admin"
)

type User struct {
	ID           int64     `json:"id"`
	Name         string    `json:"name"`
	Username     string    `json:"username"`
	PasswordHash string    `json:"-"`
	Role         string    `json:"role"`
	CreatedAt    time.Time `json:"created_at"`
}

type Table struct {
	ID          int64     `json:"id"`
	TableNumber string    `json:"table_number"`
	QRToken     string    `json:"qr_token"`
	IsActive    bool      `json:"is_active"`
	CreatedAt   time.Time `json:"created_at"`
}

type Menu struct {
	ID          int64     `json:"id"`
	Name        string    `json:"name"`
	Category    string    `json:"category"`
	Description string    `json:"description"`
	Price       int       `json:"price"`
	IsAvailable bool      `json:"is_available"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type OrderItem struct {
	ID       int64  `json:"id"`
	OrderID  int64  `json:"order_id"`
	MenuID   *int64 `json:"menu_id"`
	MenuName string `json:"menu_name"`
	Price    int    `json:"price"`
	Quantity int    `json:"quantity"`
	Notes    string `json:"notes"`
	Subtotal int    `json:"subtotal"`
}

type Order struct {
	ID               int64       `json:"id"`
	OrderCode        string      `json:"order_code"`
	TableID          *int64      `json:"table_id"`
	TableNumber      string      `json:"table_number"`
	CustomerName     string      `json:"customer_name"`
	PaymentMethod    string      `json:"payment_method"`
	Status           string      `json:"status"`
	TotalAmount      int         `json:"total_amount"`
	UniqueCode       *int        `json:"unique_code"`
	PayableAmount    int         `json:"payable_amount"`
	QRPayload        string      `json:"qr_payload,omitempty"`
	PaymentReference string      `json:"payment_reference,omitempty"`
	VerifiedBy       *int64      `json:"verified_by,omitempty"`
	PaidAt           *time.Time  `json:"paid_at"`
	ForwardedAt      *time.Time  `json:"forwarded_at"`
	CompletedAt      *time.Time  `json:"completed_at"`
	CanceledAt       *time.Time  `json:"canceled_at"`
	ExpiresAt        *time.Time  `json:"expires_at"`
	CreatedAt        time.Time   `json:"created_at"`
	UpdatedAt        time.Time   `json:"updated_at"`
	Items            []OrderItem `json:"items"`
}
