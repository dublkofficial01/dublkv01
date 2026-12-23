import {NextResponse} from 'next/server';
import {actorIdentity,mediaKey,membershipDb,sameOrigin} from '@/lib/membershipServer';
export const dynamic='force-dynamic';
function key(value:unknown){if(typeof value!=='string')return null;const [id,s,e,...rest]=value.split(':');return rest.length?null:mediaKey(id,s===undefined?undefined:Number(s),e===undefined?undefined:Number(e));}
export async function GET(req:Request){
 try{
 const media=key(new URL(req.url).searchParams.get('media'));if(!media)return NextResponse.json({error:'Invalid media'},{status:400});
 const db=membershipDb();const {actor}=await actorIdentity();
 const comments=await db.from('dublk_comments').select('id,parent_id,author_name,body,created_at').eq('media_key',media).order('created_at',{ascending:true}).limit(150);
 if(comments.error)throw comments.error;
 const targets=['media:'+media,...(comments.data||[]).map(c=>'comment:'+c.id)];
 const likes=await db.from('dublk_reactions').select('target,actor').in('target',targets).limit(10000);if(likes.error)throw likes.error;
 const totals:Record<string,number>={},mine:string[]=[];
 for(const l of likes.data||[]){totals[l.target]=(totals[l.target]||0)+1;if(l.actor===actor)mine.push(l.target);}
 return NextResponse.json({comments:comments.data,totals,mine},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Community not configured'},{status:503});}
}
export async function POST(req:Request){
 try{if(!sameOrigin(req))return NextResponse.json({error:'Forbidden'},{status:403});
 const {user,actor}=await actorIdentity();const b=await req.json();const media=key(b.media);
 if(!media)return NextResponse.json({error:'Invalid media'},{status:400});
 const db=membershipDb();const id=media.split(':')[0];
 const {data:movie,error}=await db.from('movies').select('id,free_servers').eq('id',id).eq('is_published',true).maybeSingle();if(error||!movie)return NextResponse.json({error:'Not found'},{status:404});
 const parts=media.split(':');if(parts.length===3&&!movie.free_servers?.seasons?.find((s:any)=>s.season_number===Number(parts[1]))?.episodes?.some((e:any)=>e.episode_number===Number(parts[2])))return NextResponse.json({error:'Episode not found'},{status:404});
 const parent=b.commentId?String(b.commentId):null;
 if(parent){const {data:c}=await db.from('dublk_comments').select('id').eq('id',parent).eq('media_key',media).maybeSingle();if(!c)return NextResponse.json({error:'Comment not found'},{status:404});}
 if(b.action==='like'){
 const target=parent?'comment:'+parent:'media:'+media;
 const result=b.liked===true?await db.from('dublk_reactions').upsert({target,actor},{onConflict:'target,actor',ignoreDuplicates:true}):await db.from('dublk_reactions').delete().eq('target',target).eq('actor',actor);
 if(result.error)throw result.error;return NextResponse.json({ok:true});
 }
 if(b.action==='comment'){
 if(!user)return NextResponse.json({error:'Sign in to comment'},{status:401});
 const body=typeof b.body==='string'?b.body.trim():'';if(!body||body.length>1000)return NextResponse.json({error:'Enter 1–1000 characters'},{status:400});
 const recent=await db.from('dublk_comments').select('id',{count:'exact',head:true}).eq('user_id',user.id).gte('created_at',new Date(Date.now()-60000).toISOString());
 if(recent.error)throw recent.error;if((recent.count||0)>=5)return NextResponse.json({error:'Please wait before posting again'},{status:429});
 const name=String(user.user_metadata?.full_name||'DubLK member').slice(0,80);
 const result=await db.from('dublk_comments').insert({media_key:media,body,user_id:user.id,author_name:name,parent_id:parent});
 if(result.error)throw result.error;return NextResponse.json({ok:true});
 }
 return NextResponse.json({error:'Unknown action'},{status:400});
 }catch{return NextResponse.json({error:'Unable to save community activity'},{status:503});}
}
