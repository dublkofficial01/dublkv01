import {redirect} from 'next/navigation';
import {offerDownload,isPilotAsset,isPilotOwner} from '@/lib/downloadServer';
import {currentUser} from '@/lib/membershipServer';
import SecureDownloadForm from '@/components/membership/SecureDownloadForm';
export const dynamic='force-dynamic';
export default async function MovieDownloadPage({params}:{params:{slug:string}}){
 if(!await offerDownload(params.slug,'movie'))redirect('/membership?download='+encodeURIComponent(params.slug));
 const user=await currentUser();
 return <SecureDownloadForm slug={params.slug} kind="movie" pilot={isPilotAsset(params.slug,'movie')&&isPilotOwner(user?.id)}/>;
}
