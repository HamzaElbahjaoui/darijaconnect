import pg from 'pg';

export const DIMENSIONS = 768;

export function createPool(): pg.Pool {
  return new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 4, connectionTimeoutMillis: 8_000 });
}

export const SCHEMA = `
CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS documents (
  id serial PRIMARY KEY,
  url text UNIQUE NOT NULL,
  title text NOT NULL,
  organism text NOT NULL,
  topic text NOT NULL,
  method text NOT NULL,
  collected_at date NOT NULL,
  hash text NOT NULL
);
CREATE TABLE IF NOT EXISTS chunks (
  id serial PRIMARY KEY,
  document_id integer NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  position integer NOT NULL,
  content text NOT NULL,
  embedding vector(${DIMENSIONS}) NOT NULL
);
CREATE INDEX IF NOT EXISTS chunks_embedding_idx ON chunks USING hnsw (embedding vector_cosine_ops);
`;
