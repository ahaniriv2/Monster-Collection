import {useEffect,useState} from 'react';
import type {Flavor,Variant,StoredPhoto} from '../lib/types';
import {photoBlob} from '../lib/photos';
export function CanArt({flavor,variant,photo,className=''}:{flavor:Flavor;variant?:Variant;photo?:StoredPhoto;className?:string}) {
 const [local,setLocal]=useState<string>();const [failed,setFailed]=useState(false);
 useEffect(()=>{if(!photo){setLocal(undefined);return;}const url=URL.createObjectURL(photoBlob(photo));setLocal(url);return()=>URL.revokeObjectURL(url);},[photo]);
 const source=local||(variant?.image?.startsWith('http')?variant.image:variant?.image?import.meta.env.BASE_URL+variant.image:undefined);
 useEffect(()=>setFailed(false),[source]);
 if(source&&!failed)return <img className={`can-photo ${className}`} src={source} alt={flavor.name} loading="lazy" decoding="async" onError={()=>setFailed(true)}/>;
 return <div className={`can-illustration ${className}`} role="img" aria-label={`${flavor.name} — условное изображение, фото пока нет`} style={{'--can-color':flavor.color} as React.CSSProperties}><div className="can-lid"/><div className="can-body"><span className="can-series">{flavor.series}</span><span className="can-mark">M<span>/</span>C</span><span className="can-brand">MONSTER</span><span className="can-flavor">{flavor.name}</span><span className="can-caption">НЕТ ФОТО</span></div><div className="can-base"/></div>;
}
