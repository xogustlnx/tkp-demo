-- 데모용 RLS 정책: 모든 테이블에 anon 역할 읽기/쓰기 허용
-- 프로덕션에서는 반드시 적절한 인증 기반 정책으로 교체 필요

-- ontology_nodes
ALTER TABLE ontology_nodes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_ontology_nodes" ON ontology_nodes FOR ALL USING (true) WITH CHECK (true);

-- ontology_edges
ALTER TABLE ontology_edges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_ontology_edges" ON ontology_edges FOR ALL USING (true) WITH CHECK (true);

-- documents
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_documents" ON documents FOR ALL USING (true) WITH CHECK (true);

-- document_chunks
ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_document_chunks" ON document_chunks FOR ALL USING (true) WITH CHECK (true);

-- pipeline_steps
ALTER TABLE pipeline_steps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_pipeline_steps" ON pipeline_steps FOR ALL USING (true) WITH CHECK (true);

-- qa_sessions
ALTER TABLE qa_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_qa_sessions" ON qa_sessions FOR ALL USING (true) WITH CHECK (true);

-- qa_messages
ALTER TABLE qa_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_qa_messages" ON qa_messages FOR ALL USING (true) WITH CHECK (true);

-- feedback_explicit
ALTER TABLE feedback_explicit ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_feedback_explicit" ON feedback_explicit FOR ALL USING (true) WITH CHECK (true);

-- feedback_implicit
ALTER TABLE feedback_implicit ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_feedback_implicit" ON feedback_implicit FOR ALL USING (true) WITH CHECK (true);

-- quality_metrics_daily
ALTER TABLE quality_metrics_daily ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_quality_metrics_daily" ON quality_metrics_daily FOR ALL USING (true) WITH CHECK (true);
