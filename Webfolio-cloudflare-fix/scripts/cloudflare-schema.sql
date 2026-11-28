-- Run once in the new webfolio-comments D1 database's Console after deploying.
-- Re-running this file preserves existing comments.
CREATE TABLE IF NOT EXISTS comments (
 id TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL,
 message TEXT NOT NULL,
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS comments_created_at_idx ON comments (created_at);
CREATE TABLE IF NOT EXISTS music_latest (
 id INTEGER PRIMARY KEY CHECK (id = 1),
 title TEXT NOT NULL,
 artist TEXT NOT NULL,
 url TEXT NOT NULL,
 last_played_at INTEGER NOT NULL,
 source TEXT NOT NULL,
 received_at INTEGER NOT NULL
);
