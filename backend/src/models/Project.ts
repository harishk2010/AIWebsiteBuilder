import { query, queryOne } from '../config/db';
import { Project, BuildStatus, BuildPlan, GeneratedFile } from '../types';

export const ProjectModel = {
  async create(userId: string, name: string, prompt: string): Promise<Project> {
    const rows = await query<Project>(
      `INSERT INTO projects (user_id, name, prompt, status)
       VALUES ($1, $2, $3, 'pending') RETURNING *`,
      [userId, name, prompt]
    );
    return rows[0];
  },

  findById: (id: string) =>
    queryOne<Project>('SELECT * FROM projects WHERE id = $1', [id]),

  findByUser: (userId: string) =>
    query<Project>(
      'SELECT * FROM projects WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    ),

  async updateStatus(id: string, status: BuildStatus, extra?: Partial<Project>): Promise<void> {
    const sets: string[] = ['status = $2', 'updated_at = NOW()'];
    const values: any[] = [id, status];
    let i = 3;
    if (extra?.plan)       { sets.push(`plan = $${i++}`);       values.push(JSON.stringify(extra.plan)); }
    if (extra?.files)      { sets.push(`files = $${i++}`);      values.push(JSON.stringify(extra.files)); }
    if (extra?.deploy_url) { sets.push(`deploy_url = $${i++}`); values.push(extra.deploy_url); }
    if (extra?.vercel_id)  { sets.push(`vercel_id = $${i++}`);  values.push(extra.vercel_id); }
    if (extra?.error)      { sets.push(`error = $${i++}`);      values.push(extra.error); }
    await query(`UPDATE projects SET ${sets.join(', ')} WHERE id = $1`, values);
  },

  async delete(id: string, userId: string): Promise<void> {
    await query('DELETE FROM projects WHERE id = $1 AND user_id = $2', [id, userId]);
  },
};
