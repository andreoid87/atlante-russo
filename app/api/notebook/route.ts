import {getChatGPTUser} from '../../chatgpt-auth';
import {loadNotebook,saveNotebook,listBackups,readBackup} from '../../../db/notebook-store';
import {validNotebook,migrateNotebook,MAX_NOTEBOOK} from '../../notebook-domain';
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(req:Request){
 const user=await getChatGPTUser();if(!user)return json({error:'Accedi per sincronizzare'},401);
 try{const url=new URL(req.url);if(url.searchParams.has('backups'))return json({backups:await listBackups(user.userId)});if(url.searchParams.has('backup')){const r=Number(url.searchParams.get('backup'));if(!Number.isInteger(r)||r<0)return json({error:'Revisione non valida'},400);const data=await readBackup(user.userId,r);return data?json({data}):json({error:'Backup non trovato'},404)}return json(await loadNotebook(user.userId))}catch{return json({error:'Impossibile leggere il quaderno. I dati originali sono conservati.'},503)}
}
export async function PUT(req:Request){
 const user=await getChatGPTUser();if(!user)return json({error:'Accedi per sincronizzare'},401);
 if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Origin denied'},403);
 try{const raw=await req.text();if(raw.length>MAX_NOTEBOOK)return json({error:'Quaderno troppo grande'},413);const body=JSON.parse(raw);if(!validNotebook(body.data)||!Number.isInteger(body.revision)||body.revision<0)return json({error:'Dati non validi'},400);
  // Older open tabs must never overwrite the new lexicon or migrated archive.
  const current=await loadNotebook(user.userId);if(current.revision!==body.revision||(current.data.workspaceRevision===2&&body.data.workspaceRevision!==2)||(current.data.canvasRevision===1&&body.data.canvasRevision!==1)||(current.data.cardRevision===1&&body.data.cardRevision!==1))return json({error:'Conflitto: ricarica la versione aggiornata del quaderno'},409);
  const data=migrateNotebook(body.data);if(!await saveNotebook(user.userId,body.revision,data))return json({error:'Conflitto'},409);return json({revision:body.revision+1});
 }catch{return json({error:'Salvataggio non completato. Copia locale conservata.'},400)}
}
