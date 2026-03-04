-- Graph-RAG 인프라: pgvector, 별칭 테이블, 검색 함수

-- pgvector 확장
CREATE EXTENSION IF NOT EXISTS vector;

-- 온톨로지 노드에 임베딩 컬럼 추가
ALTER TABLE ontology_nodes ADD COLUMN IF NOT EXISTS embedding vector(1536);

-- 문서 청크에 임베딩 컬럼 추가
ALTER TABLE document_chunks ADD COLUMN IF NOT EXISTS embedding vector(1536);

-- 엔티티 별칭 테이블 (Entity Resolution 결과 저장)
CREATE TABLE IF NOT EXISTS ontology_aliases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  node_id UUID NOT NULL REFERENCES ontology_nodes(id) ON DELETE CASCADE,
  alias TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(node_id, alias)
);

CREATE INDEX IF NOT EXISTS idx_aliases_alias ON ontology_aliases USING gin (alias gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_aliases_node ON ontology_aliases(node_id);

-- pg_trgm for fuzzy alias matching
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 임베딩 인덱스 (HNSW - pgvector 0.5+)
CREATE INDEX IF NOT EXISTS idx_nodes_embedding ON ontology_nodes
  USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);

CREATE INDEX IF NOT EXISTS idx_chunks_embedding ON document_chunks
  USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);

-- 시맨틱 노드 검색 함수
CREATE OR REPLACE FUNCTION search_nodes_by_embedding(
  query_embedding vector(1536),
  match_threshold FLOAT DEFAULT 0.5,
  match_count INT DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  node_type TEXT,
  title TEXT,
  description TEXT,
  confidence REAL,
  similarity FLOAT
)
LANGUAGE sql STABLE
AS $$
  SELECT
    n.id,
    n.node_type,
    n.title,
    n.description,
    n.confidence,
    1 - (n.embedding <=> query_embedding) AS similarity
  FROM ontology_nodes n
  WHERE n.embedding IS NOT NULL
    AND 1 - (n.embedding <=> query_embedding) > match_threshold
  ORDER BY n.embedding <=> query_embedding
  LIMIT match_count;
$$;

-- 하이브리드 검색 함수 (시맨틱 + 키워드)
CREATE OR REPLACE FUNCTION hybrid_search_nodes(
  search_query TEXT DEFAULT NULL,
  query_embedding vector(1536) DEFAULT NULL,
  semantic_weight FLOAT DEFAULT 0.7,
  keyword_weight FLOAT DEFAULT 0.3,
  match_count INT DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  node_type TEXT,
  title TEXT,
  description TEXT,
  confidence REAL,
  score FLOAT
)
LANGUAGE plpgsql STABLE
AS $$
BEGIN
  RETURN QUERY
  SELECT
    n.id,
    n.node_type,
    n.title,
    n.description,
    n.confidence,
    (
      COALESCE(
        CASE WHEN query_embedding IS NOT NULL AND n.embedding IS NOT NULL
          THEN semantic_weight * (1 - (n.embedding <=> query_embedding))
          ELSE 0
        END, 0
      ) +
      COALESCE(
        CASE WHEN search_query IS NOT NULL AND search_query != ''
          THEN keyword_weight * GREATEST(
            similarity(n.title, search_query),
            similarity(COALESCE(n.description, ''), search_query)
          )
          ELSE 0
        END, 0
      )
    ) AS score
  FROM ontology_nodes n
  WHERE
    (query_embedding IS NOT NULL AND n.embedding IS NOT NULL)
    OR (
      search_query IS NOT NULL AND search_query != ''
      AND (
        n.title ILIKE '%' || search_query || '%'
        OR n.description ILIKE '%' || search_query || '%'
      )
    )
  ORDER BY score DESC
  LIMIT match_count;
END;
$$;

-- 별칭 기반 노드 검색 함수
CREATE OR REPLACE FUNCTION search_nodes_by_alias(
  search_term TEXT,
  match_count INT DEFAULT 5
)
RETURNS TABLE (
  node_id UUID,
  alias TEXT,
  similarity FLOAT
)
LANGUAGE sql STABLE
AS $$
  SELECT
    a.node_id,
    a.alias,
    similarity(a.alias, search_term)::FLOAT AS similarity
  FROM ontology_aliases a
  WHERE a.alias % search_term
     OR a.alias ILIKE '%' || search_term || '%'
  ORDER BY similarity(a.alias, search_term) DESC
  LIMIT match_count;
$$;

-- RLS 정책
ALTER TABLE ontology_aliases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_aliases" ON ontology_aliases FOR ALL USING (true) WITH CHECK (true);
