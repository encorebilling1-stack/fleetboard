
import { useState, useEffect, useRef, useCallback } from "react";

// ── Fonts & constants ─────────────────────────────────────────────────────────
const F = "'IBM Plex Sans', system-ui, sans-serif";
const M = "'IBM Plex Mono', monospace";
const gt = () => Math.random().toString(36).substr(2,10);
const nowT = () => new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"});
const nowF = () => new Date().toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"});
const fmi = m => m!=null?`${Number(m).toFixed(1)} mi`:"—";
const fdu = ms => { if(!ms||ms<0)return"—"; const m=Math.round(ms/60000); return m<60?`${m}m`:`${Math.floor(m/60)}h ${m%60}m`; };
const hav = (a,b,c,d) => { const R=3958.8,dL=(c-a)*Math.PI/180,dO=(d-b)*Math.PI/180,x=Math.sin(dL/2)**2+Math.cos(a*Math.PI/180)*Math.cos(c*Math.PI/180)*Math.sin(dO/2)**2; return R*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x)); };
const mkT = (o={}) => ({startTime:null,arrivedPickupTime:null,departedPickupTime:null,deliveredTime:null,gpsTrail:[],totalMiles:null,pickupMiles:null,deliveryMiles:null,status:"idle",...o});

// ── Seed ──────────────────────────────────────────────────────────────────────
const DRIVERS = [
  {id:1,name:"Marcus R.",initials:"MR",phone:"+15550101",color:"#2563eb"},
  {id:2,name:"Sandra T.",initials:"ST",phone:"+15550102",color:"#7c3aed"},
  {id:3,name:"James K.", initials:"JK",phone:"+15550103",color:"#db2777"},
  {id:4,name:"Priya N.", initials:"PN",phone:"+15550104",color:"#d97706"},
  {id:5,name:"Carlos M.",initials:"CM",phone:"+15550105",color:"#059669"},
];
const SEED = [
  {id:"ORD-001",pickup:"500 Commerce St, Dallas TX 75202",delivery:"200 Congress Ave, Austin TX 78701",charge:185,ref:"Acme Corp",driver:1,notified:true,confirmed:true,token:gt(),photos:[],trip:mkT({status:"delivered",totalMiles:195.2,pickupMiles:2.1,deliveryMiles:193.1,startTime:"08:14 AM",arrivedPickupTime:"08:31 AM",departedPickupTime:"08:45 AM",deliveredTime:"11:52 AM"}),addedBy:"Alex D.",addedAt:"07:58 AM"},
  {id:"ORD-002",pickup:"300 Main St, Fort Worth TX 76102",delivery:"1001 Texas Ave, Houston TX 77002",charge:240,ref:"BuildRight LLC",driver:2,notified:true,confirmed:true,token:gt(),photos:[],trip:mkT({status:"driving_to_delivery",totalMiles:168.4,pickupMiles:1.8,startTime:"08:31 AM",arrivedPickupTime:"09:10 AM",departedPickupTime:"09:22 AM"}),addedBy:"Alex D.",addedAt:"08:20 AM"},
  {id:"ORD-003",pickup:"500 Commerce St, Dallas TX 75202",delivery:"112 Soledad St, San Antonio TX 78205",charge:210,ref:"Metro Supplies",driver:null,notified:false,confirmed:false,token:gt(),photos:[],trip:mkT(),addedBy:"Sam K.",addedAt:"09:02 AM"},
  {id:"ORD-004",pickup:"1200 Elm St, Dallas TX 75201",delivery:"440 Louisiana St, Houston TX 77002",charge:320,ref:"Gulf Freight",driver:3,notified:true,confirmed:true,token:gt(),photos:[],trip:mkT({status:"at_pickup",totalMiles:3.2,pickupMiles:3.2,startTime:"09:15 AM",arrivedPickupTime:"09:44 AM"}),addedBy:"Sam K.",addedAt:"09:10 AM"},
];

// ── Status / trip config ──────────────────────────────────────────────────────
const SC = {unassigned:{bg:"#fef2f2",tx:"#dc2626",bd:"#fecaca",lb:"Unassigned"},assigned:{bg:"#fffbeb",tx:"#d97706",bd:"#fde68a",lb:"Assigned"},notified:{bg:"#eff6ff",tx:"#2563eb",bd:"#bfdbfe",lb:"Notified"},confirmed:{bg:"#f0fdf4",tx:"#16a34a",bd:"#bbf7d0",lb:"Confirmed"}};
const TC = {idle:{ic:"⬜",lb:"Not started",co:"#9ca3af"},driving_to_pickup:{ic:"🔵",lb:"To pickup",co:"#2563eb"},at_pickup:{ic:"🟡",lb:"At pickup",co:"#d97706"},driving_to_delivery:{ic:"🟠",lb:"To delivery",co:"#ea580c"},delivered:{ic:"🟢",lb:"Delivered",co:"#16a34a"}};
const gs = o => o.confirmed?"confirmed":o.notified?"notified":o.driver?"assigned":"unassigned";

// ── Mini components ───────────────────────────────────────────────────────────
const Bdg = ({s,sm})=>{ const c=SC[s]||SC.unassigned; return <span style={{background:c.bg,color:c.tx,border:`1px solid ${c.bd}`,fontSize:sm?10:11,padding:sm?"1px 6px":"2px 9px",borderRadius:20,fontWeight:700,whiteSpace:"nowrap",display:"inline-block",fontFamily:F}}>{c.lb}</span>; };
const TBdg = ({st})=>{ const c=TC[st]||TC.idle; return <span style={{fontSize:10,color:c.co,fontWeight:700,display:"inline-flex",alignItems:"center",gap:3,fontFamily:F}}>{c.ic} {c.lb}</span>; };

function Timeline({trip}){
  const steps=[{k:"startTime",lb:"Departed"},{k:"arrivedPickupTime",lb:"At Pickup"},{k:"departedPickupTime",lb:"Loaded"},{k:"deliveredTime",lb:"Delivered"}];
  return <div style={{display:"flex"}}>{steps.map((s,i)=>(
    <div key={s.k} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",position:"relative"}}>
      {i<3&&<div style={{position:"absolute",top:9,left:"50%",right:"-50%",height:2,background:trip[s.k]&&trip[steps[i+1]?.k]?"#16a34a":"#e5e7eb",zIndex:0}}/>}
      <div style={{width:20,height:20,borderRadius:"50%",background:trip[s.k]?"#16a34a":"#f1f5f9",border:trip[s.k]?"2px solid #86efac":"2px solid #e2e8f0",zIndex:1,display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,color:trip[s.k]?"#fff":"#94a3b8",fontWeight:700}}>{trip[s.k]?"✓":i+1}</div>
      <div style={{fontSize:9,color:trip[s.k]?"#374151":"#d1d5db",textAlign:"center",marginTop:3,lineHeight:1.3,fontFamily:F}}>{s.lb}</div>
      <div style={{fontFamily:M,fontSize:8,color:"#94a3b8",marginTop:1,textAlign:"center"}}>{trip[s.k]||""}</div>
    </div>
  ))}</div>;
}

function MiBar({trip}){
  const tot=trip.totalMiles||0,top=trip.pickupMiles||0,pp=tot>0?Math.min(100,(top/tot)*100):0;
  const ap=trip.status==="delivered"?100:trip.status==="driving_to_delivery"?pp:trip.status==="at_pickup"?pp:trip.status==="driving_to_pickup"?pp*0.4:0;
  return <div style={{marginTop:6}}>
    <div style={{height:5,background:"#f1f5f9",borderRadius:3,position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",left:0,top:0,height:"100%",width:`${ap}%`,background:trip.status==="delivered"?"#16a34a":"#2563eb",borderRadius:3,transition:"width .4s"}}/>
      <div style={{position:"absolute",top:0,left:`${pp}%`,transform:"translateX(-50%)",width:5,height:5,background:"#f59e0b",borderRadius:"50%",border:"1px solid #fff"}}/>
    </div>
    <div style={{display:"flex",justifyContent:"space-between",fontSize:9,color:"#94a3b8",marginTop:2,fontFamily:M}}>
      <span>Pickup: {fmi(top)}</span><span>Total: {fmi(tot)}</span>
    </div>
  </div>;
}

// ── Camera modal ──────────────────────────────────────────────────────────────
function CamModal({oid,onCap,onClose}){
  const cv=useRef(),vd=useRef();
  const [stream,setStream]=useState(null),[cap,setCap]=useState(null),[lbl,setLbl]=useState("Pickup"),[demo,setDemo]=useState(false);
  useEffect(()=>{
    navigator.mediaDevices?.getUserMedia({video:{facingMode:"environment"}})
      .then(s=>{setStream(s);if(vd.current)vd.current.srcObject=s;})
      .catch(()=>setDemo(true));
    return()=>stream?.getTracks().forEach(t=>t.stop());
  },[]);
  function shoot(){
    const c=cv.current; c.width=480;c.height=320; const ctx=c.getContext("2d");
    if(!demo&&vd.current){ctx.drawImage(vd.current,0,0,480,320);}
    else{
      ctx.fillStyle="#87CEEB";ctx.fillRect(0,0,480,190);
      ctx.fillStyle="#4a7c59";ctx.fillRect(0,190,480,130);
      ctx.fillStyle="#8B7355";ctx.fillRect(60,78,360,142);
      ctx.fillStyle="#d4c5a0";ctx.fillRect(70,88,350,132);
      [[95,108,55,48],[200,108,55,48],[315,108,55,48]].forEach(([x,y,w,h])=>{ctx.fillStyle="#a8d4f5";ctx.fillRect(x,y,w,h);ctx.strokeStyle="#7ba8c4";ctx.lineWidth=1.5;ctx.strokeRect(x,y,w,h);});
      ctx.fillStyle="#c0392b";ctx.fillRect(80,88,320,8);
      ctx.fillStyle="#2c3e50";ctx.fillRect(235,182,225,68);
      ctx.fillStyle="#3d5166";ctx.fillRect(392,168,68,55);
      ctx.fillStyle="#f1c40f";ctx.fillRect(395,174,18,14);ctx.fillStyle="#e74c3c";ctx.fillRect(422,174,22,14);
      [255,422].forEach(x=>{ctx.fillStyle="#1a1a1a";ctx.beginPath();ctx.arc(x,248,19,0,Math.PI*2);ctx.fill();ctx.fillStyle="#4a4a4a";ctx.beginPath();ctx.arc(x,248,9,0,Math.PI*2);ctx.fill();});
    }
    ctx.fillStyle="rgba(0,0,0,.65)";ctx.fillRect(0,292,480,28);
    ctx.fillStyle="#fff";ctx.font=`bold 11px monospace`;
    ctx.fillText(`${oid} · ${lbl} · ${nowF()}`,8,310);
    setCap(c.toDataURL("image/jpeg",.88));
    stream?.getTracks().forEach(t=>t.stop());
  }
  return (
    <div style={{position:"absolute",top:0,left:0,right:0,minHeight:"100%",background:"rgba(0,0,0,.82)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div style={{background:"#111827",borderRadius:20,width:"100%",maxWidth:440,overflow:"hidden"}}>
        <div style={{background:"#1f2937",padding:"12px 16px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <span style={{color:"#fff",fontWeight:700,fontSize:14,fontFamily:F}}>📷 {oid} — Capture Photo</span>
          <button onClick={onClose} style={{background:"transparent",border:"none",color:"#6b7280",fontSize:24,cursor:"pointer",lineHeight:1}}>×</button>
        </div>
        <div style={{padding:16}}>
          <div style={{display:"flex",gap:5,marginBottom:12}}>
            {["Pickup","Delivery","Damage","Signature","POD"].map(l=>(
              <button key={l} onClick={()=>setLbl(l)} style={{flex:1,padding:"5px 2px",fontSize:10,fontWeight:700,borderRadius:8,border:`1.5px solid ${lbl===l?"#3b82f6":"#374151"}`,background:lbl===l?"#1d4ed8":"#1f2937",color:lbl===l?"#fff":"#6b7280",cursor:"pointer",fontFamily:F}}>{l}</button>
            ))}
          </div>
          {!cap&&(demo
            ?<div style={{background:"#1f2937",borderRadius:12,padding:24,textAlign:"center",minHeight:150,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
               <div style={{fontSize:44,marginBottom:10}}>📷</div>
               <div style={{color:"#6b7280",fontSize:12,fontFamily:F}}>Camera unavailable in demo mode</div>
               <div style={{color:"#4b5563",fontSize:11,marginTop:4}}>A timestamped demo photo will be generated</div>
             </div>
            :<video ref={vd} autoPlay playsInline muted style={{width:"100%",borderRadius:12,background:"#000",display:"block",maxHeight:240,objectFit:"cover"}}/>
          )}
          {cap&&<img src={cap} alt="captured" style={{width:"100%",borderRadius:12,maxHeight:260,objectFit:"cover",display:"block"}}/>}
          <canvas ref={cv} style={{display:"none"}}/>
          <div style={{display:"flex",gap:8,marginTop:12}}>
            {!cap
              ?<button onClick={shoot} style={{flex:1,padding:12,background:"#2563eb",color:"#fff",border:"none",borderRadius:12,fontWeight:700,fontSize:14,cursor:"pointer",fontFamily:F}}>{demo?"Generate Demo Photo":"📸 Take Photo"}</button>
              :<><button onClick={()=>setCap(null)} style={{flex:1,padding:12,background:"#374151",color:"#fff",border:"none",borderRadius:12,fontWeight:600,cursor:"pointer",fontFamily:F}}>Retake</button>
                <button onClick={()=>{onCap({src:cap,label:lbl,ts:nowF()});onClose();}} style={{flex:2,padding:12,background:"#16a34a",color:"#fff",border:"none",borderRadius:12,fontWeight:700,fontSize:14,cursor:"pointer",fontFamily:F}}>✓ Attach to Load</button></>
            }
          </div>
        </div>
      </div>
    </div>
  );
}

function LBox({photo,onClose}){
  return <div onClick={onClose} style={{position:"absolute",top:0,left:0,right:0,minHeight:"100%",background:"rgba(0,0,0,.92)",zIndex:3000,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",cursor:"zoom-out",padding:20}}>
    <img src={photo.src} alt={photo.label} style={{maxWidth:"90vw",maxHeight:"76vh",borderRadius:12,objectFit:"contain"}}/>
    <div style={{color:"#6b7280",fontSize:12,marginTop:10,fontFamily:M}}>{photo.label} · {photo.ts}</div>
    <div style={{color:"#4b5563",fontSize:11,marginTop:4,fontFamily:F}}>Click to close</div>
  </div>;
}

// ── Add Driver Panel ──────────────────────────────────────────────────────────
function AddDriverPanel({drivers,onAdd,onRemove}){
  const [open,setOpen]=useState(false);
  const [name,setName]=useState(""),[phone,setPhone]=useState(""),[err,setErr]=useState(""),[flash,setFlash]=useState(false);

  function submit(){
    if(!name.trim()){setErr("Name required");return;}
    const ok=onAdd(name,phone);
    if(ok){setName("");setPhone("");setErr("");setFlash(true);setTimeout(()=>setFlash(false),1200);}
  }

  return (
    <div style={{background:"#fff",border:`1.5px solid ${flash?"#22c55e":"#e2e8f0"}`,borderRadius:12,padding:"12px 14px",width:"100%",transition:"border-color .3s"}}>
      {/* Header row */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom: open?12:0}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <div style={{width:28,height:28,borderRadius:8,background:"#f0fdf4",border:"1px solid #bbf7d0",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>🧑‍✈️</div>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:"#0f172a",fontFamily:F}}>Drivers</div>
            <div style={{fontSize:10,color:"#94a3b8",fontFamily:F}}>{drivers.length} registered</div>
          </div>
        </div>
        <button onClick={()=>setOpen(o=>!o)}
          style={{fontSize:11,fontWeight:700,padding:"5px 12px",borderRadius:8,border:"1.5px solid #e2e8f0",background:open?"#f8fafc":"#0f172a",color:open?"#64748b":"#fff",cursor:"pointer",fontFamily:F,display:"flex",alignItems:"center",gap:5,transition:"all .15s"}}>
          {open?<><span style={{fontSize:14,lineHeight:1}}>✕</span> Close</>:<><span style={{fontSize:16,lineHeight:1,fontWeight:400}}>+</span> Add Driver</>}
        </button>
      </div>

      {/* Driver roster — always visible as compact chips */}
      {!open&&drivers.length>0&&(
        <div style={{display:"flex",gap:5,flexWrap:"wrap",marginTop:10}}>
          {drivers.map(d=>(
            <div key={d.id} style={{display:"flex",alignItems:"center",gap:5,background:"#f8fafc",border:"1px solid #e2e8f0",borderRadius:20,padding:"3px 8px 3px 4px"}}>
              <div style={{width:18,height:18,borderRadius:"50%",background:d.color,color:"#fff",fontSize:8,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{d.initials}</div>
              <span style={{fontSize:11,fontWeight:600,color:"#374151",fontFamily:F,whiteSpace:"nowrap"}}>{d.name}</span>
            </div>
          ))}
        </div>
      )}

      {/* Expanded: add form + full roster with remove */}
      {open&&(
        <div>
          {/* Add form */}
          <div style={{background:"#f8fafc",borderRadius:10,padding:"12px",marginBottom:12,border:"1px solid #e2e8f0"}}>
            <div style={{fontSize:10,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".05em",marginBottom:8,fontFamily:F}}>New Driver</div>
            <div style={{display:"flex",flexDirection:"column",gap:7}}>
              <input value={name} onChange={e=>{setName(e.target.value);setErr("");}} onKeyDown={e=>e.key==="Enter"&&submit()} placeholder="Full name e.g. Tony R."
                style={{fontSize:13,padding:"9px 10px",borderRadius:8,border:`1.5px solid ${err?"#fca5a5":"#d1d5db"}`,background:"#fff",fontFamily:F,outline:"none",width:"100%",boxSizing:"border-box"}}/>
              <input value={phone} onChange={e=>setPhone(e.target.value)} onKeyDown={e=>e.key==="Enter"&&submit()} placeholder="Phone e.g. +15550199 (optional)"
                style={{fontSize:13,padding:"9px 10px",borderRadius:8,border:"1.5px solid #d1d5db",background:"#fff",fontFamily:F,outline:"none",width:"100%",boxSizing:"border-box"}}/>
              {err&&<div style={{fontSize:11,color:"#dc2626",fontFamily:F}}>{err}</div>}
              <button onClick={submit}
                style={{padding:"8px 14px",background:"#16a34a",color:"#fff",border:"none",borderRadius:8,fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:F,display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
                {flash?"✓ Added!":"+ Add to Roster"}
              </button>
            </div>
            <div style={{fontSize:10,color:"#94a3b8",marginTop:8,fontFamily:F}}>Initials and colour are auto-generated. No limit on drivers.</div>
          </div>

          {/* Current roster */}
          <div style={{fontSize:10,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".05em",marginBottom:6,fontFamily:F}}>Current Roster ({drivers.length})</div>
          <div style={{maxHeight:220,overflowY:"auto",display:"flex",flexDirection:"column",gap:5}}>
            {drivers.map(d=>(
              <div key={d.id} style={{display:"flex",alignItems:"center",gap:8,padding:"7px 10px",background:"#f8fafc",borderRadius:8,border:"1px solid #e2e8f0"}}>
                <div style={{width:30,height:30,borderRadius:"50%",background:d.color,color:"#fff",fontSize:10,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{d.initials}</div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:12,fontWeight:700,color:"#0f172a",fontFamily:F}}>{d.name}</div>
                  <div style={{fontSize:10,color:"#94a3b8",fontFamily:M}}>{d.phone||"No phone"}</div>
                </div>
                <button onClick={()=>onRemove(d.id)}
                  title="Remove driver"
                  style={{width:22,height:22,borderRadius:"50%",background:"transparent",border:"1px solid #e2e8f0",color:"#9ca3af",fontSize:14,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",lineHeight:1,flexShrink:0,transition:"all .15s"}}
                  onMouseEnter={e=>{e.currentTarget.style.background="#fef2f2";e.currentTarget.style.borderColor="#fecaca";e.currentTarget.style.color="#dc2626";}}
                  onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.borderColor="#e2e8f0";e.currentTarget.style.color="#9ca3af";}}>
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Login screen ──────────────────────────────────────────────────────────────
function Login({onLogin}){
  const [name,setName]=useState(""),[pin,setPin]=useState(""),[role,setRole]=useState("dispatcher"),[err,setErr]=useState("");
  const PINS={dispatcher:"1234",management:"9999"};
  function go(){
    if(!name.trim()){setErr("Please enter your name");return;}
    if(pin===PINS[role]){onLogin({name:name.trim(),role,id:name.trim().toLowerCase().replace(/\s+/g,"_")});}
    else{setErr(`Wrong PIN. Demo: dispatcher = 1234  |  management = 9999`);}
  }
  return (
    <div style={{minHeight:600,background:"#0a0f1e",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'IBM Plex Sans',system-ui,sans-serif",padding:20,borderRadius:12,overflow:"hidden"}}>
      {/* background grid */}
      <div style={{position:"absolute",top:0,left:0,right:0,bottom:0,backgroundImage:"linear-gradient(rgba(37,99,235,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(37,99,235,.06) 1px,transparent 1px)",backgroundSize:"40px 40px",pointerEvents:"none",borderRadius:12}}/>
      {/* Glow */}
      <div style={{position:"absolute",top:"30%",left:"50%",transform:"translate(-50%,-50%)",width:400,height:400,background:"radial-gradient(circle,rgba(22,163,74,.12) 0%,transparent 70%)",pointerEvents:"none"}}/>

      <div style={{width:"100%",maxWidth:380,position:"relative"}}>
        {/* Logo */}
        <div style={{textAlign:"center",marginBottom:40}}>
          <div style={{width:64,height:64,background:"linear-gradient(135deg,#16a34a,#15803d)",borderRadius:18,display:"flex",alignItems:"center",justifyContent:"center",fontSize:30,margin:"0 auto 14px",boxShadow:"0 0 40px rgba(22,163,74,.4)"}}>🚛</div>
          <div style={{color:"#fff",fontWeight:800,fontSize:28,letterSpacing:"-.6px"}}>FleetBoard</div>
          <div style={{color:"#475569",fontSize:11,marginTop:5,letterSpacing:".12em",textTransform:"uppercase",fontWeight:500}}>Dispatch Management System</div>
        </div>

        <div style={{background:"rgba(30,41,59,.8)",borderRadius:20,padding:28,border:"1px solid rgba(255,255,255,.07)",backdropFilter:"blur(12px)"}}>
          {/* Role toggle */}
          <div style={{display:"flex",gap:8,marginBottom:24,background:"rgba(0,0,0,.3)",borderRadius:12,padding:4}}>
            {[["dispatcher","⚡ Dispatcher"],["management","👁 Management"]].map(([r,l])=>(
              <button key={r} onClick={()=>setRole(r)} style={{flex:1,padding:"9px",borderRadius:10,border:"none",background:role===r?"rgba(255,255,255,.1)":"transparent",color:role===r?"#fff":"#64748b",fontWeight:role===r?700:500,fontSize:13,cursor:"pointer",fontFamily:F,transition:"all .15s",outline:role===r?"1px solid rgba(255,255,255,.12)":"none"}}>{l}</button>
            ))}
          </div>

          {[["Your name","text",name,setName,"e.g. Alex D."],["PIN","password",pin,setPin,role==="dispatcher"?"Dispatcher PIN":"Management PIN"]].map(([lbl,tp,val,set,ph])=>(
            <div key={lbl} style={{marginBottom:16}}>
              <label style={{display:"block",fontSize:11,fontWeight:600,color:"#64748b",textTransform:"uppercase",letterSpacing:".06em",marginBottom:6}}>{lbl}</label>
              <input type={tp} value={val} onChange={e=>set(e.target.value)} onKeyDown={e=>e.key==="Enter"&&go()} placeholder={ph}
                style={{width:"100%",padding:"11px 14px",borderRadius:10,border:"1px solid rgba(255,255,255,.1)",background:"rgba(0,0,0,.4)",color:"#fff",fontSize:14,fontFamily:tp==="password"?M:F,outline:"none",boxSizing:"border-box",letterSpacing:tp==="password"?".2em":"normal"}}/>
            </div>
          ))}

          {err&&<div style={{background:"rgba(220,38,38,.15)",border:"1px solid rgba(220,38,38,.3)",borderRadius:8,padding:"8px 12px",fontSize:12,color:"#fca5a5",marginBottom:14,fontFamily:F}}>{err}</div>}

          <button onClick={go} style={{width:"100%",padding:"13px",background:"linear-gradient(135deg,#16a34a,#15803d)",color:"#fff",border:"none",borderRadius:12,fontWeight:800,fontSize:15,cursor:"pointer",fontFamily:F,letterSpacing:"-.1px",boxShadow:"0 4px 20px rgba(22,163,74,.35)",transition:"transform .1s"}}
            onMouseDown={e=>e.currentTarget.style.transform="scale(.98)"} onMouseUp={e=>e.currentTarget.style.transform="scale(1)"}>
            Sign In →
          </button>

          <div style={{marginTop:18,padding:"10px 14px",background:"rgba(0,0,0,.25)",borderRadius:10,fontSize:11,color:"#475569",border:"1px solid rgba(255,255,255,.05)"}}>
            <div style={{fontWeight:700,color:"#64748b",marginBottom:5,textTransform:"uppercase",letterSpacing:".05em",fontSize:10}}>Demo credentials</div>
            <div style={{display:"flex",gap:20}}>
              <div>Dispatcher PIN <span style={{fontFamily:M,color:"#94a3b8",fontWeight:700}}>1234</span></div>
              <div>Management PIN <span style={{fontFamily:M,color:"#94a3b8",fontWeight:700}}>9999</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Load card (dispatcher) ────────────────────────────────────────────────────
function LoadCard({order,drivers,canEdit,onAssign,onNotify,onCam,onPClick,onPDel,expanded,onToggle,currentUser}){
  const drv=drivers.find(d=>d.id===order.driver);
  const st=gs(order); const t=order.trip;
  return (
    <div style={{background:"#fff",border:"1px solid #e2e8f0",borderRadius:12,marginBottom:8,overflow:"hidden",borderLeft:`3px solid ${SC[st].bd}`,transition:"box-shadow .15s"}}>
      <div onClick={onToggle} style={{display:"grid",gridTemplateColumns:"1fr auto auto auto auto",gap:10,alignItems:"center",padding:"10px 14px",cursor:"pointer"}}>
        <div>
          <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap"}}>
            <span style={{fontFamily:M,fontSize:12,fontWeight:700,color:"#0f172a"}}>{order.id}</span>
            <Bdg s={st} sm/>
            {t.status!=="idle"&&<TBdg st={t.status}/>}
            {order.photos.length>0&&<span style={{background:"#f5f3ff",color:"#7c3aed",fontSize:10,padding:"1px 6px",borderRadius:20,border:"1px solid #ddd6fe",fontWeight:700}}>📷 {order.photos.length}</span>}
          </div>
          <div style={{fontSize:11,color:"#64748b",marginTop:2,fontFamily:F}}>{order.pickup.split(",")[0]} → {order.delivery.split(",")[0]}</div>
          <div style={{fontSize:10,color:"#94a3b8",marginTop:1,fontFamily:F}}>Added by {order.addedBy} · {order.addedAt}</div>
        </div>
        <div style={{fontSize:13,fontWeight:800,fontFamily:M,color:"#0f172a"}}>${order.charge}</div>
        <div style={{fontSize:11,color:"#94a3b8",fontFamily:F}}>{order.ref}</div>
        {drv&&<div style={{width:26,height:26,borderRadius:"50%",background:drv.color,color:"#fff",fontSize:9,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{drv.initials}</div>}
        <div style={{color:"#d1d5db",fontSize:11}}>{expanded?"▲":"▼"}</div>
      </div>

      {expanded&&(
        <div style={{borderTop:"1px solid #f1f5f9",padding:"12px 14px",background:"#fafafa"}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
            {[["Pickup",order.pickup],["Delivery",order.delivery]].map(([l,v])=>(
              <div key={l}><div style={{fontSize:9,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".05em",marginBottom:3,fontFamily:F}}>{l}</div><div style={{fontSize:12,color:"#374151",lineHeight:1.5,fontFamily:F}}>{v}</div></div>
            ))}
          </div>

          {canEdit
            ?<div style={{display:"flex",gap:8,marginBottom:12,flexWrap:"wrap"}}>
               <select value={order.driver||""} onChange={e=>onAssign(e.target.value)}
                 style={{flex:1,minWidth:120,fontSize:12,padding:"6px 8px",borderRadius:8,border:"1px solid #d1d5db",background:"#fff",fontFamily:F}}>
                 <option value="">— Assign driver</option>
                 {drivers.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
               </select>
               <button onClick={onNotify} disabled={!order.driver}
                 style={{padding:"6px 12px",fontSize:12,fontWeight:700,borderRadius:8,border:"1px solid #d1d5db",background:order.confirmed?"#f0fdf4":"#fff",color:order.confirmed?"#16a34a":"#374151",cursor:order.driver?"pointer":"default",opacity:order.driver?1:0.4,fontFamily:F}}>
                 {order.confirmed?"✓ Done":order.notified?"Re-notify":"📱 Send SMS"}
               </button>
               <button onClick={()=>onCam(order.id)} disabled={!order.driver}
                 style={{padding:"6px 12px",fontSize:12,fontWeight:700,borderRadius:8,border:"1px solid #ddd6fe",background:"#f5f3ff",color:"#7c3aed",cursor:order.driver?"pointer":"default",opacity:order.driver?1:0.4,fontFamily:F}}>
                 📷 Photo
               </button>
             </div>
            :<div style={{background:"#f5f3ff",border:"1px solid #ddd6fe",borderRadius:8,padding:"7px 12px",fontSize:11,color:"#7c3aed",marginBottom:12,fontWeight:600,fontFamily:F}}>
               👁 View only — {drv?`Assigned to ${drv.name}`:"No driver assigned"}
             </div>
          }

          {t.status!=="idle"&&(
            <div style={{background:"#fff",border:"1px solid #e2e8f0",borderRadius:10,padding:"10px 12px",marginBottom:12}}>
              <div style={{fontSize:9,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".05em",marginBottom:8,fontFamily:F}}>Trip Log</div>
              <Timeline trip={t}/>
              <MiBar trip={t}/>
              <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}>
                {[["Total",fmi(t.totalMiles),"#2563eb"],["To Pickup",fmi(t.pickupMiles),"#d97706"],["Delivery",fmi(t.deliveryMiles),"#16a34a"]].map(([l,v,c])=>(
                  <div key={l} style={{background:"#f8fafc",border:"1px solid #e2e8f0",borderRadius:8,padding:"5px 10px"}}>
                    <div style={{fontSize:9,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",fontFamily:F}}>{l}</div>
                    <div style={{fontFamily:M,fontSize:12,fontWeight:700,color:c}}>{v}</div>
                  </div>
                ))}
                {t.startTime&&t.deliveredTime&&<div style={{background:"#f8fafc",border:"1px solid #e2e8f0",borderRadius:8,padding:"5px 10px"}}>
                  <div style={{fontSize:9,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",fontFamily:F}}>Duration</div>
                  <div style={{fontFamily:M,fontSize:12,fontWeight:700,color:"#7c3aed"}}>
                    {(()=>{try{return fdu(new Date(t.deliveredTime)-new Date(t.startTime));}catch{return"—";}})()}
                  </div>
                </div>}
              </div>
            </div>
          )}

          {order.photos.length>0&&(
            <div>
              <div style={{fontSize:9,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".05em",marginBottom:6,fontFamily:F}}>Photos</div>
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                {order.photos.map((p,i)=>(
                  <div key={i} style={{position:"relative",cursor:"zoom-in"}} onClick={()=>onPClick(p)}>
                    <img src={p.src} alt={p.label} style={{width:64,height:64,objectFit:"cover",borderRadius:8,border:"1.5px solid #e5e7eb",display:"block"}}/>
                    <div style={{position:"absolute",bottom:2,left:0,right:0,textAlign:"center",fontSize:9,background:"rgba(0,0,0,.55)",color:"#fff",borderRadius:"0 0 6px 6px",padding:"1px 0",fontWeight:700,fontFamily:F}}>{p.label}</div>
                    {canEdit&&<button onClick={e=>{e.stopPropagation();onPDel(i);}} style={{position:"absolute",top:-5,right:-5,width:16,height:16,borderRadius:"50%",background:"#ef4444",border:"none",color:"#fff",fontSize:10,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",lineHeight:1}}>×</button>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Driver phone portal ───────────────────────────────────────────────────────
function PhonePortal({drivers,orders,onTrip,onConfirm,onPCap}){
  const [sel,setSel]=useState(""),[camFor,setCamFor]=useState(null),[gps,setGps]=useState("idle"),[watcher,setWatcher]=useState(null),[manMi,setManMi]=useState({});
  const dId=parseInt(sel);
  const myO=orders.filter(o=>o.driver===dId&&o.notified);

  function startGps(oid){
    if(!navigator.geolocation){setGps("denied");return;}
    setGps("watching");
    const w=navigator.geolocation.watchPosition(
      pos=>{const{latitude:la,longitude:lo}=pos.coords;
        onTrip(oid,prev=>{const trail=[...(prev.gpsTrail||[]),{lat:la,lon:lo,t:Date.now()}];let mi=0;for(let i=1;i<trail.length;i++)mi+=hav(trail[i-1].lat,trail[i-1].lon,trail[i].lat,trail[i].lon);return{currentLat:la,currentLon:lo,gpsTrail:trail,totalMiles:parseFloat(mi.toFixed(2))};});},
      ()=>setGps("denied"),{enableHighAccuracy:true,maximumAge:10000,timeout:15000}
    );setWatcher(w);
  }
  function stopGps(){if(watcher!=null){navigator.geolocation.clearWatch(watcher);setWatcher(null);}setGps("idle");}
  function tap(oid,newStatus,extraFn){
    const ts=nowF();
    const updates={
      driving_to_pickup:{status:"driving_to_pickup",startTime:ts},
      at_pickup:(prev)=>({status:"at_pickup",arrivedPickupTime:ts,pickupMiles:prev.totalMiles}),
      driving_to_delivery:{status:"driving_to_delivery",departedPickupTime:ts},
      delivered:(prev)=>({status:"delivered",deliveredTime:ts,deliveryMiles:prev.totalMiles!=null&&prev.pickupMiles!=null?parseFloat((prev.totalMiles-prev.pickupMiles).toFixed(2)):null}),
    }[newStatus];
    onTrip(oid,typeof updates==="function"?updates:()=>updates);
    if(newStatus==="driving_to_pickup")startGps(oid);
    if(newStatus==="delivered"){stopGps();onConfirm(oid);}
  }

  return (
    <div style={{display:"flex",gap:24,alignItems:"flex-start",flexWrap:"wrap"}}>
      {/* Phone */}
      <div style={{flexShrink:0}}>
        <div style={{fontSize:10,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".05em",marginBottom:10,textAlign:"center",fontFamily:F}}>Driver Mobile Portal</div>
        <div style={{width:300,background:"#0a0f1e",borderRadius:42,padding:"12px 8px",boxShadow:"0 30px 80px rgba(0,0,0,.6)",border:"1px solid rgba(255,255,255,.06)"}}>
          <div style={{height:30,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:4}}>
            <div style={{width:88,height:22,background:"#1e293b",borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
              <div style={{width:6,height:6,borderRadius:"50%",background:"#334155"}}/>
              <div style={{width:28,height:6,background:"#334155",borderRadius:3}}/>
            </div>
          </div>
          <div style={{background:"#f8fafc",borderRadius:30,overflow:"hidden",minHeight:520}}>
            <div style={{background:"linear-gradient(135deg,#111827,#1e293b)",padding:"13px 14px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <span style={{color:"#fff",fontWeight:800,fontSize:14,fontFamily:F}}>🚛 FleetBoard</span>
              <div style={{display:"flex",alignItems:"center",gap:5}}>
                <div style={{width:6,height:6,borderRadius:"50%",background:gps==="watching"?"#22c55e":gps==="denied"?"#ef4444":"#4b5563"}}/>
                <span style={{color:gps==="watching"?"#86efac":"#6b7280",fontSize:9,fontFamily:F,fontWeight:700}}>
                  {gps==="watching"?"GPS ON":gps==="denied"?"NO GPS":"Driver App"}
                </span>
              </div>
            </div>
            <div style={{padding:12}}>
              <select value={sel} onChange={e=>setSel(e.target.value)}
                style={{width:"100%",fontSize:12,padding:"8px 10px",borderRadius:10,border:"1px solid #e2e8f0",marginBottom:10,fontFamily:F,background:"#fff"}}>
                <option value="">Select your name...</option>
                {drivers.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
              </select>

              {!sel&&<div style={{textAlign:"center",padding:"28px 10px"}}><div style={{fontSize:40,marginBottom:8}}>🚛</div><div style={{color:"#94a3b8",fontSize:12,fontFamily:F}}>Select your name to view assigned loads</div></div>}
              {sel&&myO.length===0&&<div style={{textAlign:"center",padding:"24px 10px"}}><div style={{fontSize:28,marginBottom:6}}>📭</div><div style={{color:"#94a3b8",fontSize:12,fontFamily:F}}>No loads assigned yet</div></div>}

              {myO.map(o=>{
                const t=o.trip;
                return <div key={o.id} style={{background:"#fff",borderRadius:14,padding:12,marginBottom:10,border:"1px solid #e5e7eb",boxShadow:"0 1px 4px rgba(0,0,0,.05)"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:7}}>
                    <span style={{fontFamily:M,fontSize:12,fontWeight:700,color:"#0f172a"}}>{o.id}</span>
                    <TBdg st={t.status}/>
                  </div>
                  <div style={{fontSize:9,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".05em",marginBottom:3,fontFamily:F}}>Pickup Address</div>
                  <div style={{fontSize:13,fontWeight:700,color:"#0f172a",lineHeight:1.45,marginBottom:10,fontFamily:F}}>{o.pickup}</div>

                  {/* Timestamps row */}
                  {t.status!=="idle"&&<div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:8}}>
                    {t.startTime&&<span style={{fontSize:9,background:"#eff6ff",color:"#1d4ed8",padding:"2px 6px",borderRadius:5,fontFamily:M,fontWeight:600}}>▶ {t.startTime}</span>}
                    {t.arrivedPickupTime&&<span style={{fontSize:9,background:"#fffbeb",color:"#92400e",padding:"2px 6px",borderRadius:5,fontFamily:M,fontWeight:600}}>📍 {t.arrivedPickupTime}</span>}
                    {t.deliveredTime&&<span style={{fontSize:9,background:"#f0fdf4",color:"#14532d",padding:"2px 6px",borderRadius:5,fontFamily:M,fontWeight:600}}>✓ {t.deliveredTime}</span>}
                  </div>}

                  {t.totalMiles!=null&&<div style={{fontSize:10,color:"#6b7280",fontFamily:M,marginBottom:8}}>📏 {fmi(t.totalMiles)} tracked</div>}

                  {/* GPS status + manual miles */}
                  <div style={{fontSize:10,color:gps==="watching"?"#16a34a":gps==="denied"?"#ef4444":"#9ca3af",marginBottom:gps==="denied"?6:8,fontFamily:F,fontWeight:600}}>
                    <span style={{display:"inline-block",width:7,height:7,borderRadius:"50%",background:gps==="watching"?"#16a34a":gps==="denied"?"#ef4444":"#6b7280",marginRight:5,verticalAlign:"middle"}}/>
                    GPS: {gps==="watching"?`Tracking · ${fmi(t.totalMiles||0)}`:gps==="denied"?"Denied — use manual entry":"Not tracking"}
                  </div>

                  {(gps==="denied"||t.status!=="idle")&&<div style={{display:"flex",gap:6,marginBottom:8}}>
                    <input type="number" min="0" step="0.1" value={manMi[o.id]||""} onChange={e=>setManMi(p=>({...p,[o.id]:e.target.value}))} placeholder="Manual miles"
                      style={{flex:1,padding:"6px 8px",borderRadius:8,border:"1px solid #e2e8f0",background:"#f8fafc",fontSize:11,fontFamily:M}}/>
                    <button onClick={()=>{const v=parseFloat(manMi[o.id]);if(!isNaN(v))onTrip(o.id,()=>({totalMiles:v}));}}
                      style={{padding:"6px 10px",background:"#f1f5f9",border:"1px solid #e2e8f0",borderRadius:8,fontSize:11,cursor:"pointer",fontFamily:F}}>Save</button>
                  </div>}

                  {/* Photos */}
                  {o.photos.length>0&&<div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:8}}>
                    {o.photos.map((p,i)=><img key={i} src={p.src} alt={p.label} style={{width:38,height:38,objectFit:"cover",borderRadius:6,border:"1px solid #e5e7eb"}}/>)}
                  </div>}

                  {/* Action buttons */}
                  <div style={{display:"flex",flexDirection:"column",gap:6}}>
                    <div style={{display:"flex",gap:6}}>
                      {t.status==="idle"&&<button onClick={()=>tap(o.id,"driving_to_pickup")} style={{flex:1,padding:"10px",background:"#2563eb",color:"#fff",border:"none",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:F}}>🚛 Start Trip</button>}
                      {t.status==="driving_to_pickup"&&<button onClick={()=>tap(o.id,"at_pickup")} style={{flex:1,padding:"10px",background:"#d97706",color:"#fff",border:"none",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:F}}>📍 Arrived at Pickup</button>}
                      {t.status==="at_pickup"&&<>
                        <button onClick={()=>setCamFor(o.id)} style={{flex:1,padding:"10px",background:"#7c3aed",color:"#fff",border:"none",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:F}}>📷 Photo</button>
                        <button onClick={()=>tap(o.id,"driving_to_delivery")} style={{flex:2,padding:"10px",background:"#ea580c",color:"#fff",border:"none",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:F}}>📦 Loaded — Depart</button>
                      </>}
                      {t.status==="driving_to_delivery"&&<>
                        <button onClick={()=>setCamFor(o.id)} style={{flex:1,padding:"10px",background:"#7c3aed",color:"#fff",border:"none",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:F}}>📷</button>
                        <button onClick={()=>tap(o.id,"delivered")} style={{flex:2,padding:"10px",background:"#16a34a",color:"#fff",border:"none",borderRadius:10,fontWeight:700,fontSize:14,cursor:"pointer",fontFamily:F}}>✅ Delivered</button>
                      </>}
                      {t.status==="delivered"&&<div style={{flex:1,textAlign:"center",padding:"10px",background:"#14532d",borderRadius:10,color:"#86efac",fontWeight:700,fontSize:12,fontFamily:F}}>✓ Trip Complete</div>}
                    </div>
                  </div>
                </div>;
              })}
            </div>
          </div>
          <div style={{height:28,display:"flex",alignItems:"center",justifyContent:"center"}}><div style={{width:100,height:4,background:"#1e293b",borderRadius:2}}/></div>
        </div>
      </div>

      {/* Instructions */}
      <div style={{flex:1,minWidth:200}}>
        <div style={{fontSize:10,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".05em",marginBottom:12,fontFamily:F}}>Driver Workflow</div>
        {[["🚛","Start Trip","Tap to depart depot — time recorded, GPS tracking begins"],["📍","Arrive Pickup","Tap on arrival — time + mileage to pickup logged"],["📷","Photo + Load","Photograph goods, then tap Loaded to record departure time"],["✅","Delivered","Final tap — delivery time + mileage calculated. Board auto-confirms."]].map(([ic,t,d])=>(
          <div key={t} style={{display:"flex",gap:12,marginBottom:14,padding:"10px 12px",background:"#fff",borderRadius:10,border:"1px solid #e2e8f0"}}>
            <div style={{fontSize:22,flexShrink:0}}>{ic}</div>
            <div><div style={{fontSize:13,fontWeight:700,color:"#0f172a",fontFamily:F,marginBottom:2}}>{t}</div><div style={{fontSize:11,color:"#64748b",lineHeight:1.5,fontFamily:F}}>{d}</div></div>
          </div>
        ))}
        <div style={{background:"#fefce8",border:"1px solid #fde047",borderRadius:10,padding:"10px 12px",fontSize:11,color:"#713f12",fontFamily:F}}>
          <strong>Try it:</strong> Select Marcus (ORD-001) or Sandra (ORD-002) — both have notified loads. Tap through Start Trip → Arrived → Loaded → Delivered.
        </div>
      </div>

      {camFor&&<CamModal oid={camFor} onCap={p=>{onPCap(camFor,p);setCamFor(null);}} onClose={()=>setCamFor(null)}/>}
    </div>
  );
}

// ── Management dashboard ──────────────────────────────────────────────────────
function MgmtDash({orders,drivers,onPClick}){
  const tot=orders.length,conf=orders.filter(o=>o.confirmed).length,del=orders.filter(o=>o.trip.status==="delivered").length,
    inT=orders.filter(o=>["driving_to_pickup","at_pickup","driving_to_delivery"].includes(o.trip.status)).length,
    un=orders.filter(o=>!o.driver).length,rev=orders.reduce((s,o)=>s+o.charge,0),mi=orders.reduce((s,o)=>s+(o.trip.totalMiles||0),0);
  return (
    <div>
      <div style={{background:"rgba(124,58,237,.08)",border:"1px solid rgba(124,58,237,.2)",borderRadius:10,padding:"9px 14px",fontSize:12,color:"#6d28d9",fontWeight:600,marginBottom:16,fontFamily:F,display:"flex",alignItems:"center",gap:8}}>
        👁 Management view — read only. Data also live in your Google Sheet.
      </div>
      {/* KPI grid */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(120px,1fr))",gap:10,marginBottom:20}}>
        {[["Loads",tot,"#0f172a"],["Confirmed",conf,"#16a34a"],["Delivered",del,"#059669"],["In Transit",inT,"#2563eb"],["Unassigned",un,"#dc2626"],["Revenue","$"+rev.toLocaleString(),"#d97706"],["Miles",fmi(mi),"#7c3aed"]].map(([l,v,c])=>(
          <div key={l} style={{background:"#fff",borderRadius:12,padding:"12px 14px",border:"1px solid #e2e8f0"}}>
            <div style={{fontSize:10,color:"#94a3b8",marginBottom:3,fontFamily:F}}>{l}</div>
            <div style={{fontSize:20,fontWeight:800,fontFamily:M,color:c}}>{v}</div>
          </div>
        ))}
      </div>

      {/* Driver status */}
      <div style={{fontSize:10,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".05em",marginBottom:8,fontFamily:F}}>Driver Status</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:8,marginBottom:20}}>
        {drivers.map(d=>{
          const myO=orders.filter(o=>o.driver===d.id);
          const act=myO.find(o=>o.trip.status!=="idle"&&o.trip.status!=="delivered");
          const mi=myO.reduce((s,o)=>s+(o.trip.totalMiles||0),0);
          return <div key={d.id} style={{background:"#fff",borderRadius:10,padding:"10px 12px",border:`1px solid ${act?"#bfdbfe":"#e2e8f0"}`}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
              <div style={{width:32,height:32,borderRadius:"50%",background:d.color,color:"#fff",fontSize:11,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center"}}>{d.initials}</div>
              <div><div style={{fontWeight:700,fontSize:13,fontFamily:F}}>{d.name}</div>{act?<TBdg st={act.trip.status}/>:<span style={{fontSize:10,color:"#9ca3af",fontFamily:F}}>No active load</span>}</div>
            </div>
            {act&&<div style={{fontSize:10,color:"#64748b",fontFamily:F}}>{act.id} · {fmi(act.trip.totalMiles)}</div>}
            {mi>0&&<div style={{fontFamily:M,fontSize:10,color:"#7c3aed",marginTop:4,fontWeight:700}}>📏 {fmi(mi)} today</div>}
          </div>;
        })}
      </div>

      {/* Table */}
      <div style={{fontSize:10,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".05em",marginBottom:8,fontFamily:F}}>All Loads</div>
      <div style={{background:"#fff",border:"1px solid #e2e8f0",borderRadius:12,overflow:"hidden"}}>
        <div style={{display:"grid",gridTemplateColumns:"75px 1fr 65px 90px 80px 65px 70px 50px",gap:8,padding:"8px 14px",background:"#f8fafc",borderBottom:"1px solid #e2e8f0",fontSize:9,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".04em",fontFamily:F}}>
          <div>Order</div><div>Route</div><div>Charge</div><div>Driver</div><div>Status</div><div>Miles</div><div>Delivered</div><div>📷</div>
        </div>
        {orders.map(o=>{
          const d=drivers.find(d=>d.id===o.driver);
          return <div key={o.id} style={{display:"grid",gridTemplateColumns:"75px 1fr 65px 90px 80px 65px 70px 50px",gap:8,padding:"9px 14px",borderBottom:"1px solid #f1f5f9",alignItems:"center",fontSize:11,fontFamily:F}}>
            <span style={{fontFamily:M,fontWeight:700}}>{o.id}</span>
            <span style={{color:"#64748b",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{o.pickup.split(",")[0]} → {o.delivery.split(",")[0]}</span>
            <span style={{fontWeight:800,fontFamily:M}}>${o.charge}</span>
            <span style={{color:"#64748b"}}>{d?.name||"—"}</span>
            <Bdg s={gs(o)} sm/>
            <span style={{fontFamily:M,color:"#2563eb",fontWeight:700}}>{fmi(o.trip.totalMiles)}</span>
            <span style={{fontFamily:M,fontSize:10,color:o.trip.deliveredTime?"#16a34a":"#94a3b8"}}>{o.trip.deliveredTime||"—"}</span>
            <span onClick={()=>o.photos[0]&&onPClick(o.photos[0])} style={{color:"#7c3aed",fontWeight:700,cursor:o.photos.length?"pointer":"default"}}>{o.photos.length>0?`📷${o.photos.length}`:"—"}</span>
          </div>;
        })}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ROOT
// ══════════════════════════════════════════════════════════════════════════════
export default function App(){
  const [user,setUser]=useState(null);
  const [tab,setTab]=useState("board");
  const [orders,setOrders]=useState(SEED);
  const [drivers,setDrivers]=useState(DRIVERS);
  const [log,setLog]=useState([
    {time:"08:14 AM",msg:"Alex D. assigned ORD-001 → Marcus R."},
    {time:"08:15 AM",msg:"[SMS] Alex D. notified Marcus R. — ORD-001"},
    {time:"08:16 AM",msg:"▶ Marcus R. started trip — ORD-001"},
    {time:"08:31 AM",msg:"📍 Marcus R. arrived at pickup — 2.1 mi"},
    {time:"08:45 AM",msg:"📦 Marcus R. loaded — departed pickup"},
    {time:"11:52 AM",msg:"✅ Marcus R. delivered ORD-001 — 195.2 mi · 3h 38m"},
    {time:"08:31 AM",msg:"Alex D. assigned ORD-002 → Sandra T."},
    {time:"08:33 AM",msg:"[SMS] Alex D. notified Sandra T. — ORD-002"},
    {time:"09:10 AM",msg:"📍 Sandra T. arrived at pickup — 1.8 mi"},
    {time:"09:15 AM",msg:"Sam K. assigned ORD-004 → James K."},
    {time:"09:44 AM",msg:"📍 James K. arrived at pickup — 3.2 mi"},
  ]);
  const [camFor,setCamFor]=useState(null),[lbox,setLbox]=useState(null);
  const [exp,setExp]=useState({"ORD-001":true,"ORD-002":true});
  const [newO,setNewO]=useState({pickup:"",delivery:"",charge:"",ref:""});
  const [clock,setClock]=useState("");
  const [syncing,setSyncing]=useState(false);
  const [online,setOnline]=useState([{id:"alex",name:"Alex D.",color:"#2563eb"},{id:"sam",name:"Sam K.",color:"#059669"}]);
  const [sheetSync,setSheetSync]=useState("Ready");

  useEffect(()=>{
    const t=setInterval(()=>setClock(new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})),1000);
    setClock(new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}));
    return()=>clearInterval(t);
  },[]);

  const addLog=useCallback(msg=>setLog(l=>[{time:nowT(),msg},...l].slice(0,100)),[]);

  function updateTrip(oid,updater){
    setOrders(prev=>prev.map(o=>{
      if(o.id!==oid)return o;
      const u=typeof updater==="function"?updater(o.trip):updater;
      const nt={...o.trip,...u};
      const d=drivers.find(d=>d.id===o.driver);
      if(u.status==="driving_to_pickup")addLog(`▶ ${d?.name} started trip — ${oid}`);
      if(u.status==="at_pickup")addLog(`📍 ${d?.name} arrived at pickup — ${fmi(nt.pickupMiles)}`);
      if(u.status==="driving_to_delivery")addLog(`📦 ${d?.name} loaded — departed pickup`);
      if(u.status==="delivered")addLog(`✅ ${d?.name} delivered ${oid} — ${fmi(nt.totalMiles)} total`);
      return {...o,trip:nt};
    }));
  }

  function attachPhoto(oid,photo){setOrders(prev=>prev.map(o=>o.id===oid?{...o,photos:[...o.photos,photo]}:o));addLog(`📷 ${user?.name||"Driver"} attached ${photo.label} photo to ${oid}`);}
  function removePhoto(oid,idx){setOrders(prev=>prev.map(o=>o.id===oid?{...o,photos:o.photos.filter((_,i)=>i!==idx)}:o));}
  function assignDriver(oid,dId){const d=drivers.find(d=>d.id===parseInt(dId));setOrders(prev=>prev.map(o=>o.id===oid?{...o,driver:dId?parseInt(dId):null,confirmed:false,notified:false,trip:mkT()}:o));addLog(d?`${user.name} assigned ${oid} → ${d.name}`:`${user.name} unassigned ${oid}`);}
  function notifyDriver(oid){const o=orders.find(o=>o.id===oid);const d=drivers.find(d=>d.id===o?.driver);if(!d)return;setOrders(prev=>prev.map(o=>o.id===oid?{...o,notified:true}:o));addLog(`[SMS] ${user.name} notified ${d.name} (${d.phone}) — ${oid}`);}
  function confirmLoad(oid){const o=orders.find(o=>o.id===oid);const d=drivers.find(d=>d.id===o?.driver);setOrders(prev=>prev.map(o=>o.id===oid?{...o,confirmed:true}:o));addLog(`CONFIRMED: ${d?.name||"Driver"} confirmed ${oid}`);}
  function addOrder(){const{pickup,delivery,charge,ref}=newO;if(!pickup||!delivery)return;const id="ORD-"+String(orders.length+1).padStart(3,"0");setOrders(prev=>[...prev,{id,pickup,delivery,charge:parseFloat(charge)||0,ref:ref||"—",driver:null,notified:false,confirmed:false,token:gt(),photos:[],trip:mkT(),addedBy:user.name,addedAt:nowT()}]);addLog(`${user.name} added load ${id} (${ref||"no ref"})`);setNewO({pickup:"",delivery:"",charge:"",ref:""});setExp(p=>({...p,[id]:true}));}

  // Driver colours — cycles through a palette, no limit
  const PALETTE=["#2563eb","#7c3aed","#db2777","#d97706","#059669","#0891b2","#dc2626","#65a30d","#9333ea","#ea580c","#0284c7","#16a34a","#c026d3","#ca8a04","#1d4ed8"];
  function addDriver(name,phone){
    if(!name.trim())return false;
    const words=name.trim().split(/\s+/);
    const initials=(words[0][0]+(words[1]?words[1][0]:"")).toUpperCase();
    const color=PALETTE[drivers.length % PALETTE.length];
    const newDriver={id:Date.now(),name:name.trim(),initials,phone:phone.trim()||"",color};
    setDrivers(prev=>[...prev,newDriver]);
    addLog(`${user.name} added new driver: ${name.trim()}`);
    return true;
  }
  function removeDriver(dId){
    const d=drivers.find(d=>d.id===dId);
    // Unassign any loads this driver had
    setOrders(prev=>prev.map(o=>o.driver===dId?{...o,driver:null,notified:false,confirmed:false,trip:mkT()}:o));
    setDrivers(prev=>prev.filter(d=>d.id!==dId));
    addLog(`${user.name} removed driver: ${d?.name}`);
  }

  function login(u){
    setUser(u);
    setOnline(prev=>[...prev.filter(d=>d.id!==u.id),{id:u.id,name:u.name,color:u.role==="dispatcher"?"#2563eb":"#7c3aed"}]);
    addLog(`${u.name} (${u.role}) signed in`);
    setTab(u.role==="management"?"mgmt":"board");
  }
  function logout(){addLog(`${user.name} signed out`);setOnline(prev=>prev.filter(d=>d.id!==user.id));setUser(null);}

  function syncSheets(){
    setSyncing(true);setSheetSync("Syncing...");
    setTimeout(()=>{setSyncing(false);setSheetSync(`Synced ${nowT()}`);addLog(`${user.name} synced to Google Sheets — ${orders.length} orders`);},1400);
  }

  const conf=orders.filter(o=>o.confirmed).length,inT=orders.filter(o=>["driving_to_pickup","at_pickup","driving_to_delivery"].includes(o.trip.status)).length,
    un=orders.filter(o=>!o.driver).length,rev=orders.reduce((s,o)=>s+o.charge,0),mi=orders.reduce((s,o)=>s+(o.trip.totalMiles||0),0),
    ph=orders.reduce((s,o)=>s+o.photos.length,0);

  const isDisp=user?.role==="dispatcher";
  const TABS=isDisp
    ?[{id:"board",lb:"Load Board"},{id:"drivers",lb:"Drivers"},{id:"portal",lb:"Driver Portal"},{id:"admin",lb:"Admin"},{id:"log",lb:"Activity Log"}]
    :[{id:"mgmt",lb:"Dashboard"},{id:"log",lb:"Activity Log"}];

  if(!user)return <Login onLogin={login}/>;

  return (
    <div style={{fontFamily:"'IBM Plex Sans',system-ui,sans-serif",background:"#f1f5f9",minHeight:600,position:"relative"}}>

      {/* Header */}
      <div style={{background:"#0a0f1e",borderBottom:"1px solid rgba(255,255,255,.05)"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 20px",height:54}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:32,height:32,background:"linear-gradient(135deg,#16a34a,#15803d)",borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,boxShadow:"0 0 16px rgba(22,163,74,.4)"}}>🚛</div>
            <div>
              <div style={{color:"#fff",fontWeight:800,fontSize:16,letterSpacing:"-.4px"}}>FleetBoard</div>
              <div style={{color:"#334155",fontSize:9,letterSpacing:".1em",textTransform:"uppercase"}}>Dispatch Management System</div>
            </div>
          </div>
          <div style={{display:"flex",gap:10,alignItems:"center"}}>
            {/* Online dots */}
            <div style={{display:"flex",gap:4,alignItems:"center"}}>
              {online.map(u=><div key={u.id} title={`${u.name} online`} style={{width:24,height:24,borderRadius:"50%",background:u.color,border:"2px solid #22c55e",display:"flex",alignItems:"center",justifyContent:"center",fontSize:8,fontWeight:800,color:"#fff"}}>{u.name[0]}</div>)}
              <span style={{fontSize:10,color:"#475569",fontFamily:F}}>{online.length} online</span>
            </div>
            <div style={{background:user.role==="dispatcher"?"rgba(37,99,235,.15)":"rgba(124,58,237,.15)",border:`1px solid ${user.role==="dispatcher"?"rgba(37,99,235,.3)":"rgba(124,58,237,.3)"}`,borderRadius:8,padding:"3px 10px",display:"flex",alignItems:"center",gap:6}}>
              <span style={{color:user.role==="dispatcher"?"#60a5fa":"#c084fc",fontSize:11,fontWeight:700,fontFamily:F}}>{user.name}</span>
              <span style={{color:"#475569",fontSize:10,fontFamily:F,textTransform:"capitalize"}}>{user.role}</span>
            </div>
            <button onClick={logout} style={{fontSize:11,padding:"4px 10px",borderRadius:7,border:"1px solid #1e293b",background:"transparent",color:"#64748b",cursor:"pointer",fontFamily:F}}>Sign out</button>
            <span style={{color:"#334155",fontFamily:M,fontSize:11}}>{clock}</span>
          </div>
        </div>
        <div style={{display:"flex",borderTop:"1px solid rgba(255,255,255,.04)",padding:"0 20px"}}>
          {TABS.map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)}
              style={{padding:"10px 16px",fontSize:12,fontWeight:600,border:"none",background:"transparent",color:tab===t.id?"#fff":"#475569",cursor:"pointer",borderBottom:tab===t.id?"2px solid #22c55e":"2px solid transparent",fontFamily:F,letterSpacing:"-.1px",transition:"color .15s"}}>
              {t.lb}
            </button>
          ))}
        </div>
      </div>

      {/* Stats bar */}
      <div style={{background:"#fff",borderBottom:"1px solid #e2e8f0",padding:"9px 20px",display:"flex",gap:18,flexWrap:"wrap",alignItems:"center"}}>
        {[["Loads",orders.length,"#0f172a"],["Confirmed",conf,"#16a34a"],["In Transit",inT,"#2563eb"],["Unassigned",un,"#dc2626"],["Photos",ph,"#7c3aed"],["Miles",fmi(mi),"#d97706"],["Revenue","$"+rev.toLocaleString(),"#059669"]].map(([l,v,c])=>(
          <div key={l} style={{display:"flex",alignItems:"center",gap:5}}>
            <span style={{fontSize:11,color:"#94a3b8",fontFamily:F}}>{l}</span>
            <span style={{fontSize:13,fontWeight:800,color:c,fontFamily:M}}>{v}</span>
          </div>
        ))}
        {/* Sheets sync */}
        <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:8}}>
          <div style={{display:"flex",alignItems:"center",gap:5,fontSize:11,color:syncing?"#2563eb":sheetSync.includes("Synced")?"#16a34a":"#94a3b8",fontFamily:F,fontWeight:600}}>
            <span style={{width:7,height:7,borderRadius:"50%",background:syncing?"#2563eb":sheetSync.includes("Synced")?"#16a34a":"#d1d5db",display:"inline-block",animation:syncing?"pulse 1s infinite":"none"}}/>
            Google Sheets: {sheetSync}
          </div>
          <button onClick={syncSheets}
            style={{fontSize:11,padding:"5px 14px",borderRadius:8,border:"1px solid #e2e8f0",background:syncing?"#f0fdf4":"#fff",color:syncing?"#16a34a":"#374151",cursor:"pointer",fontWeight:700,fontFamily:F}}>
            {syncing?"⟳ Syncing...":"⟳ Sync to Sheets"}
          </button>
        </div>
      </div>

      <div style={{padding:"16px 20px"}}>

        {/* ── LOAD BOARD ── */}
        {tab==="board"&&isDisp&&(
          <div>
            {/* Two-column top panel: Add Load + Add Driver */}
            {/* Add New Load */}
            <div style={{background:"#fff",border:"1px solid #e2e8f0",borderRadius:12,padding:"14px",marginBottom:10}}>
              <div style={{fontSize:10,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".05em",marginBottom:10,fontFamily:F}}>Add New Load</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
                <input value={newO.pickup} onChange={e=>setNewO(p=>({...p,pickup:e.target.value}))} placeholder="Pickup address" style={{fontSize:12,padding:"8px 10px",borderRadius:8,border:"1px solid #d1d5db",background:"#f8fafc",fontFamily:F,outline:"none"}}/>
                <input value={newO.delivery} onChange={e=>setNewO(p=>({...p,delivery:e.target.value}))} placeholder="Delivery address" style={{fontSize:12,padding:"8px 10px",borderRadius:8,border:"1px solid #d1d5db",background:"#f8fafc",fontFamily:F,outline:"none"}}/>
              </div>
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <input value={newO.charge} onChange={e=>setNewO(p=>({...p,charge:e.target.value}))} placeholder="Charge $" style={{width:100,fontSize:12,padding:"8px 10px",borderRadius:8,border:"1px solid #d1d5db",background:"#f8fafc",fontFamily:F,outline:"none"}}/>
                <input value={newO.ref} onChange={e=>setNewO(p=>({...p,ref:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&addOrder()} placeholder="Customer ref" style={{flex:1,fontSize:12,padding:"8px 10px",borderRadius:8,border:"1px solid #d1d5db",background:"#f8fafc",fontFamily:F,outline:"none"}}/>
                <button onClick={addOrder} style={{padding:"8px 20px",background:"#0f172a",color:"#fff",border:"none",borderRadius:8,fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:F,whiteSpace:"nowrap",flexShrink:0}}>+ Add Load</button>
              </div>
            </div>

            {/* Add Driver panel */}
            <div style={{marginBottom:14}}>
              <AddDriverPanel drivers={drivers} onAdd={addDriver} onRemove={removeDriver}/>
            </div>

            {orders.map(o=>(
              <LoadCard key={o.id} order={o} drivers={drivers} canEdit={true} currentUser={user}
                onAssign={dId=>assignDriver(o.id,dId)} onNotify={()=>notifyDriver(o.id)}
                onCam={id=>setCamFor(id)} onPClick={p=>setLbox(p)} onPDel={idx=>removePhoto(o.id,idx)}
                expanded={!!exp[o.id]} onToggle={()=>setExp(p=>({...p,[o.id]:!p[o.id]}))}
              />
            ))}
          </div>
        )}

        {/* ── DRIVERS ── */}
        {tab==="drivers"&&(
          <div>
            <div style={{fontSize:10,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".05em",marginBottom:12,fontFamily:F}}>Live Driver Status</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:10}}>
              {drivers.map(d=>{
                const myO=orders.filter(o=>o.driver===d.id);
                const tot=myO.reduce((s,o)=>s+(o.trip.totalMiles||0),0);
                const allD=myO.length>0&&myO.every(o=>o.trip.status==="delivered");
                return <div key={d.id} style={{background:"#fff",borderRadius:14,padding:"14px 16px",border:allD?"2px solid #16a34a":"1px solid #e2e8f0"}}>
                  <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                    <div style={{width:40,height:40,borderRadius:"50%",background:d.color,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:800}}>{d.initials}</div>
                    <div><div style={{fontWeight:700,fontSize:14,fontFamily:F}}>{d.name}</div><div style={{fontSize:10,color:"#9ca3af",fontFamily:M}}>{d.phone}</div></div>
                  </div>
                  {myO.length===0?<div style={{fontSize:12,color:"#d1d5db",fontStyle:"italic",fontFamily:F}}>No load assigned</div>
                    :myO.map(o=>(
                      <div key={o.id} style={{background:"#f8fafc",borderRadius:8,padding:"8px 10px",marginBottom:6}}>
                        <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontFamily:M,fontSize:11,fontWeight:700}}>{o.id}</span><TBdg st={o.trip.status}/></div>
                        <Timeline trip={o.trip}/>
                        <MiBar trip={o.trip}/>
                        {o.photos.length>0&&<div style={{display:"flex",gap:4,marginTop:6,flexWrap:"wrap"}}>{o.photos.map((p,i)=><img key={i} src={p.src} alt={p.label} onClick={()=>setLbox(p)} style={{width:32,height:32,objectFit:"cover",borderRadius:5,border:"1px solid #e5e7eb",cursor:"zoom-in"}}/>)}</div>}
                      </div>
                    ))
                  }
                  {tot>0&&<div style={{fontSize:11,color:d.color,fontWeight:700,fontFamily:M,marginTop:6}}>📏 {fmi(tot)} today · 📷 {myO.reduce((s,o)=>s+o.photos.length,0)}</div>}
                </div>;
              })}
            </div>
          </div>
        )}

        {/* ── DRIVER PORTAL ── */}
        {tab==="portal"&&<PhonePortal drivers={drivers} orders={orders} onTrip={updateTrip} onConfirm={confirmLoad} onPCap={attachPhoto}/>}

        {/* ── MANAGEMENT DASHBOARD ── */}
        {tab==="mgmt"&&<MgmtDash orders={orders} drivers={drivers} onPClick={p=>setLbox(p)}/>}

        {/* ── ADMIN ── */}
        {tab==="admin"&&(
          <div style={{background:"#fff",border:"1px solid #e2e8f0",borderRadius:12,overflow:"hidden"}}>
            <div style={{display:"grid",gridTemplateColumns:"75px 1fr 65px 90px 80px 65px 70px 70px 50px",gap:8,padding:"8px 14px",background:"#f8fafc",borderBottom:"1px solid #e2e8f0",fontSize:9,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".04em",fontFamily:F}}>
              <div>Order</div><div>Route</div><div>Charge</div><div>Driver</div><div>Status</div><div>Miles</div><div>Start</div><div>Delivered</div><div>📷</div>
            </div>
            {orders.map(o=>{
              const d=drivers.find(d=>d.id===o.driver);
              return <div key={o.id} style={{display:"grid",gridTemplateColumns:"75px 1fr 65px 90px 80px 65px 70px 70px 50px",gap:8,padding:"9px 14px",borderBottom:"1px solid #f1f5f9",alignItems:"center",fontSize:11,fontFamily:F}}>
                <span style={{fontFamily:M,fontWeight:700}}>{o.id}</span>
                <span style={{color:"#64748b",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{o.pickup.split(",")[0]} → {o.delivery.split(",")[0]}</span>
                <span style={{fontWeight:800,fontFamily:M}}>${o.charge}</span>
                <span style={{color:"#64748b"}}>{d?.name||"—"}</span>
                <Bdg s={gs(o)} sm/>
                <span style={{fontFamily:M,color:"#2563eb",fontWeight:700}}>{fmi(o.trip.totalMiles)}</span>
                <span style={{fontFamily:M,fontSize:10,color:"#94a3b8"}}>{o.trip.startTime||"—"}</span>
                <span style={{fontFamily:M,fontSize:10,color:o.trip.deliveredTime?"#16a34a":"#94a3b8"}}>{o.trip.deliveredTime||"—"}</span>
                <span onClick={()=>o.photos[0]&&setLbox(o.photos[0])} style={{color:"#7c3aed",fontWeight:700,cursor:o.photos.length?"pointer":"default"}}>{o.photos.length>0?`📷${o.photos.length}`:"—"}</span>
              </div>;
            })}
          </div>
        )}

        {/* ── LOG ── */}
        {tab==="log"&&(
          <div>
            <div style={{fontSize:10,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:".05em",marginBottom:10,fontFamily:F}}>Activity Log</div>
            {log.map((l,i)=>(
              <div key={i} style={{display:"flex",gap:12,padding:"6px 10px",background:"#fff",border:"1px solid #f1f5f9",borderRadius:7,marginBottom:4,fontSize:11,fontFamily:F}}>
                <span style={{fontFamily:M,color:"#94a3b8",whiteSpace:"nowrap",minWidth:72}}>{l.time}</span>
                <span style={{color:l.msg.includes("signed in")?"#16a34a":l.msg.includes("signed out")?"#94a3b8":l.msg.startsWith("✅")?"#059669":l.msg.startsWith("📷")?"#7c3aed":l.msg.startsWith("[SMS]")?"#2563eb":l.msg.startsWith("📍")?"#d97706":l.msg.startsWith("▶")?"#2563eb":l.msg.startsWith("CONFIRMED")?"#16a34a":"#374151",fontWeight:l.msg.startsWith("✅")||l.msg.includes("signed")||l.msg.startsWith("CONFIRMED")?700:400}}>{l.msg}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {camFor&&<CamModal oid={camFor} onCap={p=>{attachPhoto(camFor,p);setCamFor(null);}} onClose={()=>setCamFor(null)}/>}
      {lbox&&<LBox photo={lbox} onClose={()=>setLbox(null)}/>}
    </div>
  );
}
