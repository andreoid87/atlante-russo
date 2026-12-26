import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import Board from '../app/board';
import '../app/globals.css';
import {apiBase,localOnly,getSession,setSession,clearSession} from './api';

declare global {
  interface Window {google?:{accounts:{id:{initialize:(options:{client_id:string;callback:(r:{credential:string})=>void})=>void;renderButton:(el:HTMLElement,options:Record<string,string>)=>void;disableAutoSelect:()=>void}}}}
}
function App(){
 const [session,setCurrent]=useState(getSession);
 const [message,setMessage]=useState('');
 const button=useRef<HTMLDivElement>(null);
 useEffect(()=>{
   const expire=()=>{setCurrent(null);setMessage('Sessione scaduta. Accedi nuovamente per sincronizzare. La copia locale è conservata.')};
   window.addEventListener('atlante-session-expired',expire);
   return()=>window.removeEventListener('atlante-session-expired',expire);
 },[]);
 useEffect(()=>{
   if(session||localOnly)return;
   let live=true;
   async function setup(){
    try{
     const response=await fetch(apiBase+'/api/config');
     if(!response.ok)throw Error();
     const {googleClientId}=await response.json() as {googleClientId:string};
     if(!googleClientId){if(live)setMessage('Accesso Google non ancora configurato sul Worker.');return}
     if(!window.google){
       await new Promise<void>((resolve,reject)=>{
        const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.onload=()=>resolve();script.onerror=()=>reject(Error());document.head.appendChild(script);
       });
     }
     if(!live||!button.current||!window.google)return;
     window.google.accounts.id.initialize({client_id:googleClientId,callback:async ({credential})=>{
       try{
        const r=await fetch(apiBase+'/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({credential})});
        if(!r.ok)throw Error();
        const value=await r.json() as {token:string;subject:string;expiresIn:number};const s={token:value.token,subject:value.subject,expiresAt:Date.now()+value.expiresIn*1000};
        setSession(s);setCurrent(s);setMessage('');
       }catch{setMessage('Accesso non riuscito. Riprova.')}
     }});
     window.google.accounts.id.renderButton(button.current,{theme:'outline',size:'large',text:'signin_with',locale:'it'});
    }catch{if(live)setMessage('Servizio di accesso non disponibile. Ricarica la pagina per riprovare.')}
   }
   setup();return()=>{live=false};
 },[session]);
 if(localOnly)return <><div role="status" style={{padding:"8px 16px",fontSize:14}}>Modalità locale · il quaderno resta su questo dispositivo. Usa Esporta quaderno per conservarne una copia.</div><Board/></>;
 if(!session)return <main style={{maxWidth:480,margin:'12vh auto',padding:24}}><h1>Atlante russo</h1><p>Accedi per aprire il tuo quaderno.</p><div ref={button}/>{message&&<p role="status">{message}</p>}</main>;
 return <><div style={{display:'flex',justifyContent:'flex-end',padding:'4px 12px'}}><button onClick={()=>{clearSession();window.google?.accounts.id.disableAutoSelect();setCurrent(null)}}>Esci</button></div><Board key={session.subject}/></>;
}
createRoot(document.getElementById('root')!).render(<App/>);
