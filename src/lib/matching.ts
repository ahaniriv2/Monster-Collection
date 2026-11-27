import type {Flavor,Variant,Correction,Candidate,ScanEvidence} from './types';
import {similarity} from './photos';
export function normalize(text:string){return text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-zа-я0-9]+/g,' ').trim();}
export function validBarcode(code:string) {
 if(!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(code))return false;
 const a=code.slice(0,-1).split('').reverse(); const sum=a.reduce((s,c,i)=>s+Number(c)*(i%2===0?3:1),0);
 return (10-sum%10)%10===Number(code.at(-1));
}
export function canonicalBarcode(code:string){return code.padStart(14,'0');}
const generic=new Set(['monster','energy','juiced','juice','punch','ultra','reserve','java','rehab','nitro','zero','sugar','the','original']);
export function rankCandidates(evidence:ScanEvidence,flavors:Flavor[],variants:Variant[],corrections:Correction[]):Candidate[] {
  const text=normalize(evidence.text||'');
  const corrected= evidence.barcode ? corrections.filter(c=>c.barcode&&canonicalBarcode(c.barcode)===canonicalBarcode(evidence.barcode!)) : [];
  if(corrected.length) return variants.filter(v=>corrected.some(c=>c.variantId===v.id)).map(variant=>({variant,score:1,reason:'Ваше сохранённое соответствие штрихкода'}));
  const exact=evidence.barcode?variants.filter(v=>v.barcodes.some(b=>canonicalBarcode(b)===canonicalBarcode(evidence.barcode!))):[];
  if(exact.length)return exact.map(variant=>({variant,score:.99,reason:'Точное совпадение штрихкода'}));
  return variants.map(variant=>{
    const f=flavors.find(f=>f.id===variant.flavorId)!;let score=0;let reason='Сходство текста';
    for(const alias of [f.name,...f.aliases]) {
      const full=normalize(alias);const tokens=full.split(' ').filter(t=>!generic.has(t)&&t.length>2);
      if(text && full.length>4 && text.includes(full)) score=Math.max(score,.86);
      else if(tokens.length) score=Math.max(score,tokens.filter(t=>text.includes(t)).length/tokens.length*.73);
    }
    const correction=corrections.find(c=>c.variantId===variant.id&&c.text&&text.length>8&&normalize(c.text)===text);
    if(correction){score=Math.max(score,.9);reason='Ранее исправленный текст';}
    const refs=[variant.visual,...corrections.filter(c=>c.variantId===variant.id).map(c=>c.visual)].filter((v):v is number[]=>!!v);
    if(evidence.visual&&refs.length){const sim=Math.max(...refs.map(r=>similarity(r,evidence.visual!)));if(score>.4){score=Math.min(.94,score+sim*.04);reason+=' и цветовых признаков';}else if(sim>.9){score=sim*.32;reason='Только визуальное сходство — проверьте название';}}
    return {variant,score,reason};
  }).filter(c=>c.score>.27).sort((a,b)=>b.score-a.score).slice(0,6);
}
