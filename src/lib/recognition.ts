import type {ScanEvidence} from './types';
import {compressPhoto,visualFeatures} from './photos';
import {validBarcode} from './matching';
export async function barcodeFromPhoto(photo:Blob):Promise<string|undefined> {
 const {BrowserMultiFormatReader}=await import('@zxing/browser');const {BarcodeFormat,DecodeHintType}=await import('@zxing/library');
 const reader=new BrowserMultiFormatReader(new Map([[DecodeHintType.POSSIBLE_FORMATS,[BarcodeFormat.EAN_13,BarcodeFormat.EAN_8,BarcodeFormat.UPC_A,BarcodeFormat.UPC_E]]]));
 const url=URL.createObjectURL(photo);try{const r=await reader.decodeFromImageUrl(url);return validBarcode(r.getText())?r.getText():undefined;}catch{return undefined;}finally{URL.revokeObjectURL(url);}
}
export async function recognizePhoto(file:Blob,onProgress:(message:string)=>void,signal?:AbortSignal):Promise<ScanEvidence> {
  onProgress('Подготавливаем фотографию…');const photo=await compressPhoto(file); const visual=await visualFeatures(photo);
  if(signal?.aborted)throw new Error('Распознавание отменено');
  onProgress('Ищем штрихкод…');const barcode=await barcodeFromPhoto(photo);if(barcode)return {barcode,photo,visual};
  onProgress('Загружаем локальное распознавание текста…');
  const {createWorker,OEM,PSM}=await import('tesseract.js');const base=new URL(import.meta.env.BASE_URL,location.origin).href;
  const worker=await createWorker('eng',OEM.LSTM_ONLY,{workerPath:base+'ocr/worker.min.js',corePath:base+'ocr/',langPath:base+'ocr/',workerBlobURL:false,logger:m=>{if(m.status==='recognizing text')onProgress(`Читаем надпись на банке… ${Math.round(m.progress*100)}%`);}});
  const stop=()=>{void worker.terminate();};signal?.addEventListener('abort',stop,{once:true});
  try {if(signal?.aborted)throw new Error('Распознавание отменено');await worker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});const {data}=await worker.recognize(photo);return {text:data.text,photo,visual};}
  finally {signal?.removeEventListener('abort',stop);await worker.terminate();}
}
