const ORIGIN="https://cartoniphone-lab.github.io";
export default {async fetch(request,env){
 const u=new URL(request.url), origin=request.headers.get("Origin");
 const headers={"Content-Type":"application/json","Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"GET, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(origin&&origin!==ORIGIN)return reply({error:"Origin not allowed"},403);
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(request.method!=="GET")return reply({error:"Method not allowed"},405);
 if(u.pathname==="/health")return reply({service:"vfe-market-api",version:"1",status:"ok"});
 let target;
 if(u.pathname==="/search"){
 const q=(u.searchParams.get("q")||"").trim();
 if(!q||q.length>90)return reply({error:"Invalid query"},400);
 target=new URL("https://query1.finance.yahoo.com/v1/finance/search");
 target.search=new URLSearchParams({q,quotesCount:"20",newsCount:"0"}).toString();
 }else if(u.pathname==="/chart"){
 const s=u.searchParams.get("symbol")||"", p1=u.searchParams.get("period1")||"",p2=u.searchParams.get("period2")||"";
 if(!/^[A-Za-z0-9.^=_-]{1,40}$/.test(s)||!/^\d{1,10}$/.test(p1)||!/^\d{1,10}$/.test(p2)||+p2<=+p1||+p2-+p1>  86400*366*30)return reply({error:"Invalid chart parameters"},400);
 target=new URL("https://query1.finance.yahoo.com/v8/finance/chart/"+encodeURIComponent(s));
 target.search=new URLSearchParams({period1:p1,period2:p2,interval:"1d"}).toString();
 }else if(u.pathname==="/isin"){
 const isin=(u.searchParams.get("q")||"").toUpperCase();
 if(!/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(isin))return reply({error:"Invalid ISIN"},400);
 try{const h={"Content-Type":"application/json"};if(env.OPENFIGI_API_KEY)h["X-OPENFIGI-APIKEY"]=env.OPENFIGI_API_KEY;
 const r=await fetch("https://api.openfigi.com/v3/mapping",{method:"POST",headers:h,body:JSON.stringify([{idType:"ID_ISIN",idValue:isin}]),signal:AbortSignal.timeout(10000)});
 if(!r.ok)return reply({error:"OpenFIGI upstream",upstream_status:r.status},502);
 return reply(await r.json());}catch{return reply({error:"OpenFIGI unavailable"},502);}
 }else return reply({error:"Not found"},404);
 try{const r=await fetch(target,{headers:{"Accept":"application/json","User-Agent":"Mozilla/5.0"},signal:AbortSignal.timeout(10000)});
 if(!r.ok)return reply({error:"Yahoo upstream",upstream_status:r.status},502);
 return reply(await r.json());}catch{return reply({error:"Yahoo unavailable"},502);}
}};