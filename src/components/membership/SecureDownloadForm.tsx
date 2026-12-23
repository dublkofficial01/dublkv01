import Link from 'next/link';
export default function SecureDownloadForm({slug,kind,season,episode,pilot=false}:{slug:string;kind:'movie'|'tv';season?:string;episode?:string;pilot?:boolean}){
 return <main className="max-w-2xl mx-auto px-4 pt-28 pb-20 text-white"><div className="bg-white/5 border border-violet-400/30 rounded-2xl p-6 space-y-5">
 <h1 className="text-2xl font-bold">{pilot?'Private Download Test':'Secure Download'}</h1>
 <p className="text-gray-300 text-sm">{pilot?'Hop (2011) · 1080p MP4 · owner only. No membership credit will be used.':'An active premium plan and remaining download credit are required. Retry the same title during your current membership period without spending another credit.'}</p>
 {kind==='tv'&&<p>Season {season} · EP {episode}</p>}
 <form action="/api/download/issue" method="post"><input type="hidden" name="slug" value={slug}/><input type="hidden" name="kind" value={kind}/>{kind==='tv'&&<><input type="hidden" name="season" value={season}/><input type="hidden" name="episode" value={episode}/></>}<button className="w-full rounded-xl bg-violet-600 hover:bg-violet-500 px-5 py-3 font-bold" type="submit">Download MP4</button></form>
 <Link href={kind==='movie'?`/watch/${encodeURIComponent(slug)}`:`/tv-series/${encodeURIComponent(slug)}`} className="text-violet-300 text-sm">Back to player</Link>
 </div></main>;
}
