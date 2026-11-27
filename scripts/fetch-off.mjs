import {writeFile,mkdir} from 'node:fs/promises';
const codes=['070847022909','5060639123292','5060639127733','9342866000772','4897036692424','5060896626420','5060896626437','5061013941846','5056784900796'];
await mkdir('.local/off',{recursive:true});
for(const code of codes){try{const r=await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}?fields=code,product_name,brands,quantity,countries_tags,image_front_url`,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(r.status);const data=await r.json();await writeFile(`.local/off/${code}.json`,JSON.stringify(data));console.log(code,JSON.stringify(data));}catch(e){console.log(code,e.message)}}
