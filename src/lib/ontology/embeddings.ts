import OpenAI from 'openai'

const EMBEDDING_MODEL = 'text-embedding-3-small'
const EMBEDDING_DIMENSIONS = 1536
const MAX_INPUT_LENGTH = 8000

let client: OpenAI | null = null

function getClient(): OpenAI | null {
  if (!process.env.OPENAI_API_KEY) return null
  if (!client) {
    client = new OpenAI()
  }
  return client
}

export async function generateEmbedding(text: string): Promise<number[] | null> {
  const openai = getClient()
  if (!openai) return null

  try {
    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: text.slice(0, MAX_INPUT_LENGTH),
      dimensions: EMBEDDING_DIMENSIONS,
    })
    return response.data[0].embedding
  } catch (err) {
    console.error('[Embedding] Failed to generate:', err instanceof Error ? err.message : err)
    return null
  }
}

export async function generateEmbeddings(texts: string[]): Promise<(number[] | null)[]> {
  const openai = getClient()
  if (!openai || texts.length === 0) return texts.map(() => null)

  try {
    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: texts.map(t => t.slice(0, MAX_INPUT_LENGTH)),
      dimensions: EMBEDDING_DIMENSIONS,
    })
    return response.data.map(d => d.embedding)
  } catch (err) {
    console.error('[Embedding] Batch failed:', err instanceof Error ? err.message : err)
    return texts.map(() => null)
  }
}

export function formatEmbeddingForDb(embedding: number[]): string {
  return `[${embedding.join(',')}]`
}
