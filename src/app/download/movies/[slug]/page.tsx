import {redirect} from 'next/navigation';
export default function MovieDownloadPage({params}:{params:{slug:string}}){redirect('/membership?download='+encodeURIComponent(params.slug));}
