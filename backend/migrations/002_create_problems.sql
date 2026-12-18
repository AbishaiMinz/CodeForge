
CREATE TABLE problems (
    id BIGSERIAL PRIMARY KEY,

    title VARCHAR(200) NOT NULL,
    slug VARCHAR(220) NOT NULL UNIQUE,

    description TEXT NOT NULL,

    difficulty VARCHAR(10) NOT NULL
        CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),

    input_format TEXT NOT NULL,
    output_format TEXT NOT NULL,
    constraints TEXT NOT NULL,

    time_limit_ms INTEGER NOT NULL DEFAULT 2000
        CHECK (time_limit_ms > 0),

    memory_limit_mb INTEGER NOT NULL DEFAULT 256
        CHECK (memory_limit_mb > 0),

    created_by BIGINT REFERENCES users(id)
        ON DELETE SET NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
