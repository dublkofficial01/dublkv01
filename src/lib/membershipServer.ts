import 'server-only';
import {createHmac,randomUUID} from 'node:crypto';
import {isIP} from 'node:net';
import {createClient} from '@supabase/supabase-js';
import {createServerSupabaseClient} from '@/lib/supabase/server';
import {cookies} from 'next/headers';
export function membershipDb(){
 const k=process.env.SUPABASE_SERVICE_ROLE_KEY||'';
 let role='';try{role=JSON.parse(Buffer.from(k.split('.')[1],'base64url').toString()).role}catch{}
 if (role!=='service_role'&&!k.startsWith('sb_secret_'))throw new Error('Server role key required');
 return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,k,{auth:{persistSession:false,autoRefreshToken:false}});
}
export async function currentUser(){return (await createServerSupabaseClient().auth.getUser()).data.user;}
export function hashKey(value:string){const s=process.env.DUBLK_IDENTITY_SECRET;if(!s||s.length<32)throw new Error('Identity secret missing');return createHmac('sha256',s).update(value).digest('hex');}
export function ipHash(req:Request){
 // Only enable quota after verifying this deployment's platform-overwritten IP header.
 const header=process.env.DUBLK_TRUSTED_IP_HEADER;
 const ip=header?req.headers.get(header)?.trim():'';
 if(!ip||!isIP(ip))throw new Error('Trusted client IP unavailable');
 return hashKey('ip:'+ip);
}
export async function actorIdentity(){const user=await currentUser();if(user)return {user,actor:hashKey('account:'+user.id)};const jar=cookies();let id=jar.get('dublk_guest')?.value;if(!id||!/^[\da-f-]{36}$/i.test(id)){id=randomUUID();jar.set('dublk_guest',id,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:31536000});}return {user:null,actor:hashKey('guest:'+id)};}
export function sameOrigin(req:Request){const o=req.headers.get('origin');return !!o && (o===new URL(req.url).origin||o==='https://www.dublk.com'||o==='https://dublk.com');}
export function mediaKey(id:string,season?:number,episode?:number){if(!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(id))return null;if(season!==undefined||episode!==undefined){if(!Number.isInteger(season)||!Number.isInteger(episode)||season!<0||episode!<1)return null;return id+':'+season+':'+episode;}return id;}
