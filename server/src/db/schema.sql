CREATE EXTENSION IF NOT EXISTS postgis;

DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS venues;

CREATE TABLE venues (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  type          TEXT NOT NULL,
  cluster       TEXT NOT NULL,
  lat           DOUBLE PRECISION NOT NULL,
  lng           DOUBLE PRECISION NOT NULL,
  rating        REAL NOT NULL,
  review_count  INTEGER NOT NULL,
  geom          GEOMETRY(Point, 4326) NOT NULL
);

CREATE INDEX venues_geom_gist ON venues USING GIST (geom);
CREATE INDEX venues_cluster_idx ON venues (cluster);

CREATE TABLE transactions (
  id           TEXT PRIMARY KEY,
  date         DATE NOT NULL,
  hour         SMALLINT NOT NULL CHECK (hour BETWEEN 0 AND 23),
  nationality  TEXT NOT NULL,
  category     TEXT NOT NULL,
  venue_id     TEXT NOT NULL REFERENCES venues (id),
  amount_aed   NUMERIC(12, 2) NOT NULL,
  card_scheme  TEXT NOT NULL,
  contactless  BOOLEAN NOT NULL
);

CREATE INDEX transactions_venue_idx ON transactions (venue_id);
CREATE INDEX transactions_nationality_idx ON transactions (nationality);
CREATE INDEX transactions_category_idx ON transactions (category);
CREATE INDEX transactions_hour_idx ON transactions (hour);
