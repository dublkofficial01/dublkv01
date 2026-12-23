'use client';
import {useState,useEffect,useRef} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import {PLANS} from '@/lib/plans';

export default function PlanCards({initialPlan,requireLogin=false}:{initialPlan?:string;requireLogin?:boolean}) {
 const {user,openAuthModal,isLoading}=useAuth();
 const prompted=useRef(false);
 useEffect(()=>{if(requireLogin&&!isLoading&&!user&&!prompted.current){prompted.current=true;openAuthModal();}},[requireLogin,isLoading,user,openAuthModal]);
 const [chosen,setChosen]=useState<string|null>(initialPlan==='pro'||initialPlan==='plus'?initialPlan:null);
 const [checkout,setCheckout]=useState(false);
 const [status,setStatus]=useState('');
 function select(plan:string){
   setChosen(plan);setCheckout(false);setStatus('');
   if(plan==='free') {window.location.href='/movies';return;}
   if(window.location.pathname==='/membership'){const url=new URL(window.location.href);url.searchParams.set('plan',plan);window.history.replaceState(null,'',url.toString());}
   if(!user)openAuthModal(()=>setChosen(plan));
 }
 async function pay(){
   if(!user){openAuthModal(()=>setChosen(chosen));return;}
   setCheckout(true);
   // No payment collection or grant until the gateway is configured.
   try {const r=await fetch('/api/membership/interest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({plan:chosen})});if(!r.ok)setStatus('Your selection could not be saved yet. Please try again later.');}
   catch {setStatus('Could not save selection. Please try again later.');}
 }
 return <div className="space-y-5">
 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
 {PLANS.map(p=><article key={p.id} className={`rounded-2xl p-5 border bg-gradient-to-br ${p.accent} ${p.border} flex flex-col gap-4 ${chosen===p.id?'ring-2 ring-violet-400':''}`}>
 <div className="text-xl font-bold">{p.name}</div><div className="text-3xl font-extrabold">{p.price?'Rs. '+p.price:'Free'}{p.price>0&&<span className="text-xs text-gray-300 font-normal"> / month</span>}</div>
 <ul className="space-y-3 text-sm text-gray-200 flex-1"><li>▶ {p.watch}</li><li>{p.downloads?'↓ '+p.downloads+' movie or episode downloads / month':'No download access'}</li></ul>
 <button onClick={()=>select(p.id)} className="rounded-xl bg-violet-600 hover:bg-violet-500 py-3 font-bold text-white">{p.id==='free'?'Continue Free':chosen===p.id?'Selected':'Select '+p.name}</button></article>)}
 </div>
 {chosen&&chosen!=='free'&&<div className="rounded-xl bg-white/5 p-4 border border-violet-400/25 text-center space-y-3"><p className="font-semibold">Selected: {PLANS.find(p=>p.id===chosen)?.name}</p>
 <button className="rounded-xl bg-violet-600 px-6 py-3 font-semibold" onClick={pay}>{user?'Continue to Payment':'Sign in to continue'}</button>
 {checkout&&<div role="status" className="rounded-xl bg-violet-500/15 p-4"><h3 className="font-bold text-violet-200">Premium Plans Coming Soon</h3><p className="text-sm text-gray-300 mt-1">Online payments are not available yet. No payment has been taken and your plan has not been activated.</p>{status&&<p className="text-sm text-amber-200">{status}</p>}</div>}</div>}
 </div>;
}
