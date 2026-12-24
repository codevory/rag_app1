-- Enable pgvector extension (ready for your RAG implementation)
CREATE EXTENSION IF NOT EXISTS vector;

-- Create documents table for RAG embeddings
CREATE TABLE IF NOT EXISTS documents (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding vector(1536), -- Adjust dimension to match your embedding model
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
