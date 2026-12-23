#!/usr/bin/env node
/** node render.mjs still 1,2.5 <dir>   |   node render.mjs video <dir>
 *  Serves scene.html to headless Chrome, which posts its frames back here. */
import http from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn, execFileSync } from 'node:child_process';
import { join, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const FF = process.env.FFMPEG || execFileSync('python', ['-c', 'import imageio_ffmpeg as i;print(i.get_ffmpeg_exe())']).toString().trim();
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const [, , mode, ...rest] = process.argv;
const dir = resolve(mode === 'still' ? rest[1] : rest[0]); await mkdir(dir, { recursive: true });
const SEGS = mode === 'still' ? 1 : 3, FRAMES = 1200, TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const enc = [], chromes = []; let left = SEGS, count = 0;
const body = async (r) => { const c = []; for await (const x of r) c.push(x); return Buffer.concat(c); };
const finish = (code) => { chromes.forEach((c) => c.kill()); server.close(); setTimeout(() => process.exit(code), 300); };
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'GET') { try { const f = join(here, u.pathname.replace(/\.\./g, '')); res.setHeader('content-type', TYPE[extname(f)] || 'application/octet-stream'); res.end(await readFile(f)); } catch { res.statusCode = 404; res.end(); } return; }
  const b = await body(req);
  if (u.pathname === '/still') await writeFile(join(dir, `f${u.searchParams.get('n')}.jpg`), b);
  if (u.pathname === '/frame') { const e = enc[u.searchParams.get('seg')]; if (!e.stdin.write(b)) await new Promise((r) => e.stdin.once('drain', r)); if (++count % 200 === 0) console.log(count); }
  if (u.pathname === '/error') { console.error(b.toString()); finish(1); }
  res.end();
  if (u.pathname === '/done') { if (mode !== 'still') { const e = enc[u.searchParams.get('seg')]; e.stdin.end(); await new Promise((r) => e.on('close', r)); } if (!--left) finish(0); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/scene.html?`;
for (let s = 0; s < SEGS; s++) {
  if (mode !== 'still') enc[s] = spawn(FF, ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '1920x1080', '-r', '60', '-i', '-', '-c:v', 'libx264rgb', '-qp', '0', '-preset', 'ultrafast', '-threads', '2', join(dir, `seg${s}.mkv`)], { stdio: ['pipe', 'inherit', 'inherit'] });
  const q = mode === 'still' ? `at=${rest[0]}` : `seg=${s}&from=${Math.round((FRAMES / SEGS) * s)}&to=${Math.round((FRAMES / SEGS) * (s + 1))}`;
  chromes.push(spawn(CHROME, ['--headless=new', '--no-first-run', '--mute-audio', '--disable-background-timer-throttling', `--user-data-dir=${join(dir, 'prof-' + s + (mode === 'still' ? Date.now() : ''))}`, '--window-size=1280,720', base + q], { stdio: 'ignore' }));
}
