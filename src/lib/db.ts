import Dexie, {type Table} from 'dexie';
import type {Flavor,Variant,Can,Preference,Correction,Settings,DuplicateMode} from './types';
import {defaultSettings} from './types';
import {photoForStorage} from './photos';
import catalog from '../data/catalog.json';
export class CollectionDB extends Dexie {
  flavors!:Table<Flavor,string>; variants!:Table<Variant,string>; cans!:Table<Can,string>; preferences!:Table<Preference,string>; corrections!:Table<Correction,string>; settings!:Table<Settings,string>;
  constructor(name='monster-collection') {super(name); this.version(1).stores({flavors:'id,series',variants:'id,flavorId,*barcodes',cans:'id,variantId,addedAt',preferences:'flavorId',corrections:'id,barcode,variantId',settings:'key'});}
}
export const db=new CollectionDB();
export async function initialize(dbInstance=db) {
  await dbInstance.transaction('rw',dbInstance.flavors,dbInstance.variants,dbInstance.settings,async()=>{
    // Stable IDs and missing-only insertion protect all personal edits and references.
    for (const f of catalog.flavors as Flavor[]) if(!await dbInstance.flavors.get(f.id)) await dbInstance.flavors.add(f);
    for (const v of catalog.variants as Variant[]) if(!await dbInstance.variants.get(v.id)) await dbInstance.variants.add(v);
    if(!await dbInstance.settings.get('main')) await dbInstance.settings.put(defaultSettings);
  });
}
export function sameVariant(a:Variant,b:Variant,mode:DuplicateMode) {
  if(a.flavorId!==b.flavorId) return false;
  if(mode==='flavor') return true;
  if(a.design.trim().toLowerCase()!==b.design.trim().toLowerCase()) return false;
  return mode==='design'||(a.volume===b.volume&&a.region.trim().toLowerCase()===b.region.trim().toLowerCase());
}
export function duplicates(v:Variant,variants:Variant[],cans:Can[],mode:DuplicateMode) {
  const ids=new Set(variants.filter(x=>sameVariant(x,v,mode)).map(x=>x.id)); return cans.filter(c=>ids.has(c.variantId));
}
export async function addCan(variant:Variant,input:{price?:number;rating?:number;photo?:Blob},allowDuplicate=false) {
  const storedPhoto=await photoForStorage(input.photo);
  return db.transaction('rw',db.cans,db.variants,db.settings,db.preferences,async()=>{
    const settings=await db.settings.get('main')||defaultSettings;
    if(!allowDuplicate && duplicates(variant,await db.variants.toArray(),await db.cans.toArray(),settings.duplicateMode).length) throw new Error('Эта банка уже есть в коллекции. Подтвердите добавление ещё одного экземпляра.');
    if(input.price!==undefined && (!Number.isFinite(input.price)||input.price<0||input.price>10000000)) throw new Error('Проверьте цену');
    if(input.rating!==undefined && (!Number.isInteger(input.rating)||input.rating<1||input.rating>10)) throw new Error('Оценка должна быть от 1 до 10');
    const can:Can={id:crypto.randomUUID(),variantId:variant.id,addedAt:new Date().toISOString(),price:input.price,photo:storedPhoto};
    await db.cans.add(can);
    if(input.rating!==undefined) {const pref=await db.preferences.get(variant.flavorId); await db.preferences.put({flavorId:variant.flavorId,favorite:false,wish:false,...pref,rating:input.rating});}
    return can;
  });
}
export async function preference(flavorId:string,change:Partial<Preference>) {
  await db.transaction('rw',db.preferences,async()=>{await db.preferences.put({flavorId,favorite:false,wish:false,...await db.preferences.get(flavorId),...change});});
}
