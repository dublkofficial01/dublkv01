import {NextResponse} from 'next/server';
import {currentUser,membershipDb,sameOrigin} from '@/lib/membershipServer';
export async function POST(req:Request){
 try{if(!sameOrigin(req))return NextResponse.json({error:'Forbidden'},{status:403});const u=await currentUser();if(!u)return NextResponse.json({error:'Sign in'},{status:401});const {plan}=await req.json();if(!['pro','plus'].includes(plan))return NextResponse.json({error:'Invalid plan'},{status:400});
 const {error}=await membershipDb().from('dublk_plan_interest').upsert({user_id:u.id,plan,updated_at:new Date().toISOString()});if(error)throw error;return NextResponse.json({status:'coming_soon'});}
 catch{return NextResponse.json({error:'Unable to save selection'},{status:503});}
}
