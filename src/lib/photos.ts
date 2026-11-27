import type {StoredPhoto} from './types';
export async function loadImage(blob:Blob):Promise<HTMLImageElement> {
  const url=URL.createObjectURL(blob); const img=new Image();
  try {await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error('Не удалось открыть фото. Используйте JPEG, PNG или WebP.'));img.src=url;});return img;} finally{URL.revokeObjectURL(url);}
}
export async function compressPhoto(file:Blob):Promise<Blob> {
  if(file.size>30*1024*1024) throw new Error('Фото больше 30 МБ. Выберите изображение меньшего размера.');
  const img=await loadImage(file); const scale=Math.min(1,1600/Math.max(img.width,img.height));
  const c=document.createElement('canvas');c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);
  const ctx=c.getContext('2d')!; ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
  return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('Не удалось сжать фото')),'image/jpeg',.82));
}
export async function visualFeatures(blob:Blob):Promise<number[]> {
  const img=await loadImage(blob);const c=document.createElement('canvas');c.width=16;c.height=16;
  const ctx=c.getContext('2d')!; const crop=img.width*.15; ctx.drawImage(img,crop,0,img.width-crop*2,img.height,0,0,16,16);
  const pixels=ctx.getImageData(0,0,16,16).data;const histogram=new Array(24).fill(0);
  for(let i=0;i<pixels.length;i+=4) for(let channel=0;channel<3;channel++) histogram[channel*8+Math.min(7,Math.floor(pixels[i+channel]/32))]+=1/256;
  return histogram;
}
export function similarity(a:number[],b:number[]) {if(a.length!==b.length)return 0;return Math.max(0,1-a.reduce((sum,n,i)=>sum+Math.abs(n-b[i]),0)/6);}
export function blobToDataURL(blob:Blob):Promise<string>{return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(new Error('Ошибка чтения фото'));r.readAsDataURL(blob);});}

// Keep new photos as structured-clone bytes: Safari/WebKit private contexts may reject IDB Blobs.
// Legacy Blob records remain readable without a destructive migration.
export function photoBlob(photo:StoredPhoto):Blob {
  return photo instanceof Blob ? photo : new Blob([new Uint8Array(photo.bytes)],{type:photo.mimeType});
}
export async function photoForStorage(photo?:StoredPhoto):Promise<StoredPhoto|undefined> {
  if(!photo || !(photo instanceof Blob)) return photo;
  return {bytes:new Uint8Array(await photo.arrayBuffer()),mimeType:photo.type||'image/jpeg'};
}
