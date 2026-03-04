export type NodeType = 'expert' | 'concept' | 'procedure' | 'incident' | 'document'
export type EdgeType = 'causes' | 'requires' | 'validates' | 'derived_from' | 'contradicts' | 'deprecated' | 'related_to' | 'part_of'
export type DocumentStatus = 'uploaded' | 'normalizing' | 'chunking' | 'extracting' | 'analyzing' | 'verifying' | 'review_pending' | 'completed' | 'failed'
export type PipelineStepName = 'normalize' | 'chunk' | 'propose' | 'analyze' | 'verify' | 'review'
export type PipelineStepStatus = 'pending' | 'running' | 'completed' | 'failed' | 'skipped'
export type FeedbackType = 'thumbs_up' | 'thumbs_down' | 'expert_edit' | 'correction'
export type ImplicitSignalType = 're_question' | 'copy_then_leave' | 'same_question_repeat' | 'rebuttal_question' | 'long_dwell' | 'immediate_dismiss'

// Expert metadata
export interface ExpertMetadata {
  name: string
  domain: string
  years_experience: number
  affiliation: string
}

// Concept metadata
export interface ConceptMetadata {
  domain: string
  definition: string
  aliases?: string[]
}

// Procedure metadata
export interface ProcedureMetadata {
  steps: string[]
  tools_required?: string[]
  safety_notes?: string
  conditions?: string
}

// Incident metadata
export interface IncidentMetadata {
  date: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  resolution: string
  root_cause: string
}

// Document metadata
export interface DocumentMetadata {
  file_path: string
  file_type: string
  page_count?: number
}

export type NodeMetadata = ExpertMetadata | ConceptMetadata | ProcedureMetadata | IncidentMetadata | DocumentMetadata | Record<string, unknown>

// Agent traces stored in qa_messages.agent_traces
export interface AgentTrace {
  reasoning: string
  confidence: number
  sources: Array<{ nodeId: string; title: string; type: NodeType }>
}

export interface ArbiterTrace {
  verdict: 'proceed' | 'analyze_more' | 'tentative' | 'stop'
  explanation: string
  consensus_level: number
}

export interface AgentTraces {
  forge: AgentTrace
  distill: AgentTrace
  alloy: AgentTrace & { risk_factors?: string[] }
  arbiter: ArbiterTrace
  synthesis: AgentTrace & { summary: string; final_answer: string }
}

// Database schema type for Supabase client
export interface Database {
  public: {
    Tables: {
      ontology_nodes: {
        Row: {
          id: string
          node_type: NodeType
          title: string
          description: string | null
          metadata: NodeMetadata
          source: string
          confidence: number
          verified: boolean
          verified_by: string | null
          verified_at: string | null
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          node_type: NodeType
          title: string
          description?: string | null
          metadata?: NodeMetadata
          source?: string
          confidence?: number
          verified?: boolean
          verified_by?: string | null
          verified_at?: string | null
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          node_type?: NodeType
          title?: string
          description?: string | null
          metadata?: NodeMetadata
          source?: string
          confidence?: number
          verified?: boolean
          verified_by?: string | null
          verified_at?: string | null
          updated_at?: string
        }
      }
      ontology_edges: {
        Row: {
          id: string
          source_node_id: string
          target_node_id: string
          edge_type: EdgeType
          label: string | null
          weight: number
          metadata: Record<string, unknown>
          source: string
          confidence: number
          verified: boolean
          verified_by: string | null
          verified_at: string | null
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          source_node_id: string
          target_node_id: string
          edge_type: EdgeType
          label?: string | null
          weight?: number
          metadata?: Record<string, unknown>
          source?: string
          confidence?: number
          verified?: boolean
        }
        Update: {
          edge_type?: EdgeType
          label?: string | null
          weight?: number
          metadata?: Record<string, unknown>
          confidence?: number
          verified?: boolean
          updated_at?: string
        }
      }
      ontology_aliases: {
        Row: {
          id: string
          node_id: string
          alias: string
          created_at: string
        }
        Insert: {
          id?: string
          node_id: string
          alias: string
        }
        Update: {
          alias?: string
        }
      }
      documents: {
        Row: {
          id: string
          title: string
          file_name: string
          file_type: string
          file_size: number
          storage_path: string
          status: DocumentStatus
          error_message: string | null
          raw_text: string | null
          chunk_count: number
          extracted_concepts: number
          extracted_relations: number
          ontology_node_id: string | null
          created_at: string
          updated_at: string
          uploaded_by: string | null
        }
        Insert: {
          id?: string
          title: string
          file_name: string
          file_type: string
          file_size: number
          storage_path: string
          status?: DocumentStatus
        }
        Update: {
          status?: DocumentStatus
          error_message?: string | null
          raw_text?: string | null
          chunk_count?: number
          extracted_concepts?: number
          extracted_relations?: number
          ontology_node_id?: string | null
          updated_at?: string
        }
      }
      document_chunks: {
        Row: {
          id: string
          document_id: string
          chunk_index: number
          content: string
          token_count: number
          content_hash: string
          is_duplicate: boolean
          duplicate_of: string | null
          created_at: string
        }
        Insert: {
          id?: string
          document_id: string
          chunk_index: number
          content: string
          token_count: number
          content_hash: string
          is_duplicate?: boolean
          duplicate_of?: string | null
        }
        Update: {
          is_duplicate?: boolean
          duplicate_of?: string | null
        }
      }
      pipeline_steps: {
        Row: {
          id: string
          document_id: string
          step_name: PipelineStepName
          status: PipelineStepStatus
          input_summary: Record<string, unknown> | null
          output_summary: Record<string, unknown> | null
          error_message: string | null
          duration_ms: number | null
          started_at: string | null
          completed_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          document_id: string
          step_name: PipelineStepName
          status?: PipelineStepStatus
        }
        Update: {
          status?: PipelineStepStatus
          input_summary?: Record<string, unknown> | null
          output_summary?: Record<string, unknown> | null
          error_message?: string | null
          duration_ms?: number | null
          started_at?: string | null
          completed_at?: string | null
        }
      }
      qa_sessions: {
        Row: {
          id: string
          title: string | null
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          title?: string | null
        }
        Update: {
          title?: string | null
          updated_at?: string
        }
      }
      qa_messages: {
        Row: {
          id: string
          session_id: string
          role: 'user' | 'assistant'
          content: string
          agent_traces: AgentTraces | null
          referenced_nodes: string[]
          created_at: string
        }
        Insert: {
          id?: string
          session_id: string
          role: 'user' | 'assistant'
          content: string
          agent_traces?: AgentTraces | null
          referenced_nodes?: string[]
        }
        Update: {
          content?: string
          agent_traces?: AgentTraces | null
          referenced_nodes?: string[]
        }
      }
      feedback_explicit: {
        Row: {
          id: string
          message_id: string
          feedback_type: FeedbackType
          comment: string | null
          corrected_content: string | null
          created_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          message_id: string
          feedback_type: FeedbackType
          comment?: string | null
          corrected_content?: string | null
        }
        Update: never
      }
      feedback_implicit: {
        Row: {
          id: string
          session_id: string
          message_id: string | null
          signal_type: ImplicitSignalType
          metadata: Record<string, unknown>
          created_at: string
        }
        Insert: {
          id?: string
          session_id: string
          message_id?: string | null
          signal_type: ImplicitSignalType
          metadata?: Record<string, unknown>
        }
        Update: never
      }
      quality_metrics_daily: {
        Row: {
          id: string
          metric_date: string
          knowledge_coverage: number | null
          expert_validation_rate: number | null
          hallucination_rate: number | null
          feedback_conversion_rate: number | null
          total_questions: number
          total_positive_feedback: number
          total_negative_feedback: number
          total_nodes: number
          total_verified_nodes: number
          created_at: string
        }
        Insert: {
          id?: string
          metric_date: string
          knowledge_coverage?: number | null
          expert_validation_rate?: number | null
          hallucination_rate?: number | null
          feedback_conversion_rate?: number | null
          total_questions?: number
          total_positive_feedback?: number
          total_negative_feedback?: number
          total_nodes?: number
          total_verified_nodes?: number
        }
        Update: {
          knowledge_coverage?: number | null
          expert_validation_rate?: number | null
          hallucination_rate?: number | null
          feedback_conversion_rate?: number | null
          total_questions?: number
          total_positive_feedback?: number
          total_negative_feedback?: number
          total_nodes?: number
          total_verified_nodes?: number
        }
      }
    }
    Functions: {
      get_node_neighborhood: {
        Args: {
          p_node_id: string
          p_depth?: number
          p_edge_types?: string[] | null
        }
        Returns: Array<{
          node_id: string
          node_type: NodeType
          title: string
          description: string | null
          metadata: NodeMetadata
          confidence: number
          verified: boolean
          depth: number
        }>
      }
      search_nodes_by_embedding: {
        Args: {
          query_embedding: string
          match_threshold?: number
          match_count?: number
        }
        Returns: Array<{
          id: string
          node_type: string
          title: string
          description: string | null
          confidence: number
          similarity: number
        }>
      }
      search_nodes_by_alias: {
        Args: {
          search_term: string
          match_count?: number
        }
        Returns: Array<{
          node_id: string
          alias: string
          similarity: number
        }>
      }
    }
  }
}
