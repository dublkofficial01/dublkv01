import {redirect} from 'next/navigation';
export default function TVDownloadPage({params,searchParams}:{params:{slug:string};searchParams:{season?:string;episode?:string}}){
 const q=new URLSearchParams({download:params.slug});if(searchParams.season)q.set('season',searchParams.season);if(searchParams.episode)q.set('episode',searchParams.episode);redirect('/membership?'+q.toString());
}
