export function DuplicateButton({label,onClick,disabled=false}:{label:string;onClick:()=>void;disabled?:boolean}){
 return <button className="duplicate-direct" aria-label={label} title={label} disabled={disabled} onClick={e=>{e.stopPropagation();onClick()}}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg></button>;
}
