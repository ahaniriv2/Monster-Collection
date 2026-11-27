import {describe,it,expect,beforeEach} from 'vitest';
import {db,initialize,sameVariant,duplicates,addCan,preference} from '../src/lib/db';
import {validBarcode,rankCandidates,canonicalBarcode} from '../src/lib/matching';
import {validateBackup,exportBackup,importBackup} from '../src/lib/backup';
import type {Variant,Flavor} from '../src/lib/types';
import catalog from '../src/data/catalog.json';
const flavors=catalog.flavors as Flavor[];const variants=catalog.variants as Variant[];const original=variants.find(v=>v.flavorId==='original-green')!;const mango=variants.find(v=>v.flavorId==='mango-loco')!;
beforeEach(async()=>{await db.delete();await db.open();await initialize();});
describe('Collection lifecycle',()=>{
 it('first launch is empty with a real catalog',async()=>{expect(await db.cans.count()).toBe(0);expect(await db.flavors.count()).toBeGreaterThan(40);});
 it('stores photos as clone-safe bytes',async()=>{const photo=new Blob(['photo bytes'],{type:'image/jpeg'});const can=await addCan(original,{photo});const stored=(await db.cans.get(can.id))?.photo;expect(stored).not.toBeInstanceOf(Blob);expect(stored).toMatchObject({mimeType:'image/jpeg',bytes:expect.any(Uint8Array)});});
 it('stores, reopens, edits and removes a can',async()=>{const can=await addCan(original,{price:199.5,rating:8});db.close();await db.open();expect((await db.cans.get(can.id))?.price).toBe(199.5);expect((await db.preferences.get(original.flavorId))?.rating).toBe(8);await db.cans.update(can.id,{price:210});expect((await db.cans.get(can.id))?.price).toBe(210);await db.cans.delete(can.id);expect(await db.cans.count()).toBe(0);});
 it('blocks duplicate inserts, including concurrent attempts',async()=>{const results=await Promise.allSettled([addCan(original,{}),addCan(original,{})]);expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect(await db.cans.count()).toBe(1);});
 it('allows explicitly confirmed duplicate instances',async()=>{await addCan(original,{price:100});await addCan(original,{price:200},true);expect(await db.cans.count()).toBe(2);});
 it('keeps price per instance and rating/favorite per flavor',async()=>{await addCan(original,{price:100,rating:7});await addCan(original,{price:250,rating:9},true);await preference(original.flavorId,{favorite:true});expect((await db.preferences.get(original.flavorId))?.rating).toBe(9);expect((await db.preferences.get(original.flavorId))?.favorite).toBe(true);expect((await db.cans.toArray()).map(c=>c.price).sort()).toEqual([100,250]);});
 it('reinitializing catalog never deletes or overwrites user data',async()=>{await addCan(original,{rating:10});await db.variants.update(original.id,{design:'Свой дизайн'});await initialize();expect(await db.cans.count()).toBe(1);expect((await db.variants.get(original.id))?.design).toBe('Свой дизайн');});
 it.each([-1,Infinity,NaN,10000001])('rejects invalid price %s',async value=>{await expect(addCan(original,{price:value})).rejects.toThrow();expect(await db.cans.count()).toBe(0);});
});
describe('Duplicate rules',()=>{
 it('separates designs, regions and volumes',()=>{const b={...original,id:'other',volume:500,region:'Japan',design:'2026'};expect(sameVariant(original,b,'flavor')).toBe(true);expect(sameVariant(original,b,'design')).toBe(false);expect(sameVariant(original,b,'variant')).toBe(false);expect(sameVariant({...b,volume:355},b,'design')).toBe(true);expect(sameVariant({...b,volume:355},b,'variant')).toBe(false);});
 it('never conflates colors and different flavors',()=>{expect(sameVariant(original,mango,'flavor')).toBe(false);expect(duplicates(mango,[original,mango],[{id:'c',variantId:original.id,addedAt:'2026-01-01T00:00:00.000Z'}],'variant')).toHaveLength(0);});
});
describe('Recognition',()=>{
 it('validates real EAN/UPC and rejects invalid checksums',()=>{expect(validBarcode('070847811169')).toBe(true);expect(validBarcode('5060517888510')).toBe(true);expect(validBarcode('5060517888511')).toBe(false);expect(validBarcode('123')).toBe(false);expect(canonicalBarcode('070847811169')).toBe(canonicalBarcode('0070847811169'));});
 it('all built-in barcodes have valid checksums',()=>{for(const v of variants)for(const code of v.barcodes)expect(validBarcode(code),code).toBe(true);});
 it('matches a verified barcode and prioritizes a correction',()=>{expect(rankCandidates({barcode:'070847811169'},flavors,variants,[])[0].variant.id).toBe(original.id);expect(rankCandidates({barcode:'070847811169'},flavors,variants,[{id:'x',variantId:mango.id,barcode:'0070847811169'}])[0].variant.id).toBe(mango.id);});
 it('matches text without pretending to identify exact packaging',()=>{const matches=rankCandidates({text:'JUICE MONSTER MANGO LOCO'},flavors,variants,[]);expect(matches[0].variant.flavorId).toBe('mango-loco');expect(matches[0].score).toBeLessThan(.99);});
 it('returns no random result for unrelated text',()=>{expect(rankCandidates({text:'TABLE WATER 123'},flavors,variants,[])).toEqual([]);});
 it('color-only evidence never enables automatic addition',()=>{const v=variants.find(v=>v.visual)!;const matches=rankCandidates({visual:v.visual},flavors,variants,[]);expect(matches.every(m=>m.score<.5)).toBe(true);});
});
describe('Atomic portable backups',()=>{
 it('round-trips and merges idempotently',async()=>{await addCan(original,{price:125,rating:10});await preference(original.flavorId,{favorite:true,wish:true});const backup=await exportBackup();expect(validateBackup(backup).cans).toHaveLength(1);await addCan(mango,{});await importBackup(backup);await importBackup(backup);expect(await db.cans.count()).toBe(2);expect((await db.preferences.get(original.flavorId))?.rating).toBe(10);});
 it('rejects broken references without modifying collection',async()=>{await addCan(original,{});const backup=await exportBackup();backup.cans[0].variantId='missing';await expect(importBackup(backup)).rejects.toThrow();expect(await db.cans.count()).toBe(1);});
 it('rejects future schemas, duplicates, invalid prices and remote photo payloads',async()=>{const b=await exportBackup();expect(()=>validateBackup({...b,version:2})).toThrow();expect(()=>validateBackup({...b,flavors:[...b.flavors,b.flavors[0]]})).toThrow();const c={id:'1',variantId:original.id,addedAt:new Date().toISOString()};expect(()=>validateBackup({...b,cans:[{...c,price:-1}]})).toThrow();expect(()=>validateBackup({...b,cans:[{...c,photo:'https://evil.invalid/picture.jpg'}]})).toThrow();});
 it('rejects unsafe image URLs and accepts local photos',async()=>{const b=await exportBackup();const broken=structuredClone(b);broken.variants[0].image='javascript:alert(1)';expect(()=>validateBackup(broken)).toThrow();const c={id:'photo',variantId:original.id,addedAt:new Date().toISOString(),photo:'data:image/jpeg;base64,/9j/'};await importBackup({...b,cans:[c]});expect((await db.cans.get('photo'))?.photo).toMatchObject({mimeType:'image/jpeg',bytes:expect.any(Uint8Array)});});
});
