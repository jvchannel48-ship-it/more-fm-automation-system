'use client'
import {useEffect,useRef,useState} from 'react'

type RoutePoint={lat:number;lon:number;at:number}
declare global{interface Window{L?:any}}

export default function LiveMap({points}:{points:RoutePoint[]}){
 const container=useRef<HTMLDivElement>(null)
 const map=useRef<any>(null)
 const route=useRef<any>(null)
 const startMarker=useRef<any>(null)
 const currentMarker=useRef<any>(null)
 const userMarker=useRef<any>(null)
 const latest=useRef(points)
 const [mapStatus,setMapStatus]=useState('Loading real street map…')
 const [locating,setLocating]=useState(false)
 latest.current=points

 useEffect(()=>{
  let cancelled=false
  let script=document.querySelector<HTMLScriptElement>('script[data-leaflet]')
  const cssHref='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
  if(!document.querySelector('link[data-leaflet]')){
   const link=document.createElement('link');link.rel='stylesheet';link.href=cssHref;link.dataset.leaflet='true';document.head.appendChild(link)
  }
  const start=()=>{
   if(cancelled||!container.current||!window.L||map.current)return
   const L=window.L
   const last=latest.current[latest.current.length-1]
   const instance=L.map(container.current,{zoomControl:true,scrollWheelZoom:true,preferCanvas:true})
   map.current=instance
   instance.setView(last?[last.lat,last.lon]:[13.62,123.18],last?15:12)
   L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:19,
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>',
    crossOrigin:true
   }).addTo(instance)
   L.control.scale({metric:true,imperial:true,position:'bottomleft'}).addTo(instance)
   instance.on('load',()=>setMapStatus('Real map loaded · streets, roads and place labels'))
   instance.on('tileerror',()=>setMapStatus('Map tiles could not load. Check your internet connection.'))
   instance.whenReady(()=>{if(!cancelled){setMapStatus('Real street map ready');updateRoute(instance,latest.current,L,startMarker,currentMarker,route)}})
  }
  if(window.L)start()
  else if(script)script.addEventListener('load',start,{once:true})
  else{
   script=document.createElement('script');script.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';script.dataset.leaflet='true';script.onload=start;script.onerror=()=>setMapStatus('Map library could not load. Check your internet connection.');document.head.appendChild(script)
  }
  return()=>{cancelled=true;if(script)script.removeEventListener('load',start);map.current?.remove();map.current=null;route.current=null;startMarker.current=null;currentMarker.current=null;userMarker.current=null}
 },[])

 useEffect(()=>{
  if(map.current&&window.L)updateRoute(map.current,points,window.L,startMarker,currentMarker,route)
 },[points])

 const locateMe=()=>{
  if(!navigator.geolocation){setMapStatus('Location is not supported by this browser.');return}
  setLocating(true);setMapStatus('Finding your current location…')
  navigator.geolocation.getCurrentPosition(position=>{
   const {latitude,longitude}=position.coords
   if(map.current&&window.L){
    const L=window.L
    map.current.setView([latitude,longitude],16,{animate:true})
    if(userMarker.current)userMarker.current.setLatLng([latitude,longitude])
    else userMarker.current=L.marker([latitude,longitude],{title:'Your current location'}).addTo(map.current).bindPopup('Your current location')
    userMarker.current.openPopup()
    setMapStatus('Your current location is shown on the map.')
   }
   setLocating(false)
  },error=>{
   setMapStatus(error.code===1?'Location permission was denied. Allow location access in your browser.':'Unable to get your location. Check GPS and try again.')
   setLocating(false)
  },{enableHighAccuracy:true,timeout:15000,maximumAge:10000})
 }

 return <div className="relative h-full min-h-[390px] w-full overflow-hidden rounded-xl bg-slate-200">
  <div ref={container} className="absolute inset-0 z-0" style={{minHeight:390}}/>
  <button type="button" onClick={locateMe} disabled={locating} className="absolute right-3 top-3 z-[500] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-lg disabled:opacity-60">{locating?'Locating…':'My Location'}</button>
  <div className="pointer-events-none absolute left-3 top-3 z-[400] max-w-[65%] rounded-lg bg-white/95 px-3 py-2 text-[11px] font-semibold text-slate-900 shadow">{mapStatus}</div>
 </div>
}

function updateRoute(instance:any,points:RoutePoint[],L:any,startMarker:any,currentMarker:any,route:any){
 const coordinates=points.map(p=>[p.lat,p.lon] as [number,number])
 if(route.current){route.current.setLatLngs(coordinates)}
 else if(coordinates.length>1){route.current=L.polyline(coordinates,{color:'#087fbd',weight:6,opacity:.9,lineCap:'round',lineJoin:'round'}).addTo(instance)}
 if(!coordinates.length){if(startMarker.current){instance.removeLayer(startMarker.current);startMarker.current=null}if(currentMarker.current){instance.removeLayer(currentMarker.current);currentMarker.current=null}return}
 const first=coordinates[0],last=coordinates[coordinates.length-1]
 if(!startMarker.current)startMarker.current=L.marker(first,{title:'Trip start'}).addTo(instance).bindPopup('Trip start')
 else startMarker.current.setLatLng(first)
 if(coordinates.length>1){
  if(!currentMarker.current)currentMarker.current=L.marker(last,{title:'Latest GPS position'}).addTo(instance).bindPopup('Latest GPS position')
  else currentMarker.current.setLatLng(last)
 }else if(currentMarker.current){instance.removeLayer(currentMarker.current);currentMarker.current=null}
 if(coordinates.length===1)instance.setView(last,15)
}
