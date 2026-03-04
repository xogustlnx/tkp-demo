# Supabase Schema + Types + Lib -- 2026-03-04

## Summary
Created 4 SQL migration files, Supabase client libraries (browser + server), Database types, and shared constants for TKP v2.0.

## Changes
`supabase/migrations/00001_create_ontology_tables.sql` -- ontology_nodes, ontology_edges, get_node_neighborhood function
`supabase/migrations/00002_create_document_tables.sql` -- documents, document_chunks, pipeline_steps
`supabase/migrations/00003_create_qa_tables.sql` -- qa_sessions, qa_messages
`supabase/migrations/00004_create_feedback_tables.sql` -- feedback_explicit, feedback_implicit, quality_metrics_daily
`src/lib/supabase/client.ts` -- Browser Supabase client with Database generic
`src/lib/supabase/server.ts` -- Server-side Supabase client with cookie handling
`src/lib/supabase/types.ts` -- All domain types + Database schema type (NodeType, EdgeType, AgentTraces, etc.)
`src/lib/constants.ts` -- UI constants (colors, labels, pipeline steps, agent config)

## Verification
- TypeScript compilation: PASS (npx tsc --noEmit, zero errors)
