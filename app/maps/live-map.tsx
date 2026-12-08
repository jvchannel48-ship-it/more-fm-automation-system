'use client'
import {useEffect,useRef} from 'react'

type RoutePoint={lat:number;lon:number;at:number}
declare global{interface Window{maplibregl?:any}}

export default function LiveMap({points}:{points:RoutePoint[]}){
 const container=useRef<HTMLDivElement>(null)
 const map=useRef<any>(null)
 const route=useRef<any>(null)
 const markers=useRef<any[]>([])
 const latest=useRef(points)
 latest.current=points

 useEffect(()=>{
  let cancelled=false
  let script=document.querySelector<HTMLScriptElement>('script[data-maplibre]')
  const cssHref='https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl.css'
  if(!document.querySelector('link[data-maplibre]')){
   const link=document.createElement('link');link.rel='stylesheet';link.href=cssHref;link.dataset.maplibre='true';document.head.appendChild(link)
  }
  const start=()=>{
   if(cancelled||!container.current||!window.maplibregl||map.current)return
   const lib=window.maplibregl
   const last=latest.current[latest.current.length-1]
   const center=last?[last.lon,last.lat]:[123.18,13.62]
   const instance=new lib.Map({container:container.current,style:'https://tiles.openfreemap.org/styles/liberty',center,zoom:last?15:11,pitch:55,bearing:-12,antialias:true,attributionControl:true})
   map.current=instance
   instance.addControl(new lib.NavigationControl({visualizePitch:true}),'top-right')
   instance.addControl(new lib.GeolocateControl({positionOptions:{enableHighAccuracy:true},trackUserLocation:true,showUserHeading:true}),'top-right')
   instance.on('load',()=>{
    if(cancelled)return
    try{
     instance.addSource('ysfm-route',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[]}}})
     instance.addLayer({id:'ysfm-route-line',type:'line',source:'ysfm-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#06b6d4','line-width':6,'line-opacity':.95}})
     const layers=instance.getStyle().layers||[]
     const label=layers.find((l:any)=>l.type==='symbol'&&l.layout&&l.layout['text-field'])?.id
     if(!instance.getSource('ysfm-buildings')){
      instance.addSource('ysfm-buildings',{type:'vector',url:'https://tiles.openfreemap.org/planet'})
      instance.addLayer({id:'ysfm-3d-buildings',source:'ysfm-buildings','source-layer':'building',type:'fill-extrusion',minzoom:14,filter:['!=',['get','hide_3d'],true],paint:{'fill-extrusion-color':['interpolate',['linear'],['coalesce',['get','render_height'],10],0,'#a8b6c7',80,'#7894b5',250,'#526b91'],'fill-extrusion-height':['interpolate',['linear'],['zoom'],14,0,16,['coalesce',['get','render_height'],10]],'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':.86}},label)
     }
     updateRoute(instance,latest.current,lib)
    }catch{}
   })
  }
  if(window.maplibregl)start()
  else if(script)script.addEventListener('load',start,{once:true})
  else{
   script=document.createElement('script');script.src='https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl.js';script.dataset.maplibre='true';script.onload=start;script.onerror=()=>{if(container.current)container.current.dataset.error='true'};document.head.appendChild(script)
  }
  return()=>{cancelled=true;if(script)script.removeEventListener('load',start);map.current?.remove();map.current=null;markers.current=[]}
 },[])

 useEffect(()=>{if(map.current&&map.current.isStyleLoaded())updateRoute(map.current,points,window.maplibregl)},[points])

 return <div className="relative h-full min-h-[390px] w-full bg-slate-900">
  <div ref={container} className="absolute inset-0"/>
  <div className="pointer-events-none absolute left-3 top-3 rounded-xl border border-white/15 bg-slate-950/85 px-3 py-2 text-[11px] font-semibold text-white shadow-lg backdrop-blur">LIVE MAP · 3D BUILDINGS · PLACE NAMES</div>
  <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-slate-950/80 px-2 py-1 text-[10px] text-white/80">Map data © OpenStreetMap contributors · OpenFreeMap</div>
 </div>
}

function updateRoute(instance:any,points:RoutePoint[],lib:any){
 const source=instance.getSource('ysfm-route')
 if(source)source.setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:points.map(p=>[p.lon,p.lat])}})
 ;(instance.__ysfmMarkers||[]).forEach((marker:any)=>marker.remove())
 instance.__ysfmMarkers=[]
 if(points.length){
  const first=points[0],last=points[points.length-1]
  const start=document.createElement('div');start.className='rounded-full border-2 border-white bg-emerald-500 shadow-lg';start.style.width='16px';start.style.height='16px';start.title='Trip start'
  const end=document.createElement('div');end.className='rounded-full border-2 border-white bg-orange-500 shadow-lg';end.style.width='18px';end.style.height='18px';end.title='Latest GPS position'
  instance.__ysfmMarkers.push(new lib.Marker({element:start}).setLngLat([first.lon,first.lat]).addTo(instance))
  if(points.length>1)instance.__ysfmMarkers.push(new lib.Marker({element:end}).setLngLat([last.lon,last.lat]).addTo(instance))
  if(points.length===1)instance.easeTo({center:[last.lon,last.lat],zoom:15,duration:700})
 }
}
