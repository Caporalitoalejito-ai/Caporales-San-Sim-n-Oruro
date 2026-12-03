import { FormEvent, useEffect, useMemo, useState } from 'react'
import { supabase, isConfigured } from './supabase'
import { Users, ClipboardList, MapPin, LogOut, ShieldCheck, UserPlus, RefreshCw } from 'lucide-react'

type Profile = { id:string; full_name:string; filial:string|null; role:'general_admin'|'filial_coordinator'|'member'; }
type RequestRow = {
  id:string; full_name:string; dni:string; signature_name:string; birth_date:string; clothing_size:string;
  phone:string; enrollment_date:string; filial:string; dance_group:string; dance_position:string;
  is_minor:boolean; guardian_name:string|null; guardian_dni:string|null; guardian_phone:string|null;
  guardian_relationship:string|null; guardian_signature:string|null; guardian_authorized:boolean;
  status:'pending'|'approved'|'rejected'; created_at:string;
}
const filiales = ['Madrid','Bilbao','Valencia','Barcelona']
const groups:Record<string,string[]> = {
  'Tropa de Varones':['Guía','Primera fila','Tropa'],
  'Bloque de Cholitas':['Guía','Primera fila','Bloque'],
  'Filas de Figuras':['Guía','Primera fila','Bloque']
}

export default function App() {
  const [session,setSession] = useState<any>(null)
  const [profile,setProfile] = useState<Profile|null>(null)
  const [requests,setRequests] = useState<RequestRow[]>([])
  const [tab,setTab] = useState<'overview'|'requests'|'register'>('overview')
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  const [loginMode,setLoginMode] = useState<'login'|'signup'>('login')
  const [form,setForm] = useState({
    full_name:'', dni:'', signature_name:'', birth_date:'', clothing_size:'M', phone:'',
    enrollment_date:new Date().toISOString().slice(0,10), filial:'Madrid', dance_group:'Tropa de Varones',
    dance_position:'Guía', is_minor:false, guardian_name:'', guardian_dni:'', guardian_phone:'',
    guardian_relationship:'Madre', guardian_signature:'', guardian_authorized:false
  })
  const canSeeAll = profile?.role === 'general_admin'
  const canReview = profile?.role === 'general_admin' || profile?.role === 'filial_coordinator'

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({data}) => setSession(data.session))
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,s) => setSession(s))
    return () => subscription.unsubscribe()
  },[])
  useEffect(() => {
    if (!session || !supabase) { setProfile(null); setRequests([]); return }
    void loadProfile()
  },[session])
  async function loadProfile() {
    if (!supabase || !session) return
    const {data,error} = await supabase.from('profiles').select('id,full_name,filial,role').eq('id',session.user.id).single()
    if (error) { setMessage('Tu cuenta aún no tiene un perfil asignado. Pide al administrador que configure tu acceso.'); return }
    setProfile(data as Profile)
    await loadRequests(data as Profile)
  }
  async function loadRequests(p=profile) {
    if (!supabase || !p) return
    const {data,error} = await supabase.from('registration_requests').select('*').order('created_at',{ascending:false})
    if (error) { setMessage(error.message); return }
    setRequests((data||[]) as RequestRow[])
  }
  async function authSubmit(e:FormEvent) {
    e.preventDefault(); if (!supabase) return
    setBusy(true); setMessage('')
    const result = loginMode==='login'
      ? await supabase.auth.signInWithPassword({email,password})
      : await supabase.auth.signUp({email,password})
    setBusy(false)
    if (result.error) setMessage(result.error.message)
    else if (loginMode==='signup') setMessage('Cuenta creada. Revisa tu correo si se solicita confirmación. Un administrador debe asignarte filial y permisos antes de acceder.')
  }
  async function submitRegistration(e:FormEvent) {
    e.preventDefault()
    if (!supabase || !session) { setMessage('Inicia sesión para enviar una solicitud de inscripción.'); return }
    if (form.is_minor && (!form.guardian_name || !form.guardian_dni || !form.guardian_phone || !form.guardian_signature || !form.guardian_authorized)) {
      setMessage('Para menores, completa los datos y la autorización del padre, madre o tutor legal.'); return
    }
    setBusy(true); setMessage('')
    const payload = {...form, status:'pending', submitted_by:session.user.id}
    const {error} = await supabase.from('registration_requests').insert(payload)
    setBusy(false)
    if (error) setMessage(error.message)
    else {
      setMessage('Solicitud enviada. Queda pendiente de revisión.')
      setForm({...form,full_name:'',dni:'',signature_name:'',birth_date:'',phone:'',guardian_name:'',guardian_dni:'',guardian_phone:'',guardian_signature:'',guardian_authorized:false})
      setTab('overview')
    }
  }
  async function reviewRequest(id:string,status:'approved'|'rejected') {
    if (!supabase) return
    const {error} = await supabase.from('registration_requests').update({status,reviewed_by:session.user.id,reviewed_at:new Date().toISOString()}).eq('id',id)
    if (error) setMessage(error.message)
    else { setMessage(status==='approved'?'Inscripción aprobada.':'Solicitud rechazada.'); await loadRequests() }
  }
  async function signOut() { await supabase?.auth.signOut() }
  const visibleRequests = useMemo(()=>requests,[requests])

  if (!isConfigured) return <main className="setup"><div className="brand">CS</div><h1>CAPORALES SAN SIMON ORURO</h1><p>El proyecto está preparado. Falta conectar el proyecto privado de base de datos para activar cuentas, inscripciones y sincronización.</p><div className="notice"><b>Primer paso de configuración</b><br/>Sigue el archivo <code>INSTRUCCIONES.md</code>. No introduzcas datos reales de fraternos hasta terminar la configuración y revisar los permisos.</div><small>Versión inicial · Proyecto de aplicación</small></main>

  if (!session) return <main className="auth"><div className="brand">CS</div><h1>CAPORALES SAN SIMON ORURO</h1><p>Acceso de coordinación y fraternos</p><form onSubmit={authSubmit} className="panel"><h2>{loginMode==='login'?'Iniciar sesión':'Crear cuenta'}</h2><label>Correo electrónico<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Contraseña<input type="password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/></label><button disabled={busy}>{busy?'Un momento…':loginMode==='login'?'Entrar':'Crear cuenta'}</button><button type="button" className="secondary" onClick={()=>setLoginMode(loginMode==='login'?'signup':'login')}>{loginMode==='login'?'Necesito crear una cuenta':'Ya tengo una cuenta'}</button>{message&&<p className="message">{message}</p>}</form><small>Los permisos se asignan por un administrador. No compartas tu contraseña.</small></main>

  return <div className="app"><header><div><div className="eyebrow">GESTIÓN DE LA FRATERNIDAD</div><h1>CAPORALES SAN SIMON ORURO</h1><p>{profile?.full_name||session.user.email} · {profile?.role==='general_admin'?'Coordinación general':profile?.role==='filial_coordinator'?'Coordinación de filial':'Fraterno'}</p></div><button className="iconbtn" onClick={signOut} title="Cerrar sesión"><LogOut size={18}/></button></header>
    <nav><button className={tab==='overview'?'active':''} onClick={()=>setTab('overview')}><MapPin size={16}/> Resumen</button><button className={tab==='requests'?'active':''} onClick={()=>setTab('requests')}><ClipboardList size={16}/> Inscripciones</button><button className={tab==='register'?'active':''} onClick={()=>setTab('register')}><UserPlus size={16}/> Inscribir</button></nav>
    <main>
      {message&&<div className="message">{message}</div>}
      {tab==='overview'&&<><section className="welcome"><div><span>BIENVENIDO/A</span><h2>{profile?.full_name||'Cuenta'}</h2><p>{canSeeAll?'Vista de todas las filiales':`Filial: ${profile?.filial||'Pendiente de asignación'}`}</p></div><ShieldCheck size={30}/></section><div className="stats"><article><Users/><b>{requests.filter(r=>r.status==='approved').length}</b><span>Inscripciones aprobadas</span></article><article><ClipboardList/><b>{requests.filter(r=>r.status==='pending').length}</b><span>Pendientes</span></article><article><MapPin/><b>{canSeeAll?4:profile?.filial?1:0}</b><span>Filiales visibles</span></article></div><section className="panel"><div className="sectionhead"><h2>Filiales</h2><button className="textbtn" onClick={()=>loadRequests()}><RefreshCw size={15}/> Actualizar</button></div><div className="filiales">{filiales.map(f=><div key={f}><MapPin size={17}/><b>{f}</b><span>{canSeeAll||profile?.filial===f?'Acceso disponible':'Privada'}</span></div>)}</div></section><section className="panel"><h2>Cómo funciona</h2><p>Las solicitudes se guardan en la base de datos. Coordinación general revisa todas; cada coordinador solo puede revisar su filial. Los fraternos consultan únicamente su propia información cuando se active su ficha de miembro.</p></section></>}
      {tab==='requests'&&<section className="panel"><div className="sectionhead"><h2>Solicitudes de inscripción</h2><button className="textbtn" onClick={()=>loadRequests()}><RefreshCw size={15}/> Actualizar</button></div>{!canReview&&<p>Tu cuenta no tiene permisos para revisar inscripciones. Puedes enviar tu solicitud desde Inscribir.</p>}{canReview&&visibleRequests.map(r=><article className="request" key={r.id}><div className="sectionhead"><b>{r.full_name}</b><span className={`status ${r.status}`}>{r.status==='pending'?'Pendiente':r.status==='approved'?'Aprobada':'Rechazada'}</span></div><p>{r.filial} · {r.dance_group} · {r.dance_position}</p><p>{r.is_minor?'Menor de edad':'Mayor de edad'} · {r.phone}</p><details><summary>Ver ficha</summary><p>DNI: {r.dni}</p><p>Fecha nacimiento: {r.birth_date}</p><p>Talla: {r.clothing_size}</p><p>Fecha inscripción: {r.enrollment_date}</p><p>Firma indicada: {r.signature_name}</p>{r.is_minor&&<div className="notice"><b>Responsable legal</b><p>{r.guardian_name} · {r.guardian_relationship}</p><p>DNI: {r.guardian_dni} · Teléfono: {r.guardian_phone}</p><p>Firma indicada: {r.guardian_signature}</p><p>Autorización marcada: {r.guardian_authorized?'Sí':'No'}</p></div>}</details>{r.status==='pending'&&<div className="actions"><button onClick={()=>reviewRequest(r.id,'approved')}>Aprobar</button><button className="danger" onClick={()=>reviewRequest(r.id,'rejected')}>Rechazar</button></div>}</article>)}</section>}
      {tab==='register'&&<form className="panel formgrid" onSubmit={submitRegistration}><h2>Inscripción de fraterno</h2><label>Nombre completo<input required value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})}/></label><label>DNI<input required value={form.dni} onChange={e=>setForm({...form,dni:e.target.value})}/></label><label>Firma (nombre indicado)<input required value={form.signature_name} onChange={e=>setForm({...form,signature_name:e.target.value})}/></label><label>Fecha de nacimiento<input type="date" required value={form.birth_date} onChange={e=>setForm({...form,birth_date:e.target.value})}/></label><label>Talla<select value={form.clothing_size} onChange={e=>setForm({...form,clothing_size:e.target.value})}>{['XS','S','M','L','XL','XXL','XXXL'].map(x=><option>{x}</option>)}</select></label><label>Teléfono<input required value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label>Fecha de inscripción<input type="date" required value={form.enrollment_date} onChange={e=>setForm({...form,enrollment_date:e.target.value})}/></label><label>Filial<select value={form.filial} onChange={e=>setForm({...form,filial:e.target.value})}>{filiales.map(x=><option>{x}</option>)}</select></label><label>Grupo<select value={form.dance_group} onChange={e=>setForm({...form,dance_group:e.target.value,dance_position:'Guía'})}>{Object.keys(groups).map(x=><option>{x}</option>)}</select></label><label>Puesto<select value={form.dance_position} onChange={e=>setForm({...form,dance_position:e.target.value})}>{groups[form.dance_group].map(x=><option>{x}</option>)}</select></label><label className="check"><input type="checkbox" checked={form.is_minor} onChange={e=>setForm({...form,is_minor:e.target.checked})}/> Es menor de edad</label>{form.is_minor&&<div className="guardian"><h3>Padre, madre o tutor legal</h3><label>Nombre completo<input required value={form.guardian_name} onChange={e=>setForm({...form,guardian_name:e.target.value})}/></label><label>DNI<input required value={form.guardian_dni} onChange={e=>setForm({...form,guardian_dni:e.target.value})}/></label><label>Teléfono<input required value={form.guardian_phone} onChange={e=>setForm({...form,guardian_phone:e.target.value})}/></label><label>Relación<select value={form.guardian_relationship} onChange={e=>setForm({...form,guardian_relationship:e.target.value})}><option>Madre</option><option>Padre</option><option>Tutor legal</option></select></label><label>Firma indicada del responsable<input required value={form.guardian_signature} onChange={e=>setForm({...form,guardian_signature:e.target.value})}/></label><label className="check"><input type="checkbox" checked={form.guardian_authorized} onChange={e=>setForm({...form,guardian_authorized:e.target.checked})}/> Declaro ser responsable legal y autorizo la inscripción.</label></div>}<button disabled={busy}>{busy?'Enviando…':'Enviar solicitud'}</button></form>}
    </main><footer>CAPORALES SAN SIMON ORURO · Proyecto inicial</footer>
  </div>
}
