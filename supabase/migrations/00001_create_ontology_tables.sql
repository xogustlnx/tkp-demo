-- ontology_nodes 테이블
CREATE TABLE ontology_nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  node_type TEXT NOT NULL CHECK (node_type IN ('expert', 'concept', 'procedure', 'incident', 'document')),
  title TEXT NOT NULL,
  description TEXT,
  metadata JSONB DEFAULT '{}',
  source TEXT NOT NULL DEFAULT 'manual',
  confidence REAL NOT NULL DEFAULT 1.0 CHECK (confidence >= 0 AND confidence <= 1),
  verified BOOLEAN NOT NULL DEFAULT false,
  verified_by UUID,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID
);

CREATE INDEX idx_nodes_type ON ontology_nodes(node_type);
CREATE INDEX idx_nodes_search ON ontology_nodes USING GIN(to_tsvector('english', title || ' ' || COALESCE(description, '')));

-- ontology_edges 테이블
CREATE TABLE ontology_edges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_node_id UUID NOT NULL REFERENCES ontology_nodes(id) ON DELETE CASCADE,
  target_node_id UUID NOT NULL REFERENCES ontology_nodes(id) ON DELETE CASCADE,
  edge_type TEXT NOT NULL CHECK (edge_type IN ('causes', 'requires', 'validates', 'derived_from', 'contradicts', 'deprecated', 'related_to', 'part_of')),
  label TEXT,
  weight REAL DEFAULT 1.0,
  metadata JSONB DEFAULT '{}',
  source TEXT NOT NULL DEFAULT 'manual',
  confidence REAL NOT NULL DEFAULT 1.0 CHECK (confidence >= 0 AND confidence <= 1),
  verified BOOLEAN NOT NULL DEFAULT false,
  verified_by UUID,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID,
  UNIQUE(source_node_id, target_node_id, edge_type)
);

CREATE INDEX idx_edges_source ON ontology_edges(source_node_id);
CREATE INDEX idx_edges_target ON ontology_edges(target_node_id);
CREATE INDEX idx_edges_type ON ontology_edges(edge_type);

-- 재귀 CTE 그래프 순회 함수
CREATE OR REPLACE FUNCTION get_node_neighborhood(
  p_node_id UUID,
  p_depth INTEGER DEFAULT 2,
  p_edge_types TEXT[] DEFAULT NULL
)
RETURNS TABLE(
  node_id UUID,
  node_type TEXT,
  title TEXT,
  description TEXT,
  metadata JSONB,
  confidence REAL,
  verified BOOLEAN,
  depth INTEGER
)
LANGUAGE SQL STABLE AS $$
  WITH RECURSIVE traversal AS (
    SELECT n.id AS node_id, n.node_type, n.title, n.description, n.metadata, n.confidence, n.verified, 0 AS depth, ARRAY[n.id] AS path
    FROM ontology_nodes n WHERE n.id = p_node_id
    UNION ALL
    SELECT n2.id, n2.node_type, n2.title, n2.description, n2.metadata, n2.confidence, n2.verified, t.depth + 1, t.path || n2.id
    FROM traversal t
    JOIN ontology_edges e ON (e.source_node_id = t.node_id OR e.target_node_id = t.node_id)
    JOIN ontology_nodes n2 ON (n2.id = CASE WHEN e.source_node_id = t.node_id THEN e.target_node_id ELSE e.source_node_id END)
    WHERE t.depth < p_depth AND NOT (n2.id = ANY(t.path))
      AND (p_edge_types IS NULL OR e.edge_type = ANY(p_edge_types))
  )
  SELECT DISTINCT ON (node_id) t.node_id, t.node_type, t.title, t.description, t.metadata, t.confidence, t.verified, t.depth
  FROM traversal t ORDER BY t.node_id, t.depth;
$$;
