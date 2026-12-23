'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
export default function MembershipStatus(){
 const [data,setData]=useState<any>(null);const [loading,setLoading]=useState(true);
 useEffect(()=>{fetch('/api/membership/status',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(setData).catch(()=>{}).finally(()=>setLoading(false));},[]);
 return <section className="rounded-2xl p-5 border border-violet-400/30 bg-gradient-to-br from-violet-900/25 to-dark-900 mb-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-gray-400">Membership</p><h2 className="text-xl font-bold">{data?data.plan.charAt(0).toUpperCase()+data.plan.slice(1):loading?'Loading…':'Membership status unavailable'}</h2></div><Link href="/membership" className="rounded-xl px-4 py-2 bg-violet-600 text-white font-semibold">View plans</Link></div>
 {data&&<div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 text-sm"><div className="rounded-xl p-3 bg-white/5"><p className="text-gray-400">Watch remaining</p><strong>{data.plan==='free'?data.remaining:'Unlimited'}</strong></div><div className="rounded-xl p-3 bg-white/5"><p className="text-gray-400">Downloads used / remaining</p><strong>{data.downloadsUsed} / {data.downloadsRemaining}</strong></div><div className="rounded-xl p-3 bg-white/5"><p className="text-gray-400">Days remaining</p><strong>{data.expiresAt?Math.max(0,Math.ceil((Date.parse(data.expiresAt)-Date.now())/86400000)):'—'}</strong></div></div>}
 {!data&&!loading&&<p className="text-xs text-gray-400 mt-3">Tracking is not currently available. Premium plans coming soon.</p>}</section>
}
