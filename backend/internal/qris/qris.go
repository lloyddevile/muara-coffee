package qris

import (
	"errors"
	"fmt"
	"sort"
	"strconv"
	"strings"
)

// Merchant describes the static QRIS merchant data.
type Merchant struct {
	PAN      string // Merchant PAN (tag 26 sub 01)
	MID      string // Merchant ID (tag 26 sub 02)
	Name     string // Merchant name (tag 59), max 25 chars
	City     string // Merchant city (tag 60), max 15 chars
	Postal   string // Postal code (tag 61)
	MCC      string // Merchant category code (tag 52)
	Currency string // Currency code (tag 53)
	Country  string // Country code (tag 58)
}

// DefaultMerchant returns demo merchant data used when no static QRIS payload is configured.
var DefaultMerchant = Merchant{
	PAN:      "936009150000000001",
	MID:      "ID1024000000001",
	Name:     "MUARA COFFEE",
	City:     "BANDUNG",
	Postal:   "40115",
	MCC:      "5812",
	Currency: "360",
	Country:  "ID",
}

type tlv struct {
	Tag   string
	Value string
}

func encodeTLV(items []tlv) string {
	var b strings.Builder
	for _, it := range items {
		b.WriteString(it.Tag)
		b.WriteString(fmt.Sprintf("%02d", len(it.Value)))
		b.WriteString(it.Value)
	}
	return b.String()
}

// BuildStatic builds a static EMVCo QRIS payload for the merchant.
func BuildStatic(m Merchant) string {
	merchantAccount := encodeTLV([]tlv{
		{"00", "ID.CO.QRIS.WWW"},
		{"01", m.PAN},
		{"02", m.MID},
		{"03", "UMI"},
	})
	items := []tlv{
		{"00", "01"},
		{"01", "11"},
		{"26", merchantAccount},
		{"52", m.MCC},
		{"53", m.Currency},
		{"58", m.Country},
		{"59", truncate(m.Name, 25)},
		{"60", truncate(m.City, 15)},
		{"61", truncate(m.Postal, 10)},
	}
	payload := encodeTLV(items) + "6304"
	return payload + CRC16(payload)
}

// BuildDynamic converts a static payload into a dynamic payload with an amount.
func BuildDynamic(base string, amount int) (string, error) {
	if amount <= 0 {
		return "", errors.New("nominal harus lebih dari 0")
	}
	fields, err := parseTLV(base)
	if err != nil {
		return "", err
	}
	if _, ok := fields["00"]; !ok {
		return "", errors.New("payload QRIS tidak valid")
	}
	fields["01"] = "12" // dynamic
	delete(fields, "63")
	fields["54"] = strconv.Itoa(amount)

	tags := make([]string, 0, len(fields))
	for t := range fields {
		tags = append(tags, t)
	}
	sort.Strings(tags)

	items := make([]tlv, 0, len(tags))
	for _, t := range tags {
		items = append(items, tlv{Tag: t, Value: fields[t]})
	}
	payload := encodeTLV(items) + "6304"
	return payload + CRC16(payload), nil
}

// CRC16 computes the EMVCo CRC-16/CCITT-FALSE checksum of the input.
func CRC16(s string) string {
	crc := uint16(0xFFFF)
	for i := 0; i < len(s); i++ {
		crc ^= uint16(s[i]) << 8
		for j := 0; j < 8; j++ {
			if crc&0x8000 != 0 {
				crc = (crc << 1) ^ 0x1021
			} else {
				crc <<= 1
			}
		}
	}
	return strings.ToUpper(fmt.Sprintf("%04X", crc))
}

func parseTLV(s string) (map[string]string, error) {
	fields := make(map[string]string)
	i := 0
	for i < len(s) {
		if i+4 > len(s) {
			return nil, fmt.Errorf("format QRIS tidak valid pada posisi %d", i)
		}
		tag := s[i : i+2]
		length, err := strconv.Atoi(s[i+2 : i+4])
		if err != nil {
			return nil, fmt.Errorf("panjang field %s tidak valid", tag)
		}
		i += 4
		if i+length > len(s) {
			return nil, fmt.Errorf("nilai field %s terpotong", tag)
		}
		fields[tag] = s[i : i+length]
		i += length
	}
	return fields, nil
}

func truncate(s string, n int) string {
	if len(s) <= n {
		return s
	}
	return s[:n]
}
