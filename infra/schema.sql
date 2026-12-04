-- SmartDevLab PostgreSQL Schema Reference (matches Flyway V1 migration)
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY,
    full_name       VARCHAR(120) NOT NULL,
    email           VARCHAR(160) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(32)  NOT NULL CHECK (role IN ('STUDENT', 'TECHNICIAN')),
    hour_quota      DOUBLE PRECISION NOT NULL DEFAULT 20.0,
    is_blocked      BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS software_images (
    id          UUID PRIMARY KEY,
    name        VARCHAR(120) NOT NULL,
    version     VARCHAR(40)  NOT NULL,
    os_base     VARCHAR(80)  NOT NULL,
    docker_ref  VARCHAR(180) NOT NULL,
    is_active   BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS resources (
    id              UUID PRIMARY KEY,
    name            VARCHAR(120) NOT NULL,
    category        VARCHAR(32)  NOT NULL CHECK (category IN ('COMPUTE', 'EQUIPMENT')),
    hardware_type   VARCHAR(64)  NOT NULL,
    specs           VARCHAR(255) NOT NULL,
    status          VARCHAR(32)  NOT NULL CHECK (status IN ('AVAILABLE', 'IN_USE', 'MAINTENANCE')),
    locker_door_id  INTEGER
);

CREATE TABLE IF NOT EXISTS reservations (
    id              UUID PRIMARY KEY,
    student_id      UUID NOT NULL REFERENCES users(id),
    resource_id     UUID NOT NULL REFERENCES resources(id),
    image_id        UUID REFERENCES software_images(id),
    start_at        TIMESTAMP WITH TIME ZONE NOT NULL,
    end_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    frozen_hours    DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    status          VARCHAR(32) NOT NULL CHECK (status IN ('RESERVED', 'ACTIVE', 'COMPLETED', 'CANCELLED', 'INTERRUPTED'))
);

CREATE TABLE IF NOT EXISTS compute_sessions (
    id              UUID PRIMARY KEY,
    reservation_id  UUID NOT NULL UNIQUE REFERENCES reservations(id),
    container_id    VARCHAR(120),
    ssh_host        VARCHAR(160),
    ssh_username    VARCHAR(80),
    ssh_password    VARCHAR(120),
    web_url         VARCHAR(255),
    overheat_since  TIMESTAMP WITH TIME ZONE,
    status          VARCHAR(32) NOT NULL CHECK (status IN ('PENDING', 'RUNNING', 'STOPPED', 'FAULT_INTERRUPTED')),
    error_log       TEXT,
    started_at      TIMESTAMP WITH TIME ZONE,
    ended_at        TIMESTAMP WITH TIME ZONE
);

CREATE TABLE IF NOT EXISTS telemetry_logs (
    id              UUID PRIMARY KEY,
    session_id      UUID NOT NULL REFERENCES compute_sessions(id),
    cpu_pct         DOUBLE PRECISION NOT NULL,
    gpu_mem_mb      INTEGER NOT NULL,
    gpu_mem_limit_mb INTEGER NOT NULL,
    temp_c          DOUBLE PRECISION NOT NULL,
    crashed         BOOLEAN NOT NULL DEFAULT FALSE,
    recorded_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS equipment_loans (
    id              UUID PRIMARY KEY,
    reservation_id  UUID NOT NULL UNIQUE REFERENCES reservations(id),
    qr_token        VARCHAR(120) NOT NULL UNIQUE,
    door_unlocked   BOOLEAN NOT NULL DEFAULT FALSE,
    checkout_at     TIMESTAMP WITH TIME ZONE,
    due_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    returned_at     TIMESTAMP WITH TIME ZONE,
    penalty_applied BOOLEAN NOT NULL DEFAULT FALSE,
    penalty_hours   DOUBLE PRECISION NOT NULL DEFAULT 0.0
);

CREATE TABLE IF NOT EXISTS quota_transactions (
    id          UUID PRIMARY KEY,
    user_id     UUID NOT NULL REFERENCES users(id),
    delta_hours DOUBLE PRECISION NOT NULL,
    reason      VARCHAR(64) NOT NULL,
    note        VARCHAR(255),
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reservations_resource_time ON reservations(resource_id, start_at, end_at);
CREATE INDEX IF NOT EXISTS idx_telemetry_session_time ON telemetry_logs(session_id, recorded_at DESC);
