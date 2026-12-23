
-- ===================================
-- 1. USERS TABLE
-- ===================================

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,

    role VARCHAR(20) NOT NULL DEFAULT 'fan'
        CHECK (role IN ('fan', 'admin')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ===================================
-- 2. MATCHES TABLE
-- ===================================

CREATE TABLE IF NOT EXISTS matches (
    id VARCHAR(50) PRIMARY KEY,

    team1 VARCHAR(100) NOT NULL,
    team2 VARCHAR(100) NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'live'
        CHECK (status IN ('live', 'completed', 'upcoming')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ===================================
-- 3. BALLS TABLE
-- ===================================

CREATE TABLE IF NOT EXISTS balls (
    id BIGSERIAL PRIMARY KEY,

    match_id VARCHAR(50) NOT NULL
        REFERENCES matches(id) ON DELETE CASCADE,

    seq BIGINT NOT NULL,

    innings INTEGER NOT NULL,
    over_number INTEGER NOT NULL,
    ball_number INTEGER NOT NULL,

    batsman_runs INTEGER NOT NULL DEFAULT 0,
    extra_runs INTEGER NOT NULL DEFAULT 0,
    total_runs INTEGER NOT NULL DEFAULT 0,

    is_legal BOOLEAN NOT NULL DEFAULT TRUE,
    is_wicket BOOLEAN NOT NULL DEFAULT FALSE,

    wicket_type VARCHAR(50),

    ai_commentary TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE(match_id, seq),

    CHECK (innings > 0),
    CHECK (over_number >= 0),
    CHECK (ball_number > 0),
    CHECK (batsman_runs >= 0),
    CHECK (extra_runs >= 0),
    CHECK (total_runs = batsman_runs + extra_runs)
);


-- ===================================
-- 4. PREDICTIONS TABLE
-- ===================================

CREATE TABLE IF NOT EXISTS predictions (
    id BIGSERIAL PRIMARY KEY,

    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    match_id VARCHAR(50) NOT NULL
        REFERENCES matches(id) ON DELETE CASCADE,

    innings INTEGER NOT NULL,
    over_number INTEGER NOT NULL,

    bucket VARCHAR(10) NOT NULL
        CHECK (bucket IN ('0-5', '6-10', '11+')),

    points INTEGER NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE(user_id, match_id, innings, over_number)
);


-- ===================================
-- 5. CHATS TABLE
-- ===================================

CREATE TABLE IF NOT EXISTS chats (
    id BIGSERIAL PRIMARY KEY,

    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    match_id VARCHAR(50) NOT NULL
        REFERENCES matches(id) ON DELETE CASCADE,

    text VARCHAR(1000) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (LENGTH(TRIM(text)) > 0)
);


-- ===================================
-- 6. PERFORMANCE INDEXES
-- ===================================

CREATE INDEX IF NOT EXISTS idx_balls_match_seq
ON balls(match_id, seq);

CREATE INDEX IF NOT EXISTS idx_predictions_match
ON predictions(match_id, innings, over_number);

CREATE INDEX IF NOT EXISTS idx_chats_match
ON chats(match_id, created_at);


-- ===================================
-- 7. DEMO MATCH
-- ===================================

INSERT INTO matches (id, team1, team2, status)

VALUES ('demo', 'India', 'Australia', 'live')

ON CONFLICT (id) DO NOTHING;
