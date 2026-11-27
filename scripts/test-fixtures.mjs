import sharp from 'sharp';
import bwip from 'bwip-js';
import {writeFile} from 'node:fs/promises';
await writeFile('tests/fixtures/barcode.png',await bwip.toBuffer({bcid:'ean13',text:'5060517888510',scale:4,height:30,padding:12,includetext:true,backgroundcolor:'FFFFFF'}));
await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="700"><rect width="100%" height="100%" fill="white"/><text x="80" y="180" font-family="Arial" font-weight="bold" font-size="65" fill="black">MONSTER ENERGY</text><text x="80" y="360" font-family="Arial" font-weight="bold" font-size="105" fill="black">MANGO LOCO</text><text x="80" y="520" font-family="Arial" font-size="50" fill="black">JUICED 500 ml</text></svg>')).png().toFile('tests/fixtures/ocr.png');
