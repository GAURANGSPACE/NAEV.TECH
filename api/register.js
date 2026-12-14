const {config}=require('../lib/environment');
const tls=require('node:tls');
const postgres = require('postgres');
const supabaseCA = "-----BEGIN CERTIFICATE-----\nMIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL\nBQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l\ndyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh\nc2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow\nazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD\nYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug\nUm9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW\nQyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q\nDmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2\nGtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi\ncvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4\nO4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt\nNaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX\nuXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt\naUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU\ntVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b\nVW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6\njB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx\nCea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2\nCMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P\no/bKiIz+Fq8=\n-----END CERTIFICATE-----\n";
let sql;
module.exports = async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
 let environment;try{environment=config();}catch{return res.status(503).json({error:'Environment configuration unavailable.'});}
  const {TURNSTILE_SITE_KEY,TURNSTILE_SECRET_KEY,DATABASE_URL}=process.env;
  if (!TURNSTILE_SITE_KEY || !TURNSTILE_SECRET_KEY || !DATABASE_URL) return res.status(503).json({error:'Registration is temporarily unavailable.'});
  if(req.method==='GET') return res.status(200).json({siteKey:TURNSTILE_SITE_KEY});
  if(req.method!=='POST') return res.status(405).json({error:'Method not allowed.'});
  if(!String(req.headers['content-type']).startsWith('application/json')) return res.status(415).json({error:'JSON required.'});
  const b=req.body;
  if(!b || typeof b!=='object' || Array.isArray(b) || JSON.stringify(b).length>8000) return res.status(400).json({error:'Invalid submission.'});
  const s=(k)=>typeof b[k]==='string'?b[k].trim():'';
  const sectors=['Healthtech','Aerospace','Fintech','Agritech','Cleantech','Edtech','SaaS','Consumer'];
  const stages=['Bootstrapped','Pre-seed','Seed','Series A','Series B+'];
  const amount=Number(s('amt')||0);
  const limits={name:60,founder:60,email:254,city:40,tag:90};
  if(Object.entries(limits).some(([k,n])=>!s(k)||s(k).length>n)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(s('email'))||!sectors.includes(s('sector'))||!stages.includes(s('stage'))||!Number.isFinite(amount)||amount<0||amount>1000000||s('desc').length>400||s('site').length>300||s('consent')!=='on'||!s('token')||s('token').length>2048) return res.status(400).json({error:'Please check all required fields and funding amount.'});
  let website=s('site');
  if(website){try{const u=new URL(/^https?:\/\//i.test(website)?website:'https://'+website);if(!['https:','http:'].includes(u.protocol)||u.username||u.password||!u.hostname.includes('.'))throw Error();website=u.href;}catch{return res.status(400).json({error:'Enter a valid website URL.'});}}
  try{
    const check=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:TURNSTILE_SECRET_KEY,response:s('token')})});
    const verdict=await check.json();
    if(!check.ok||!verdict.success||(environment.mode==='production'&&!['naev.tech','www.naev.tech'].includes(verdict.hostname)))return res.status(400).json({error:'Verification failed. Please try again.'});
    const row={startup_name:s('name'),founder_name:s('founder'),email:s('email'),website:website||null,sector:s('sector'),city:s('city'),stage:s('stage'),amount_raised:amount,raising:s('seek')==='on',tagline:s('tag'),description:s('desc'),status:'pending'};
    if (!sql) sql = postgres(DATABASE_URL, {ssl: { ca: [...tls.rootCertificates,supabaseCA], rejectUnauthorized: true }, prepare: false, max: 1, idle_timeout: 10, connect_timeout: 10});
    await sql`insert into public.startup_submissions ${sql(row, 'startup_name','founder_name','email','website','sector','city','stage','amount_raised','raising','tagline','description','status')}`;
    return res.status(201).json({ok:true});
  }catch(e){console.error('Registration failed', e.code || e.name);return res.status(503).json({error:'Registration temporarily unavailable.'});}
};
