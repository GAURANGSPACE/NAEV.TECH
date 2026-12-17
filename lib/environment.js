const projects={production:{ref:'wixwoufvtslcytjpalkf',host:'aws-0-ap-southeast-2.pooler.supabase.com'},preview:{ref:'kkalmsurshzlclgojsai',host:'aws-1-ap-northeast-1.pooler.supabase.com'}};
const testSite='1x00000000000000000000AA',testSecret='1x0000000000000000000000000000000AA';
function config(env=process.env){
 if(env.VERCEL_ENV&&env.NAEV_ENV&&env.VERCEL_ENV!==env.NAEV_ENV)throw Error('Conflicting environment configuration');
 const mode=env.VERCEL_ENV||env.NAEV_ENV,p=projects[mode];
 if(!p||env.SUPABASE_URL!==`https://${p.ref}.supabase.co`||!/^sb_publishable_[\w-]+$/.test(env.SUPABASE_PUBLISHABLE_KEY||''))throw Error('Invalid environment configuration');
 for(const [key,role] of [['DATABASE_URL','naev_registration'],['ADMIN_DATABASE_URL','naev_admin']]){
  const u=new URL(env[key]);
  if(u.protocol!=='postgresql:'||u.hostname!==p.host||u.port!=='6543'||u.pathname!=='/postgres'||u.username!==`${role}.${p.ref}`||!u.password||u.search||u.hash)throw Error('Invalid database configuration');
 }
 const expectedId=mode==='preview'?'4a673da4-3639-488d-8ce4-e8a332c4c58c':'78f0907c-2897-4837-81c0-2c5a05d3e7a7';
 if(env.ADMIN_USER_ID!==expectedId)throw Error('Invalid admin configuration');
 if(mode==='preview'?(env.TURNSTILE_SITE_KEY!==testSite||env.TURNSTILE_SECRET_KEY!==testSecret):(!env.TURNSTILE_SITE_KEY||!env.TURNSTILE_SECRET_KEY||env.TURNSTILE_SITE_KEY.startsWith('1x000')||env.TURNSTILE_SITE_KEY.startsWith('2x000')||env.TURNSTILE_SITE_KEY.startsWith('3x000')||env.TURNSTILE_SECRET_KEY.startsWith('1x000')||env.TURNSTILE_SECRET_KEY.startsWith('2x000')||env.TURNSTILE_SECRET_KEY.startsWith('3x000')))throw Error('Invalid CAPTCHA configuration');
 return {mode,supabaseUrl:env.SUPABASE_URL,publishableKey:env.SUPABASE_PUBLISHABLE_KEY};
}
module.exports={config};
