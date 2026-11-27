import {writeFile,readdir,readFile} from 'node:fs/promises';
const us={name:'Monster Energy · US',url:'https://www.monsterenergy.com/en-us/energy-drinks/'};
const uk={name:'Monster Energy · UK',url:'https://www.monsterenergy.com/en-gb/energy-drinks/'};
const groups={
 Original:['Original Green','Zero Sugar','Lo-Carb','Super-Premium Import'],
 Ultra:['Zero Ultra','Ultra Paradise','Ultra Fiesta Mango','Ultra Watermelon','Ultra Rosá','Ultra Violet','Ultra Sunrise','Ultra Black','Ultra Blue','Ultra Red','Ultra Peachy Keen','Ultra Strawberry Dreams','Ultra Fantasy Ruby Red','Ultra Vice Guava','Ultra Blue Hawaiian'],
 Juiced:['Mango Loco','Aussie Lemonade','Monarch','Bad Apple','Khaotic','Rio Punch','Viking Berry'],
 Punch:['Pipeline Punch','Pacific Punch','Mixxd Punch'],
 Reserve:['Reserve White Pineapple','Reserve Watermelon','Reserve Orange Dreamsicle','Reserve Peaches n’ Crème'],
 Rehab:['Rehab Tea + Lemonade','Rehab Peach Tea','Rehab Wild Berry Tea','Rehab Green Tea'],
 Java:['Java Mean Bean','Java Loca Moca','Java Salted Caramel','Java Café Latte','Java Irish Crème'],
 Nitro:['Nitro Super Dry','Nitro Cosmic Peach'],
 Другие:['The Doctor','Assault','Monster Mule']
};
const ukOnly=new Set(['Aussie Lemonade','Monarch','Khaotic','Mixxd Punch','Reserve White Pineapple','Reserve Watermelon','Nitro Cosmic Peach','The Doctor','Assault','Monster Mule']);
const colors={Original:'#b4ed38',Ultra:'#d5e0d9',Juiced:'#29bfda',Punch:'#fa8eb1',Reserve:'#f8b459',Rehab:'#edca74',Java:'#caa477',Nitro:'#a9e526',Другие:'#f2d847'};
const overrides={'Ultra Paradise':'#89cf44','Ultra Fiesta Mango':'#36cbb6','Ultra Watermelon':'#f85d69','Ultra Rosá':'#ec92b1','Ultra Violet':'#ac80d6','Ultra Sunrise':'#ff9c40','Ultra Black':'#a9536d','Ultra Blue':'#62a4e8','Ultra Red':'#ec6070','Ultra Peachy Keen':'#f6b08e','Ultra Strawberry Dreams':'#f1a9bf','Ultra Fantasy Ruby Red':'#ec6c91','Ultra Vice Guava':'#f0a8b6','Ultra Blue Hawaiian':'#2cc7df','Mango Loco':'#30bedb','Pacific Punch':'#ddbc93'};
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
const flavors=[],variants=[];
for(const [series,names] of Object.entries(groups))for(const name of names){const id=slug(name);const source=ukOnly.has(name)?uk:us;flavors.push({id,name,series,description:`${name} · серия ${series}. Название подтверждено официальным каталогом. Подробное описание вкуса пока не внесено.`,color:overrides[name]||colors[series],aliases:name==='Original Green'?['Monster Energy','Original']:name==='Zero Ultra'?['Ultra White','Monster Energy Ultra','Zero Ultra']:[],sources:[source]});variants.push({id:`${id}-reference`,flavorId:id,volume:null,region:ukOnly.has(name)?'Великобритания':'США',design:'Не уточнён',barcodes:[],sources:[source]});}
const catalog={version:1,updatedAt:'2026-11-27',flavors,variants};
for(const data of JSON.parse(await readFile('src/data/off-products.json','utf8'))){const p=data.product;if(data.status!==1||!p||!/monster/i.test(p.brands))continue;
const name=(p.product_name||'').toLowerCase();let flavorId=name.includes('mango loco')?'mango-loco':name.includes('pipeline')?'pipeline-punch':name.includes('pacific')?'pacific-punch':name.includes('paradise')?'ultra-paradise':name.includes('fiesta')?'ultra-fiesta-mango':name.includes('rosa')||name.includes('rosá')?'ultra-rosa':name.includes('peachy')?'ultra-peachy-keen':name.includes('ultra')?'zero-ultra':name==='monster energy'?'original-green':null;
if(!flavorId)continue;
const code=p.code;const source={name:'Open Food Facts',url:`https://world.openfoodfacts.org/product/${code}`,license:'ODbL 1.0 / DbCL 1.0'};
const quantity=String(p.quantity||'').match(/^(\d+(?:[.,]\d+)?)\s*(ml|cl|l|oz)$/i);let volume=null;if(quantity){volume=Math.round(Number(quantity[1].replace(',','.'))*({ml:1,cl:10,l:1000,oz:29.5735}[quantity[2].toLowerCase()]));}
// Countries listed in OFF are sales observations, not proof of a unique regional packaging.
variants.push({id:`off-${code}`,flavorId,volume,region:'Не уточнён',design:'По штрихкоду · проверьте дизайн',barcodes:[code],...(p.image_front_url?{image:`images/${code}.jpg`,imageSource:{name:'Участники Open Food Facts',url:source.url,license:'CC BY-SA 3.0'}}:{}),sources:[source]});
}
// Remove unspecified reference when a verified barcode already represents a flavor; retain official source on flavor.
catalog.variants=variants.filter(v=>!v.id.endsWith('-reference')||!variants.some(w=>w.flavorId===v.flavorId&&!w.id.endsWith('-reference')));
const previous=JSON.parse(await readFile('src/data/catalog.json','utf8').catch(()=>'{}'));
for(const flavor of catalog.flavors){const old=previous.flavors?.find(f=>f.id===flavor.id);if(old){flavor.description=old.description;flavor.sources=old.sources;}}
await writeFile('src/data/catalog.json',JSON.stringify(catalog,null,2));console.log(`${flavors.length} flavors, ${catalog.variants.length} variants`);
