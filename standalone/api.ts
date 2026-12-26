type Session={token:string;subject:string;expiresAt:number};
const SESSION='atlante-session-v1';
export const localOnly=import.meta.env.VITE_LOCAL_ONLY==='true';
export const apiBase=(import.meta.env.VITE_API_BASE||'http://localhost:8787').replace(/\/$/,'');
export function getSession():Session|null {
  try {const s=JSON.parse(sessionStorage.getItem(SESSION)||'null');return s&&typeof s.token==='string'&&typeof s.subject==='string'&&s.expiresAt>Date.now()?s:null}catch{return null}
}
export function setSession(s:Session){sessionStorage.setItem(SESSION,JSON.stringify(s))}
export function clearSession(){sessionStorage.removeItem(SESSION)}
export async function apiFetch(path:string,options:RequestInit={}){
  const session=getSession();
  const headers=new Headers(options.headers);
  if(session)headers.set('Authorization','Bearer '+session.token);
  const response=await fetch(apiBase+path,{...options,headers});
  if(response.status===401){clearSession();window.dispatchEvent(new Event('atlante-session-expired'))}
  return response;
}
