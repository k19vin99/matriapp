import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { EyeOff, Heart, CalendarDays, Camera, BookHeart, Users, Ticket, LayoutDashboard, Plus, Search, Copy, ExternalLink, Check, X, Clock, MapPin, Image, MessageCircle, Music2, Settings, LogOut, ChevronRight, Sparkles, Upload, Trash2, Eye, ShieldCheck, ArrowLeft, Send, UserPlus, QrCode, Download } from 'lucide-react';
import './style.css';
import { supabase, supabaseConfigured } from './supabase';
import { loadPublicContent, loadAdminContent, resolveInvitation, submitInvitationRsvp, addInvitationGuest, saveInvitation, uploadPublicAsset, uploadWeddingMusic, uploadDedicationDataUrl, saveSetting } from './data';

const events={civil:{name:'Matrimonio civil',date:'2027-01-15T12:00:00-03:00',place:'Registro Civil La Granja',address:'Combarbalá 536',url:'https://maps.app.goo.gl/GtuRAnnFa8vmtgg97'},parcela:{name:'Ceremonia',date:'2027-01-15T14:30:00-03:00',place:'El Cerrillo Parcela 210 Lote A2',address:'El Cerrillo Parcela 210 Lote A2',url:'https://maps.app.goo.gl/NLxP5nXCvSooGMYG7'}};
const galleryPhotoKeys=Array.from({length:8},(_,index)=>`gallery${index+1}`);
const uid=()=>Math.random().toString(36).slice(2,10);
const CODE_CHARS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newInviteCode(existing=[]){let code='';do{const bytes=new Uint8Array(8);if(globalThis.crypto?.getRandomValues)globalThis.crypto.getRandomValues(bytes);else for(let i=0;i<8;i++)bytes[i]=Math.floor(Math.random()*256);code=Array.from(bytes,b=>CODE_CHARS[b%CODE_CHARS.length]).join('')}while(existing.some(g=>g.code?.toUpperCase()===code));return code}
const palettes=[{id:'champagne',name:'Champagne clásico',note:'Marfil, beige y dorado suave'},{id:'rose',name:'Rosa empolvado',note:'Rosa antiguo y crema'},{id:'sage',name:'Verde salvia',note:'Salvia, oliva y marfil'},{id:'burgundy',name:'Burdeos elegante',note:'Vino, blush y crema'},{id:'navy',name:'Azul noche y dorado',note:'Azul profundo y oro'}];
function App(){
 const [groups,setGroups]=useState([]); const [posts,setPosts]=useState([]); const [dedications,setDedications]=useState([]); const [dedicationsEnabled,setDedicationsEnabled]=useState(false); const [storyText,setStoryText]=useState('Todo comenzó con una historia que, sin saberlo, nos llevaría a construir una familia y un futuro juntos. Aprendimos a compartir sueños, desafíos y momentos que hoy forman parte de nuestra historia. La llegada de nuestros hijos transformó nuestra manera de mirar el mundo y multiplicó nuestro amor. Y hoy elegimos comenzar un nuevo capítulo rodeados de las personas que queremos.'); const [storyImage,setStoryImage]=useState(''); const [dedicationDraft,setDedicationDraft]=useState({name:'',message:'',image:''}); const [mobileMenu,setMobileMenu]=useState(false); const [now,setNow]=useState(Date.now());
 const [view,setView]=useState('lookup'); const [authChecking,setAuthChecking]=useState(true); const [showAdminPassword,setShowAdminPassword]=useState(false); const [adminSearch,setAdminSearch]=useState(''); const [admin,setAdmin]=useState(false); const [adminUser,setAdminUser]=useState(''); const [loginDraft,setLoginDraft]=useState({username:'',password:''}); const [loginError,setLoginError]=useState(''); const [theme,setTheme]=useState('champagne'); const [activeGroup,setActiveGroup]=useState(null); const [query,setQuery]=useState('');
 const [modal,setModal]=useState(false); const [editingId,setEditingId]=useState(null); const [draft,setDraft]=useState({name:'',contact:'',phone:'',guestNames:'',civil:false,parcela:true,civilMax:1,parcelaMax:1,allowCivil:false,allowParcela:false});
 const [postDraft,setPostDraft]=useState({title:'',body:'',audience:'all'}); const [toast,setToast]=useState('');
 const [tasks,setTasks]=useState([]); const [taskDraft,setTaskDraft]=useState({title:'',description:'',due:''});
 const defaultPhotos={
  login:'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=1800&q=85',
  invitation:'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1800&q=85',
  gallery1:'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=85',
  gallery2:'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=900&q=85',
  gallery3:'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=900&q=85',
  gallery4:'https://images.unsplash.com/photo-1529634597503-4396c9722e4b?auto=format&fit=crop&w=900&q=85',
  gallery5:'https://images.unsplash.com/photo-1519225421980-2972a0f4ab6b?auto=format&fit=crop&w=900&q=85',
  gallery6:'https://images.unsplash.com/photo-1544078751-58a7dc31c480?auto=format&fit=crop&w=900&q=85',
  gallery7:'https://images.unsplash.com/photo-1465495976277-4387d4b0e4a6?auto=format&fit=crop&w=900&q=85',
  gallery8:'https://images.unsplash.com/photo-1507504031003-b417219a0cf1?auto=format&fit=crop&w=900&q=85'
 };
 const [photos,setPhotos]=useState(defaultPhotos); const [musicUrl,setMusicUrl]=useState('');
 const inviteAudioRef=useRef(null); const homeAudioRef=useRef(null); const galleryTrackRefs=useRef([]); const [musicAutoplayBlocked,setMusicAutoplayBlocked]=useState(false); const [galleryActive,setGalleryActive]=useState([0,0]);
 useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t)},[]);
 const notify=(s)=>{setToast(s);setTimeout(()=>setToast(''),2500)};
 async function refreshPublicData(){
  if(!supabase)return;
  try{const data=await loadPublicContent();const savedPhotos={...(data.settings.photos||{})};delete savedPhotos.invitationBackground;if(['garden','flowers','champagne'].includes(savedPhotos.invitation))delete savedPhotos.invitation;setTheme(data.settings.theme||'champagne');setDedicationsEnabled(Boolean(data.settings.dedications_enabled));setPhotos({...defaultPhotos,...savedPhotos});setMusicUrl(data.music||'');setStoryText(data.story.story_text||'');setStoryImage(data.story.image_path||'');setPosts(data.posts||[])}catch(error){console.error('No se pudo cargar el contenido público:',error);}
 }
 async function refreshAdminData(){
  if(!supabase)return;
  try{const data=await loadAdminContent();setGroups(data.groups);setTasks(data.tasks);setDedications(data.dedications)}catch(error){console.error('No se pudo cargar la administración:',error);notify('No se pudieron cargar los datos de Supabase. Revisa las políticas RLS.');}
 }
 useEffect(()=>{
  if(!supabase){setAuthChecking(false);return}
  let alive=true;
  const handleSession=async(session)=>{
   if(!alive)return;
   if(session?.user){
    const {data:membership,error}=await supabase.from('wedding_admins').select('user_id').eq('user_id',session.user.id).maybeSingle();
    if(!alive)return;
    if(!error&&membership){setAdmin(true);setAdminUser(session.user.email||'Administrador');await refreshAdminData();if(alive)setView('admin')}
    else{setAdmin(false);setAdminUser('')}
   }else{setAdmin(false);setAdminUser('');setGroups([]);setTasks([]);setDedications([])}
   if(alive)setAuthChecking(false);
  };
  refreshPublicData();
  supabase.auth.getSession().then(({data:{session}})=>handleSession(session));
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{Promise.resolve().then(()=>handleSession(session));});
  return()=>{alive=false;subscription.unsubscribe()};
 },[]);
 useEffect(()=>{if(!admin&&['admin','preparativos','photos'].includes(view)){setView('lookup');setMobileMenu(false)}},[admin,view]);
 useEffect(()=>{
  if(!supabase)return;
  const channel=supabase.channel('matriapp-live-sync')
   .on('postgres_changes',{event:'*',schema:'public',table:'wedding_settings'},()=>refreshPublicData())
   .on('postgres_changes',{event:'*',schema:'public',table:'wedding_story'},()=>refreshPublicData())
   .on('postgres_changes',{event:'*',schema:'public',table:'wedding_updates'},()=>refreshPublicData())
   .subscribe();
  return()=>{supabase.removeChannel(channel)};
 },[]);
 useEffect(()=>{
  if(!supabase||!admin)return;
  const channel=supabase.channel('matriapp-admin-live-sync')
   .on('postgres_changes',{event:'*',schema:'public',table:'invitation_groups'},()=>refreshAdminData())
   .on('postgres_changes',{event:'*',schema:'public',table:'guests'},()=>refreshAdminData())
   .on('postgres_changes',{event:'*',schema:'public',table:'rsvps'},()=>refreshAdminData())
   .on('postgres_changes',{event:'*',schema:'public',table:'wedding_tasks'},()=>refreshAdminData())
   .on('postgres_changes',{event:'*',schema:'public',table:'wedding_dedications'},()=>refreshAdminData())
   .subscribe();
  return()=>{supabase.removeChannel(channel)};
 },[admin]);
 const group=groups.find(g=>g.id===activeGroup);
 const counts=useMemo(()=>{const out={};for(const e of ['civil','parcela']){const eligible=groups.flatMap(g=>g.guests.filter(p=>p.access.includes(e)));out[e]={invited:eligible.length,confirmed:eligible.filter(p=>p.rsvp[e]==='confirmed').length,pending:eligible.filter(p=>p.rsvp[e]==='pending'||!p.rsvp[e]).length,declined:eligible.filter(p=>p.rsvp[e]==='declined').length}}return out},[groups]);
 const days=Math.max(0,Math.ceil((new Date('2027-01-15T12:00:00')-new Date())/86400000));
 async function createGroup(e){
  e.preventDefault();
  const names=draft.guestNames.split(/\n|,/).map(n=>n.trim()).filter(Boolean);
  if(!draft.name.trim()){notify('Ingresa el nombre del grupo');return}
  if(!names.length){notify('Agrega al menos un nombre de invitado');return}
  const ev=[...(draft.civil?['civil']:[]),...(draft.parcela?['parcela']:[])];
  if(!ev.length){notify('Selecciona al menos un evento');return}
  const existing=groups.find(g=>g.id===editingId);
  const guests=names.map((name,index)=>{
   const old=existing?.guests.find(person=>person.name.trim().toLowerCase()===name.toLowerCase());
   const access=old?old.access.filter(code=>ev.includes(code)):ev;
   const finalAccess=access.length?access:ev;
   return {id:old?.id||null,full_name:name,guest_type:old?.kind||(index===0?'titular':'member'),events:finalAccess,rsvp:Object.fromEntries(finalAccess.map(code=>[code,old?.rsvp?.[code]||'pending']))};
  });
  const eventRules=ev.map(code=>{const assigned=guests.filter(person=>person.events.includes(code)).length;return {code,max_people:Math.max(assigned,Number(code==='civil'?draft.civilMax:draft.parcelaMax)||assigned),allow_additional_people:code==='civil'?draft.allowCivil:draft.allowParcela}});
  const code=existing?.code||newInviteCode(groups);
  try{
   await saveInvitation({id:editingId,code,name:draft.name.trim(),contact:draft.contact.trim()||names[0],phone:draft.phone,guests,eventRules});
   await refreshAdminData();notify(editingId?'Invitación actualizada':'Invitación creada correctamente');
  }catch(error){console.error(error);notify(error.message||'No se pudo guardar la invitación')}
  setModal(false);setEditingId(null);setDraft({name:'',contact:'',phone:'',guestNames:'',civil:false,parcela:true,civilMax:1,parcelaMax:1,allowCivil:false,allowParcela:false});
 }
 async function respondToInvitation(status){if(!group)return;try{const data=await submitInvitationRsvp(group.code,status);if(!data)throw new Error('No encontramos la invitación.');const updated=await resolveInvitation(group.code);if(updated)setGroups(old=>[updated,...old.filter(g=>g.id!==updated.id)]);setView('home');notify('Tu respuesta quedó registrada.')}catch(error){console.error(error);notify(error.message||'No se pudo registrar tu respuesta')}}
 function cancelAttendance(){respondToInvitation('declined')}
 function returnToLogin(){setActiveGroup(null);setQuery('');setAdminSearch('');setMobileMenu(false);setView('lookup');if(typeof history!=='undefined')history.replaceState({},'',location.pathname)}
 async function adminLogin(e){e.preventDefault();if(!supabaseConfigured||!supabase){setLoginError('Falta configurar Supabase. Revisa las variables de entorno.');return}setLoginError('');const {data,error}=await supabase.auth.signInWithPassword({email:loginDraft.username.trim().toLowerCase(),password:loginDraft.password});if(error){setLoginError('No fue posible iniciar sesión. Revisa tu correo y contraseña.');return}const {data:membership,error:membershipError}=await supabase.from('wedding_admins').select('user_id').eq('user_id',data.user.id).maybeSingle();if(membershipError||!membership){await supabase.auth.signOut();setLoginError('Esta cuenta no tiene permisos de administración.');return}setAdmin(true);setAdminUser(data.user.email||'Administrador');await refreshAdminData();setLoginDraft({username:'',password:''});setActiveGroup(null);setQuery('');setAdminSearch('');setView('admin');notify('Sesión iniciada correctamente')}
 function openAdmin(){if(activeGroup)return;if(admin){setAdminSearch('');setView('admin')}else{setLoginError('');setAdminSearch('');setView('admin-login')}}
 async function logoutAdmin(){if(supabase)await supabase.auth.signOut();setAdmin(false);setAdminUser('');setView('lookup');setActiveGroup(null);setQuery('');setAdminSearch('');notify('Sesión administrativa cerrada')}
 function editGroup(g){setEditingId(g.id);setDraft({name:g.name,contact:g.contact||'',phone:g.phone||'',guestNames:g.guests.map(person=>person.name).join('\n'),civil:g.events.includes('civil'),parcela:g.events.includes('parcela'),civilMax:g.max.civil||g.guests.length||1,parcelaMax:g.max.parcela||g.guests.length||1,allowCivil:!!g.allow.civil,allowParcela:!!g.allow.parcela});setModal(true)}
 async function deleteGroup(gid){const g=groups.find(x=>x.id===gid);if(g&&window.confirm(`¿Eliminar la invitación de ${g.name}? Esta acción no se puede deshacer.`)){const {error}=await supabase.from('invitation_groups').delete().eq('id',gid);if(error){notify(error.message||'No se pudo eliminar');return}await refreshAdminData();notify('Invitación eliminada')}}
 async function resetGroupRsvp(g){
  const guestIds = g.guests.map(person => person.id);

  if (!guestIds.length) {
    notify('Esta invitación no tiene integrantes.');
    return;
  }

  if (!window.confirm(
    `¿Reabrir la confirmación de ${g.name}?\n\nTodos sus integrantes podrán responder nuevamente.`
  )) return;

  try {
    const { error } = await supabase
      .from('rsvps')
      .update({ status: 'pending' })
      .in('guest_id', guestIds);

    if (error) throw error;

    await refreshAdminData();
    notify('Confirmación reabierta correctamente.');
  } catch (error) {
    console.error(error);
    notify(error.message || 'No se pudo reabrir la confirmación.');
  }
}
 async function addGuest(gid,name,event){const g=groups.find(x=>x.id===gid)||group;if(!g||!name.trim())return;try{await addInvitationGuest(g.code,name.trim(),event);const updated=await resolveInvitation(g.code);if(updated)setGroups(old=>[updated,...old.filter(item=>item.id!==updated.id)]);notify('Integrante agregado')}catch(error){notify(error.message||'No se pudo agregar el integrante')}}
 async function saveDedication(e){e.preventDefault();if(!dedicationDraft.message.trim())return;try{let imagePath=null;if(dedicationDraft.image)imagePath=await uploadDedicationDataUrl(dedicationDraft.image);const {error}=await supabase.from('wedding_dedications').insert({guest_name:dedicationDraft.name.trim().slice(0,160),message:dedicationDraft.message.trim(),image_path:imagePath,is_visible:true});if(error)throw error;setDedicationDraft({name:'',message:'',image:''});notify('¡Tu dedicatoria fue enviada! Muchas gracias ❤️');if(admin)await refreshAdminData()}catch(error){console.error(error);notify(error.message||'No se pudo enviar la dedicatoria')}}
 function readImage(file,callback){if(!file)return;const reader=new FileReader();reader.onload=()=>{const img=new window.Image();img.onload=()=>{const scale=Math.min(1,1400/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);callback(canvas.toDataURL('image/jpeg',0.78))};img.src=String(reader.result)};reader.readAsDataURL(file)}
 async function addTask(e){e.preventDefault();if(!taskDraft.title.trim())return;const {data:{user}}=await supabase.auth.getUser();const {error}=await supabase.from('wedding_tasks').insert({title:taskDraft.title.trim(),description:taskDraft.description.trim(),due_date:taskDraft.due||null,status:'pending',created_by:user?.id});if(error){notify(error.message||'No se pudo agregar la tarea');return}setTaskDraft({title:'',description:'',due:''});await refreshAdminData();notify('Tarea agregada')}
 async function updateTask(id,changes){const update={};if(changes.status)update.status=changes.status;if(changes.title)update.title=changes.title;if(changes.description!==undefined)update.description=changes.description;if(changes.due!==undefined)update.due_date=changes.due||null;const {error}=await supabase.from('wedding_tasks').update({...update,updated_at:new Date().toISOString()}).eq('id',id);if(error){notify(error.message||'No se pudo actualizar la tarea');return}await refreshAdminData()}
 async function deleteTask(id){const {error}=await supabase.from('wedding_tasks').delete().eq('id',id);if(error){notify(error.message||'No se pudo eliminar la tarea');return}await refreshAdminData()}
 async function changeTheme(value){setTheme(value);try{await saveSetting('theme',value)}catch(error){notify(error.message||'No se pudo guardar el tema')}}
 async function changeDedicationsEnabled(value){setDedicationsEnabled(value);try{await saveSetting('dedications_enabled',value)}catch(error){notify(error.message||'No se pudo cambiar la configuración')}}
 async function uploadPhoto(slot,file){if(!file)return;if(file.size>12*1024*1024){notify('La imagen debe pesar menos de 12 MB');return}try{const url=await uploadPublicAsset(file,'site');const next={...photos,[slot]:url};setPhotos(next);await saveSetting('photos',next);notify('Fotografía guardada en Supabase Storage')}catch(error){notify(error.message||'No se pudo subir la fotografía')}}
 async function restorePhoto(slot){const next={...photos,[slot]:defaultPhotos[slot]};setPhotos(next);try{await saveSetting('photos',next);notify('Fotografía predeterminada restaurada')}catch(error){notify(error.message||'No se pudo guardar la configuración')}}
 async function uploadMusic(file){if(!file)return;if(file.size>20*1024*1024){notify('La canción debe pesar menos de 20 MB');return}try{const url=await uploadWeddingMusic(file);await saveSetting('music',url);setMusicUrl(url);notify('Canción guardada en Supabase Storage y disponible para los invitados')}catch(error){console.error(error);notify(error.message||'No se pudo subir la canción')}}
 async function uploadStoryImage(file){if(!file)return;if(file.size>12*1024*1024){notify('La imagen debe pesar menos de 12 MB');return}try{const url=await uploadPublicAsset(file,'site');setStoryImage(url);const {error}=await supabase.from('wedding_story').upsert({id:true,story_text:storyText,image_path:url,updated_at:new Date().toISOString()});if(error)throw error;notify('Imagen de la historia guardada')}catch(error){notify(error.message||'No se pudo subir la imagen')}}
 async function saveStory(){const {error}=await supabase.from('wedding_story').upsert({id:true,story_text:storyText,image_path:storyImage||null,updated_at:new Date().toISOString()});if(error)notify(error.message||'No se pudo guardar la historia');else notify('Nuestra historia fue actualizada')}
 async function removeStoryImage(){setStoryImage('');const {error}=await supabase.from('wedding_story').upsert({id:true,story_text:storyText,image_path:null,updated_at:new Date().toISOString()});if(error)notify(error.message||'No se pudo actualizar la historia')}
 async function addPost(e){e.preventDefault();if(!postDraft.title.trim()||!postDraft.body.trim())return;const {data:{user}}=await supabase.auth.getUser();const {error}=await supabase.from('wedding_updates').insert({title:postDraft.title.trim(),body:postDraft.body.trim(),audience:postDraft.audience,created_by:user?.id});if(error){notify(error.message||'No se pudo publicar');return}setPostDraft({title:'',body:'',audience:'all'});await refreshPublicData();notify('Novedad publicada')}
 async function deletePost(id){const {error}=await supabase.from('wedding_updates').delete().eq('id',id);if(error){notify(error.message||'No se pudo eliminar la publicación');return}await refreshPublicData()}
 async function deleteDedication(id){const {error}=await supabase.from('wedding_dedications').delete().eq('id',id);if(error){notify(error.message||'No se pudo eliminar la dedicatoria');return}await refreshAdminData()}
 async function openInvite(code){try{const data=await resolveInvitation(code);if(data){setGroups(old=>[data,...old.filter(g=>g.id!==data.id)]);setActiveGroup(data.id);setAdmin(false);const answered=data.guests.length>0&&data.guests.every(person=>person.access.every(ev=>person.rsvp?.[ev]&&person.rsvp[ev]!=='pending'));setView(answered?'home':'invite')}else notify('No encontramos esa invitación. Revisa el código e inténtalo nuevamente.')}catch(error){console.error(error);notify(error.message||'No se pudo validar el código')}}
 function setInviteMusicStart(){
  const audio=inviteAudioRef.current;
  if(!audio)return;
  const target=34;
  if(Number.isFinite(audio.duration)&&audio.duration>target)audio.currentTime=target;
  else if(Number.isFinite(audio.duration))audio.currentTime=Math.max(0,audio.duration-0.1);
 }
 function playInviteMusic(){
  const audio=inviteAudioRef.current;
  if(!audio)return;
  if(audio.currentTime===0)setInviteMusicStart();
  const promise=audio.play();
  if(promise)promise.then(()=>setMusicAutoplayBlocked(false)).catch(()=>setMusicAutoplayBlocked(true));
 }
 function setHomeMusicStart(){
  const audio=homeAudioRef.current;
  if(!audio)return;
  const target=34;
  if(Number.isFinite(audio.duration)&&audio.duration>target)audio.currentTime=target;
  else if(Number.isFinite(audio.duration))audio.currentTime=Math.max(0,audio.duration-0.1);
 }
 function playHomeMusic(){
  const audio=homeAudioRef.current;
  if(!audio)return;
  if(audio.currentTime===0)setHomeMusicStart();
  const promise=audio.play();
  if(promise)promise.then(()=>setMusicAutoplayBlocked(false)).catch(()=>setMusicAutoplayBlocked(true));
 }
 function updateGalleryActive(groupIndex,track){
  if(!track)return;
  const maxScroll=Math.max(1,track.scrollWidth-track.clientWidth);
  const active=Math.min(3,Math.max(0,Math.round(track.scrollLeft/maxScroll*3)));
  setGalleryActive(current=>current[groupIndex]===active?current:current.map((value,index)=>index===groupIndex?active:value));
 }
 function scrollGalleryTo(groupIndex,photoIndex){
  const track=galleryTrackRefs.current[groupIndex];
  if(!track)return;
  const maxScroll=Math.max(0,track.scrollWidth-track.clientWidth);
  track.scrollTo({left:maxScroll*photoIndex/3,behavior:'smooth'});
  setGalleryActive(current=>current.map((value,index)=>index===groupIndex?photoIndex:value));
 }
 function copyLink(code){const url=location.origin+location.pathname+'?invite='+code;navigator.clipboard?.writeText(url);notify('Enlace de invitación copiado')}
 useEffect(()=>{const p=new URLSearchParams(location.search).get('invite');if(p)openInvite(p)},[]);
 useEffect(()=>{if(view!=='thanks')return;const timer=setTimeout(()=>{setActiveGroup(null);setQuery('');setView('lookup')},6000);return()=>clearTimeout(timer)},[view]);
 const navItems=[['home','Inicio',<LayoutDashboard size={18}/>],['admin','Invitados',<Users size={18}/>],['dedications','Dedicatorias',<MessageCircle size={18}/>],['story','Nuestra Historia',<BookHeart size={18}/>],['preparativos','Preparativos',<Check size={18}/>],['photos','Fotografías',<Camera size={18}/>]]; const go=(v)=>{setView(v==='invite-view'?'invite':v);setMobileMenu(false)};
 const Nav=()=> <aside className="sidebar"><div className="brand"><div className="brand-mark"><Heart size={20}/></div><div><b>Kevin & Damaris</b><small>Nuestra historia</small></div></div><div className="nav-label">MENÚ PRINCIPAL</div>{navItems.map(([v,label,ico])=><button key={v} className={view===v?'nav active':'nav'} onClick={()=>go(v)}>{ico}{label}</button>)}{admin&&<div className="sidebar-bottom"><div className="demo-tag"><span></span> Administrador: {adminUser}</div><button className="nav logout-nav" onClick={logoutAdmin}><LogOut size={16}/> Cerrar sesión</button><small>15 de enero de 2027</small></div>}</aside>;
 return <div data-theme={theme} className={`app-shell ${!admin?'guest-shell':''}`}>{admin&&<Nav/>}<main className="main"><header className="topbar">{admin&&<button className="mobile-menu-toggle" onClick={()=>setMobileMenu(v=>!v)} aria-label="Abrir menú"><span/><span/><span/></button>}<div className="mobile-brand"><Heart size={18}/> Kevin & Damaris</div><div className="top-right">{admin&&<span className="demo-pill">{adminUser}</span>}{activeGroup&&!admin?<button className="btn-light exit-invitation" onClick={returnToLogin}><LogOut size={16}/> Salir</button>:!admin?<button className="avatar" onClick={openAdmin} title="Administración">KD</button>:null}</div></header>{mobileMenu&&admin&&<nav className="mobile-nav">{navItems.map(([v,label,ico])=><button key={v} onClick={()=>go(v)}>{ico}{label}</button>)}{admin&&<button onClick={logoutAdmin}><LogOut size={17}/> Cerrar sesión</button>}</nav>}
  {view==='home'&&<><section className="hero"><div className="hero-copy"><span className="eyebrow"><Sparkles size={14}/> NOS CASAMOS</span><h1>Un día, mil<br/><i>recuerdos.</i></h1><p>Queremos compartir cada paso de esta historia contigo. Aquí encontrarás nuestra invitación y todos los detalles de nuestro gran día.</p><div className="hero-actions"><button className="btn-primary" onClick={()=>setView('invite')}>Ver invitación <ChevronRight size={17}/></button></div></div><div className="hero-art"><div className="sun"></div><div className="hero-script">K <span>&</span> D</div><div className="hero-date">15 · 01 · 2027</div><Heart className="hero-heart" size={22}/></div></section>
 <section className="countdown-grid">{(!group||group.events.includes('civil'))&&<CountdownCard title="Matrimonio civil" date={events.civil.date} place="12:00 · Registro Civil La Granja" now={now}/ >}{(!group||group.events.includes('parcela'))&&<CountdownCard title="Ceremonia" date={events.parcela.date} place="14:30 · El Cerrillo Parcela 210 Lote A2" now={now}/ >}</section>
 <section className="wedding-music panel">
  <div className="music-mark">
    <Music2 size={21}/>
  </div>
  <div className="music-copy">
    <span className="eyebrow">UNA CANCIÓN PARA COMPARTIR</span>
    <h2>Nuestra canción</h2>
    <p>Jóvenes eternamente</p>
    <audio
      key={musicUrl}
      ref={homeAudioRef}
      controls
      autoPlay
      playsInline
      preload="auto"
      src={musicUrl}
      onLoadedMetadata={setHomeMusicStart}
      onCanPlay={playHomeMusic}
      onPlay={()=>setMusicAutoplayBlocked(false)}
    >
      Tu navegador no permite reproducir este audio.
    </audio>
    {musicAutoplayBlocked&&<button type="button" className="btn-light music-autoplay-button" onClick={playHomeMusic}><Music2 size={16}/> Activar sonido</button>}
  </div>
  <Heart className="music-heart" size={18}/>
</section>
 <section className="section-head"><div><span className="eyebrow">TODO LO QUE NECESITAS</span><h2>Un espacio para compartir</h2></div></section><div className="feature-grid home-cards"><Feature icon={<Ticket/>} title="Invitación" desc="Revisa los detalles de tu invitación y los eventos a los que estás invitado." onClick={()=>setView('invite')}/><Feature icon={<MessageCircle/>} title="Dedicatorias" desc="Déjanos unas palabras y, si quieres, una fotografía." onClick={()=>setView('dedications')}/><Feature icon={<BookHeart/>} title="Nuestra Historia" desc="Conoce el camino que nos trajo hasta aquí." onClick={()=>setView('story')}/></div>
 <section className="event-details-grid">{(!group||group.events.includes('civil'))&&<EventDetails event="civil"/>}{(!group||group.events.includes('parcela'))&&<EventDetails event="parcela"/>}</section></>}
 {view==='admin-login'&&<section className="login-page admin-login-page"><div className="login-ornament"><ShieldCheck size={25}/></div><span className="eyebrow">ACCESO PRIVADO</span><h1>Administración</h1><p className="login-subtitle">Panel exclusivo para Kevin y Damaris</p>{!supabaseConfigured&&<p className="login-error">Configura las variables de Supabase para habilitar el acceso administrativo.</p>}<form onSubmit={adminLogin} className="login-form"><label htmlFor="admin-user">CORREO ELECTRÓNICO</label><input id="admin-user" type="email" autoCapitalize="none" autoCorrect="off" spellCheck="false" value={loginDraft.username} onChange={e=>setLoginDraft({...loginDraft,username:e.target.value})} placeholder="tu correo electrónico" autoComplete="username" required/><label htmlFor="admin-password">CONTRASEÑA</label><div className="password-field"><input id="admin-password" type={showAdminPassword?'text':'password'} value={loginDraft.password} onChange={e=>setLoginDraft({...loginDraft,password:e.target.value})} placeholder="Contraseña" autoComplete="current-password" required/><button type="button" className="password-toggle" onClick={()=>setShowAdminPassword(v=>!v)} aria-label={showAdminPassword?'Ocultar contraseña':'Mostrar contraseña'} title={showAdminPassword?'Ocultar contraseña':'Mostrar contraseña'}>{showAdminPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>{loginError&&<p className="login-error">{loginError}</p>}<button className="btn-primary" type="submit">Ingresar al panel <ChevronRight size={17}/></button></form><button className="text-btn" onClick={()=>setView('lookup')}>Volver al inicio</button><div className="login-foot"><Heart size={13}/> Kevin & Damaris · 2027</div></section>}
 {view==='lookup'&&<section className="login-page login-photo-page"><div className="login-photo-banner" style={{backgroundImage:`url("${photos.login}")`}} aria-hidden="true"/><div className="login-ornament"><span>K</span><Heart size={18}/><span>D</span></div><span className="eyebrow">15 DE ENERO DE 2027 · NOS CASAMOS</span><h1>Kevin <i>&</i> Damaris</h1><p className="login-subtitle">¡Nos casamos y queremos celebrarlo contigo!</p><div className="login-details"><div><CalendarDays size={18}/><span><b>15 de enero de 2027</b><small>Nuestro gran día</small></span></div><p>Estamos preparando un día muy especial para compartir con nuestros seres queridos. Ingresa el código que recibiste para descubrir tu invitación y confirmar tu asistencia.</p></div><form onSubmit={e=>{e.preventDefault();openInvite(query)}} className="login-form"><label htmlFor="invite-code">CÓDIGO DE INVITACIÓN</label><input id="invite-code" value={query} onChange={e=>setQuery(e.target.value.toUpperCase())} placeholder="Ingresa tu código" autoComplete="off"/><button className="btn-primary" type="submit">Ver mi invitación <ChevronRight size={17}/></button></form><div className="login-foot"><Heart size={13}/> Kevin & Damaris · 2027</div></section>}
 {view==='invite'&&group&&<section className="invite-page"><button className="back-btn" onClick={()=>{setView('lookup');setQuery('')}}><ArrowLeft size={16}/> Volver</button><div className="invite-card">
  <header className="invitation-opening">
   <span className="eyebrow">UNA INVITACIÓN ESPECIAL</span>
   <p>{group.events.includes('civil')&&group.events.includes('parcela')?'Tenemos el honor de invitarte a nuestro matrimonio civil y celebración simbólica.':group.events.includes('civil')?'Tenemos el honor de invitarte a nuestro matrimonio civil.':'Tenemos el honor de invitarte a nuestra ceremonia simbólica.'}</p>
   <h1>Kevin Céspedes &amp; Damaris Diaz</h1>
  </header>
 <div className="invite-photo-banner invitation-opening-photo" style={{backgroundImage:`url("${photos.invitation}")`}} aria-hidden="true"/>
 <section className="wedding-music panel">
  <div className="music-mark">
    <Music2 size={21}/>
  </div>
  <div className="music-copy">
    <span className="eyebrow">UNA CANCIÓN PARA COMPARTIR</span>
    <h2>Nuestra canción</h2>
    <p>Jóvenes eternamente</p>
    <audio
        key={musicUrl}
        ref={inviteAudioRef}
        controls
        autoPlay
        playsInline
        preload="auto"
        src={musicUrl}
        onLoadedMetadata={setInviteMusicStart}
        onCanPlay={playInviteMusic}
        onPlay={()=>setMusicAutoplayBlocked(false)}
        >
        Tu navegador no permite reproducir este audio.
        </audio>
    {musicAutoplayBlocked&&<button type="button" className="btn-light music-autoplay-button" onClick={playInviteMusic}><Music2 size={16}/> Activar sonido</button>}
  </div>
  <Heart className="music-heart" size={18}/>
</section>
<section className="invitation-story" aria-labelledby="invitation-story-title">
 <div className="section-head"><div><span className="eyebrow">NUESTRO CAMINO JUNTOS</span><h2 id="invitation-story-title">Nuestra historia</h2></div></div>
 <article className="invitation-story-card">
   {storyImage&&<img className="invitation-story-photo" src={storyImage} alt="Kevin y Damaris" loading="lazy"/>}
   <div className="invitation-story-text">
    {storyText.split('\n').filter(Boolean).map((paragraph,index)=><p key={index}>{paragraph}</p>)}
   </div>
  </article>
 </section>
 <section className="invitation-gallery" aria-labelledby="invitation-gallery-title">
  <div className="section-head"><div><span className="eyebrow">NUESTROS MOMENTOS</span><h2 id="invitation-gallery-title">Una historia en fotografías</h2></div></div>
  {[0,4].map((start,groupIndex)=><div className="invitation-gallery-group" key={start}>
   <div className="invitation-gallery-viewport">
    <div className="invitation-gallery-track" ref={node=>{galleryTrackRefs.current[groupIndex]=node}} onScroll={e=>updateGalleryActive(groupIndex,e.currentTarget)} role="group" aria-label={`Galería de fotografías ${groupIndex+1}`}>
     {galleryPhotoKeys.slice(start,start+4).map(key=><figure key={key}><img src={photos[key]} alt="Kevin y Damaris" loading="lazy"/></figure>)}
    </div>
   </div>
   <div className="gallery-dots" role="group" aria-label={`Selecciona una foto del bloque ${groupIndex+1}`}>{[0,1,2,3].map(photoIndex=><button type="button" key={photoIndex} className={`gallery-dot ${galleryActive[groupIndex]===photoIndex?'active':''}`} aria-label={`Ir a la foto ${start+photoIndex+1}`} aria-current={galleryActive[groupIndex]===photoIndex?'true':undefined} onClick={()=>scrollGalleryTo(groupIndex,photoIndex)}/>)}</div>
  </div>)}
 </section>
 <section className="invitation-witnesses" aria-label="Testigos"><span className="eyebrow">TESTIGOS</span><p><b>Sr. Ignacio Diaz</b><span>/</span><b>Sra. Anais Céspedes</b></p></section>
 <section className="invitation-countdowns" aria-label="Cuentas regresivas">
  {group.events.map(ev=><CountdownCard key={ev} title={events[ev].name} date={events[ev].date} place={events[ev].place} now={now}/>)}
 </section>
 <section className="invitation-events">
  <div className="section-head"><div><span className="eyebrow">DETALLES DEL DÍA</span><h2>Lo que incluye tu invitación</h2></div></div>
  <div className="event-list">{group.events.map(ev=><div className="event-row" key={ev}><div className="event-icon"><CalendarDays/></div><div><b>{events[ev].name}</b><small>{ev==='civil'?'12:00 horas · Registro Civil La Granja, Combarbalá 536':'14:30 horas · El Cerrillo Parcela 210 Lote A2'}</small><a className="map-link" href={events[ev].url} target="_blank" rel="noreferrer"><MapPin size={14}/> Ver ubicación</a></div><span className="included">Incluido</span></div>)}</div>
 </section>
 <section className="guest-editor">
  <div className="guest-title"><div><span className="eyebrow">INVITADOS</span><h3>{group.name}</h3></div><span className="count-label">{group.guests.length} {group.guests.length===1?'persona':'personas'}</span></div>
  {group.guests.map(p=><div className="guest-line" key={p.id}><div className="person-avatar">{p.name.charAt(0).toUpperCase()}</div><div className="person-info"><b>{p.name}</b><small>{p.kind==='titular'?'Invitado/a':p.kind==='child'?'Hijo/a':'Invitado/a'}</small></div></div>)}
 </section>
 <aside className="dress-code-note"><div className="dress-code-icon"><Sparkles size={19}/></div><div><span className="eyebrow">CÓDIGO DE VESTIMENTA</span><h4>Vestimenta formal</h4><p>Queremos celebrar este día con un toque elegante. También tendremos piscina disponible en la parcela, así que puedes traer tu traje de baño y una toalla para disfrutarla.</p></div></aside>
 {!(group.guests.length>0&&group.guests.every(p=>p.access.every(ev=>p.rsvp?.[ev]&&p.rsvp[ev]!=='pending')))&&<div className="rsvp-box group-rsvp"><span className="eyebrow">CONFIRMACIÓN DE ASISTENCIA</span><h3>¿Nos acompañarás?</h3><p className="muted">Por favor, confirma una sola respuesta para esta invitación.</p><div className="group-rsvp-actions"><button className={group.guests.some(p=>Object.values(p.rsvp).includes('confirmed'))?'choice yes selected':'choice yes'} onClick={()=>respondToInvitation('confirmed')}><Check size={16}/> Confirmar asistencia</button><button className={group.guests.length&&group.guests.every(p=>Object.values(p.rsvp).length&&Object.values(p.rsvp).every(v=>v==='declined'))?'choice no selected':'choice no'} onClick={()=>respondToInvitation('declined')}><X size={16}/> No asistiré</button></div><p className="rsvp-current">{group.guests.every(p=>p.access.every(ev=>p.rsvp[ev]==='declined'))?'Has indicado que no asistirás.':group.guests.some(p=>p.access.some(ev=>p.rsvp[ev]==='confirmed'))?'¡Gracias! Tu asistencia está confirmada.':'Aún no has confirmado tu asistencia.'}</p></div>}<div className="thanks-note"><Heart size={17}/> Gracias por ser parte de nuestra historia.</div></div></section>}
 {view==='invite'&&!group&&<section className="panel"><h2>Invitación no encontrada</h2><button className="btn-primary" onClick={()=>setView('lookup')}>Ingresar código</button></section>}
 {view==='thanks'&&<section className="login-page thanks-page"><div className="login-ornament"><Heart size={25}/></div><span className="eyebrow">KEVIN & DAMARIS · 15 DE ENERO DE 2027</span><h1>Gracias por <i>avisarnos.</i></h1><p className="login-subtitle">Lamentamos que no puedas acompañarnos, pero agradecemos mucho que nos hayas informado.</p><div className="thanks-message"><Heart size={20}/><p>Tu respuesta quedó registrada. Te enviamos un abrazo y esperamos compartir otro momento contigo pronto.</p></div><button className="btn-primary" onClick={returnToLogin}>Volver al acceso <ChevronRight size={17}/></button><div className="login-foot"><Heart size={13}/> Kevin & Damaris · 2027</div></section>}
 {view==='admin'&&admin&&<><div className="page-title"><div><span className="eyebrow">PANEL DE ADMINISTRACIÓN</span><h1>Invitados</h1><p>Administra familias, parejas, cupos y confirmaciones.</p></div><button className="btn-primary" onClick={()=>{setEditingId(null);setDraft({name:'',contact:'',phone:'',guestNames:'',civil:false,parcela:true,civilMax:1,parcelaMax:1,allowCivil:false,allowParcela:false});setModal(true)}}><Plus size={17}/> Nueva invitación</button></div><div className="stats-grid"><Stat label="Grupos invitados" value={groups.length} icon={<Users/>}/><Stat label="Invitados al civil" value={counts.civil.invited} icon={<CalendarDays/>}/><Stat label="Confirmados parcela" value={counts.parcela.confirmed} icon={<Check/>}/><Stat label="Respuestas pendientes" value={counts.civil.pending+counts.parcela.pending} icon={<Clock/>}/></div><section className="panel palette-panel"><div><span className="eyebrow">DISEÑO DEL MATRIMONIO</span><h2>Paleta de colores</h2><p className="muted">Solo los administradores pueden cambiar la apariencia del sitio.</p></div><div className="palette-options">{palettes.map(p=><button key={p.id} className={`palette-option ${theme===p.id?'selected':''}`} onClick={()=>changeTheme(p.id)}><span className={`swatches ${p.id}`}><i/><i/><i/><i/></span><b>{p.name}</b><small>{p.note}</small>{theme===p.id&&<span className="palette-check"><Check size={13}/> Activa</span>}</button>)}</div></section><div className="panel table-panel"><div className="table-head"><div><h2>Invitaciones</h2><p>Un acceso por pareja, familia o invitado individual.</p></div><div className="searchbox"><Search size={16}/><input value={adminSearch} onChange={e=>setAdminSearch(e.target.value)} placeholder="Buscar invitado..."/></div></div><div className="table-wrap"><table><thead><tr><th>Grupo / titular</th><th>Código</th><th>Integrantes</th><th>Eventos</th><th>Confirmaciones</th><th></th></tr></thead><tbody>{groups.filter(g=>(g.name+' '+g.code+' '+g.contact).toLowerCase().includes(adminSearch.toLowerCase())).map(g=><tr key={g.id}><td><b>{g.name}</b><small>{g.contact} · {g.phone||'Sin teléfono'}</small></td><td><span className="code-tag">{g.code}</span></td><td>{g.guests.length} personas</td><td><div className="event-tags">{g.events.map(e=><span key={e}>{e==='civil'?'Civil':'Ceremonia'}</span>)}</div></td><td><span className="status-tag">{g.guests.filter(p=>Object.values(p.rsvp).includes('confirmed')).length} confirmados</span></td><td><div className="row-actions"><button title="Editar invitación" onClick={()=>editGroup(g)}><Settings size={16}/></button><button title="Ver invitación" onClick={()=>{setActiveGroup(g.id);setView('invite')}}><Eye size={16}/></button><button title="Copiar enlace" onClick={()=>copyLink(g.code)}><Copy size={16}/></button><button
  title="Reabrir confirmación"
  onClick={()=>resetGroupRsvp(g)}
>
  <Clock size={16}/>
</button><button title="Eliminar invitación" onClick={()=>deleteGroup(g.id)}><Trash2 size={16}/></button></div></td></tr>)}</tbody></table></div></div><div className="two-stats"><div className="panel"><h3>Asistencia por evento</h3><Attendance label="Matrimonio civil" data={counts.civil}/><Attendance label="Ceremonia" data={counts.parcela}/></div><div className="panel"><h3>Accesos de prueba</h3><p className="muted">Usa cualquiera de estos códigos para probar la experiencia del invitado.</p>{groups.map(g=><button className="demo-code" key={g.id} onClick={()=>{setActiveGroup(g.id);setView('invite')}}><span>{g.name}</span><b>{g.code}</b><ChevronRight size={15}/></button>)}</div></div></>}
 {view==='preparativos'&&admin&&<><div className="page-title"><div><span className="eyebrow">ORGANIZACIÓN DEL MATRIMONIO</span><h1>Preparativos</h1><p>Organiza las tareas y lleva el seguimiento de cada pendiente.</p></div></div><section className="panel"><div className="task-progress-head"><b>Progreso general</b><span>{tasks.filter(t=>t.status==='done').length} de {tasks.length} tareas listas</span></div><div className="progress task-progress"><span style={{width:(tasks.length?tasks.filter(t=>t.status==='done').length/tasks.length*100:0)+'%'}}/></div><form className="task-form" onSubmit={addTask}><h3>Agregar tarea</h3><input required placeholder="Ej. Confirmar fotógrafo" value={taskDraft.title} onChange={e=>setTaskDraft({...taskDraft,title:e.target.value})}/><textarea placeholder="Descripción (opcional)" value={taskDraft.description} onChange={e=>setTaskDraft({...taskDraft,description:e.target.value})}/><label>Fecha límite (opcional)<input type="date" value={taskDraft.due} onChange={e=>setTaskDraft({...taskDraft,due:e.target.value})}/></label><button className="btn-primary"><Plus size={16}/> Agregar tarea</button></form></section><div className="task-list">{tasks.map(t=><article className="panel task-item" key={t.id}><div className="task-main"><div><h3>{t.title}</h3>{t.description&&<p>{t.description}</p>}{t.due&&<small>Fecha límite: {new Date(t.due+'T12:00:00').toLocaleDateString('es-CL')}</small>}</div><button className="delete-post" onClick={()=>deleteTask(t.id)}><Trash2 size={14}/> Eliminar</button></div><label className="task-status">Estado<select value={t.status} onChange={e=>updateTask(t.id,{status:e.target.value})}><option value="pending">Pendiente</option><option value="progress">En proceso</option><option value="done">Listo</option></select></label></article>)}</div></>}
 {view==='photos'&&admin&&<><div className="page-title"><div><span className="eyebrow">PERSONALIZACIÓN</span><h1>Fotografías</h1><p>Cambia las imágenes que ven tus invitados.</p></div></div>
  <div className="photo-admin-grid"><section className="panel photo-admin-card"><h3>Foto principal de la invitación</h3><p>Esta fotografía aparece después del texto de invitación y antes de la canción.</p><img src={photos.invitation} alt="Foto principal de la invitación"/><label className="upload-label"><Upload size={16}/> Cambiar fotografía<input type="file" accept="image/*" onChange={e=>uploadPhoto('invitation',e.target.files?.[0])}/></label><button className="text-btn" onClick={()=>restorePhoto('invitation')}>Restaurar fotografía predeterminada</button></section>{[['login','Portada / ingreso del código','Imagen de fondo de la página pública'],...galleryPhotoKeys.map((key,index)=>[key,`Galería ${index+1}`,`Fotografía ${index+1} de la invitación`])].map(([key,title,desc])=><section className="panel photo-admin-card" key={key}><h3>{title}</h3><p>{desc}</p><img src={photos[key]} alt={title}/><label className="upload-label"><Upload size={16}/> Subir fotografía<input type="file" accept="image/*" onChange={e=>uploadPhoto(key,e.target.files?.[0])}/></label><button className="text-btn" onClick={()=>restorePhoto(key)}>Restaurar fotografía predeterminada</button></section>)}</div><section className="panel music-admin-card"><div className="music-mark"><Music2 size={21}/></div><div><span className="eyebrow">MÚSICA DEL MATRIMONIO</span><h2>Jóvenes eternamente</h2><p>Sube o reemplaza la canción que aparecerá en Inicio para los invitados que hayan confirmado su asistencia.</p>{musicUrl&&<p className="music-current"><Check size={15}/> Hay una canción publicada.</p>}<label className="upload-label"><Upload size={16}/> {musicUrl?'Reemplazar canción':'Subir canción'}<input type="file" accept="audio/mpeg,.mpeg,.mp3" onChange={e=>uploadMusic(e.target.files?.[0])}/></label><small className="field-help">Formato MPEG/MP3 · Máximo 20 MB. El archivo se almacena en Supabase Storage.</small></div></section><p className="photo-storage-note">Las fotografías y la canción se guardan en Supabase Storage y se comparten con los invitados.</p></>}
 {view==='news'&&<><div className="page-title"><div><span className="eyebrow">DIARIO DE LOS PREPARATIVOS</span><h1>Novedades</h1><p>Compartiremos noticias, fotografías y avances del matrimonio.</p></div>{admin&&<span className="admin-note"><ShieldCheck size={15}/> Vista administrador</span>}</div>{admin&&<form className="panel publish-form" onSubmit={addPost}><h3>Publicar una novedad</h3><input placeholder="Título de la publicación" value={postDraft.title} onChange={e=>setPostDraft({...postDraft,title:e.target.value})}/><textarea placeholder="Cuéntales qué estamos preparando..." value={postDraft.body} onChange={e=>setPostDraft({...postDraft,body:e.target.value})}/><div className="form-bottom"><select value={postDraft.audience} onChange={e=>setPostDraft({...postDraft,audience:e.target.value})}><option value="all">Todos los invitados</option><option value="civil">Solo invitados al civil</option><option value="parcela">Invitados a la parcela</option></select><button className="btn-primary"><Send size={15}/> Publicar</button></div></form>}<div className="feed">{posts.map(p=><PostCard key={p.id} post={p} admin={admin} onDelete={()=>deletePost(p.id)}/>)}</div><button className="btn-light return-home" onClick={()=>setView('home')}><ArrowLeft size={16}/> Volver al home</button></>}
 {view==='story'&&<><div className="story-hero"><span className="eyebrow">UN CAMINO COMPARTIDO</span><h1>Nuestra <i>historia</i></h1><p>Hay historias que se construyen con pequeños momentos, decisiones y mucho amor.</p></div><section className="story-content panel">{storyImage&&<img className="story-photo" src={storyImage} alt="Nuestra historia"/>}{storyText.split('\n').filter(Boolean).map((paragraph,i)=><p key={i}>{paragraph}</p>)}</section>{admin&&<section className="panel story-editor"><h3>Editar Nuestra Historia</h3><textarea rows="7" value={storyText} onChange={e=>setStoryText(e.target.value)} onBlur={saveStory} placeholder="Escribe nuestra historia..."/><label className="upload-label"><Upload size={16}/> Agregar o cambiar imagen<input type="file" accept="image/*" onChange={e=>uploadStoryImage(e.target.files?.[0])}/></label>{storyImage&&<button className="text-btn" onClick={removeStoryImage}>Quitar imagen</button>}</section>}<button className="btn-light return-home" onClick={()=>setView('home')}><ArrowLeft size={16}/> Volver al home</button></>}
 {view==='dedications'&&<><div className="page-title"><div><span className="eyebrow">PALABRAS QUE ACOMPAÑAN</span><h1>Dedicatorias</h1><p>Un mensaje especial para Kevin y Damaris.</p></div></div>{dedicationsEnabled?<form className="panel dedication-form" onSubmit={saveDedication}><label>Tu nombre<input value={dedicationDraft.name} onChange={e=>setDedicationDraft({...dedicationDraft,name:e.target.value})} placeholder="Nombre y apellido"/></label><label>Dedicatoria<textarea required rows="5" value={dedicationDraft.message} onChange={e=>setDedicationDraft({...dedicationDraft,message:e.target.value})} placeholder="Escribe aquí tus buenos deseos para los novios..."/></label><label className="upload-label"><Upload size={16}/> Adjuntar una fotografía (opcional)<input type="file" accept="image/*" onChange={e=>readImage(e.target.files?.[0],image=>setDedicationDraft(d=>({...d,image})))}/></label>{dedicationDraft.image&&<img className="dedication-preview" src={dedicationDraft.image} alt="Vista previa"/>}<button className="btn-primary" type="submit"><Send size={16}/> Enviar dedicatoria</button></form>:<div className="panel dedication-closed"><Heart size={28}/><h3>Pronto podrás dejarnos tu dedicatoria</h3><p>Esta sección estará disponible más cerca de nuestro matrimonio.</p></div>}{admin&&<section className="panel admin-dedications"><div className="admin-section-head"><div><h2>Dedicatorias recibidas</h2><p className="muted">Solo visibles para los administradores.</p></div><label className="toggle-line"><input type="checkbox" checked={dedicationsEnabled} onChange={e=>changeDedicationsEnabled(e.target.checked)}/> Habilitar dedicatorias</label></div>{dedications.length?dedications.map(d=><article className="dedication-item" key={d.id}><b>{d.name||'Invitado'}</b><p>{d.message}</p>{d.image&&<img src={d.image} alt="Foto adjunta a dedicatoria"/>}<small>{new Date(d.date).toLocaleString('es-CL')}</small><button className="delete-post" onClick={()=>deleteDedication(d.id)}><Trash2 size={14}/> Eliminar</button></article>):<p className="muted">Todavía no hay dedicatorias.</p>}</section>}<button className="btn-light return-home" onClick={()=>setView('home')}><ArrowLeft size={16}/> Volver al home</button></>}

 </main>{modal&&<div className="modal-backdrop" onClick={()=>setModal(false)}><form className="modal" onClick={e=>e.stopPropagation()} onSubmit={createGroup}><div className="modal-head"><div><span className="eyebrow">NUEVA INVITACIÓN</span><h2>{editingId?'Editar invitación':'Crear grupo invitado'}</h2></div><button type="button" className="icon-btn" onClick={()=>{setModal(false);setEditingId(null)}}><X/></button></div><label>Nombre del grupo<input required placeholder="Invitado / Pareja" value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label>Invitados<textarea required rows="3" placeholder="Nombre Invitado (uno por línea)" value={draft.guestNames} onChange={e=>setDraft({...draft,guestNames:e.target.value})}/><small className="field-help">Escribe el nombre de cada persona que recibirá esta invitación, uno por línea.</small></label><label>Nombre del contacto titular<input placeholder="Nombre de contacto" value={draft.contact} onChange={e=>setDraft({...draft,contact:e.target.value})}/></label><label>Teléfono / WhatsApp<input placeholder="+56 9..." value={draft.phone} onChange={e=>setDraft({...draft,phone:e.target.value})}/></label><div className="modal-section"><b>Eventos incluidos</b><label className="checkline"><input type="checkbox" checked={draft.civil} onChange={e=>setDraft({...draft,civil:e.target.checked})}/> Matrimonio civil</label><label className="checkline"><input type="checkbox" checked={draft.parcela} onChange={e=>setDraft({...draft,parcela:e.target.checked})}/> Ceremonia</label></div><div className="modal-section"><b>Cupos máximos por evento</b><div className="capacity-grid"><label>Civil<input type="number" min="0" value={draft.civilMax} onChange={e=>setDraft({...draft,civilMax:e.target.value})} disabled={!draft.civil}/></label><label>Parcela<input type="number" min="0" value={draft.parcelaMax} onChange={e=>setDraft({...draft,parcelaMax:e.target.value})} disabled={!draft.parcela}/></label></div><label className="checkline"><input type="checkbox" checked={draft.allowCivil} disabled={!draft.civil} onChange={e=>setDraft({...draft,allowCivil:e.target.checked})}/> Permitir integrantes adicionales en el civil</label><label className="checkline"><input type="checkbox" checked={draft.allowParcela} disabled={!draft.parcela} onChange={e=>setDraft({...draft,allowParcela:e.target.checked})}/> Permitir integrantes adicionales en la parcela</label></div><div className="modal-actions"><button type="button" className="btn-light" onClick={()=>{setModal(false);setEditingId(null)}}>Cancelar</button><button className="btn-primary"><Plus size={16}/> {editingId?'Guardar cambios':'Crear invitación'}</button></div></form></div>}{toast&&<div className="toast"><Check size={16}/>{toast}</div>}</div>
}

function CountdownCard({title,date,place,now}){const diff=Math.max(0,new Date(date).getTime()-now);const days=Math.floor(diff/86400000),hours=Math.floor(diff%86400000/3600000),minutes=Math.floor(diff%3600000/60000),seconds=Math.floor(diff%60000/1000);return <article className="countdown-card"><span className="eyebrow">CUENTA REGRESIVA</span><h2>{title}</h2><div className="countdown-units">{[[days,'Días'],[hours,'Horas'],[minutes,'Min'],[seconds,'Seg']].map(([v,l])=><div key={l}><b>{String(v).padStart(2,'0')}</b><small>{l}</small></div>)}</div><p>{place}</p></article>}
function EventDetails({event}){const e=events[event];return <article className="event-detail panel"><span className="eyebrow">15 DE ENERO DE 2027</span><h3>{e.name}</h3><p><Clock size={16}/> {event==='civil'?'12:00 horas':'14:30 horas'}</p><p><MapPin size={16}/> {e.place}<br/><small>{e.address}</small></p><a className="btn-primary map-button" href={e.url} target="_blank" rel="noreferrer"><MapPin size={16}/> Ver ubicación</a></article>}
function Feature({icon,title,desc,onClick}){return <button className="feature-card" onClick={onClick}><div className="feature-icon">{icon}</div><h3>{title}</h3><p>{desc}</p><ChevronRight className="feature-arrow" size={17}/></button>}
function Stat({label,value,icon}){return <div className="stat-card"><div className="stat-icon">{icon}</div><div><b>{value}</b><small>{label}</small></div></div>}
function Attendance({label,data}){const pct=data.invited?Math.round(data.confirmed/data.invited*100):0;return <div className="attendance"><div className="attendance-top"><b>{label}</b><span>{data.confirmed}/{data.invited} confirmados</span></div><div className="progress"><span style={{width:pct+'%'}}/></div><small>{data.pending} pendientes · {data.declined} no asistirán</small></div>}
function PostCard({post,admin,onDelete}){return <article className="post-card"><div className="post-image"><div className="post-image-mark"><Heart size={30}/><span>K & D</span></div><span className="post-audience">{post.audience==='all'?'Todos':post.audience==='civil'?'Civil':'Ceremonia'}</span></div><div className="post-content"><span className="post-date"><CalendarDays size={13}/> {new Date(post.date+'T12:00:00').toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric'})}</span><h3>{post.title}</h3><p>{post.body}</p>{admin&&<button className="delete-post" onClick={onDelete}><Trash2 size={14}/> Eliminar publicación</button>}</div></article>}
function AddGuest({group,onAdd}){const [name,setName]=useState('');const [event,setEvent]=useState(group.events.includes('parcela')?'parcela':group.events[0]);const [open,setOpen]=useState(false);const count=group.guests.filter(p=>p.access.includes(event)).length;const allowed=group.allow[event]&&(group.max[event]||0)>count;return <div className="add-guest">{open?<form onSubmit={e=>{e.preventDefault();onAdd(group.id,name,event);setName('');setOpen(false)}}><h4><UserPlus size={17}/> Agregar integrante autorizado</h4><input value={name} onChange={e=>setName(e.target.value)} placeholder="Nombre del hijo o acompañante"/><select value={event} onChange={e=>setEvent(e.target.value)}>{group.events.map(ev=><option value={ev} key={ev}>{events[ev].name}</option>)}</select><div className="add-actions"><button type="button" className="btn-light" onClick={()=>setOpen(false)}>Cancelar</button><button className="btn-primary" disabled={!allowed||!name.trim()}>Agregar</button></div><small>{allowed?`Cupos disponibles: ${(group.max[event]||0)-count}`:'No hay cupos adicionales disponibles para este evento.'}</small></form>:<button className="add-guest-trigger" onClick={()=>setOpen(true)}><UserPlus size={16}/> ¿Necesitas agregar un hijo o acompañante? <ChevronRight size={16}/></button>}</div>}
function Story({date,title,text}){return <div className="timeline-item"><div className="timeline-dot"><Heart size={13}/></div><div><span className="eyebrow">{date}</span><h3>{title}</h3><p>{text}</p></div></div>}

createRoot(document.getElementById('root')).render(<App/>);
