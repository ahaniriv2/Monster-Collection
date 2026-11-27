import {z} from 'zod';
import {db,CollectionDB} from './db';
import {blobToDataURL,photoBlob} from './photos';
const id=z.string().min(1).max(150);
const short=z.string().max(500);
const source=z.object({name:short,url:z.string().url().refine(v=>v.startsWith('https://')),license:short.optional()});
const visual=z.array(z.number().finite().min(0).max(1)).length(24);
const flavor=z.object({id,name:z.string().min(1).max(150),series:z.enum(['Original','Ultra','Juiced','Punch','Reserve','Rehab','Java','Nitro','Другие']),description:z.string().max(3000),color:z.string().regex(/^#[0-9a-fA-F]{6}$/),aliases:z.array(short).max(30),sources:z.array(source).max(20)});
const variant=z.object({id,flavorId:id,volume:z.number().positive().max(10000).nullable(),region:short,design:short,barcodes:z.array(z.string().regex(/^(\d{8}|\d{12}|\d{13}|\d{14})$/)).max(50),image:z.string().max(500).refine(v=>/^images\/[a-zA-Z0-9_.-]+$/.test(v)||/^https:\/\/images\.openfoodfacts\.org\//.test(v)).optional(),imageSource:source.optional(),limited:z.boolean().optional(),sources:z.array(source).max(20),custom:z.boolean().optional(),visual:visual.optional()});
const photo=z.string().max(5*1024*1024).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/);
const can=z.object({id,variantId:id,addedAt:z.string().datetime(),price:z.number().finite().min(0).max(10000000).optional(),photo:photo.optional(),note:z.string().max(3000).optional()});
const pref=z.object({flavorId:id,rating:z.number().int().min(1).max(10).optional(),favorite:z.boolean(),wish:z.boolean()});
const correction=z.object({id,variantId:id,barcode:z.string().regex(/^(\d{8}|\d{12}|\d{13}|\d{14})$/).optional(),text:z.string().max(20000).optional(),visual:visual.optional()});
const settings=z.object({key:z.literal('main'),duplicateMode:z.enum(['flavor','design','variant']),onlineLookup:z.boolean()});
export const backupSchema=z.object({format:z.literal('monster-collection'),version:z.literal(1),exportedAt:z.string().datetime(),flavors:z.array(flavor).max(10000),variants:z.array(variant).max(20000),cans:z.array(can).max(20000),preferences:z.array(pref).max(10000),corrections:z.array(correction).max(20000),settings});
export type Backup=z.infer<typeof backupSchema>;
export function validateBackup(raw:unknown):Backup {
 const b=backupSchema.parse(raw);
 for(const [items,key] of [[b.flavors,'id'],[b.variants,'id'],[b.cans,'id'],[b.preferences,'flavorId'],[b.corrections,'id']] as const){const ids=items.map(x=>(x as unknown as Record<string,string>)[key]);if(new Set(ids).size!==ids.length)throw new Error('В файле повторяются идентификаторы');}
 const fs=new Set(b.flavors.map(f=>f.id)),vs=new Set(b.variants.map(v=>v.id));
 if(b.variants.some(v=>!fs.has(v.flavorId))||b.cans.some(c=>!vs.has(c.variantId))||b.preferences.some(p=>!fs.has(p.flavorId))||b.corrections.some(c=>!vs.has(c.variantId)))throw new Error('В файле есть ссылки на отсутствующие банки');
 return b;
}
export async function exportBackup(database:CollectionDB=db):Promise<Backup> {
 const all=await database.transaction('r',database.tables,async()=>({flavors:await database.flavors.toArray(),variants:await database.variants.toArray(),cans:await database.cans.toArray(),preferences:await database.preferences.toArray(),corrections:await database.corrections.toArray(),settings:(await database.settings.get('main'))!}));
 return {format:'monster-collection',version:1,exportedAt:new Date().toISOString(),...all,cans:await Promise.all(all.cans.map(async c=>({...c,photo:c.photo?await blobToDataURL(photoBlob(c.photo)):undefined})))};
}
export async function importBackup(raw:unknown,database:CollectionDB=db) {
 const b=validateBackup(raw);const cans=b.cans.map(c=>({...c,photo:c.photo?dataURLToBlob(c.photo):undefined}));
 await database.transaction('rw',database.tables,async()=>{
  // Merge by stable ID, never clear an existing collection. Reimport is idempotent.
  await database.flavors.bulkPut(b.flavors);await database.variants.bulkPut(b.variants);await database.cans.bulkPut(cans);await database.preferences.bulkPut(b.preferences);await database.corrections.bulkPut(b.corrections);await database.settings.put(b.settings);
 });
 return cans.length;
}
function dataURLToBlob(data:string){const [header,base]=data.split(',');const bytes=Uint8Array.from(atob(base),c=>c.charCodeAt(0));return {bytes,mimeType:header.split(':')[1].split(';')[0]};}
export function downloadBackup(b:Backup){const a=document.createElement('a');const url=URL.createObjectURL(new Blob([JSON.stringify(b)],{type:'application/json'}));a.href=url;a.download=`monster-collection-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
