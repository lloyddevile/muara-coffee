package realtime

import (
	"sync"
	"time"
)

// Event is a real-time message pushed to SSE clients.
type Event struct {
	Type string    `json:"type"`
	Data any       `json:"data"`
	Time time.Time `json:"time"`
}

// Event type names.
const (
	EventOrderNew       = "order:new"
	EventOrderPaid      = "order:paid"
	EventOrderUpdated   = "order:updated"
	EventOrderCanceled  = "order:canceled"
	EventOrderExpired   = "order:expired"
	EventOrderForwarded = "order:forwarded"
	EventOrderCompleted = "order:completed"
	EventMenuUpdated    = "menu:updated"
)

// Audience names.
const (
	AudCashier = "cashier"
	AudBarista = "barista"
	AudAdmin   = "admin"
	AudPublic  = "public"
)

type client struct {
	audiences map[string]bool
	ch        chan Event
}

// Hub is an in-memory publish/subscribe broker for SSE connections.
type Hub struct {
	mu      sync.RWMutex
	clients map[*client]struct{}
}

func NewHub() *Hub {
	return &Hub{clients: make(map[*client]struct{})}
}

// Subscribe registers a client for the given audiences. Call the returned
// function to unsubscribe.
func (h *Hub) Subscribe(audiences ...string) (<-chan Event, func()) {
	c := &client{
		audiences: make(map[string]bool, len(audiences)),
		ch:        make(chan Event, 32),
	}
	for _, a := range audiences {
		c.audiences[a] = true
	}
	if c.audiences[AudAdmin] {
		// Admin receives every event.
		c.audiences[AudCashier] = true
		c.audiences[AudBarista] = true
	}
	h.mu.Lock()
	h.clients[c] = struct{}{}
	h.mu.Unlock()

	cancel := func() {
		h.mu.Lock()
		delete(h.clients, c)
		h.mu.Unlock()
	}
	return c.ch, cancel
}

// Broadcast sends an event to every client subscribed to at least one of the audiences.
func (h *Hub) Broadcast(ev Event, audiences ...string) {
	if ev.Time.IsZero() {
		ev.Time = time.Now()
	}
	want := make(map[string]bool, len(audiences))
	for _, a := range audiences {
		want[a] = true
	}

	h.mu.RLock()
	defer h.mu.RUnlock()
	for c := range h.clients {
		deliver := false
		for a := range c.audiences {
			if want[a] {
				deliver = true
				break
			}
		}
		if !deliver {
			continue
		}
		select {
		case c.ch <- ev:
		default:
			// Slow client: drop the event instead of blocking the publisher.
		}
	}
}
