import {readFile,readdir,writeFile} from 'node:fs/promises';

for(const file of await readdir('.local/off')){const {product:p}=JSON.parse(await readFile(`.local/off/${file}`,'utf8'));if(!p?.image_front_url)continue;try{const res=await fetch(p.image_front_url,{signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error(res.status);const image=Buffer.from(await res.arrayBuffer());await writeFile(`public/images/${p.code}.jpg`,image);console.log(p.code,image.length);}catch(e){console.log('Failed',p.code,e.message);}}
