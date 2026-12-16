const {config}=require('../lib/environment');
const tls=require('node:tls');
const postgres = require('postgres');
const supabaseCA = "-----BEGIN CERTIFICATE-----\nMIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL\nBQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l\ndyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh\nc2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow\nazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD\nYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug\nUm9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW\nQyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q\nDmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2\nGtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi\ncvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4\nO4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt\nNaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX\nuXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt\naUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU\ntVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b\nVW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6\njB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx\nCea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2\nCMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P\no/bKiIz+Fq8=\n-----END CERTIFICATE-----\n";
let sql;
const prices={funding_research:499,pitch_review:999,competitor_report:1499,pitch_studio:4999,intelligence_pro:7999,digital_launch:9999};
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 let env;try{env=config();}catch{return res.status(503).json({error:'Configuration unavailable.'});}
 if(req.method==='GET')return res.status(200).json({siteKey:process.env.TURNSTILE_SITE_KEY});
 if(req.method!=='POST')return res.status(405).json({error:'Method not allowed.'});
 if(!String(req.headers['content-type']).startsWith('application/json'))return res.status(415).json({error:'JSON required.'});
 const b=req.body;if(!b||typeof b!=='object'||Array.isArray(b)||JSON.stringify(b).length>10000)return res.status(400).json({error:'Invalid enquiry.'});
 const s=k=>typeof b[k]==='string'?b[k].trim():'';
 const name=s('name'),email=s('email'),company=s('company'),service=s('service'),requirements=s('requirements'),token=s('token');
 if(name.length<2||name.length>100||email.length>254||!/^ [^ ]+$/.test(' '+email)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||company.length>150||!Object.hasOwn(prices,service)||requirements.length<10||requirements.length>3000||b.consent!==true||!token||token.length>2048)return res.status(400).json({error:'Check required fields and consent.'});
 try{
 const check=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:process.env.TURNSTILE_SECRET_KEY,response:token})});const verdict=await check.json();
 if(!check.ok||!verdict.success||(env.mode==='production'&&!['naev.tech','www.naev.tech'].includes(verdict.hostname)))return res.status(400).json({error:'Verification failed. Retry.'});
 if(!sql)sql=postgres(process.env.DATABASE_URL,{ssl:{ca:[...tls.rootCertificates,supabaseCA],rejectUnauthorized:true},prepare:false,max:1,idle_timeout:10,connect_timeout:10});
 await sql`insert into public.service_enquiries (customer_name,email,company_name,service,requirements,estimated_value,consent) values (${name},${email},${company||null},${service},${requirements},${prices[service]},${true})`;
 return res.status(201).json({ok:true});
 }catch(e){console.error('Enquiry failed',e.code||e.name);return res.status(503).json({error:'Enquiry unavailable. Retry later.'});}
};
