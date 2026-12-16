const {config}=require('../lib/environment');
const tls=require('node:tls');
const postgres = require('postgres');
const supabaseCA = "-----BEGIN CERTIFICATE-----\nMIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL\nBQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l\ndyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh\nc2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow\nazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD\nYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug\nUm9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW\nQyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q\nDmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2\nGtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi\ncvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4\nO4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt\nNaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX\nuXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt\naUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU\ntVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b\nVW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6\njB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx\nCea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2\nCMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P\no/bKiIz+Fq8=\n-----END CERTIFICATE-----\n";
let sql;
module.exports = async (req,res)=>{
 res.setHeader('Cache-Control','no-store');
 let environment;try{environment=config();}catch{return res.status(503).json({error:'Environment configuration unavailable.'});}
 const {ADMIN_DATABASE_URL,ADMIN_USER_ID,SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY}=process.env;
 if(!ADMIN_DATABASE_URL||!ADMIN_USER_ID||!SUPABASE_URL||!SUPABASE_PUBLISHABLE_KEY)return res.status(503).json({error:'Admin configuration unavailable.'});
 if(!['GET','POST'].includes(req.method))return res.status(405).json({error:'Method not allowed.'});
 const token=String(req.headers.authorization||'').match(/^Bearer ([\w.-]+)$/i)?.[1];
 if(!token||token.length>8192)return res.status(401).json({error:'Sign in required.'});
 try{
 const auth=await fetch(SUPABASE_URL.replace(/\/$/,'')+'/auth/v1/user',{headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+token}});
 if(!auth.ok)return res.status(401).json({error:'Invalid session.'});
 const user=await auth.json();
 if(user.id!==ADMIN_USER_ID)return res.status(403).json({error:'Access denied.'});
 // Require MFA assurance on the same token validated by Supabase above.
 const claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString());
 if(claims.sub!==user.id||claims.aal!=='aal2')return res.status(403).json({error:'MFA verification required.'});
 if(!sql)sql=postgres(ADMIN_DATABASE_URL,{ssl:{ca:[...tls.rootCertificates,supabaseCA],rejectUnauthorized:true},prepare:false,max:1,idle_timeout:10,connect_timeout:10});
 if(req.method==='GET'&&req.query?.resource==='enquiries'){
 const rows=await sql`select id,customer_name,email,company_name,service,requirements,estimated_value,status,created_at from public.service_enquiries order by created_at desc limit 100`;
 const counts=await sql`select status,count(*)::int as count,coalesce(sum(estimated_value),0)::text as value from public.service_enquiries group by status`;
 return res.status(200).json({rows,counts});}
 if(req.method==='GET'){
 const rows=await sql`select id,startup_name,founder_name,email,website,sector,city,stage,amount_raised,raising,tagline,description,status,created_at from public.startup_submissions order by created_at desc limit 100`;
 const counts=await sql`select status,count(*)::int as count from public.startup_submissions group by status`;
 return res.status(200).json({rows,counts});}
 if(!String(req.headers['content-type']).startsWith('application/json'))return res.status(415).json({error:'JSON required.'});
 const {id,action,status}=req.body||{};
 if(action==='enquiry_status'){
 if(typeof id!=='string'||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)||!['new','contacted','negotiating','converted','closed'].includes(status))return res.status(400).json({error:'Invalid enquiry update.'});
 const result=await sql`update public.service_enquiries set status=${status} where id=${id}::uuid`;
 if(!result.count)return res.status(404).json({error:'Enquiry not found.'});return res.status(200).json({ok:true});}

 if(typeof id!=='string'||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)||!['approve','reject'].includes(action))return res.status(400).json({error:'Invalid action.'});
 if(action==='approve')await sql`select public.approve_startup(${id}::uuid)`;
 else {const result=await sql`update public.startup_submissions set status='rejected' where id=${id}::uuid and status='pending'`;if(!result.count)return res.status(409).json({error:'Submission no longer pending.'});}
 return res.status(200).json({ok:true});
 }catch(e){console.error('Admin request failed',e.code||e.name);return res.status(e.code==='P0001'||e.code==='23505'?409:503).json({error:'Request could not be completed. Refresh and retry.'});}
};
