#!/usr/bin/env node
// main.ts - Build script for Lantern GP kart racer
// Copies game/ and screenshots/ to output directory and writes dossier.json

import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync, statSync, readdirSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { buildDossier } from './vendor/makefun-game.ts';

const __dirname = resolve(fileURLToPath(import.meta.url), '..');

function main() {
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  const repoRoot = __dirname;
  
  const gameSrc = join(repoRoot, 'game');
  const screenshotsSrc = join(repoRoot, 'screenshots');
  const gameDest = join(outputDir, 'game');
  const screenshotsDest = join(outputDir, 'screenshots');
  
  console.log(`Building from ${repoRoot} to ${outputDir}`);
  
  if (!existsSync(gameSrc)) {
    throw new Error(`game/ not found at ${gameSrc}`);
  }
  if (!existsSync(screenshotsSrc)) {
    throw new Error(`screenshots/ not found at ${screenshotsSrc}`);
  }

  const screenshotFiles = readdirSync(screenshotsSrc).filter(f => !f.startsWith('.')).sort();
  if (screenshotFiles.length < 3 || screenshotFiles.length > 4) {
    throw new Error(`Invalid screenshot count: ${screenshotFiles.length}. Expected 3 to 4.`);
  }
  for (const file of screenshotFiles) {
    const filePath = join(screenshotsSrc, file);
    const fstat = statSync(filePath);
    if (fstat.size > 262144) {
      throw new Error(`Screenshot ${file} size ${fstat.size} exceeds maximum 262144 bytes.`);
    }
  }
  
  mkdirSync(outputDir, { recursive: true });
  mkdirSync(gameDest, { recursive: true });
  mkdirSync(screenshotsDest, { recursive: true });
  
  cpSync(gameSrc, gameDest, { recursive: true });
  console.log('Copied game/');
  
  cpSync(screenshotsSrc, screenshotsDest, { recursive: true });
  console.log('Copied screenshots/');
  
  const dossierBytes = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  
  writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
  console.log('Wrote dossier.json');
  
  const dossierPath = join(outputDir, 'dossier.json');
  const stats = statSync(dossierPath);
  console.log(`dossier.json: ${stats.size} bytes`);
  
  console.log('Build complete');
}

main();
