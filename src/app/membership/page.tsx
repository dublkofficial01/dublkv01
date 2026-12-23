import PlanCards from '@/components/membership/PlanCards';
import Link from 'next/link';
export default function MembershipPage({searchParams}:{searchParams:{plan?:string;download?:string;season?:string;episode?:string}}){
 return <main className="max-w-5xl mx-auto px-4 pt-28 pb-20 text-white">
 <div className="text-center mb-8"><h1 className="text-3xl sm:text-5xl font-display font-bold">Choose Your <span className="text-violet-400">Plan</span></h1><p className="text-gray-400 mt-3">Watch and download your favorite movies and TV episodes.</p>{searchParams.download&&<p className="text-violet-200 mt-3">Downloads require a premium membership.{searchParams.episode?' Selected: Season '+searchParams.season+' · EP '+searchParams.episode:''}</p>}</div>
 <PlanCards initialPlan={searchParams.plan} requireLogin={!!searchParams.download}/><div className="mt-6 text-center"><Link className="text-violet-300 hover:underline" href="/movies">Continue browsing</Link></div></main>;
}
