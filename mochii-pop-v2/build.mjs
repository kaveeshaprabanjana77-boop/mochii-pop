import { cpSync, rmSync, writeFileSync } from 'node:fs';
const url=(process.env.SUPABASE_URL||'').replace(/\/$/,'');
const key=process.env.SUPABASE_PUBLISHABLE_KEY||'';
if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) || !/^sb_publishable_[\w-]+$/.test(key)) throw new Error('Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (publishable key only).');
rmSync('dist',{recursive:true,force:true}); cpSync('public','dist',{recursive:true});
writeFileSync('dist/config.js',`window.MOCHII_CONFIG = ${JSON.stringify({url,key})};\n`);
console.log('Built dist');
