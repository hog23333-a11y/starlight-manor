import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const MODELS_DIR = path.resolve('models');
const MODEL_FILE = 'qwen2.5-0.5b-instruct-q4_k_m.gguf';
const TARGET_PATH = path.join(MODELS_DIR, MODEL_FILE);
const MIN_BYTES = 450 * 1024 * 1024;

const URLS = [
  'https://hf-mirror.com/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf',
  'https://modelscope.cn/models/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/master/qwen2.5-0.5b-instruct-q4_k_m.gguf'
];

fs.mkdirSync(MODELS_DIR, { recursive: true });

if (fs.existsSync(TARGET_PATH) && fs.statSync(TARGET_PATH).size >= MIN_BYTES) {
  const mb = (fs.statSync(TARGET_PATH).size / (1024 * 1024)).toFixed(1);
  console.log(`[download-model] Already exists: ${TARGET_PATH} (${mb} MB)`);
  process.exit(0);
}

for (const url of URLS) {
  console.log(`[download-model] Downloading ${MODEL_FILE} from ${url} ...`);
  const res = spawnSync(
    'curl.exe',
    ['-L', '-C', '-', '--fail', '--connect-timeout', '20', '--speed-limit', '10240', '--speed-time', '20', '-o', TARGET_PATH, url],
    { stdio: 'inherit' }
  );
  if (res.status === 0 && fs.existsSync(TARGET_PATH) && fs.statSync(TARGET_PATH).size >= MIN_BYTES) {
    const mb = (fs.statSync(TARGET_PATH).size / (1024 * 1024)).toFixed(1);
    console.log(`[download-model] Success! Saved ${TARGET_PATH} (${mb} MB)`);
    process.exit(0);
  }
  console.warn(`[download-model] Mirror failed (status=${res.status}), trying next mirror...`);
}

console.error('[download-model] All mirrors failed to download Qwen2.5-0.5B GGUF.');
process.exit(1);
