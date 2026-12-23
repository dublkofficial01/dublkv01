import 'server-only';
import {createHmac} from 'node:crypto';
import {currentUser,mediaKey,membershipDb} from '@/lib/membershipServer';

const PILOT_ASSET = {r2_key:'_DubLK_Pilot/Hop_2011_fmp4_v1/movie.mp4',filename:'Hop.2011.1080p-DubLK.mp4'};
export type Asset = typeof PILOT_ASSET;
const UUID=/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
export function paidEnabled(){return process.env.DUBLK_PAID_DOWNLOADS_ENABLED==='true';}
export function isPilotOwner(id?: string){const owner=process.env.DUBLK_DOWNLOAD_PILOT_OWNER_ID||'';return !!id&&UUID.test(owner)&&id.toLowerCase()===owner.toLowerCase();}
export function isPilotAsset(slug:string,kind:string){return kind==='movie'&&slug==='hop-2011';}
export async function offerDownload(slug:string,kind:string){
 try{const u=await currentUser();if(!u)return false;if(isPilotAsset(slug,kind)&&isPilotOwner(u.id))return true;if(!paidEnabled())return false;const now=new Date().toISOString();const {data,error}=await membershipDb().from('dublk_memberships').select('plan').eq('user_id',u.id).lte('starts_at',now).gt('expires_at',now).maybeSingle();return !error&&['pro','plus'].includes(data?.plan||'');}catch{return false;}
}
export function validAsset(asset:Asset){
 return !!asset&&typeof asset.r2_key==='string'&&typeof asset.filename==='string'&&
 (asset.r2_key===PILOT_ASSET.r2_key||/^Movies\/[A-Za-z0-9][A-Za-z0-9._+ -]{2,239}\/movie\.mp4$/.test(asset.r2_key))&&
 /^[A-Za-z0-9][A-Za-z0-9._ -]{0,175}\.mp4$/.test(asset.filename);
}
export function signedDownload(asset:Asset){
 if(!validAsset(asset))throw Error('Unsupported asset');
 const secret=process.env.DUBLK_DOWNLOAD_SECRET||'';
 if(!/^[a-f0-9]{64}$/i.test(secret))throw Error('Download secret unavailable');
 const worker=new URL(process.env.DUBLK_DOWNLOAD_WORKER_URL||'');
 if(worker.protocol!=='https:'||!worker.hostname.endsWith('.workers.dev')||worker.username||worker.password||worker.pathname!=='/'||worker.search||worker.hash)throw Error('Invalid download host');
 const payload=Buffer.from(JSON.stringify({aud:'dublk-download-v1',key:asset.r2_key,name:asset.filename,exp:Math.floor(Date.now()/1000)+840})).toString('base64url');
 const sig=createHmac('sha256',secret).update(payload).digest('hex');
 worker.pathname='/download';worker.searchParams.set('token',payload+'.'+sig);return worker;
}
export function pilotAsset(){return {...PILOT_ASSET};}
export async function publishedMediaKey(slug:string,kind:string,seasonText:string,episodeText:string){
 const {data,error}=await membershipDb().from('movies').select('id,free_servers').eq('slug',slug).eq('is_published',true).maybeSingle();
 if(error||!data)return null;
 if(kind==='movie')return data.free_servers?.is_tv?null:mediaKey(data.id);
 if(kind!=='tv'||!data.free_servers?.is_tv||!/^\d{1,4}$/.test(seasonText)||!/^\d{1,4}$/.test(episodeText))return null;
 const s=Number(seasonText),e=Number(episodeText),ep=data.free_servers.seasons?.find((x:any)=>x.season_number===s)?.episodes?.find((x:any)=>x.episode_number===e);
 return ep&&!ep.is_unreleased?mediaKey(data.id,s,e):null;
}
