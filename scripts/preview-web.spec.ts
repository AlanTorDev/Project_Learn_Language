import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { createPreviewServer } from './preview-web.mjs';

describe('web preview routing',()=>{
  const server=createPreviewServer(resolve('scripts/fixtures/preview'));
  let base:string;
  beforeAll(async()=>{await new Promise<void>(resolveReady=>server.listen(0,'127.0.0.1',resolveReady));const address=server.address();if(!address||typeof address==='string')throw new Error('No test address');base=`http://127.0.0.1:${address.port}`;});
  afterAll(async()=>{await new Promise<void>((resolveClose,reject)=>server.close(error=>error?reject(error):resolveClose()));});
  it('serves Angular navigation paths through the application entry',async()=>{const response=await fetch(`${base}/decks/example`);expect(response.status).toBe(200);expect(await response.text()).toContain('Preview fixture');});
  it('serves assets with their correct content type and does not hide missing assets',async()=>{const response=await fetch(`${base}/app.js`);expect(response.headers.get('content-type')).toContain('javascript');expect((await fetch(`${base}/missing.js`)).status).toBe(404);});
  it('rejects non-read methods and malformed paths',async()=>{expect((await fetch(`${base}/`,{method:'POST'})).status).toBe(405);expect((await fetch(`${base}/%00`)).status).toBe(400);});
});
