import {redirect} from 'next/navigation';
import {offerDownload} from '@/lib/downloadServer';
import SecureDownloadForm from '@/components/membership/SecureDownloadForm';
export const dynamic='force-dynamic';
export default async function TVDownloadPage({params,searchParams}:{params:{slug:string};searchParams:{season?:string;episode?:string}}){
 const q=new URLSearchParams({download:params.slug});if(searchParams.season)q.set('season',searchParams.season);if(searchParams.episode)q.set('episode',searchParams.episode);
 if(!await offerDownload(params.slug,'tv')||!searchParams.season||!searchParams.episode)redirect('/membership?'+q.toString());
 return <SecureDownloadForm slug={params.slug} kind="tv" season={searchParams.season} episode={searchParams.episode}/>;
}
