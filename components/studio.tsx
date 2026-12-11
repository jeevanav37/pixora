"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sparkles, Image as ImageIcon, Film, Upload, Download, LoaderCircle } from "lucide-react";
import type { AspectRatio, Duration, MediaItem, Mode, StatusResponse } from "@/lib/types";

export default function Studio() {
  const [mode,setMode]=useState<Mode>("video");
  const [prompt,setPrompt]=useState("");
  const [aspectRatio,setAspectRatio]=useState<AspectRatio>("16:9");
  const [duration,setDuration]=useState<Duration>("8");
  const [file,setFile]=useState<File|null>(null);
  const [preview,setPreview]=useState("");
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState("");
  const [error,setError]=useState("");
  const [media,setMedia]=useState<MediaItem|null>(null);
  const [history,setHistory]=useState<MediaItem[]>([]);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>{try{setHistory(JSON.parse(localStorage.getItem("pixora-session-history")||"[]"));}catch{}},[]);
  useEffect(()=>{if(!file){setPreview("");return;}const u=URL.createObjectURL(file);setPreview(u);return()=>URL.revokeObjectURL(u);},[file]);
  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
  function save(item:MediaItem){const next=[item,...history].slice(0,20);setHistory(next);localStorage.setItem("pixora-session-history",JSON.stringify(next));setMedia(item);}
  async function poll(id:string,model:string,started:number){
    try{
      const res=await fetch(`/api/status?requestId=${encodeURIComponent(id)}&model=${encodeURIComponent(model)}`,{cache:"no-store"});
      const data=await res.json() as StatusResponse;
      if(!res.ok)throw new Error(data.error||"Could not check status.");
      if(data.status==="COMPLETED"){
        if(data.error)throw new Error(data.error);
        if(!data.mediaUrl||!data.mediaType)throw new Error("No media URL returned.");
        save({id,mode:data.mediaType,prompt,url:data.mediaUrl,createdAt:new Date().toISOString(),aspectRatio,duration:mode==="video"?duration:undefined});
        setBusy(false);setStatus("Your creation is ready.");return;
      }
      setStatus(data.status==="IN_QUEUE"?"Waiting in queue…":"Generating your creation…");
      if(Date.now()-started>15*60*1000)throw new Error("Generation timed out. Please try again.");
      timer.current=setTimeout(()=>poll(id,model,started),2500);
    }catch(e){setBusy(false);setError(e instanceof Error?e.message:"Generation failed.");setStatus("");}
  }
  async function generate(e:FormEvent){
    e.preventDefault();if(!prompt.trim()||busy)return;
    setBusy(true);setError("");setMedia(null);setStatus("Submitting request…");
    try{
      let res:Response;
      if(mode==="video"){const fd=new FormData();fd.set("prompt",prompt);fd.set("aspectRatio",aspectRatio);fd.set("duration",duration);if(file)fd.set("referenceImage",file);res=await fetch("/api/generate",{method:"POST",body:fd});}
      else res=await fetch("/api/generate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt,aspectRatio})});
      const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not submit request.");
      if(mode==="image"){if(!data.mediaUrl)throw new Error("Google did not return an image.");save({id:crypto.randomUUID(),mode:"image",prompt,url:data.mediaUrl,createdAt:new Date().toISOString(),aspectRatio});setBusy(false);setStatus("Your image is ready.");}
      else poll(data.requestId,data.model,Date.now());
    }catch(e){setBusy(false);setStatus("");setError(e instanceof Error?e.message:"Something went wrong.");}
  }
  return <main className="shell">
    <header><a className="brand" href="/"><span className="mark"><Sparkles size={19}/></span> pixora<span className="accent">.ai</span></a><span className="live">● CREATIVE STUDIO / WORKSPACE</span><span className="engine">GOOGLE AI ENGINE</span></header>
    <div className="layout"><aside><small>WORKSPACE</small><p className="nav active">✦ Generator</p><p className="nav">▦ My creations <b>{history.length}</b></p><div className="aside-bottom"><small>ENGINE STATUS</small><p>● All systems operational</p></div></aside>
    <section className="content"><div className="intro"><div><small>YOUR CREATIVE CANVAS</small><h1>Imagine it.<br/><em>Generate it.</em></h1><p>Turn a simple idea into something extraordinary.</p></div><div className="stats"><span>YOUR LIBRARY<strong>{history.length} items</strong></span><span>POWERED BY<strong>GOOGLE AI</strong></span></div></div>
    <div className="columns"><form className="panel" onSubmit={generate}><div className="panel-title">01 / CREATE SOMETHING</div><div className="tabs"><button type="button" className={mode==="video"?"selected":""} onClick={()=>{setMode("video");if(aspectRatio==="1:1")setAspectRatio("16:9");}}><Film size={16}/> Video with Sound</button><button type="button" className={mode==="image"?"selected":""} onClick={()=>setMode("image")}><ImageIcon size={16}/> High-Res Image</button></div>
    <label>YOUR PROMPT</label><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Describe the scene you want to bring to life…" required maxLength={2500}/><div className="hint">{prompt.length}/2500 characters</div>
    <label>ASPECT RATIO</label><div className="choices">{(["16:9","9:16",...(mode==="image"?["1:1" as AspectRatio]:[])] as AspectRatio[]).map(v=><button type="button" key={v} className={aspectRatio===v?"chosen":""} onClick={()=>setAspectRatio(v)}>{v}</button>)}</div>
    {mode==="video"&&<><label>VIDEO DURATION</label><div className="choices">{(["6","8"] as Duration[]).map(v=><button type="button" key={v} className={duration===v?"chosen":""} onClick={()=>setDuration(v)}>{v} seconds</button>)}</div><label>REFERENCE IMAGE <span className="optional">OPTIONAL</span></label><label className="upload">{preview?<img src={preview} alt="Reference preview"/>:<><Upload size={18}/> Upload an image to guide your video</>}<input type="file" accept="image/*" onChange={e=>setFile(e.target.files?.[0]||null)}/></label></>}
    {error&&<p className="error">{error}</p>}<button className="generate" disabled={busy||!prompt.trim()}>{busy?<><LoaderCircle className="spin" size={17}/> Generating…</>:<><Sparkles size={17}/> Generate {mode==="video"?"Video":"Image"}</>}</button><p className="fine">Powered by Google AI · Your API key stays server-side. Image and video generation may incur Google charges.</p></form>
    <section className="panel preview"><div className="panel-title">02 / OUTPUT PREVIEW</div><div className="stage">{busy?<div><LoaderCircle className="spin" size={38}/><h3>Creating your media</h3><p>{status}</p></div>:media?<div className="result">{media.mode==="video"?<video src={media.url} controls autoPlay loop/>:<img src={media.url} alt={media.prompt}/>}<a className="download" href={media.mode==="video"?`/api/download?url=${encodeURIComponent(media.url)}`:media.url} download="pixora-output"> <Download size={15}/> Download</a></div>:<div className="placeholder"><div className="orb"><Sparkles size={35}/></div><h3>Your next masterpiece starts here</h3><p>Write a prompt, choose your format, and let AI do the rest.</p></div>}</div>{status&&!busy&&<p className="status">{status}</p>}</section></div>
    <section className="history"><div className="panel-title">YOUR CREATIONS <span>{history.length} ITEMS</span></div>{history.length===0?<p className="empty">Your generated images and videos will appear here.</p>:<div className="history-grid">{history.map(item=><button key={item.id} className="history-item" onClick={()=>setMedia(item)}>{item.mode==="video"?<video src={item.url}/>:<img src={item.url} alt={item.prompt}/>}<span>{item.mode.toUpperCase()}</span><p>{item.prompt}</p></button>)}</div>}</section>
    <footer>PIXORA AI © 2026 <span>CREATED FOR YOUR IMAGINATION · POWERED BY GOOGLE AI</span></footer></section></div>
  </main>;
}