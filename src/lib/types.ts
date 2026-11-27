export type Series = 'Original'|'Ultra'|'Juiced'|'Punch'|'Reserve'|'Rehab'|'Java'|'Nitro'|'Другие';
export interface Source {name:string; url:string; license?:string}
export interface Flavor {id:string; name:string; series:Series; description:string; color:string; aliases:string[]; sources:Source[]}
export interface Variant {id:string; flavorId:string; volume:number|null; region:string; design:string; barcodes:string[]; image?:string; imageSource?:Source; limited?:boolean; sources:Source[]; custom?:boolean; visual?:number[]}
export type StoredPhoto = Blob | {bytes:Uint8Array; mimeType:string};
export interface Can {id:string; variantId:string; addedAt:string; price?:number; photo?:StoredPhoto; note?:string}
export interface Preference {flavorId:string; rating?:number; favorite:boolean; wish:boolean}
export type DuplicateMode = 'flavor'|'design'|'variant';
export interface Settings {key:'main'; duplicateMode:DuplicateMode; onlineLookup:boolean}
export interface Correction {id:string; variantId:string; barcode?:string; text?:string; visual?:number[]}
export interface Candidate {variant:Variant; score:number; reason:string}
export interface ScanEvidence {barcode?:string; text?:string; visual?:number[]; photo?:Blob; exact?:boolean}
export const defaultSettings:Settings={key:'main',duplicateMode:'variant',onlineLookup:true};
