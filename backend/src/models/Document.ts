import { query, queryOne } from '../config/db';

export interface Document {
  id: string;
  user_id: string;
  filename: string;
  file_size: number;
  status: 'processing' | 'ready' | 'error';
  chunk_count: number;
  created_at: string;
}

export const DocumentModel = {
  async create(userId: string, filename: string, fileSize: number): Promise<Document> {
    const rows = await query<Document>(
      `INSERT INTO documents (user_id, filename, file_size, status)
       VALUES ($1, $2, $3, 'processing')
       RETURNING *`,
      [userId, filename, fileSize]
    );
    return rows[0];
  },

  async updateStatus(id: string, status: string, chunkCount: number): Promise<void> {
    await query('UPDATE documents SET status = $1, chunk_count = $2 WHERE id = $3', [status, chunkCount, id]);
  },

  async findByUser(userId: string): Promise<Document[]> {
    return query<Document>(
      'SELECT * FROM documents WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
  },

  async findById(id: string, userId: string): Promise<Document | null> {
    return queryOne<Document>('SELECT * FROM documents WHERE id = $1 AND user_id = $2', [id, userId]);
  },

  async delete(id: string, userId: string): Promise<void> {
    await query('DELETE FROM documents WHERE id = $1 AND user_id = $2', [id, userId]);
  },
};
