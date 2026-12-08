CREATE TABLE signup_registrations (
    id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    email               VARCHAR(254) NOT NULL,
    email_canonical     VARCHAR(254)
                        CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    step                ENUM('PENDING_EMAIL', 'PENDING_PASSWORD', 'PENDING_PROFILE')
                        NOT NULL DEFAULT 'PENDING_EMAIL',
    email_verified_at   DATETIME(6) NULL,
    password_hash       VARCHAR(255) NULL,
    completed_user_id   BIGINT UNSIGNED NULL,
    created_at          DATETIME(6) NOT NULL,
    updated_at          DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_signup_email_canonical (email_canonical),
    KEY idx_signup_step_updated (step, updated_at),
    CONSTRAINT fk_signup_completed_user
        FOREIGN KEY (completed_user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE email_verifications (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    registration_id BIGINT UNSIGNED NOT NULL,
    code_hash       CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    attempts        TINYINT UNSIGNED NOT NULL DEFAULT 0,
    sent_at         DATETIME(6) NOT NULL,
    expires_at      DATETIME(6) NOT NULL,
    used_at         DATETIME(6) NULL,
    invalidated_at  DATETIME(6) NULL,
    created_at      DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_verification_registration (registration_id, created_at),
    CONSTRAINT fk_verification_registration
        FOREIGN KEY (registration_id) REFERENCES signup_registrations (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE signup_sessions (
    token_hash      CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    registration_id BIGINT UNSIGNED NOT NULL,
    created_at      DATETIME(6) NOT NULL,
    expires_at      DATETIME(6) NOT NULL,
    revoked_at      DATETIME(6) NULL,
    PRIMARY KEY (token_hash),
    KEY idx_signup_sessions_registration (registration_id),
    KEY idx_signup_sessions_expires (expires_at),
    CONSTRAINT fk_signup_session_registration
        FOREIGN KEY (registration_id) REFERENCES signup_registrations (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;