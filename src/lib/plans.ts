export const PLANS = [
 {id:'free',name:'Free',price:0,downloads:0,watch:'10 movies or episodes combined / month',accent:'from-sky-500/20 to-indigo-500/10',border:'border-sky-400/30'},
 {id:'pro',name:'Pro',price:50,downloads:50,watch:'Unlimited movies and episodes',accent:'from-violet-500/25 to-fuchsia-500/10',border:'border-violet-400/60'},
 {id:'plus',name:'Plus',price:100,downloads:120,watch:'Unlimited movies and episodes',accent:'from-cyan-500/20 to-blue-500/10',border:'border-cyan-400/40'}
] as const;
export const FREE_LIMIT=10;
export const QUOTA_MESSAGE='ඔබට හිමිවන නොමිලේ නැරඹීමේ සීමාව ඉක්මවා ඇත. අපගේ Premium Member කෙනෙක් වෙන්න.';
