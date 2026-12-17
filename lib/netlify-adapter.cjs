// Translate Netlify's Fetch API request into the existing NAEV handler contract.
function json(status, data) {
  return new Response(JSON.stringify(data), {
    status, headers: {'content-type':'application/json; charset=utf-8','cache-control':'no-store'}
  });
}
async function adapt(handler, request) {
  // Explicitly restrict this migration build to the isolated testing database.
  // Production requires a separate, reviewed release.
  if (process.env.NAEV_ENV !== 'preview') return json(503,{error:'Testing environment configuration unavailable.'});
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  const headers=Object.fromEntries(request.headers.entries());
  let body;
  if (method==='POST' && String(headers['content-type']||'').startsWith('application/json')) {
    if (Number(headers['content-length']||0)>16384) return json(413,{error:'Request too large.'});
    try {
      const stream=request.body;
      if(!stream)return json(400,{error:'Invalid JSON.'});
      const reader=stream.getReader();
      let size=0;
      const chunks=[];
      while(true){
        const {done,value}=await reader.read();
        if(done)break;
        size+=value.byteLength;
        if(size>16384){await reader.cancel();return json(413,{error:'Request too large.'});}
        chunks.push(Buffer.from(value));
      }
      body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {return json(400,{error:'Invalid JSON.'});}
  }
  const query=Object.fromEntries(url.searchParams);
  const responseHeaders=new Headers({'cache-control':'no-store'});
  let status=200, result;
  const res={
    setHeader(name,value){responseHeaders.set(name,String(value));return this;},
    status(code){status=code;return this;},
    json(data){
      responseHeaders.set('content-type','application/json; charset=utf-8');
      result=new Response(JSON.stringify(data),{status,headers:responseHeaders});
      return result;
    }
  };
  try {
    await handler({method,headers,query,body},res);
    return result || json(503,{error:'Request could not be completed.'});
  } catch(e) {
    console.error('NAEV request failed',e.code||e.name);
    return json(503,{error:'Request could not be completed.'});
  }
}
module.exports={adapt};
