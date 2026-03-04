CREATE TABLE feedback_explicit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES qa_messages(id) ON DELETE CASCADE,
  feedback_type TEXT NOT NULL CHECK (feedback_type IN ('thumbs_up', 'thumbs_down', 'expert_edit', 'correction')),
  comment TEXT,
  corrected_content TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID
);

CREATE TABLE feedback_implicit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES qa_sessions(id) ON DELETE CASCADE,
  message_id UUID REFERENCES qa_messages(id),
  signal_type TEXT NOT NULL CHECK (signal_type IN ('re_question', 'copy_then_leave', 'same_question_repeat', 'rebuttal_question', 'long_dwell', 'immediate_dismiss')),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_feedback_implicit_session ON feedback_implicit(session_id);
CREATE INDEX idx_feedback_implicit_type ON feedback_implicit(signal_type);

CREATE TABLE quality_metrics_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_date DATE NOT NULL,
  knowledge_coverage REAL,
  expert_validation_rate REAL,
  hallucination_rate REAL,
  feedback_conversion_rate REAL,
  total_questions INTEGER DEFAULT 0,
  total_positive_feedback INTEGER DEFAULT 0,
  total_negative_feedback INTEGER DEFAULT 0,
  total_nodes INTEGER DEFAULT 0,
  total_verified_nodes INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(metric_date)
);
