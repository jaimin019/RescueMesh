CREATE TABLE IF NOT EXISTS donations(
 id TEXT PRIMARY KEY,
 owner TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 0,
 created INTEGER NOT NULL,
 expires INTEGER NOT NULL DEFAULT 0,
 record TEXT NOT NULL CHECK(json_valid(record)),
 holds TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(holds))
);
CREATE INDEX IF NOT EXISTS donation_owner ON donations(owner,created DESC);
CREATE INDEX IF NOT EXISTS donation_active ON donations(expires);
CREATE INDEX IF NOT EXISTS donation_created ON donations(created);
