package config

import "testing"

func TestFormatURLKeepsDynamoEndpointAndTLSModeCase(t *testing.T) {
	c := Connection{Name: "local", Driver: DynamoDB, Host: "http://localhost:8000"}
	back, err := ParseURL(c.FormatURL())
	if err != nil || back.Host != c.Host || back.Port != 0 {
		t.Fatalf("round trip of %q: %+v, %v (url %s)", c.Host, back, err, c.FormatURL())
	}
	if _, ok := back.Options["endpoint_scheme"]; ok {
		t.Fatal("endpoint_scheme must be consumed, not kept as an option")
	}
	m, err := ParseURL("mysql://u@h/db?TLSMode=verify-full")
	if err != nil || m.SSLMode != "verify-full" {
		t.Fatalf("TLSMode spelling: %+v, %v", m, err)
	}
}
