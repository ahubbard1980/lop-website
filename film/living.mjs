// The home page's living paintings, for the film's opening: takes the shader and speeds from src/living and the maps from public, so they stay one thing.
import { existsSync, readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';import * as esbuild from 'esbuild';
const SITE='..';const art=readFileSync(SITE+'/src/living/heroArt.ts','utf8'),scenes=readFileSync(SITE+'/src/living/heroScenes.ts','utf8');const L=['seris','valthorian'];
const pick=s=>art.match(new RegExp('const '+s+' = `[\\s\\S]*?`;'))[0];
writeFileSync('living.js','// Made by living.mjs from src/living. Do not edit.\nconst W=1881,H=836,FLOATERS=8;\n'+pick('VERTEX').replace('const','export const')+'\n'+pick('FRAGMENT').replace('const','export const')+'\n'+esbuild.transformSync(scenes,{loader:'ts'}).code);
mkdirSync('art/motion',{recursive:true});for(const l of L)for(const m of ['flow','sway','light','still','matte','behind']){const f=`${SITE}/public/assets/art/motion/${l}-${m}.webp`;if(existsSync(f))copyFileSync(f,`art/motion/${l}-${m}.webp`)}console.log('living.js');
