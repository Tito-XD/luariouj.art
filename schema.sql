CREATE TABLE IF NOT EXISTS feed (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  total INTEGER NOT NULL DEFAULT 0,
  snack INTEGER NOT NULL DEFAULT 0,
  truck INTEGER NOT NULL DEFAULT 0,
  person INTEGER NOT NULL DEFAULT 0,
  van INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO feed (id, total, snack, truck, person, van)
VALUES (1, 0, 0, 0, 0, 0);

CREATE TABLE IF NOT EXISTS feed_daily (
  day TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('snack', 'truck', 'person', 'van')),
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, type)
);