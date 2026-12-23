import {NextResponse} from 'next/server';
import {createHmac} from 'node:crypto';
import {createAdminClient} from '@/lib/supabase/admin';
import {currentUser,ipHash,mediaKey,membershipDb,sameOrigin} from '@/lib/membershipServer';
import {containsUsableStream,unwrapStreams} from '@/lib/streamChannels';
function embed(s:any){const raw=String(s.input_type==='url'?s.url||s.embed_code||'':s.embed_code||s.url||'').trim();let url=raw.match(/src=["']([^"']+)["']/i)?.[1]||raw;try{const u=new URL(url);if(u.protocol!=='https:')return null;if(u.hostname==='drive.google.com'){const f=u.pathname.match(/\/file\/d\/([^/]+)/)?.[1]||u.searchParams.get('id');if(f)url='https://drive.google.com/file/d/'+encodeURIComponent(f)+'/preview';}return new URL(url);}catch{return null}}
export async function POST(req:Request){
 try{
 if(!sameOrigin(req))return NextResponse.json({error:'Forbidden'},{status:403});
 const b=await req.json();const id=String(b.id||'');const media=mediaKey(id,b.season,b.episode);
 if(!media||!Number.isInteger(b.version)||b.version<0)return NextResponse.json({error:'Invalid selection'},{status:400});
 const {data:m,error}=await createAdminClient().from('movies').select('id,free_servers,vip_servers,server1_url,server2_url').eq('id',id).eq('is_published',true).maybeSingle();
 if(error||!m)return NextResponse.json({error:'Movie not found'},{status:404});
 let servers:any[];
 if(b.season!==undefined){
 const ep=m.free_servers?.seasons?.find((s:any)=>s.season_number===b.season)?.episodes?.find((e:any)=>e.episode_number===b.episode);
 if(!ep||ep.is_unreleased)return NextResponse.json({error:'Episode not available'},{status:404});
 const vip=(ep.vip_servers||[]).filter(containsUsableStream);servers=b.mode==='vip'&&vip.length?vip:(ep.servers||[]).filter(containsUsableStream);
 }else{
 if(m.free_servers?.is_tv)return NextResponse.json({error:'Episode required'},{status:400});
 const list=unwrapStreams<any>(m.free_servers);const vip=unwrapStreams<any>(m.vip_servers).filter(containsUsableStream);
 servers=b.mode==='vip'&&vip.length?vip:list.length?list.filter(containsUsableStream):[m.server1_url,m.server2_url].filter(x=>x?.trim()).map(url=>({url}));
 }
 if(b.mode==='vip'&&!(await currentUser()))return NextResponse.json({error:'Sign in required'},{status:401});
 const url=servers[b.version]?embed(servers[b.version]):null;if(!url)return NextResponse.json({error:'Version unavailable'},{status:404});
 if(process.env.DUBLK_ENFORCE_QUOTA!=='true')return NextResponse.json({url:url.href,access:'full',tracking:false},{headers:{'Cache-Control':'no-store'}});
 const user=await currentUser();const secret=process.env.DUBLK_PLAYBACK_GATE_SECRET;
 if(!secret||secret.length<32)throw Error('Gate secret missing');
 const {data:d,error:de}=await membershipDb().rpc('dublk_watch_decision',{p_ip:ipHash(req),p_user:user?.id||null,p_media:media,p_claim:true});
 if(de)throw de;
 const protectedPlayer=url.origin==='https://player.dublkplayer.online'&&url.searchParams.has('movie');
 if(!d.allowed&&!protectedPlayer)return NextResponse.json({access:'blocked',remaining:d.remaining});
 if(protectedPlayer){
 const folder=url.searchParams.get('movie')!;
 if(!/^[A-Za-z0-9._+ -]{3,240}$/.test(folder)||folder.startsWith('.'))throw Error('Invalid protected folder');
 const payload=Buffer.from(JSON.stringify({folder,scope:d.allowed?'full':'preview',exp:Math.floor(Date.now()/1000)+43200})).toString('base64url');
 const sig=createHmac('sha256',secret).update(payload).digest('hex');
 url.searchParams.set('permit',payload+'.'+sig);
 }
 return NextResponse.json({url:url.href,access:d.allowed?'full':'preview',remaining:d.remaining,tracking:true},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Playback authorization temporarily unavailable. Please try again.'},{status:503});}
}
