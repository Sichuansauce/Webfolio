CREATE TABLE IF NOT EXISTS music_latest (
 id INTEGER PRIMARY KEY CHECK (id = 1),
 title TEXT NOT NULL,
 artist TEXT NOT NULL,
 url TEXT NOT NULL,
 last_played_at INTEGER NOT NULL,
 source TEXT NOT NULL,
 received_at INTEGER NOT NULL
);
