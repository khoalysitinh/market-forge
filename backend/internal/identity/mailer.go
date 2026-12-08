package identity

import (
	"crypto/tls"
	"errors"
	"fmt"
	"io"
	"net"
	"net/mail"
	"net/smtp"
	"strconv"
	"strings"
	"time"
)

type SignupMailer interface {
	SendVerificationCode(to, code string) error
}

type GmailMailer struct {
	host        string
	port        int
	senderEmail string
	appPassword string
}

func NewGmailMailer(host string, port int, senderEmail, appPassword string) *GmailMailer {
	return &GmailMailer{
		host:        host,
		port:        port,
		senderEmail: strings.TrimSpace(senderEmail),
		appPassword: strings.Join(strings.Fields(appPassword), ""),
	}
}

func (m *GmailMailer) SendVerificationCode(to, code string) error {
	if m.host == "" || m.port == 0 || m.senderEmail == "" || m.appPassword == "" {
		return errors.New("Gmail SMTP is not configured")
	}
	if len(code) != 6 {
		return errors.New("verification code must contain 6 digits")
	}
	for _, digit := range code {
		if digit < '0' || digit > '9' {
			return errors.New("verification code must contain only digit")
		}
	}
	sender, err := mail.ParseAddress(m.senderEmail)
	if err != nil || sender.Address != m.senderEmail {
		return errors.New("MF_SMTP_USERNAME must be a valid email address")
	}

	recipient, err := mail.ParseAddress(to)
	if err != nil || recipient.Address != to {
		return errors.New("recipient must be a valid email address")
	}

	message := strings.Join([]string{
		"From: " + (&mail.Address{Name: "Market Forge", Address: sender.Address}).String(),
		"To: " + recipient.Address,
		"Subject: Market Forge email verification code",
		"MIME-Version: 1.0",
		"Content-Type: text/plain; charset=UTF-8",
		"",
		"Your Market Forge verification code is: " + code,
		"This code expires in 10 minutes.",
		"",
	}, "\r\n")

	address := net.JoinHostPort(m.host, strconv.Itoa(m.port))
	conn, err := net.DialTimeout("tcp", address, 10*time.Second)
	if err != nil {
		return fmt.Errorf("connect to SMTP server: %w", err)
	}
	defer conn.Close()

	if err := conn.SetDeadline(time.Now().Add(20 * time.Second)); err != nil {
		return fmt.Errorf("set SMTP timeout: %w", err)
	}

	client, err := smtp.NewClient(conn, m.host)
	if err != nil {
		return fmt.Errorf("start SMTP client: %w", err)
	}
	defer client.Close()

	if ok, _ := client.Extension("STARTTLS"); !ok {
		return errors.New("SMTP server does not offer STARTTLS")
	}
	if err := client.StartTLS(&tls.Config{
		ServerName: m.host,
		MinVersion: tls.VersionTLS12,
	}); err != nil {
		return fmt.Errorf("start SMTP TLS: %w", err)
	}

	auth := smtp.PlainAuth("", m.senderEmail, m.appPassword, m.host)
	if err := client.Auth(auth); err != nil {
		return fmt.Errorf("authenticate with Gmail SMTP: %w", err)
	}
	if err := client.Mail(sender.Address); err != nil {
		return fmt.Errorf("set SMTP sender: %w", err)
	}
	if err := client.Rcpt(recipient.Address); err != nil {
		return fmt.Errorf("set SMTP recipient: %w", err)
	}

	writer, err := client.Data()
	if err != nil {
		return fmt.Errorf("start SMTP message: %w", err)
	}
	if _, err := io.WriteString(writer, message); err != nil {
		_ = writer.Close()
		return fmt.Errorf("write SMTP message: %w", err)
	}
	if err := writer.Close(); err != nil {
		return fmt.Errorf("finish SMTP message: %w", err)
	}
	if err := client.Quit(); err != nil {
		return fmt.Errorf("close SMTP session: %w", err)
	}

	return nil
}
