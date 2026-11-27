import {db} from './db';
import {normalize,validBarcode} from './matching';
import type {Flavor,Variant} from './types';
export async function lookupBarcode(code:string):Promise<Variant> {
 if(!validBarcode(code))throw new Error('Неверный штрихкод: проверьте цифры и контрольную сумму.');
 if(!navigator.onLine)throw new Error('Нет интернета. Этот код отсутствует локально. Выберите банку в каталоге или добавьте вручную.');
 let response:Response;
 try{response=await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}?fields=code,product_name,brands,quantity,countries_tags,image_front_url`,{signal:AbortSignal.timeout(12000),credentials:'omit',referrerPolicy:'no-referrer'});}catch{throw new Error('Open Food Facts недоступен. Можно выбрать банку вручную.');}
 if(!response.ok)throw new Error('Open Food Facts временно недоступен. Попробуйте позже или выберите банку вручную.');
 const data=await response.json();const p=data.product;
 if(data.status!==1||!p)throw new Error('Штрихкод не найден в Open Food Facts. Выберите банку вручную — приложение запомнит её.');
 if(!/monster/i.test(p.brands||''))throw new Error('По этому штрихкоду найден другой бренд. Проверьте код или выберите банку вручную.');
 const source={name:'Open Food Facts',url:`https://world.openfoodfacts.org/product/${code}`,license:'ODbL 1.0 / DbCL 1.0'};
 const name=String(p.product_name||'Monster Energy').slice(0,150);const fs=await db.flavors.toArray();
 // Conservative equivalence: never merge regional or different flavors using color alone.
 const matched=fs.find(f=>[f.name,...f.aliases].some(a=>normalize(a)===normalize(name)));
 const flavor:Flavor=matched||{id:`off-${code}`,name,series:'Другие',description:'Данные сообщества Open Food Facts. Сверьте название и упаковку с банкой.',color:'#a8ee28',aliases:[],sources:[source]};
 const quantity=String(p.quantity||'').match(/^(\d+(?:[.,]\d+)?)\s*(ml|мл|cl|l|fl\s?oz|oz)$/i);let volume:number|null=null;
 if(quantity){const n=Number(quantity[1].replace(',','.'));const u=quantity[2].toLowerCase();volume=Math.round(n*(u==='l'?1000:u==='cl'?10:u.includes('oz')?29.5735:1));}
 const variant:Variant={id:`off-${code}`,flavorId:flavor.id,volume,region:'Не уточнён',design:'По штрихкоду · проверьте дизайн',barcodes:[code],sources:[source],custom:true,...(/^https:\/\/images\.openfoodfacts\.org\//.test(p.image_front_url||'')?{image:p.image_front_url,imageSource:{...source,name:'Участники Open Food Facts',license:'CC BY-SA 3.0'}}:{})};
 await db.transaction('rw',db.flavors,db.variants,async()=>{if(!matched)await db.flavors.put(flavor);await db.variants.put(variant);});
 return variant;
}
