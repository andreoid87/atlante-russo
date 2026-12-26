import {createRemoteJWKSet,jwtVerify,SignJWT} from 'jose';
import {notebookStore} from './store';
import {migrateNotebook,validNotebook,MAX_NOTEBOOK} from '../app/notebook-domain';
import {callNotebookTool,mcpTools,ToolError} from '../app/mcp-tools';

interface Env {
  DB:D1Database;
  GOOGLE_CLIENT_ID:string;
  SESSION_SECRET:string;
  ALLOWED_ORIGINS:string;
}
const googleKeys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const enc=new TextEncoder();
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
function secret(env:Env) {
  if(!env.SESSION_SECRET||env.SESSION_SECRET.length<32)throw Error('Session secret missing');
  return enc.encode(env.SESSION_SECRET);
}
async function owner(req:Request,env:Env) {
  const match=/^Bearer (.+)$/.exec(req.headers.get('Authorization')??'');
  if(!match)return null;
  try {
    const {payload}=await jwtVerify(match[1],secret(env),{issuer:'atlante-russo',audience:'notebook',algorithms:['HS256']});
    return typeof payload.sub==='string'&&payload.sub.startsWith('google:')?payload.sub:null;
  }catch{return null}
}
async function readJson(req:Request,limit:number) {
  const reader=req.body?.getReader();
  if(!reader)throw Error('Corpo mancante');
  const chunks:Uint8Array[]=[];let size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();throw Error('Richiesta troppo grande')}chunks.push(value)}
  const all=new Uint8Array(size);let offset=0;for(const c of chunks){all.set(c,offset);offset+=c.length}
  return JSON.parse(new TextDecoder().decode(all));
}
async function handle(req:Request,env:Env):Promise<Response> {
  const url=new URL(req.url);
  if(url.pathname==='/api/config'&&req.method==='GET')return json({googleClientId:env.GOOGLE_CLIENT_ID??''});
  if(url.pathname==='/api/session'&&req.method==='POST'){
    if(!env.GOOGLE_CLIENT_ID)return json({error:'Accesso Google non configurato'},503);
    const body=await readJson(req,16000);
    try {
      if(typeof body.credential!=='string')throw Error();
      const {payload}=await jwtVerify(body.credential,googleKeys,{issuer:['https://accounts.google.com','accounts.google.com'],audience:env.GOOGLE_CLIENT_ID,algorithms:['RS256']});
      if(!payload.sub||payload.email_verified!==true)throw Error();
      const sub='google:'+payload.sub;
      const token=await new SignJWT({}).setProtectedHeader({alg:'HS256'}).setSubject(sub).setIssuer('atlante-russo').setAudience('notebook').setIssuedAt().setExpirationTime('1h').sign(secret(env));
      return json({token,subject:sub,expiresIn:3600});
    }catch{return json({error:'Credenziale Google non valida o configurazione incompleta'},401)}
  }
  const user=await owner(req,env);
  if(!user)return json({error:'Accedi per sincronizzare'},401);
  const store=notebookStore(env.DB);
  if(url.pathname==='/api/notebook'&&req.method==='GET'){
    if(url.searchParams.has('backups'))return json({backups:await store.backups(user)});
    if(url.searchParams.has('backup')){
      const rev=Number(url.searchParams.get('backup'));
      if(!Number.isSafeInteger(rev)||rev<1)return json({error:'Revisione non valida'},400);
      const data=await store.backup(user,rev);return data?json({data}):json({error:'Backup non trovato'},404);
    }
    return json(await store.load(user));
  }
  if(url.pathname==='/api/notebook'&&req.method==='PUT'){
    const body=await readJson(req,MAX_NOTEBOOK*4+1000);
    if(!validNotebook(body.data)||!Number.isSafeInteger(body.revision)||body.revision<0)return json({error:'Dati non validi'},400);
    const current=await store.load(user);
    if(current.revision!==body.revision||body.data.workspaceRevision!==2||body.data.canvasRevision!==1||body.data.cardRevision!==1)return json({error:'Conflitto: ricarica il quaderno'},409);
    if(!await store.save(user,body.revision,migrateNotebook(body.data)))return json({error:'Conflitto'},409);
    return json({revision:body.revision+1});
  }
  if(url.pathname==='/mcp'&&req.method==='POST'){
    const body=await readJson(req,150000);
    const id=body?.id??null;
    const result=(value:unknown)=>json({jsonrpc:'2.0',id,result:value});
    if(body?.jsonrpc!=='2.0'||typeof body.method!=='string')return json({jsonrpc:'2.0',id,error:{code:-32600,message:'Invalid Request'}},400);
    if(body.method==='notifications/initialized')return new Response(null,{status:202});
    if(body.method==='initialize')return result({protocolVersion:['2025-11-25','2025-06-18','2025-03-26','2024-11-05','2026-07-28'].includes(body.params?.protocolVersion)?body.params.protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'atlante-russo',version:'4.0.0'}});
    if(body.method==='ping')return result({});
    if(body.method==='tools/list')return result({tools:mcpTools});
    if(body.method==='tools/call'){
      try {const value=await callNotebookTool({load:store.load,save:store.save},user,body.params?.name,body.params?.arguments??{});return result({content:[{type:'text',text:JSON.stringify(value)}],structuredContent:value})}
      catch(e){return result({isError:true,content:[{type:'text',text:e instanceof ToolError?e.message:'Operazione non completata'}]})}
    }
    return json({jsonrpc:'2.0',id,error:{code:-32601,message:'Method not found'}});
  }
  return json({error:'Not found'},404);
}
export default {
  async fetch(req:Request,env:Env):Promise<Response>{
    const origin=req.headers.get('Origin');
    const allowed=(env.ALLOWED_ORIGINS??'').split(',').map(s=>s.trim()).filter(Boolean);
    if(origin&&!allowed.includes(origin))return json({error:'Origin denied'},403);
    const cors=new Headers({'Vary':'Origin'});
    if(origin){cors.set('Access-Control-Allow-Origin',origin);cors.set('Access-Control-Allow-Methods','GET, PUT, POST, OPTIONS');cors.set('Access-Control-Allow-Headers','Authorization, Content-Type');}
    let response:Response;
    if(req.method==='OPTIONS')response=new Response(null,{status:204});
    else try{response=await handle(req,env)}catch{response=json({error:'Operazione non completata. Riprova.'},400)}
    const headers=new Headers(response.headers);cors.forEach((v,k)=>headers.set(k,v));
    return new Response(response.body,{status:response.status,headers});
  }
};
