import { callLLM } from '../services/llmService';

const SYSTEM = `You are a web app planning expert. Given a user's app idea, create a detailed plan.

You MUST respond with ONLY valid JSON — no markdown, no backticks, no explanation.

JSON format:
{
  "appName": "ShortCamelCaseName",
  "description": "one sentence description",
  "pages": ["Home", "Dashboard", "Login"],
  "features": ["list of key features"],
  "components": ["Header", "Footer", "Hero"],
  "styling": "description of visual style and color scheme"
}`;

export class PlannerAgent {
  async run(prompt: string): Promise<any> {
    const raw = await callLLM([
      { role: 'system', content: SYSTEM },
      { role: 'user',   content: `Plan this app: ${prompt}` },
    ], 0.4);

    const clean = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
    try {
      return JSON.parse(clean);
    } catch {
      return {
        appName: 'MyApp', description: prompt,
        pages: ['Home', 'Dashboard'], features: ['Responsive design', 'Modern UI'],
        components: ['Header', 'Footer', 'Hero'],
        styling: 'Clean modern design with blue and white color scheme',
      };
    }
  }
}
