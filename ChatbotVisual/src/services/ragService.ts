import { DataContext } from '../types/index';

/**
 * In-memory Retrieval-Augmented Generation (RAG) service.
 *
 * How it works:
 *  1. buildIndex() splits all rows into fixed-size chunks and builds a
 *     TF-IDF index over each chunk's text (column names + cell values).
 *  2. retrieveRelevantChunks() scores each chunk against the user's query
 *     using IDF-weighted term overlap and returns the top-K chunks.
 *
 * No external API calls are needed — everything runs in the browser.
 * This reduces tokens sent to Azure OpenAI by ~98 % compared to sending
 * all rows every time (e.g. 10,000 rows → ~150 rows per query).
 */
const PARTIAL_MATCH_WEIGHT = 0.5;

export class RagService {
  private chunks: Array<{ context: DataContext; tokenSet: Set<string> }> = [];
  private idf: Map<string, number> = new Map();
  private readonly chunkSize: number;

  constructor(chunkSize = 50) {
    this.chunkSize = chunkSize;
  }

  /**
   * Build the TF-IDF index from all rows.
   * Call this whenever the Power BI data binding changes.
   */
  buildIndex(allRows: Record<string, unknown>[], columns: string[], tableName: string): void {
    this.chunks = [];

    for (let i = 0; i < allRows.length; i += this.chunkSize) {
      const chunkRows = allRows.slice(i, i + this.chunkSize);
      const startRow = i + 1;
      const endRow = i + chunkRows.length;
      this.chunks.push({
        context: {
          tableName,
          columns,
          sampleData: chunkRows,
          dataDescription: `${tableName} — rows ${startRow}–${endRow} of ${allRows.length}`,
        },
        tokenSet: this.extractTokens(columns, chunkRows),
      });
    }

    this.buildIdf();
  }

  /**
   * Retrieve the top-K most relevant chunks for a user query.
   * Falls back to evenly distributed chunks when no query tokens match
   * (e.g. broad questions like "summarise everything").
   *
   * Scoring uses both exact token overlap (TF-IDF weighted) AND partial
   * substring matching, so entity names like hotel names are found even
   * when the user's phrasing only partially matches the indexed tokens.
   */
  retrieveRelevantChunks(query: string, topK = 5): DataContext[] {
    if (this.chunks.length === 0) return [];
    if (this.chunks.length <= topK) return this.chunks.map((c) => c.context);

    const queryTokens = query
      .toLowerCase()
      .split(/\W+/)
      .filter((t) => t.length > 1);

    if (queryTokens.length === 0) {
      return this.getDistributedChunks(topK);
    }

    const scored = this.chunks.map(({ context, tokenSet }) => {
      // Exact TF-IDF score
      let score = queryTokens.reduce(
        (sum, qt) => sum + (tokenSet.has(qt) ? (this.idf.get(qt) ?? 1) : 0),
        0
      );

      // Partial / substring bonus: reward chunks whose tokens contain or are
      // contained by a query token (catches e.g. "hilton" matching "hiltongardeninn")
      for (const qt of queryTokens) {
        for (const ct of tokenSet) {
          if (ct !== qt && (ct.includes(qt) || qt.includes(ct))) {
            score += (this.idf.get(ct) ?? 1) * PARTIAL_MATCH_WEIGHT;
            break; // one bonus per query token is enough
          }
        }
      }

      return { context, score };
    });

    scored.sort((a, b) => b.score - a.score);

    // If nothing matched at all, fall back to a representative spread
    if (scored[0].score === 0) {
      return this.getDistributedChunks(topK);
    }

    return scored.slice(0, topK).map((s) => s.context);
  }

  /** Total rows currently indexed. */
  getTotalRows(): number {
    return this.chunks.reduce((sum, c) => sum + (c.context.sampleData?.length ?? 0), 0);
  }

  /** Number of chunks in the index. */
  getChunkCount(): number {
    return this.chunks.length;
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  private extractTokens(columns: string[], rows: Record<string, unknown>[]): Set<string> {
    const tokens = new Set<string>();
    const addText = (text: string) => {
      text
        .toLowerCase()
        .split(/\W+/)
        .forEach((t) => t.length > 1 && tokens.add(t));
    };

    columns.forEach(addText);
    rows.forEach((row) =>
      Object.values(row).forEach((val) => {
        if (val !== null && val !== undefined) addText(String(val));
      })
    );

    return tokens;
  }

  private buildIdf(): void {
    this.idf.clear();
    const N = this.chunks.length;
    const docFreq = new Map<string, number>();

    for (const { tokenSet } of this.chunks) {
      for (const term of tokenSet) {
        docFreq.set(term, (docFreq.get(term) ?? 0) + 1);
      }
    }

    docFreq.forEach((df, term) => {
      // Smoothed IDF: log((N+1)/(df+1)) + 1
      this.idf.set(term, Math.log((N + 1) / (df + 1)) + 1);
    });
  }

  /**
   * Return topK evenly spaced chunks — used when no query terms match
   * so the AI still receives a representative sample of the data.
   */
  private getDistributedChunks(topK: number): DataContext[] {
    const step = (this.chunks.length - 1) / (topK - 1);
    return Array.from({ length: topK }, (_, i) => {
      const idx = Math.min(Math.round(i * step), this.chunks.length - 1);
      return this.chunks[idx].context;
    });
  }
}
