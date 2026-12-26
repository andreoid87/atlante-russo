import {seed,type Notebook} from '../app/seed';
import {migrateNotebook,validNotebook,MAX_NOTEBOOK} from '../app/notebook-domain';

export function notebookStore(db:D1Database) {
  async function save(owner:string,expected:number,data:Notebook) {
    const raw=JSON.stringify(data);
    if(!validNotebook(data)||raw.length>MAX_NOTEBOOK) throw Error('Quaderno non valido');
    if(expected===0) {
      const result=await db.prepare('INSERT OR IGNORE INTO notebooks (owner,data,revision) VALUES (?,?,1)').bind(owner,raw).run();
      return result.meta.changes===1;
    }
    const results=await db.batch([
      db.prepare('INSERT OR IGNORE INTO notebook_backups (owner,revision,data,created_at) SELECT owner,revision,data,? FROM notebooks WHERE owner=? AND revision=?').bind(new Date().toISOString(),owner,expected),
      db.prepare('UPDATE notebooks SET data=?,revision=revision+1 WHERE owner=? AND revision=?').bind(raw,owner,expected)
    ]);
    return results[1].meta.changes===1;
  }
  async function load(owner:string):Promise<{data:Notebook;revision:number}> {
    for(let i=0;i<4;i++){
      const row=await db.prepare('SELECT data,revision FROM notebooks WHERE owner=?').bind(owner).first<{data:string;revision:number}>();
      if(!row){const data=migrateNotebook(structuredClone(seed));if(await save(owner,0,data))return {data,revision:1};continue}
      const original=JSON.parse(row.data) as Notebook;
      const data=migrateNotebook(original);
      if(JSON.stringify(data)===row.data)return {data,revision:row.revision};
      if(await save(owner,row.revision,data))return {data,revision:row.revision+1};
    }
    throw Error('Conflitto di revisione');
  }
  async function backups(owner:string) {
    const rows=await db.prepare('SELECT revision,created_at AS createdAt FROM notebook_backups WHERE owner=? ORDER BY revision DESC LIMIT 100').bind(owner).all();
    return rows.results;
  }
  async function backup(owner:string,revision:number) {
    const row=await db.prepare('SELECT data FROM notebook_backups WHERE owner=? AND revision=?').bind(owner,revision).first<{data:string}>();
    return row?JSON.parse(row.data):null;
  }
  return {load,save,backups,backup};
}
