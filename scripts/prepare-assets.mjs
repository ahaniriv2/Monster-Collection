import sharp from 'sharp';
import {mkdir,writeFile,readFile,access} from 'node:fs/promises';
await mkdir('public/icons',{recursive:true});
const icon=`<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="512" rx="108" fill="#141a0f"/><rect x="66" y="66" width="380" height="380" rx="76" fill="#b6f345"/><path d="M135 335V175h38l37 71 37-71h38v160h-39v-91l-36 65-36-65v91z" fill="#17200f"/><path d="M377 206c-9-9-17-14-28-14-25 0-40 23-40 63s15 63 40 63c11 0 19-5 28-14l23 25c-14 17-32 27-53 27-48 0-77-38-77-101s29-101 77-101c21 0 39 10 53 27z" fill="#17200f"/></svg>`;
for(const [name,size] of [['icon-192.png',192],['icon-512.png',512],['maskable-512.png',512],['apple-touch-icon.png',180]])await sharp(Buffer.from(icon)).resize(size,size).png().toFile(`public/icons/${name}`);
const catalog=JSON.parse(await readFile('src/data/catalog.json','utf8'));
for(const v of catalog.variants){if(!v.image)continue;try{await access('public/'+v.image);const im=sharp('public/'+v.image);const meta=await im.metadata();const crop=Math.floor(meta.width*.15);const {data}=await im.extract({left:crop,top:0,width:meta.width-2*crop,height:meta.height}).resize(16,16).removeAlpha().raw().toBuffer({resolveWithObject:true});const hist=Array(24).fill(0);for(let i=0;i<data.length;i+=3)for(let c=0;c<3;c++)hist[c*8+Math.min(7,Math.floor(data[i+c]/32))]+=1/256;v.visual=hist;}catch{delete v.image;delete v.imageSource;}}
await writeFile('src/data/catalog.json',JSON.stringify(catalog,null,2));
console.log('Icons and catalog color histograms generated');
