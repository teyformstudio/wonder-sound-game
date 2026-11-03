import {writeLegal} from "./packaging.mjs";
import path from "node:path";
import fs from "node:fs";import{spawnSync}from"node:child_process";
const env={...process.env,VITE_PLATFORM:"standalone"};
for(const args of [["scripts/test-core.mjs"],["node_modules/typescript/bin/tsc","--noEmit"],["node_modules/vite/bin/vite.js","build","--outDir","web-dist"]]){const r=spawnSync(process.execPath,args,{env,stdio:"inherit"});if(r.status)process.exit(r.status);}
fs.cpSync("website","web-dist",{recursive:true});
const base="https://wonder-sound-game.pages.dev";
let html=fs.readFileSync("web-dist/index.html","utf8");
const title="Wonder Sound — Free Online Music Game";
const description="Make music in a free browser game. Mix four animated musicians, explore 40 styles and 63 sounds, then record and download your song as WAV or MP3.";
html=html.replace(/<title>[^<]*<\/title>/,`<title>${title}</title>`).replace(/(<meta\s+name="description"\s+content=")[^"]*("\s*\/?>)/,(_,before,after)=>before+description+after);
html=html.replace("</head>",`<meta name="robots" content="index,follow,max-image-preview:large"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"></head>`);
html=html.replace("</head>",`<meta name="google-site-verification" content="tpXEro1ckW9DuIxpRhq5StgRgjLgIKLiwjarMqFQbqs"><link rel="canonical" href="${base}/"><link rel="icon" type="image/png" sizes="192x192" href="./icon-192.png"><link rel="apple-touch-icon" href="./apple-touch-icon.png"><meta property="og:type" content="website"><meta property="og:site_name" content="Wonder Sound"><meta property="og:title" content="Wonder Sound — free online music game"><meta property="og:description" content="${description}"><meta property="og:url" content="${base}/"><meta property="og:image" content="${base}/social-card.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${JSON.stringify({"@context":"https://schema.org","@graph":[{"@type":"WebSite",name:"Wonder Sound",url:base+"/"},{"@type":"VideoGame",name:"Wonder Sound",url:base+"/",description,applicationCategory:"Game",operatingSystem:"Web browser",inLanguage:["en","ru","es"],isAccessibleForFree:true}]})}</script></head>`);
html=html.replace("</body>",'<noscript><p>Wonder Sound is an interactive music game and requires JavaScript. <a href="./about/">Read the game guide.</a></p></noscript></body>');fs.writeFileSync("web-dist/index.html",html);

writeLegal(process.cwd(),path.resolve("web-dist"));
