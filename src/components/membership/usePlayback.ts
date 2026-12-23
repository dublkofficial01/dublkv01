'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
export default function usePlayback(){
 const reqId=useRef(0);
 const [url,setUrl]=useState<string|null>(null),[access,setAccess]=useState(''),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const reset=useCallback(()=>{reqId.current++;setUrl(null);setAccess('');setLoading(false);setError('')},[]);
 useEffect(()=>()=>{reqId.current++},[]);
 const play=useCallback(async(opts:{id:string;version:number;mode?:string;season?:number;episode?:number})=>{
 const id=++reqId.current;setUrl(null);setAccess('');setLoading(true);setError('');
 try{const r=await fetch('/api/playback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(opts)});const d=await r.json();if(id!==reqId.current)return;if(!r.ok)throw Error(d.error||'Playback unavailable');setAccess(d.access);setUrl(d.url||null);if(d.access==='preview'||d.access==='blocked')window.dispatchEvent(new Event('dublk-quota-limit'));}
 catch(e){if(id===reqId.current)setError(e instanceof Error?e.message:'Playback unavailable');}
 finally{if(id===reqId.current)setLoading(false);}
 },[]);
 return {url,access,loading,error,play,reset};
}
