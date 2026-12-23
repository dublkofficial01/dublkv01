'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {QUOTA_MESSAGE} from '@/lib/plans';
export default function QuotaBanner(){
 const [show,setShow]=useState(false);
 useEffect(()=>{const fn=()=>setShow(true);const msg=(e:MessageEvent)=>{if(e.origin==='https://player.dublkplayer.online'&&e.data?.type==='DUBLK_PREVIEW_ENDED')fn()};window.addEventListener('dublk-quota-limit',fn);window.addEventListener('message',msg);return()=>{window.removeEventListener('dublk-quota-limit',fn);window.removeEventListener('message',msg)}},[]);
 if(!show)return null;
 return <div role="alert" className="fixed z-[80] top-20 left-3 right-3 sm:left-auto sm:right-5 sm:max-w-2xl bg-dark-900 border border-violet-500/60 rounded-xl shadow-xl p-4 text-white flex items-start gap-3"><div className="flex-1"><p className="text-sm">{QUOTA_MESSAGE}</p><Link href="/membership" className="text-sm inline-block mt-2 px-4 py-2 rounded-lg bg-violet-600 font-bold">Get premium membership today</Link></div><button onClick={()=>setShow(false)} aria-label="Dismiss">×</button></div>;
}
