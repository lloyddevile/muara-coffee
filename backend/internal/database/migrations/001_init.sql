-- Muara Coffee — self-order & payment system schema (6 tables)

CREATE TABLE IF NOT EXISTS users (
    id            BIGSERIAL PRIMARY KEY,
    name          TEXT        NOT NULL,
    username      TEXT        NOT NULL UNIQUE,
    password_hash TEXT        NOT NULL,
    role          TEXT        NOT NULL CHECK (role IN ('cashier', 'barista', 'admin')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tables (
    id           BIGSERIAL PRIMARY KEY,
    table_number TEXT        NOT NULL UNIQUE,
    qr_token     TEXT        NOT NULL UNIQUE,
    is_active    BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS menus (
    id           BIGSERIAL PRIMARY KEY,
    name         TEXT        NOT NULL,
    category     TEXT        NOT NULL DEFAULT 'Kopi',
    description  TEXT        NOT NULL DEFAULT '',
    price        INTEGER     NOT NULL CHECK (price >= 0),
    is_available BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
    id                BIGSERIAL PRIMARY KEY,
    order_code        TEXT        NOT NULL UNIQUE,
    table_id          BIGINT      REFERENCES tables(id) ON DELETE SET NULL,
    table_number      TEXT        NOT NULL,
    customer_name     TEXT        NOT NULL,
    payment_method    TEXT        NOT NULL CHECK (payment_method IN ('QRIS', 'CASH')),
    status            TEXT        NOT NULL CHECK (status IN (
                          'WAITING_PAYMENT', 'WAITING_CASH', 'PAID_AUTO', 'PAID_MANUAL',
                          'QUEUED_BARISTA', 'COMPLETED', 'EXPIRED', 'CANCELED')),
    total_amount      INTEGER     NOT NULL DEFAULT 0,
    unique_code       INTEGER,
    payable_amount    INTEGER     NOT NULL DEFAULT 0,
    qr_payload        TEXT        NOT NULL DEFAULT '',
    payment_reference TEXT        NOT NULL DEFAULT '',
    verified_by       BIGINT      REFERENCES users(id) ON DELETE SET NULL,
    paid_at           TIMESTAMPTZ,
    forwarded_at      TIMESTAMPTZ,
    completed_at      TIMESTAMPTZ,
    canceled_at       TIMESTAMPTZ,
    expires_at        TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One active QRIS order per unique code. The code is released automatically
-- when the order leaves WAITING_PAYMENT (paid, expired, or canceled).
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_active_unique_code
    ON orders (unique_code)
    WHERE unique_code IS NOT NULL AND status = 'WAITING_PAYMENT' AND payment_method = 'QRIS';

CREATE INDEX IF NOT EXISTS idx_orders_status       ON orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at   ON orders (created_at);
CREATE INDEX IF NOT EXISTS idx_orders_paid_at      ON orders (paid_at);
CREATE INDEX IF NOT EXISTS idx_orders_forwarded_at ON orders (forwarded_at);

CREATE TABLE IF NOT EXISTS order_items (
    id        BIGSERIAL PRIMARY KEY,
    order_id  BIGINT  NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_id   BIGINT  REFERENCES menus(id) ON DELETE SET NULL,
    menu_name TEXT    NOT NULL,
    price     INTEGER NOT NULL,
    quantity  INTEGER NOT NULL CHECK (quantity > 0),
    notes     TEXT    NOT NULL DEFAULT '',
    subtotal  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id);

CREATE TABLE IF NOT EXISTS settings (
    key        TEXT PRIMARY KEY,
    value      TEXT        NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
