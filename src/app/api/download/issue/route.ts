import {NextResponse} from 'next/server';
import {currentUser,membershipDb,sameOrigin} from '@/lib/membershipServer';
import {isPilotAsset,isPilotOwner,paidEnabled,pilotAsset,publishedMediaKey,signedDownload,validAsset,type Asset} from '@/lib/downloadServer';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'};
function fail(message:string,status:number){return new NextResponse(message,{status,headers});}
export async function POST(req:Request){
 try{
  if(!sameOrigin(req))return fail('Forbidden',403);
  const user=await currentUser();if(!user)return fail('Sign in required',401);
  const f=await req.formData(),slug=String(f.get('slug')||''),kind=String(f.get('kind')||'');
  if(!/^[a-z0-9][a-z0-9-]{0,219}$/.test(slug)||!['movie','tv'].includes(kind))return fail('Invalid selection',400);
  const ownerPilot=isPilotOwner(user.id)&&isPilotAsset(slug,kind);
  let asset:Asset;let key:string|null=null;
  if(ownerPilot){asset=pilotAsset();}
  else {
   if(!paidEnabled())return fail('Premium Plans Coming Soon',403);
   key=await publishedMediaKey(slug,kind,String(f.get('season')||''),String(f.get('episode')||''));if(!key)return fail('Media unavailable',404);
   const {data,error}=await membershipDb().from('dublk_download_assets').select('r2_key,filename').eq('media_key',key).eq('enabled',true).maybeSingle();
   if(error)return fail('Download setup unavailable',503);if(!data||!validAsset(data))return fail('Download unavailable',404);asset=data;
  }
  // Confirm the private object exists before consuming any quota; the signed preflight URL is never sent to the client.
  const url=signedDownload(asset);const probe=await fetch(url,{method:'HEAD',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
  if(probe.status!==200)return fail('Download file unavailable; no credit used',503);
  if(!ownerPilot){
   const {data,error}=await membershipDb().rpc('dublk_claim_download',{p_user:user.id,p_media:key,p_key:asset.r2_key,p_filename:asset.filename});
   if(error)return fail('Download authorization unavailable',503);
   if(!data?.allowed)return fail(data?.reason==='limit'?'Download quota exhausted':'Active premium membership required',403);
  }
  return NextResponse.redirect(signedDownload(asset),{status:303,headers});
 }catch{return fail('Download temporarily unavailable',503);}
}
