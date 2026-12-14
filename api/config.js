const {config}=require('../lib/environment');
module.exports=(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET')return res.status(405).json({error:'Method not allowed.'});
 try{return res.status(200).json(config());}catch{return res.status(503).json({error:'Configuration unavailable.'});}
};
