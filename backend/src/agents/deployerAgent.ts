import * as https from 'https';
import { config } from '../config/env';
import { GeneratedFile } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// Deployer Agent
//
// Token priority:
//   1. userToken  — the user's own Vercel token from their profile (preferred)
//   2. config.vercelToken — server-level fallback from .env
//   3. Neither set — mock mode (returns fake URL)
// ─────────────────────────────────────────────────────────────────────────────

const VERCEL_API = 'https://api.vercel.com';

function httpsRequest(url: string, method: string, body: object | null, token: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const parsed   = new URL(url);
    const payload  = body ? JSON.stringify(body) : '';
    const req = https.request({
      hostname: parsed.hostname,
      port:     443,
      path:     parsed.pathname + parsed.search,
      method,
      headers: {
        'Authorization':  `Bearer ${token}`,
        'Content-Type':   'application/json',
        'Content-Length': Buffer.byteLength(payload).toString(),
      },
      timeout: 15_000,
    }, res => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf-8');
        if ((res.statusCode ?? 0) >= 400) reject(new Error(`Vercel ${res.statusCode}: ${text.slice(0,300)}`));
        else resolve(text);
      });
    });
    req.on('error', e => reject(e));
    req.on('timeout', () => { req.destroy(); reject(new Error('Vercel request timed out')); });
    if (payload) req.write(payload);
    req.end();
  });
}

export class DeployerAgent {
  /**
   * @param userToken  - personal token from the user's profile (takes priority)
   */
  async run(
    appName: string,
    files: GeneratedFile[],
    userToken?: string | null,
  ): Promise<{ deployUrl: string; vercelId: string }> {
    // Resolve which token to use
    const token = userToken?.trim() || config.vercelToken;

    if (!token) {
      console.log('  [Deploy] No Vercel token — returning mock URL');
      return {
        deployUrl: `https://${appName.toLowerCase().replace(/[^a-z0-9]/g, '-')}.example.com`,
        vercelId:  `mock-${Date.now()}`,
      };
    }

    const source = userToken?.trim() ? "user's own Vercel account" : 'server Vercel account';
    console.log(`  [Deploy] Using ${source}`);

    const projectName = appName
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 50) + '-' + Date.now().toString(36);

    const vercelFiles = files.map(f => ({
      file:     f.path,
      data:     Buffer.from(f.content, 'utf-8').toString('base64'),
      encoding: 'base64',
    }));

    // Create deployment
    const deployText = await httpsRequest(
      `${VERCEL_API}/v13/deployments`,
      'POST',
      {
        name: projectName, files: vercelFiles, framework: 'nextjs',
        buildCommand: 'next build', installCommand: 'npm install',
        projectSettings: {
          framework: 'nextjs', nodeVersion: '20.x',
          buildCommand: 'next build', installCommand: 'npm install',
          outputDirectory: '.next',
        },
      },
      token,
    );

    const { id: deployId, url } = JSON.parse(deployText);
    const deployUrl = `https://${url}`;

    // Poll until ready
    for (let i = 0; i < 48; i++) {
      await new Promise(r => setTimeout(r, 5000));
      const statusText = await httpsRequest(
        `${VERCEL_API}/v13/deployments/${deployId}`, 'GET', null, token
      );
      const { readyState } = JSON.parse(statusText);
      console.log(`  Deploy status: ${readyState}`);
      if (readyState === 'READY')   return { deployUrl, vercelId: deployId };
      if (readyState === 'ERROR' || readyState === 'CANCELED')
        throw new Error(`Vercel deployment ${readyState}`);
    }
    throw new Error('Deployment timed out after 4 minutes');
  }
}
