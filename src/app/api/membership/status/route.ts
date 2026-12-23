import {NextResponse} from 'next/server';
import {currentUser,membershipDb,ipHash} from '@/lib/membershipServer';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 try{const user=await currentUser();const db=membershipDb();const {data,error}=await db.rpc('dublk_watch_decision',{p_ip:ipHash(req),p_user:user?.id||null,p_media:null,p_claim:false});if(error)throw error;return NextResponse.json(data,{headers:{'Cache-Control':'no-store'}});}
 catch{return NextResponse.json({error:'Membership tracking not configured'},{status:503});}
}
