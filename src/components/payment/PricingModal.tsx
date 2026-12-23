'use client';
import PlanCards from '@/components/membership/PlanCards';
import {useEffect} from 'react';
interface PricingModalProps {isOpen:boolean;onClose:()=>void;movieTitle?:string;movieSlug?:string;[key:string]:unknown}
export default function PricingModal({isOpen,onClose}:PricingModalProps){
 useEffect(()=>{if(!isOpen)return;const h=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};document.addEventListener('keydown',h);return()=>document.removeEventListener('keydown',h)},[isOpen,onClose]);
 if(!isOpen)return null;
 return <div role="dialog" aria-modal="true" aria-label="Choose your membership" className="fixed z-[100] inset-0 bg-black/75 flex items-center justify-center p-3"><div className="w-full max-w-4xl max-h-[90vh] overflow-auto rounded-2xl bg-dark-900 p-5 border border-violet-400/30"><div className="flex justify-between items-center mb-6"><h2 className="text-2xl font-bold">Choose Your Plan</h2><button onClick={onClose} aria-label="Close" className="p-2 text-xl">×</button></div><PlanCards/></div></div>
}
