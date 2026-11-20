-- BetaMezmur migration 018
-- Creates audit_logs for the five approved user-management events.

CREATE TABLE audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    actor_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    actor_name VARCHAR(150) NOT NULL,
    actor_email VARCHAR(255) NOT NULL,
    actor_role VARCHAR(30) NOT NULL,

    action VARCHAR(40) NOT NULL CHECK (
        action IN (
            'USER_APPROVED',
            'USER_ROLE_CHANGED',
            'USER_SUSPENDED',
            'USER_REACTIVATED',
            'USER_DELETED'
        )
    ),

    target_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    target_name VARCHAR(150) NOT NULL,
    target_email VARCHAR(255) NOT NULL,

    details JSONB NOT NULL DEFAULT '{}'::JSONB,

    ip_address INET,
    user_agent TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_created_at
    ON audit_logs(created_at DESC);

CREATE INDEX idx_audit_logs_action_created_at
    ON audit_logs(action, created_at DESC);

CREATE INDEX idx_audit_logs_actor_user_id
    ON audit_logs(actor_user_id);

CREATE INDEX idx_audit_logs_target_user_id
    ON audit_logs(target_user_id);
