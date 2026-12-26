import {getDb} from './index';
import {notebooks,notebookBackups} from './schema';
import {and,eq,desc} from 'drizzle-orm';
import {migrateNotebook,validNotebook,MAX_NOTEBOOK} from '../app/notebook-domain';
import {seed,type Notebook} from '../app/seed';

export async function saveNotebook(owner:string,expected:number,data:Notebook){
 if(!validNotebook(data)||JSON.stringify(data).length>MAX_NOTEBOOK)throw Error('Quaderno non valido o troppo grande. Esporta un backup.');
 const db=getDb();const rows=await db.select().from(notebooks).where(eq(notebooks.owner,owner));const old=rows[0];
 if((old?.revision??0)!==expected)return false;
 if(!old){const r=await db.insert(notebooks).values({owner,data:JSON.stringify(data),revision:1}).onConflictDoNothing().returning();return r.length>0}
 const results=await db.batch([
  db.insert(notebookBackups).values({owner,revision:old.revision,data:old.data,createdAt:new Date().toISOString()}).onConflictDoNothing(),
  db.update(notebooks).set({data:JSON.stringify(data),revision:expected+1}).where(and(eq(notebooks.owner,owner),eq(notebooks.revision,expected))).returning({owner:notebooks.owner})
 ]);
 return results[1].length>0;
}
export async function loadNotebook(owner:string){
 for(let attempt=0;attempt<3;attempt++){
  const rows=await getDb().select().from(notebooks).where(eq(notebooks.owner,owner));const old=rows[0];
  if(!old){const data=migrateNotebook(seed);if(await saveNotebook(owner,0,data))return {data,revision:1};continue}
  const data:Notebook=JSON.parse(old.data);if(data.version===2&&data.workspaceRevision===2&&data.canvasRevision===1&&data.cardRevision===1)return {data,revision:old.revision};
  const migrated=migrateNotebook(data);
  if(await saveNotebook(owner,old.revision,migrated))return {data:migrated,revision:old.revision+1};
 }
 throw Error('Migrazione in attesa: il quaderno è stato modificato contemporaneamente. Riprova.');
}
export async function listBackups(owner:string){return getDb().select({revision:notebookBackups.revision,createdAt:notebookBackups.createdAt}).from(notebookBackups).where(eq(notebookBackups.owner,owner)).orderBy(desc(notebookBackups.revision)).limit(100)}
export async function readBackup(owner:string,revision:number){const rows=await getDb().select({data:notebookBackups.data}).from(notebookBackups).where(and(eq(notebookBackups.owner,owner),eq(notebookBackups.revision,revision)));return rows[0]?JSON.parse(rows[0].data):null}
