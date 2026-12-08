-- Identity: users and server-side sessions.

CREATE TABLE users (
    id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    public_id           BINARY(16)      NOT NULL,
    username            VARCHAR(32)     NOT NULL,           -- stored lowercase
    display_name        VARCHAR(64)     NOT NULL,
    email               VARCHAR(254)    NULL,
    email_canonical     VARCHAR(254)   CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,
    email_verified_at   DATETIME(6)    NULL,
    password_hash       VARCHAR(255)   NOT NULL,           -- bcrypt hash, never the password
    country_code        CHAR(2)        CHARACTER SET ascii COLLATE ascii_bin NULL,
    phone_e164          VARCHAR(16)    CHARACTER SET ascii COLLATE ascii_bin NULL,
    phone_verified_at   DATETIME(6)    NULL,
    verified_phone_e164 VARCHAR(16)    CHARACTER SET ascii COLLATE ascii_bin
        GENERATED ALWAYS AS (
            CASE WHEN phone_verified_at IS NOT NULL THEN phone_e164 ELSE NULL END
        ) PERSISTENT,
    status              ENUM('ACTIVE', 'DISABLED') NOT NULL DEFAULT 'ACTIVE',
    role                ENUM('ADMIN', 'MANAGER', 'USER') NOT NULL DEFAULT 'USER',
    terms_version       VARCHAR(32)    NULL,
    privacy_version     VARCHAR(32)    NULL,
    accepted_at         DATETIME(6)    NULL,
    created_at          DATETIME(6)    NOT NULL,
    updated_at          DATETIME(6)    NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                                       ON UPDATE CURRENT_TIMESTAMP(6),
    last_login_at       DATETIME(6)    NULL,
    birthday            DATE           NULL,
    avatar_url          VARCHAR(2048)  NULL,
    bio                 VARCHAR(280)   NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_public_id (public_id),
    UNIQUE KEY uq_users_username (username),
    UNIQUE KEY uq_users_email_canonical (email_canonical),
    UNIQUE KEY uq_users_verified_phone_e164 (verified_phone_e164)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The browser holds a random session token in an HttpOnly cookie.
-- We only store SHA-256(token): a leaked database dump cannot be replayed
-- as a login cookie.
CREATE TABLE sessions (
    token_hash CHAR(64)        CHARACTER SET ascii NOT NULL,
    user_id    BIGINT UNSIGNED NOT NULL,
    csrf_token CHAR(64)        CHARACTER SET ascii NOT NULL,
    created_at DATETIME(6)     NOT NULL,
    expires_at DATETIME(6)     NOT NULL,
    revoked_at DATETIME(6)     NULL,
    PRIMARY KEY (token_hash),
    KEY idx_sessions_user (user_id),
    KEY idx_sessions_expires (expires_at),
    CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
