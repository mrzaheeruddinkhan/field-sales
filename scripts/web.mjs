// Bundles the Firebase connection and fonts into www, so the app opens without internet.
import {build} from 'esbuild';import {cpSync,mkdirSync} from 'node:fs';
await build({entryPoints:['src/platform.js'],bundle:true,format:'iife',target:'chrome90',minify:true,outfile:'www/platform.js'});
mkdirSync('www/fonts',{recursive:true});
for(const [f,w] of [['inter',400],['inter',500],['inter',600],['outfit',600]])cpSync(`node_modules/@fontsource/${f}/files/${f}-latin-${w}-normal.woff2`,`www/fonts/${f}-${w}.woff2`);
