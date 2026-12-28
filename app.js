(function(){
"use strict";
var CONFIG=window.CONFIG||{dataEndpoint:"/api/crm-data",snapshotEndpoint:"/api/crm-snapshot"};
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function dict(o){return Object.assign(Object.create(null),o||{})}
function serializarDatos(valor) {
  const aviso = 'Dato mal guardado en el Sheet — pendiente de corrección en n8n';
  const vistos = new Set();

  function convertir(v, nivel) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'boolean') return v ? 'Sí' : 'No';
    if (typeof v === 'number' || typeof v === 'bigint') return String(v);
    if (typeof v === 'string') {
      const s = v.trim();
      if (!s) return '';
      if ((s.startsWith('{') && s.endsWith('}')) ||
          (s.startsWith('[') && s.endsWith(']')) ||
          (s.startsWith('"') && s.endsWith('"'))) {
        try {
          const parsed = JSON.parse(s);
          if (nivel < 20) return convertir(parsed, parsed !== null && typeof parsed === 'object' ? nivel : nivel + 1);
        } catch (e) {}
      }
      return s.replace(/\[object [^\]]+\]/g, aviso);
    }
    if (typeof v !== 'object') return '';
    if (v instanceof Date) return isNaN(v.getTime()) ? '' : v.toISOString();
    if (vistos.has(v) || nivel >= 20) return aviso;
    vistos.add(v);
    let resultado;
    if (Array.isArray(v)) {
      resultado = v.map(x => convertir(x, nivel + 1)).filter(Boolean)
        .join(nivel === 0 ? '\n' : '; ');
    } else {
      resultado = Object.keys(v).map(k => {
        const texto = convertir(v[k], nivel + 1);
        if (!texto) return '';
        const clave = k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim();
        const etiqueta = clave.charAt(0).toUpperCase() + clave.slice(1);
        return etiqueta + ': ' + texto;
      }).filter(Boolean).join(' · ');
    }
    vistos.delete(v);
    return resultado;
  }
  return convertir(valor, 0);
}
function v(o,k){if(!o||!Object.prototype.hasOwnProperty.call(o,k)||o[k]==null)return "";return String(o[k])}
function norm(s){return String(s==null?"":s).trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[\s-]+/g,"_")}
var tt;function toast(m){var t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(tt);tt=setTimeout(function(){t.classList.remove("on")},2600)}
function lsGet(k,d){try{var x=localStorage.getItem(k);return x?JSON.parse(x):d}catch(e){return d}}
function lsSet(k,v0){try{localStorage.setItem(k,JSON.stringify(v0))}catch(e){}}

/* ================= FECHAS (Argentina, UTC-3) ================= */
var TZ="America/Argentina/Buenos_Aires";
function todayKey(){
 var p=new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 var o={};p.forEach(function(x){o[x.type]=x.value});return o.year+"-"+o.month+"-"+o.day;
}
function dayKey(s){
 s=String(s||"").trim();if(!s)return null;
 var m=s.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/);
 if(m){
   if(/T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(s)){
     var d=new Date(s);if(!isNaN(d)){
       var p=new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(d),o={};
       p.forEach(function(x){o[x.type]=x.value});return o.year+"-"+o.month+"-"+o.day;
     }
   }
   return validDay(+m[1],+m[2],+m[3]);
 }
 m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
 if(m)return validDay(+m[3],+m[2],+m[1]);
 return null;
}
function validDay(y,m,d){var dt=new Date(Date.UTC(y,m-1,d));if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==m-1||dt.getUTCDate()!==d)return null;return String(y)+"-"+String(m).padStart(2,"0")+"-"+String(d).padStart(2,"0")}
function diffDays(a,b){return Math.round((Date.parse(a+"T00:00:00Z")-Date.parse(b+"T00:00:00Z"))/86400000)}
function daysSince(s){var k=dayKey(s);return k?diffDays(todayKey(),k):null}
function fmtDate(s){
 s=String(s||"");var k=dayKey(s);if(!k)return s;
 var out=k.slice(8,10)+"/"+k.slice(5,7)+"/"+k.slice(0,4);
 if(/T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(s))return fmtStamp(s);
 var t=s.match(/[T\s](\d{2}:\d{2})/);return out+(t?" "+t[1]:"");
}
function fmtStamp(s){
 var d=new Date(s);if(!s||isNaN(d))return "sin fecha";
 return new Intl.DateTimeFormat("es-AR",{timeZone:TZ,day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(d)+" (hora de Argentina, UTC-3)";
}
function ago(d){if(d===null||d===undefined)return "Sin fecha";if(d<0)return "Fecha futura";return d===0?"Hoy":d===1?"Ayer":"Hace "+d+" días"}

/* ================= ETIQUETAS ================= */
var LABELS=dict({
 id_cliente:"ID de cliente",fecha_alta:"Fecha de alta",nombre:"Nombre de contacto",telefono:"Teléfono",cantidad_personas:"Cantidad de personas",
 tipo_tramite:"Tipo de trámite",modalidad:"Modalidad",requiere_entrevista:"Requiere entrevista",estado_etapa:"Etapa",estado_pago:"Estado de pago",
 docs_pendientes:"Documentos pendientes",ultimo_contacto:"Último contacto",proximo_seguimiento:"Próximo seguimiento",carpeta_relativa:"Carpeta",
 notas:"Notas",email_cuenta_embajada:"Email de la cuenta de embajada",solicitudes_en_cuenta:"Solicitudes en la cuenta",
 fecha_vencimiento_pasaporte:"Vencimiento del pasaporte",ultimo_mensaje_de:"Último mensaje de",alertas_pasaporte:"Alertas de pasaporte",
 etiqueta_datos:"Etiqueta de los datos",nombre_completo:"Nombre completo",fecha_nacimiento:"Fecha de nacimiento",numero_pasaporte:"Número de pasaporte",
 nacionalidad:"Nacionalidad",drive_archivos:"Archivos en Drive",comprobante_monto:"Monto del comprobante",comprobante_moneda:"Moneda",
 comprobante_fecha_pago:"Fecha de pago",comprobante_numero_operacion:"Número de operación",comprobante_titular_origen:"Titular de origen",
 dni:"DNI",tipo_documento_recibido:"Tipo de documento recibido",pasaportes_recibidos:"Pasaportes recibidos",pasaportes_faltantes:"Pasaportes faltantes",
 integrantes_sin_pasaporte:"Integrantes sin pasaporte",datos_formulario_estado:"Estado del formulario",aviso_equipo:"Aviso al equipo",
 id_solicitante:"ID de solicitante",nro_integrante:"Número de integrante",pasaporte_recibido:"Pasaporte recibido",drive_archivo:"Archivo en Drive",
 tipo_tramite_persona:"Tipo de trámite de la persona",requiere_entrevista_persona:"Requiere entrevista",ciudad_nacimiento:"Ciudad de nacimiento",
 estado_civil:"Estado civil",conyuge_nombre:"Nombre del cónyuge",conyuge_fecha_nacimiento:"Nacimiento del cónyuge",conyuge_lugar_nacimiento:"Lugar de nacimiento del cónyuge",
 fecha_casamiento:"Fecha de casamiento",lugar_casamiento:"Lugar de casamiento",fecha_divorcio:"Fecha de divorcio",domicilio:"Domicilio",
 provincia:"Provincia",codigo_postal:"Código postal",redes_sociales:"Redes sociales",nombre_padre:"Nombre del padre",nombre_madre:"Nombre de la madre",
 ocupacion_tipo:"Tipo de ocupación",datos_laborales:"Datos laborales",datos_estudio:"Datos de estudio",destino_viaje_formulario:"Destino del viaje",
 alojamiento_formulario:"Alojamiento",fecha_viaje_formulario:"Fecha del viaje",datos_pendientes:"Datos pendientes",estado_datos:"Estado de los datos",
 ciudad:"Ciudad",paises_visitados_ultimos_5_anos:"Países visitados en los últimos 5 años",
 anuncio:"Anuncio",anuncio_meta:"Anuncio de Meta",anuncio_origen:"Anuncio de origen",origen_anuncio:"Anuncio de origen",ad_name:"Anuncio de Meta",
 ad_id:"ID del anuncio",meta_ad:"Anuncio de Meta",meta_ad_name:"Anuncio de Meta",codigo_anuncio:"Código de anuncio"
});
function label(k){if(LABELS[k])return LABELS[k];var s=String(k).replace(/_/g," ");return s.charAt(0).toUpperCase()+s.slice(1)}

var STAGES=[
 ["consulta_nueva","Consulta nueva"],["calificado","Calificado"],["proceso","En proceso"],
 ["esperando_pasaporte_email","Esperando pasaporte y email"],["pasaporte_recibido","Pasaporte recibido"],
 ["docs","Documentación pendiente"],["pase_humano","Derivado a una persona"],
 ["pago","Solicitud cargada · pago"],["comprobante_recibido","Comprobante recibido"],
 ["pago_confirmado_humano","Pago confirmado"],["turno","Turno agendado"],["cerrada","Cerrada"],["perdida","Perdida"]
];
var ALIAS=dict({nueva:"consulta_nueva",nuevo:"consulta_nueva",en_proceso:"proceso",documentacion_pendiente:"docs",turno_agendado:"turno",cerrado:"cerrada",perdido:"perdida"});
var PAY_LABELS=dict({
 no_solicitado:"Pago no solicitado",solicitado:"Pago solicitado",pendiente:"Pago pendiente",sin_pagar:"Sin pagar",
 comprobante_recibido_pendiente_revision:"Comprobante a verificar",comprobante_recibido:"Comprobante a verificar",
 posible_duplicado_pendiente_revision:"Posible duplicado · a verificar",
 pagado:"Pagado",pago_confirmado:"Pagado",pago_confirmado_humano:"Pagado",confirmado:"Pagado",rechazado:"Pago rechazado"
});
var VALUES=dict({si:"Sí",no:"No",a_definir:"A definir",primera_vez:"Primera vez",primera:"Primera vez",renovacion:"Renovación",normal:"Normal",express:"Express",
 en_curso:"En curso",pendiente:"Pendiente",completo:"Completo",completado:"Completado",cliente:"Cliente",nosotros:"Nosotros",pasaporte:"Pasaporte",
 dni_frente:"DNI (frente)",dni_dorso:"DNI (dorso)",licencia_conducir:"Licencia de conducir"});
var ENUMS=["tipo_tramite","tipo_tramite_persona","modalidad","requiere_entrevista","requiere_entrevista_persona","ultimo_mensaje_de","tipo_documento_recibido","pasaporte_recibido","datos_formulario_estado","estado_datos"];
function human(s){s=String(s||"");if(!s)return "";var t=s.replace(/_/g," ");return t.charAt(0).toUpperCase()+t.slice(1)}
function stageKey(s){var n=norm(s);return ALIAS[n]||n||"sin_etapa"}
function payCat(s){
 var n=norm(s);
 if(["pagado","pago_confirmado","pago_confirmado_humano","confirmado"].indexOf(n)>=0)return 2;
 if(n.indexOf("comprobante")>=0||n.indexOf("pendiente_revision")>=0||n==="a_verificar")return 1;
 return 0;
}
function payText(s){var n=norm(s);return PAY_LABELS[n]||human(s)||"Sin estado de pago"}
function payChip(c){var p=payCat(c.pay);return '<span class="chip '+(p===2?"g":p===1?"y":"")+'">'+esc(payText(c.pay))+'</span>'}
function tipoTxt(c){var t=v(c.raw,"tipo_tramite"),m=v(c.raw,"modalidad");return (VALUES[norm(t)]||human(t)||"Trámite sin especificar")+(norm(m)==="express"?" · ⚡ Express":"")}

var AD_FIELDS=["anuncio_meta","anuncio_origen","origen_anuncio","anuncio","meta_ad_name","ad_name","meta_ad","ad_id","meta_ad_id","codigo_anuncio","utm_content"];
var NO_AD="Sin atribución registrada";
function adOf(raw){for(var i=0;i<AD_FIELDS.length;i++){var x=v(raw,AD_FIELDS[i]).trim();if(x)return x}return ""}

/* ================= SECCIONES ================= */
var SOL_SECTIONS=[
 ["Datos personales y documentos",["nombre_completo","dni","numero_pasaporte","fecha_nacimiento","ciudad_nacimiento","nacionalidad","fecha_vencimiento_pasaporte","tipo_documento_recibido","pasaporte_recibido","drive_archivo"]],
 ["Domicilio y contacto",["domicilio","ciudad","provincia","codigo_postal","redes_sociales"]],
 ["Estado civil y familia",["estado_civil","conyuge_nombre","conyuge_fecha_nacimiento","conyuge_lugar_nacimiento","fecha_casamiento","lugar_casamiento","fecha_divorcio","nombre_padre","nombre_madre"]],
 ["Trabajo y estudios",["ocupacion_tipo","datos_laborales","datos_estudio"]],
 ["Viaje",["tipo_tramite_persona","requiere_entrevista_persona","destino_viaje_formulario","alojamiento_formulario","fecha_viaje_formulario","paises_visitados_ultimos_5_anos"]],
 ["Estado del formulario y notas",["datos_pendientes","estado_datos","notas"]],
 ["Identificación y registro",["id_solicitante","id_cliente","nro_integrante","telefono"]]
];
var CRM_SECTIONS=[
 ["Cliente y trámite",["id_cliente","fecha_alta","nombre","telefono","cantidad_personas","tipo_tramite","modalidad","requiere_entrevista","estado_etapa","etiqueta_datos"]],
 ["Seguimiento",["ultimo_contacto","proximo_seguimiento","ultimo_mensaje_de","aviso_equipo","datos_formulario_estado"]],
 ["Documentación y archivos",["docs_pendientes","tipo_documento_recibido","pasaportes_recibidos","pasaportes_faltantes","integrantes_sin_pasaporte","alertas_pasaporte","carpeta_relativa","drive_archivos","email_cuenta_embajada","solicitudes_en_cuenta"]],
 ["Datos personales registrados en el cliente",["nombre_completo","dni","numero_pasaporte","fecha_nacimiento","nacionalidad","fecha_vencimiento_pasaporte"]],
 ["Pago y comprobante",["estado_pago","comprobante_monto","comprobante_moneda","comprobante_fecha_pago","comprobante_numero_operacion","comprobante_titular_origen"]],
 ["Notas",["notas"]]
];

/* ================= ESTADO ================= */
var PREF="ttv_v2_sheet_prefs",DONE="ttv_v2_sheet_done";
var DEFAULT_COLS=["name","tipo","stage","pay","ad","pers","days","docs"];
var COLS=[["name","Contacto"],["tipo","Tipo de trámite"],["stage","Etapa"],["pay","Pago"],["ad","Anuncio de origen"],["pers","Personas"],["days","Ingresó"],["docs","Documentos"],["next","Próximo paso"],["ciudad","Ciudad"],["paises","Países visitados (5 años)"],["phone","Teléfono"],["follow","Próximo seguimiento"]];
var prefs=lsGet(PREF,null)||{};
var state={
 period:["dia","semana","mes","todo"].indexOf(prefs.period)>=0?prefs.period:"semana",
 mode:prefs.mode==="lista"?"lista":"kanban",
 hidden:Array.isArray(prefs.hidden)?prefs.hidden:[],
 custom:Array.isArray(prefs.custom)?prefs.custom:[],
 showEmpty:!!prefs.showEmpty, pinned:Array.isArray(prefs.pinned)?prefs.pinned:[],
 cols:Array.isArray(prefs.cols)?prefs.cols:DEFAULT_COLS.slice(),
 payf:"todos",filter:"todas",done:dict(lsGet(DONE,{})),openId:null,member:0,hideEmpty:false,search:"",hideDemo:false,source:"auto"
};
var DATA=null,C=[],AL=[],ORPHANS=[],WARNINGS=[],loading=false,seq=0,logged=false;
function savePrefs(){lsSet(PREF,{period:state.period,mode:state.mode,hidden:state.hidden,custom:state.custom,showEmpty:state.showEmpty,pinned:state.pinned,cols:state.cols})}
function saveDone(){lsSet(DONE,state.done)}

function allStages(){
 var out=STAGES.map(function(s){return s.slice()}),seen=dict();
 out.forEach(function(s){seen[s[0]]=1});
 C.forEach(function(c){
   [c.baseStage,c.stage].forEach(function(k){
     if(!seen[k]&&!state.custom.some(function(x){return x.id===k})){out.push([k,k==="sin_etapa"?"Sin etapa":human(k)]);seen[k]=1}
   });
 });
 state.custom.forEach(function(c){if(!seen[c.id]){out.push([c.id,c.name]);seen[c.id]=1}});
 return out;
}
function stageName(k){var s=allStages().filter(function(x){return x[0]===k})[0];return s?s[1]:human(k)}
function byId(id){return C.filter(function(c){return c.id===id})[0]}
function isDemo(raw){var t=norm(v(raw,"etiqueta_datos"));return t.indexOf("ejemplo")>=0||t.indexOf("demo")>=0||t.indexOf("no_real")>=0}
function closed(c){return c.stage==="cerrada"||c.stage==="perdida"}

function validateData(d){
 if(!d||typeof d!=="object"||d.ok===false||!d.tabs)throw new Error("La respuesta no contiene datos del CRM.");
 ["crm_clientes","solicitantes"].forEach(function(n){
   var t=d.tabs[n];
   if(!t||!Array.isArray(t.headers)||!Array.isArray(t.rows)||t.headers.indexOf("id_cliente")<0)throw new Error("La pestaña "+n+" no tiene el formato esperado.");
   if(t.rows.some(function(r){return !r||typeof r!=="object"||Array.isArray(r)}))throw new Error("Hay filas inválidas en "+n+".");
 });
 if(!d.capturedAt||isNaN(new Date(d.capturedAt)))throw new Error("Falta la fecha de lectura de los datos.");
 return d;
}

function applyData(d){
 validateData(d);
 // Solo cambia la presentación: no modifica el Sheet ni el archivo de origen.
 d=Object.assign({},d,{tabs:Object.assign({},d.tabs)});
 ["crm_clientes","solicitantes"].forEach(function(n){
   var tab=d.tabs[n];
   d.tabs[n]=Object.assign({},tab,{rows:tab.rows.map(function(r){
     var out=Object.assign({},r);
     Object.keys(out).forEach(function(k){
       var x=out[k];
       if(x===null||x===undefined){out[k]="";return;}
       if(typeof x==="object"){out[k]=serializarDatos(x);return;}
       if(typeof x==="string"){
         var t=x.trim();
         if(t.indexOf("[object ")>=0||k==="datos_laborales"||k==="datos_estudio"||
            ((t.charAt(0)==="{"&&t.slice(-1)==="}")||(t.charAt(0)==="["&&t.slice(-1)==="]"))){
           out[k]=serializarDatos(x);
         }
       }
     });
     return out;
   })});
 });
 DATA=d;WARNINGS=[];ORPHANS=[];
 var clients=d.tabs.crm_clientes.rows,sols=d.tabs.solicitantes.rows,index=new Map();
 C=clients.map(function(r,i){
   var cid=v(r,"id_cliente").trim(),st=stageKey(v(r,"estado_etapa"));
   var c={id:"c"+i,cid:cid,raw:r,name:v(r,"nombre")||v(r,"nombre_completo")||cid||"Cliente sin nombre",phone:v(r,"telefono"),
     stage:st,baseStage:st,pay:v(r,"estado_pago"),days:daysSince(v(r,"fecha_alta")),members:[],ad:adOf(r),demo:isDemo(r)};
   if(!cid)WARNINGS.push("Hay un cliente sin id_cliente (registro "+(i+1)+").");
   else if(index.has(cid))WARNINGS.push("El id_cliente "+cid+" está repetido. Los solicitantes se muestran en el primer registro.");
   else index.set(cid,c);
   return c;
 });
 sols.forEach(function(r,i){
   var cid=v(r,"id_cliente").trim(),m={raw:r,index:i};
   if(cid&&index.has(cid))index.get(cid).members.push(m);else ORPHANS.push(m);
 });
 C.forEach(function(c){
   c.members.sort(function(a,b){return (Number(v(a.raw,"nro_integrante"))||999)-(Number(v(b.raw,"nro_integrante"))||999)});
   if(!c.ad){for(var i=0;i<c.members.length;i++){var a=adOf(c.members[i].raw);if(a){c.ad=a;break}}}
 });
 buildAlerts();
}

/* ================= ALERTAS ================= */
function buildAlerts(){
 AL=[];
 C.forEach(function(c){
   if(closed(c))return;
   var r=c.raw;
   function add(type,g,w,a,b){AL.push({key:JSON.stringify([c.cid||c.id,type,a]),c:c.id,g:g,w:w,a:a,b:b})}
   if(c.stage==="pase_humano")add("human","u","Ahora","Necesita atención de una persona","tomá la conversación");
   if(payCat(c.pay)===1)add("pay","u","Ahora",payText(c.pay),"revisá el comprobante");
   if(v(r,"alertas_pasaporte"))add("passportAlert","u","Ahora","Alerta de pasaporte: "+v(r,"alertas_pasaporte"),"revisá el documento");
   if(v(r,"aviso_equipo"))add("team","u","Ahora","Aviso al equipo: "+v(r,"aviso_equipo"),"revisá el aviso");
   var follow=v(r,"proximo_seguimiento"),fk=dayKey(follow);
   if(fk){
     var fd=diffDays(fk,todayKey());
     if(fd<0)add("follow","u",fmtDate(follow),"Seguimiento vencido","retomá el contacto");
     else if(fd===0)add("follow","h","Hoy","Seguimiento programado para hoy","retomá el contacto");
     else add("follow","p",fmtDate(follow),"Seguimiento programado","hacé el seguimiento");
   }else if(follow)add("follow","h","Revisar","Próximo seguimiento: "+follow,"revisá la fecha");
   if(norm(v(r,"ultimo_mensaje_de"))==="cliente")add("reply","h",ago(daysSince(v(r,"ultimo_contacto"))),"El último mensaje es del cliente","respondele");
   if(v(r,"docs_pendientes"))add("docs","h","Pendiente","Documentación pendiente: "+v(r,"docs_pendientes"),"pedile lo que falta");
   var missing=Number(v(r,"pasaportes_faltantes"));
   if(missing>0)add("missing","h","Pendiente",missing===1?"Falta 1 pasaporte":"Faltan "+missing+" pasaportes","pedí los pasaportes que faltan");
   else if(v(r,"integrantes_sin_pasaporte"))add("missing","h","Pendiente","Integrantes sin pasaporte: "+v(r,"integrantes_sin_pasaporte"),"pedí los pasaportes");
   if(["solicitado","pendiente","sin_pagar"].indexOf(norm(c.pay))>=0)add("payPending","h","Pendiente",payText(c.pay),"hacé seguimiento del pago");
   var expiries=[];
   if(v(r,"fecha_vencimiento_pasaporte"))expiries.push([c.name,v(r,"fecha_vencimiento_pasaporte")]);
   c.members.forEach(function(m){if(v(m.raw,"fecha_vencimiento_pasaporte"))expiries.push([memberName(m),v(m.raw,"fecha_vencimiento_pasaporte")])});
   var seenExp=new Set();
   expiries.forEach(function(x){
     var k=dayKey(x[1]);if(!k)return;var left=diffDays(k,todayKey()),sig=x[0]+k;
     if(left<=183&&!seenExp.has(sig)){seenExp.add(sig);add("expiry"+sig,left<0?"u":"h",fmtDate(k),(left<0?"Pasaporte vencido":"Pasaporte próximo a vencer")+": "+x[0],"revisá el documento")}
   });
   var declared=Number(v(r,"cantidad_personas"));
   if(v(r,"cantidad_personas")&&declared>c.members.length){
     add("members","p","Pendiente","Hay "+c.members.length+" de "+declared+" integrantes cargados","completá los integrantes del grupo");
   }
   var pending=c.members.filter(function(m){return v(m.raw,"datos_pendientes")||["pendiente","en_curso","incompleto"].indexOf(norm(v(m.raw,"estado_datos")))>=0});
   if(pending.length){
     add("form","p","Pendiente","Formulario pendiente: "+pending.map(memberName).join(", "),"completá los datos del formulario");
   }else if(["pendiente","en_curso","incompleto"].indexOf(norm(v(r,"datos_formulario_estado")))>=0){
     add("form","p","Pendiente","El formulario del grupo está incompleto","completá los datos del formulario");
   }
 });
 var order={u:0,h:1,p:2};AL.sort(function(a,b){return order[a.g]-order[b.g]});
}
var G={u:"Urgente",h:"Hoy",p:"Próximos días"};
var PN={dia:"hoy",semana:"los últimos 7 días",mes:"los últimos 30 días",todo:"todo el historial"};
function memberName(m){return v(m.raw,"nombre_completo")||v(m.raw,"id_solicitante")||"Integrante "+(m.index+1)}
function alertCounts(){var o={u:0,h:0,p:0};AL.forEach(function(a){if(!state.done[a.key])o[a.g]++});return o}
function nextStep(c){var a=AL.filter(function(x){return x.c===c.id&&!state.done[x.key]})[0];return a?human(a.b):v(c.raw,"proximo_seguimiento")?fmtDate(v(c.raw,"proximo_seguimiento")):"Sin seguimiento pendiente"}

/* ================= PERÍODO Y MÉTRICAS ================= */
function inPer(d){if(state.period==="todo")return true;var lim=state.period==="dia"?0:state.period==="semana"?6:29;return d!==null&&d!==undefined&&d>=0&&d<=lim}
function isQual(c){return ["consulta_nueva","perdida","sin_etapa"].indexOf(c.stage)<0}
function stats(list){
 var E=(list||C).filter(function(c){return inPer(c.days)});
 return {E:E,e:E.length,q:E.filter(isQual).length,p:E.filter(function(c){return payCat(c.pay)>0}).length,
 b:E.filter(function(c){return c.stage==="turno"}).length,c:E.filter(function(c){return c.stage==="cerrada"}).length,
 people:E.reduce(function(n,c){return n+c.members.length},0)};
}
function setPeriod(p){
 state.period=p;savePrefs();syncPeriod();renderDash();renderBoard();renderMeta();
}
function syncPeriod(){$$("[data-p]").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.p===state.period?"true":"false")})}
function bars(rows){
 var mx=Math.max.apply(null,rows.map(function(r){return r[1]}).concat([1]));
 return rows.map(function(r){return '<div class="f-row"><div class="nm">'+esc(r[0])+'</div><div class="f-bar"><div class="f-fill" style="width:'+(r[1]?Math.max(r[1]*100/mx,8):0)+'%;'+(r[1]?"":"min-width:44px;opacity:.45")+'"'+'>'+r[1]+'</div></div></div>'}).join("");
}
function docsTxt(c){
 var r=c.raw,rec=v(r,"pasaportes_recibidos"),miss=v(r,"pasaportes_faltantes");
 if(rec!==""||miss!=="")return (rec||"0")+" pasaporte"+(rec==="1"?"":"s")+" recibido"+(rec==="1"?"":"s")+(miss!==""?" · "+miss+" faltante"+(miss==="1"?"":"s"):"");
 var got=c.members.filter(function(m){return norm(v(m.raw,"pasaporte_recibido"))==="si"}).length;
 if(c.members.length)return got+" de "+c.members.length+" pasaportes recibidos";
 return v(r,"docs_pendientes")?"Pendiente: "+v(r,"docs_pendientes"):"Sin datos de documentos";
}
function uniqueJoin(c,k){var a=[];c.members.forEach(function(m){var x=v(m.raw,k);if(x&&a.indexOf(x)<0)a.push(x)});return a.join(", ")}
function demoChip(c){return c.demo?'<span class="chip tag-demo">'+esc(v(c.raw,"etiqueta_datos"))+'</span>':""}

/* ================= TABLERO ================= */
function renderDash(){
 var s=stats(),pn=PN[state.period];
 $("#periodSub").textContent="Clientes o grupos dados de alta en "+pn+" · según la fecha de alta del Sheet";
 $("#kpis").innerHTML=[
  ["📩",s.e,"Consultas que entraron","clientes o grupos",""],
  ["👥",s.people,"Solicitantes vinculados","integrantes cargados en el formulario",""],
  ["🧾",s.p,"Con comprobante o pagadas","mandaron comprobante o ya pagaron","k5"],
  ["📅",s.b,"Agendaron turno","están en la etapa de turno agendado",""],
  ["🏆",s.c,"Cerraron","están en la etapa cerrada","k4"]
 ].map(function(k){return '<div class="card kpi '+k[4]+'"><div class="ico">'+k[0]+'</div><div class="n">'+k[1]+'</div><div class="l">'+k[2]+'</div><div class="s">'+k[3]+'</div></div>'}).join("");
 var ac=alertCounts();
 $("#prioSum").innerHTML=[["u","🔴","Urgente","resolver ya"],["h","🟠","Hoy","hacer hoy"],["p","⚪","Próximos días","pendientes o agendados"]].map(function(x){
  return '<button class="ps '+x[0]+'" data-goto="'+x[0]+'"><span class="pn">'+ac[x[0]]+'</span><span class="pl">'+x[1]+' '+x[2]+'<small>'+x[3]+' · ver alertas ›</small></span></button>'}).join("");
 var stages=allStages().map(function(st){return [st[1],s.E.filter(function(c){return c.stage===st[0]}).length]}).filter(function(x){return x[1]>0});
 $("#funnel").innerHTML=stages.length?bars(stages):'<p class="hint">No hay clientes en este período.</p>';
 var outside=C.length-s.e;
 $("#funTip").innerHTML="💡 <b>"+s.q+"</b> de <b>"+s.e+"</b> consultas del período avanzaron más allá de la consulta inicial."+
   (outside>0?' Hay '+outside+' cliente'+(outside===1?'':'s')+' fuera de este período. <button class="btn ghost sm" data-p="todo">Ver todo el historial</button>':'')+
   warningHTML();
 var E=s.E;
 var pays=[["Pago no solicitado",E.filter(function(c){return norm(c.pay)==="no_solicitado"}).length],
 ["Pago solicitado o pendiente",E.filter(function(c){return ["solicitado","pendiente","sin_pagar"].indexOf(norm(c.pay))>=0}).length],
 ["Comprobante a verificar",E.filter(function(c){return payCat(c.pay)===1}).length],
 ["Pagado",E.filter(function(c){return payCat(c.pay)===2}).length]];
 var known=pays.reduce(function(n,x){return n+x[1]},0);
 if(E.length>known)pays.push(["Otro estado o sin estado",E.length-known]);
 $("#payFunnel").innerHTML=bars(pays);
 var ver=pays[2][1];
 $("#payTip").innerHTML="💡 <b>"+ver+"</b> comprobante"+(ver===1?"":"s")+" para verificar. El pago solo lo confirma una persona.";
 $("#dashTbl thead").innerHTML="<tr><th>Cliente o grupo</th><th>Etapa</th><th>Integrantes</th><th>Pago</th><th>Ingresó</th></tr>";
 $("#dashTbl tbody").innerHTML=E.slice().sort(sortRecent).map(function(c){
   return '<tr class="clk" data-id="'+esc(c.id)+'" tabindex="0"><td><b>'+esc(c.name)+'</b> '+demoChip(c)+'</td><td><span class="chip">'+esc(stageName(c.stage))+'</span></td><td>'+esc(peopleTxt(c))+'</td><td>'+payChip(c)+'</td><td>'+esc(fmtDate(v(c.raw,"fecha_alta"))||"Sin fecha")+'</td></tr>';
 }).join("")||'<tr><td colspan="5">No hay clientes en este período.</td></tr>';
 var groups=adGroups(E),mx=Math.max.apply(null,groups.map(function(g){return g.x.e}).concat([1]));
 $("#ads").innerHTML=(hasAdColumns()?"":'<p class="hint">El Sheet todavía no tiene columnas de anuncios de Meta. No se asigna ningún anuncio por suposición.</p>')+
 (groups.map(function(g){return '<div><div class="ad-top"><span>'+esc(g.name)+'</span><span>'+g.x.e+'</span></div><div class="ad-bar"><i style="width:'+(g.x.e*100/mx)+'%"></i></div><div class="ad-sub"><span><b>'+g.x.q+'</b> avanzaron</span><span class="cl"><b>'+g.x.c+'</b> cerraron</span></div></div>'}).join("")||'<p class="hint">No hay consultas en este período.</p>');
 var pending=AL.filter(function(a){return !state.done[a.key]}).length;
 $("#bAlert").textContent=pending;
}
function warningHTML(){
 var h="";
 if(WARNINGS.length)h+='<div class="notice warn">'+WARNINGS.map(esc).join("<br>")+'</div>';
 if(ORPHANS.length)h+='<div class="notice warn">Hay '+ORPHANS.length+' solicitante'+(ORPHANS.length===1?'':'s')+' sin un cliente vinculado por id_cliente. <button class="btn ghost sm" data-orphans="1">Ver solicitantes sin vincular</button></div>';
 return h;
}
function sortRecent(a,b){return (a.days===null?Infinity:a.days)-(b.days===null?Infinity:b.days)||0}
function peopleTxt(c){var n=v(c.raw,"cantidad_personas");return c.members.length+" cargado"+(c.members.length===1?"":"s")+(n?" de "+n:"")}

/* ================= CONSULTAS ================= */
function visibleStages(){
 return allStages().filter(function(s){
   if(state.hidden.indexOf(s[0])>=0)return false;
   return state.showEmpty||state.pinned.indexOf(s[0])>=0||state.custom.some(function(x){return x.id===s[0]})||C.some(function(c){return c.stage===s[0]});
 });
}
function matches(c){
 if(!inPer(c.days))return false;
 if(state.hideDemo&&c.demo)return false;
 if(state.payf!=="todos"&&norm(c.pay)!==state.payf)return false;
 if(state.search){
   var hay=[c.raw].concat(c.members.map(function(m){return m.raw})).map(function(r){return Object.keys(r).map(function(k){return v(r,k)}).join(" ")}).join(" ");
   if(norm(hay).indexOf(norm(state.search))<0)return false;
 }
 return true;
}
function card(c){
 return '<button class="ccard" data-id="'+esc(c.id)+'"><b>'+esc(c.name)+'</b>'+demoChip(c)+'<span class="chip">'+esc(tipoTxt(c))+'</span>'+payChip(c)+
 '<span class="chip '+(c.ad?"r":"")+'">'+esc(c.ad||NO_AD)+'</span>'+
 '<div class="cm"><span>📎 '+esc(docsTxt(c))+'</span></div><div class="cm"><span>👥 '+esc(peopleTxt(c))+'</span><span>'+esc(ago(c.days))+'</span></div></button>';
}
function renderBoard(){
 var rows=C.filter(matches).sort(sortRecent);
 $("#boardSub").textContent="Clientes o grupos dados de alta en "+PN[state.period]+". Tocá uno para ver su ficha.";
 $("#perInfo").textContent="· Mostrando "+PN[state.period];
 var st=visibleStages();
 $("#board").innerHTML=st.map(function(s){
   var L=rows.filter(function(c){return c.stage===s[0]});
   var cust=state.custom.some(function(x){return x.id===s[0]});
   return '<div class="col" data-st="'+esc(s[0])+'"'+(cust?' data-custom="1"':'')+'><div class="col-h"><span>'+esc(s[1])+'</span><span class="ct">'+L.length+'</span></div>'+(L.map(card).join("")||'<p class="hint">Sin consultas</p>')+'</div>';
 }).join("")||'<p class="hint">No hay etapas visibles. Abrí «Personalizar columnas» y tildá alguna.</p>';
 var cols=COLS.filter(function(c){return state.cols.indexOf(c[0])>=0});
 $("#listTbl thead").innerHTML='<tr>'+(cols.map(function(c){return '<th>'+esc(c[1])+'</th>'}).join("")||'<th>Sin columnas visibles</th>')+'</tr>';
 var visible=st.map(function(s){return s[0]});
 $("#listTbl tbody").innerHTML=rows.filter(function(c){return visible.indexOf(c.stage)>=0}).map(function(c){
   var vals={name:'<b>'+esc(c.name)+'</b> '+demoChip(c),tipo:esc(tipoTxt(c)),stage:'<span class="chip">'+esc(stageName(c.stage))+'</span>',pay:payChip(c),ad:esc(c.ad||NO_AD),
    pers:esc(peopleTxt(c)),days:esc(fmtDate(v(c.raw,"fecha_alta"))||"Sin fecha"),docs:esc(docsTxt(c)),next:esc(nextStep(c)),
    ciudad:esc(uniqueJoin(c,"ciudad")||"Sin dato"),paises:esc(uniqueJoin(c,"paises_visitados_ultimos_5_anos")||"Sin dato"),phone:esc(c.phone||"Sin dato"),follow:esc(fmtDate(v(c.raw,"proximo_seguimiento"))||"Sin dato")};
   return '<tr class="clk" data-id="'+esc(c.id)+'" tabindex="0">'+(cols.length?cols.map(function(k){return '<td>'+vals[k[0]]+'</td>'}).join(""):'<td>'+esc(c.name)+'</td>')+'</tr>';
 }).join("")||'<tr><td colspan="'+Math.max(cols.length,1)+'">No hay consultas con estos filtros.</td></tr>';
 $("#kanbanWrap").hidden=state.mode!=="kanban";$("#listWrap").hidden=state.mode!=="lista";
 $$("#modeSeg button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.m===state.mode?"true":"false")});
 var payKeys=["no_solicitado","comprobante_recibido_pendiente_revision","pagado"];
 C.forEach(function(c){var k=norm(c.pay);if(payKeys.indexOf(k)<0)payKeys.push(k)});
 if(state.payf!=="todos"&&payKeys.indexOf(state.payf)<0)payKeys.push(state.payf);
 $("#payFil").innerHTML='<span class="lbl">Pago:</span><button data-pf="todos" aria-pressed="'+(state.payf==="todos")+'">Todos</button>'+payKeys.map(function(k){
   return '<button data-pf="'+esc(k)+'" aria-pressed="'+(state.payf===k)+'">'+esc(payText(k))+'</button>'}).join("");
 renderCust();
}
function renderCust(){ var se=$("#showEmptyStages");if(se)se.checked=state.showEmpty;
 var vis=visibleStages().map(function(s){return s[0]});
 $("#custStages").innerHTML=allStages().map(function(s){var on=vis.indexOf(s[0])>=0;return '<label class="'+(on?"on":"")+'"><input type="checkbox" data-cs="'+esc(s[0])+'"'+(on?" checked":"")+'> '+esc(s[1])+'</label>'}).join("");
 $("#custCols").innerHTML=COLS.map(function(s){var on=state.cols.indexOf(s[0])>=0;return '<label class="'+(on?"on":"")+'"><input type="checkbox" data-cc="'+esc(s[0])+'"'+(on?" checked":"")+'> '+esc(s[1])+'</label>'}).join("");
 $("#customList").innerHTML=state.custom.map(function(c){return '<span class="chip e">'+esc(c.name)+' <button class="btn ghost sm" style="padding:0 6px;border:0" data-delstage="'+esc(c.id)+'" aria-label="Quitar etapa '+esc(c.name)+'">✕</button></span>'}).join("");
}

/* ================= ALERTAS ================= */
function renderAlerts(){
 var ac=alertCounts();
 $("#psum").innerHTML=[["u","🔴 Urgente"],["h","🟠 Hoy"],["p","⚪ Próximos días"]].map(function(x){return '<div class="pbox '+x[0]+'"><b>'+ac[x[0]]+'</b>'+x[1]+'</div>'}).join("");
 var L=AL.map(function(a,i){return {a:a,i:i}}).filter(function(x){
   var d=!!state.done[x.a.key];if(state.filter==="hechas")return d;if(d)return false;
   return state.filter==="todas"||x.a.g===state.filter;
 });
 $("#alist").innerHTML=L.map(function(x){
   var a=x.a,c=byId(a.c),d=!!state.done[a.key];
   return '<div class="alert '+a.g+(d?" done":"")+'"><div class="when">'+G[a.g]+'<b>'+esc(a.w)+'</b></div>'+
   '<div><div class="at"><span class="prio '+a.g+'">'+G[a.g]+'</span>'+esc(a.a)+' <span class="arrow">→</span> '+esc(a.b)+'</div>'+
   '<div class="who"><a data-id="'+esc(c.id)+'" tabindex="0" role="button">'+esc(c.name)+'</a> · '+esc(tipoTxt(c))+' · '+esc(stageName(c.stage))+' · '+esc(payText(c.pay))+'</div></div>'+
   '<div class="acts">'+(d?'<button class="btn ghost" data-undo="'+x.i+'">↩ Deshacer</button>':'<button class="btn ghost" data-id="'+esc(c.id)+'">Ver ficha</button><button class="btn ghost" data-done="'+x.i+'">✔ Hecho</button>')+'</div></div>';
 }).join("")||'<div class="card"><p>No hay alertas en este filtro. 🎉</p></div>';
 renderDash();
}

/* ================= META ================= */
function hasAdColumns(){
 if(!DATA)return false;
 return ["crm_clientes","solicitantes"].some(function(n){return DATA.tabs[n].headers.some(function(h){return AD_FIELDS.indexOf(h)>=0})});
}
function adGroups(E){
 var map=new Map();
 E.forEach(function(c){var k=c.ad||"";if(!map.has(k))map.set(k,[]);map.get(k).push(c)});
 return Array.from(map,function(pair){return {key:pair[0],name:pair[0]||NO_AD,x:stats(pair[1])}}).sort(function(a,b){return b.x.e-a.x.e||b.x.c-a.x.c});
}
function campaign(c){
 var r=c.raw,camp=v(r,"campana")||v(r,"campaña")||v(r,"campaign_name")||v(r,"utm_campaign"),set=v(r,"conjunto_anuncios")||v(r,"adset_name");
 return [camp,set].filter(Boolean).join(" › ");
}
function renderMeta(){
 var s=stats(),pn=PN[state.period],groups=adGroups(s.E);
 var attributed=stats(s.E.filter(function(c){return !!c.ad}));
 $("#metaSub").textContent="De dónde vienen las consultas y qué anuncio termina en ventas · "+pn;
 $("#metaK").innerHTML=[["📣",attributed.e,"Consultas desde anuncios"],["🧾",attributed.p,"Con comprobante o pagadas"],["🏆",attributed.c,"Cerradas"],["❔",s.e-attributed.e,"Sin atribución registrada"]].map(function(k){
   return '<div class="card kpi"><div class="ico">'+k[0]+'</div><div class="n" style="font-size:40px">'+k[1]+'</div><div class="l">'+k[2]+'</div></div>'}).join("");
 var real=groups.filter(function(g){return g.key});
 var best=real.filter(function(g){return g.x.c>0}).sort(function(a,b){return b.x.c/b.x.e-a.x.c/a.x.e})[0];
 var most=real[0];
 $("#metaTbl tbody").innerHTML=groups.map(function(g){
   var x=g.x,t10=x.e?Math.round(x.c*10/x.e):0;
   var camps=[];x.E.forEach(function(c){var z=campaign(c);if(z&&camps.indexOf(z)<0)camps.push(z)});
   return '<tr><td class="adname">'+esc(g.name)+(best===g?'<span class="best g">🏆 Mejor conversión</span>':'')+(most===g?'<span class="best">⭐ Más consultas</span>':'')+(camps.length?'<small>'+esc(camps.join(" | "))+'</small>':'')+'</td>'+
   [x.e,x.q,x.p,x.b,x.c].map(function(n){return '<td class="num">'+n+'</td>'}).join("")+'<td class="num"><span class="conv">'+t10+'</span></td></tr>';
 }).join("")||'<tr><td colspan="8">No hay consultas en este período.</td></tr>';
 $("#metaTbl tfoot").innerHTML='<tr><td class="adname">Total</td>'+[s.e,s.q,s.p,s.b,s.c].map(function(n){return '<td class="num"><b>'+n+'</b></td>'}).join("")+'<td class="num"><span class="conv">'+(s.e?Math.round(s.c*10/s.e):0)+'</span></td></tr>';
 var msg;
 if(!hasAdColumns())msg="💡 Las pestañas crm_clientes y solicitantes no registran de qué anuncio llegó cada consulta. Por eso todas figuran como «Sin atribución registrada».";
 else if(!real.length)msg="💡 No hay consultas con un anuncio registrado en "+esc(pn)+".";
 else if(best)msg="💡 El anuncio que más convierte en este período es <b>"+esc(best.name)+"</b>.";
 else msg="💡 El anuncio con más consultas en este período es <b>"+esc(most.name)+"</b>. Todavía no hay consultas cerradas atribuidas a anuncios.";
 $("#metaTip").innerHTML=msg;
}

/* ================= FICHA ================= */
function safeLinks(text){
 var parts=String(text).split(/\s+\|\s+/);
 return parts.map(function(p){
   var t=p.trim();
   try{
     var u=new URL(t);
     if(u.protocol==="https:"&&(u.hostname==="drive.google.com"||u.hostname==="docs.google.com")){
       return '<a href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">Abrir archivo en Drive ↗</a>';
     }
   }catch(e){}
   return esc(p);
 }).join("<br>");
}
function fieldHTML(r,k,headers){
 var exists=headers.indexOf(k)>=0,raw=v(r,k),content,empty=raw==="";
 if(!exists)content="Columna no disponible en el Sheet";
 else if(empty)content="Sin dato";
 else if(k==="drive_archivo"||k==="drive_archivos")content=safeLinks(raw);
 else if(k==="estado_etapa")content=esc(stageName(stageKey(raw)));
 else if(k==="estado_pago")content=esc(payText(raw));
 else if(k.indexOf("fecha")===0||k==="ultimo_contacto"||k==="proximo_seguimiento"||k==="conyuge_fecha_nacimiento")content=esc(fmtDate(raw));
 else if(ENUMS.indexOf(k)>=0&&VALUES[norm(raw)])content=esc(VALUES[norm(raw)]);
 else if(raw.indexOf("Dato mal guardado en el Sheet — pendiente de corrección en n8n")>=0)content='<span class="bad-data">'+esc(raw)+'</span>';
 else{
   var text=raw;
   if(/^\s*[\[{]/.test(raw)){try{text=JSON.stringify(JSON.parse(raw),null,2)}catch(e){}}
   content=esc(text);
 }
 var wide=k==="notas"||k==="drive_archivos"||raw.length>100;
 var isNew=k==="ciudad"||k==="paises_visitados_ultimos_5_anos";
 return '<div class="field'+(wide?" wide":"")+(isNew?" new":"")+'" data-field="'+esc(k)+'"><dt>'+esc(label(k))+'</dt><dd class="'+(empty?"empty":"")+'">'+content+'</dd></div>';
}
function sectionsHTML(r,headers,sections,scope,openCount){
 var used=new Set(),defs=sections.map(function(s){s[1].forEach(function(k){used.add(k)});return [s[0],s[1].slice()]});
 var extra=headers.filter(function(h){return h&&!used.has(h)});
 if(extra.length)defs.push(["Otros datos del Sheet",extra]);
 return defs.map(function(s,i){
   var fields=s[1],filled=fields.filter(function(k){return v(r,k)!==""}).length;
   var shown=fields.filter(function(k){return !state.hideEmpty||v(r,k)!==""||(scope==="solicitantes"&&(k==="ciudad"||k==="paises_visitados_ultimos_5_anos"))});
   var key=scope+":"+i;
   var open=state.sections&&Object.prototype.hasOwnProperty.call(state.sections,key)?state.sections[key]:i<openCount;
   return '<details class="fsec" data-section="'+esc(key)+'"'+(open?" open":"")+'><summary>'+esc(s[0])+'<span class="count">'+filled+' de '+fields.length+' con datos</span></summary><div class="inner">'+
    (shown.length?'<dl class="fields">'+shown.map(function(k){return fieldHTML(r,k,headers)}).join("")+'</dl>':'<p class="hint">Sin datos cargados en esta sección.</p>')+'</div></details>';
 }).join("");
}
function applicantHTML(m){
 var headers=DATA.tabs.solicitantes.headers,r=m.raw;
 var filled=headers.filter(function(h){return v(r,h)!==""}).length;
 return '<div class="member-bar"><div><b>'+esc(memberName(m))+'</b> <span class="hint">· '+esc(v(r,"id_solicitante"))+' · '+filled+' de '+headers.length+' campos con datos</span></div>'+
 '<label class="inline-check"><input type="checkbox" id="hideEmpty"'+(state.hideEmpty?" checked":"")+'> Ocultar campos vacíos</label></div>'+
 '<dl class="fields applicant-highlight">'+["ciudad","destino_viaje_formulario","paises_visitados_ultimos_5_anos"].map(function(k){return fieldHTML(r,k,headers).replace(' data-field=',' data-highlight=')}).join("")+'</dl>'+
 '<div id="applicantFields">'+sectionsHTML(r,headers,SOL_SECTIONS,"solicitantes",SOL_SECTIONS.length+1)+'</div>';
}
function paymentHTML(c){
 var r=c.raw,p=payCat(c.pay),keys=["comprobante_monto","comprobante_moneda","comprobante_fecha_pago","comprobante_numero_operacion","comprobante_titular_origen"];
 var has=keys.some(function(k){return v(r,k)!==""});
 return '<div class="pay p'+p+'"><div class="pst">'+esc(payText(c.pay))+'</div>'+
 (c.pay!==v(r,"estado_pago")?'<div class="meta">Cambio local de prueba. En el Sheet: '+esc(payText(v(r,"estado_pago")))+'</div>':'')+
 (has?'<div class="receipt" id="receiptBox"><h4>🧾 Comprobante registrado en el Sheet</h4><dl>'+keys.map(function(k){var x=v(r,k);return '<dt>'+esc(label(k))+'</dt><dd>'+esc(x?(k==="comprobante_fecha_pago"?fmtDate(x):x):"Sin dato")+'</dd>'}).join("")+'</dl></div>':'<div class="meta">No hay datos de comprobante registrados en el Sheet.</div>')+'</div>';
}
function historyHTML(c){
 var notes=v(c.raw,"notas");if(!notes)return '<p class="hint">No hay notas registradas.</p>';
 return '<ul class="hist">'+notes.split(/\s+\|\s+/).map(function(n){
   var m=n.match(/^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?)\s+(.*)$/);
   return '<li>'+(m?'<small>'+esc(fmtDate(m[1]))+'</small>'+esc(m[2]):esc(n))+'</li>';
 }).join("")+'</ul>';
}
function renderFicha(){
 if(state.openId==="orphans"){
   $("#dName").textContent="Solicitantes sin vincular";$("#dPhone").textContent="No coinciden con ningún id_cliente de crm_clientes";
   if(state.member>=ORPHANS.length)state.member=0;
   $("#dBody").innerHTML=ORPHANS.length?memberTabs(ORPHANS)+applicantHTML(ORPHANS[state.member]):'<p>No hay solicitantes sin vincular.</p>';
   return;
 }
 var c=byId(state.openId);if(!c)return;
 var r=c.raw;
 $("#dName").textContent=c.name;
 $("#dPhone").textContent=(c.cid||"Sin ID")+" · "+(c.phone?"Teléfono: "+c.phone:"Sin teléfono");
 if(state.member>=c.members.length)state.member=0;
 var declared=Number(v(r,"cantidad_personas"));
 var mismatch=v(r,"cantidad_personas")&&declared!==c.members.length;
 $("#dBody").innerHTML=
 '<div class="sec"><div>'+demoChip(c)+'<span class="chip">'+esc(stageName(c.stage))+'</span>'+payChip(c)+'</div></div>'+
 '<div class="summary"><div class="box"><div class="k">Tipo de trámite</div><div class="v">'+esc(tipoTxt(c))+'</div></div>'+
 '<div class="box"><div class="k">Integrantes</div><div class="v">'+esc(peopleTxt(c))+'</div></div>'+
 '<div class="box"><div class="k">Ingresó</div><div class="v">'+esc(fmtDate(v(r,"fecha_alta"))||"Sin fecha")+'</div></div>'+
 '<div class="box"><div class="k">Último contacto</div><div class="v">'+esc(fmtDate(v(r,"ultimo_contacto"))||"Sin dato")+'</div></div></div>'+
 '<div class="sec next"><b>➡️ Próximo paso</b>'+esc(nextStep(c))+'</div>'+
 '<div class="sec" id="applicants"><h3>Integrantes y formulario de visa ('+c.members.length+')</h3>'+
 (mismatch?'<div class="notice warn">El Sheet indica '+esc(v(r,"cantidad_personas"))+' persona'+(declared===1?'':'s')+' para este cliente y hay '+c.members.length+' solicitante'+(c.members.length===1?'':'s')+' vinculado'+(c.members.length===1?'':'s')+'.</div>':'')+
 (c.members.length?memberTabs(c.members)+applicantHTML(c.members[state.member]):'<p class="hint">Este cliente no tiene solicitantes vinculados en el Sheet.</p>')+'</div>'+
 '<div class="sec"><h3>Pago y comprobante</h3>'+paymentHTML(c)+'</div>'+
 '<div class="sec"><h3>Documentación del grupo</h3><div class="box"><div class="v">'+esc(docsTxt(c))+'</div>'+
 '<div class="pg" style="margin:6px 0 0">Documentos pendientes: '+esc(v(r,"docs_pendientes")||"Sin dato")+'</div></div></div>'+
 '<div class="sec"><h3>Anuncio de origen (Meta)</h3><div class="box"><div class="v">'+esc(c.ad||NO_AD)+'</div>'+(campaign(c)?'<div class="pg">'+esc(campaign(c))+'</div>':'')+'</div></div>'+
 '<div class="sec"><details class="fsec" data-section="crm"'+(state.sections&&state.sections.crm?" open":"")+'><summary>Todos los datos del cliente o grupo<span class="count">'+DATA.tabs.crm_clientes.headers.length+' campos</span></summary><div class="inner">'+
 sectionsHTML(r,DATA.tabs.crm_clientes.headers,CRM_SECTIONS,"crm_clientes",CRM_SECTIONS.length+1)+'</div></details></div>'+
 '<div class="sec"><details class="fsec" data-section="history"'+(state.sections&&state.sections.history?" open":"")+'><summary>Historial y notas</summary><div class="inner">'+historyHTML(c)+'</div></details></div>'+
 '<div class="sec"><details class="fsec" data-section="local"'+(c.localChanged?" open":"")+'><summary>Probar cambios solo en esta pantalla</summary><div class="inner">'+
 '<p class="hint">Estos cambios son una simulación local: no modifican Google Sheets y se descartan al actualizar los datos.</p>'+
 '<label class="lbl" for="stSel">Etapa</label><select class="st" id="stSel">'+allStages().map(function(s){return '<option value="'+esc(s[0])+'"'+(s[0]===c.stage?' selected':'')+'>'+esc(s[1])+'</option>'}).join("")+'</select>'+
 '<label class="lbl" for="paySel" style="display:block;margin-top:10px">Estado de pago</label><select class="st" id="paySel">'+payOptions(c)+'</select>'+
 '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost sm" data-sim="1">🧾 Simular comprobante recibido</button>'+
 (payCat(c.pay)===1?'<button class="btn pri sm" data-verify="1">✅ Simular pago verificado</button>':'')+
 '<button class="btn ghost sm" data-resetlocal="1">Restablecer datos del Sheet</button></div></div></details></div>';
}
function payOptions(c){
 var opts=Object.keys(PAY_LABELS).filter(function(k){return ["no_solicitado","solicitado","comprobante_recibido_pendiente_revision","posible_duplicado_pendiente_revision","pagado","rechazado"].indexOf(k)>=0});
 if(opts.indexOf(c.pay)<0)opts.unshift(c.pay);
 return opts.map(function(k){return '<option value="'+esc(k)+'"'+(k===c.pay?" selected":"")+'>'+esc(payText(k))+'</option>'}).join("");
}
function memberTabs(list){
 return '<div class="member-tabs" role="tablist" aria-label="Integrantes">'+list.map(function(m,i){
   return '<button type="button" role="tab" data-member="'+i+'" aria-selected="'+(i===state.member)+'">'+esc(memberName(m))+'<small>Integrante '+esc(v(m.raw,"nro_integrante")||String(i+1))+' · '+esc(VALUES[norm(v(m.raw,"estado_datos"))]||human(v(m.raw,"estado_datos"))||"Sin estado")+'</small></button>';
 }).join("")+'</div>';
}
var lastFocus=null;
function openFicha(id){
 lastFocus=document.activeElement;state.openId=id;state.member=0;renderFicha();
 $("#scrim").classList.add("on");$("#drawer").classList.add("on");$("#drawer").setAttribute("aria-hidden","false");
 $("#dBody").scrollTop=0;document.body.style.overflow="hidden";$("#dClose").focus();
}
function closeFicha(){
 var was=$("#drawer").classList.contains("on");
 state.openId=null;$("#scrim").classList.remove("on");$("#drawer").classList.remove("on");$("#drawer").setAttribute("aria-hidden","true");
 document.body.style.overflow="";
 if(was&&lastFocus&&document.contains(lastFocus))lastFocus.focus({preventScroll:true});
}
function redrawFicha(){var y=$("#dBody").scrollTop;renderFicha();$("#dBody").scrollTop=y}
function refresh(){renderBoard();renderAlerts();renderDash();renderMeta()}
document.addEventListener("toggle",function(e){
 var t=e.target;if(!t.matches||!t.matches("details[data-section]"))return;
 var k=t.dataset.section;state.sections=state.sections||Object.create(null);state.sections[k]=t.open;
},true);

/* ================= LECTURA DE DATOS ================= */
function withQuery(url,key,value){
 var u=new URL(url,window.location.href);u.searchParams.set(key,value);return u.href;
}
var n8nSessionToken="";
function isN8n(){return CONFIG.mode==="n8n";}
function dataError(message,kind){var e=new Error(message);e.kind=kind;return e;}
function n8nRequest(){
 var n=CONFIG.n8n||{},raw=String(n.url||"").trim();
 if(!raw||raw.indexOf("REEMPLAZAR")>=0)throw dataError("Falta configurar la URL del webhook de n8n en config.js.","config");
 var u;
 try{u=new URL(raw,window.location.href);}catch(e){throw dataError("La URL del webhook de n8n no es válida. Revisá config.js.","config");}
 var local=["127.0.0.1","localhost","[::1]"].indexOf(u.hostname)>=0;
 if(u.protocol!=="https:"&&!(u.protocol==="http:"&&local))throw dataError("La URL de n8n debe usar HTTPS (HTTP solo se permite en local).","config");
 var token=String(n8nSessionToken||n.token||"").trim();
 if(!token||token.indexOf("REEMPLAZAR")===0)throw dataError("Ingresá el token de lectura de n8n para conectar el panel.","token");
 var headers={Accept:"application/json"},auth=n.auth||"bearer";
 if(auth==="bearer")headers.Authorization="Bearer "+token;
 else if(auth==="x-crm-token")headers["X-CRM-Token"]=token;
 else if(auth==="query")u.searchParams.set("token",token);
 else throw dataError("El modo de autenticación de n8n no es válido. Revisá config.js.","config");
 return {url:u.href,headers:headers};
}
async function fetchJSON(url,useN8n){
 var ctrl=new AbortController(),timer=setTimeout(function(){ctrl.abort()},CONFIG.timeoutMs||30000);
 try{
   var request=useN8n?n8nRequest():{url:url,headers:{Accept:"application/json"}};
   var resp;
   try{
     resp=await fetch(request.url,{method:"GET",cache:"no-store",credentials:useN8n?"omit":"same-origin",headers:request.headers,signal:ctrl.signal});
   }catch(e){
     if(e.name==="AbortError")throw dataError("Se agotó el tiempo de espera"+(useN8n?" al consultar n8n.":" al consultar los datos."),"timeout");
     if(useN8n)throw dataError("No se pudo conectar con n8n. Puede ser un bloqueo de CORS, que el workflow esté inactivo o que no haya conexión. Revisá los orígenes permitidos en el webhook.","network");
     throw dataError("No se pudo conectar con el servidor local.","network");
   }
   if(!resp.ok){
     if(resp.status===401)throw dataError((useN8n?"n8n rechazó el token (401).":"Acceso no autorizado (401).")+" Ingresá un token válido y volvé a intentar.","auth");
     if(resp.status===403)throw dataError("Acceso denegado (403)"+(useN8n?" por n8n.":".")+" Revisá el token y los permisos de acceso.","auth");
     if(useN8n&&resp.status===404)throw dataError("No se encontró el webhook de n8n (404). Revisá la URL y que el workflow esté activo.","http");
     throw dataError((useN8n?"n8n devolvió un error":"El servidor devolvió un error")+" (HTTP "+resp.status+").","http");
   }
   var data;
   try{data=await resp.json();}catch(e){throw dataError("La fuente devolvió una respuesta que no es JSON válido.","data");}
   validateData(data);
   if(useN8n){
     if(data.spreadsheetId&&data.spreadsheetId!=="1NuTSk5G7qSpAvtqkIH5Ucki9nvzDPB_gti-6k-VQC90")throw dataError("n8n devolvió datos de otra planilla.","data");
     data.connection=Object.assign({},data.connection,{mode:"live",source:"n8n",message:"Datos leídos en vivo del Google Sheet mediante n8n, en modo solo lectura.",fallback:false});
   }
   return data;
 }finally{clearTimeout(timer);}
}
function setStatus(kind,text,msg){
 $("#connStatus").className="status "+kind;$("#connStatus").textContent=text;
 $("#connTime").textContent=DATA?"Última lectura del Sheet: "+fmtStamp(DATA.capturedAt):"Sin datos cargados";
 $("#connMsg").textContent=msg||"";
}
function showConnection(d){
 var cn=d.connection||{},live=cn.mode==="live";
 var counts=" · "+d.tabs.crm_clientes.rows.length+" clientes y "+d.tabs.solicitantes.rows.length+" solicitantes";
 var viaN8n=live&&cn.source==="n8n";
 setStatus(live?"live":(cn.fallback?"error":""),viaN8n?"En vivo vía n8n":live?"En vivo":"Snapshot local del Sheet",(cn.message||"") + counts);
 var demo=C.filter(function(c){return c.demo}).length;
 $(".demo").textContent="🔒 Uso interno · Solo lectura — Los cambios de este panel no se guardan en Google Sheets"+(demo?" · "+demo+" de "+C.length+" clientes están marcados como ejemplo o demo":"");
}
async function loadData(manual){
 if(!logged)return;
 if(loading&&!manual)return;
 var my=++seq;loading=true;
 $("#refreshBtn").disabled=true;$("#refreshBtn").textContent="Actualizando…";
 var previous=DATA?{id:state.openId,cid:byId(state.openId)?byId(state.openId).cid:null,member:state.member}:null;
 try{
   var d;
   try{
     if(state.source==="snapshot"){
       if(!CONFIG.snapshotEndpoint)throw new Error("No hay snapshot configurado.");
       d=await fetchJSON(CONFIG.snapshotEndpoint);
     }else d=await fetchJSON(CONFIG.dataEndpoint,isN8n());
   }catch(err){
     if(my!==seq||!logged)return;
     var recovered=null;
     if(state.source!=="snapshot"&&CONFIG.snapshotEndpoint){
       try{recovered=await fetchJSON(CONFIG.snapshotEndpoint)}catch(e2){}
     }
     if(my!==seq||!logged)return;
     $("#fallbackBox").hidden=false;
     if(recovered){
       d=Object.assign({},recovered,{connection:{mode:"snapshot",fallback:true,message:(err&&err.message?err.message:"No se pudo consultar la fuente configurada.")+" Se muestra el snapshot local guardado."}});
     }else if(DATA){
       setStatus("error", "Sin conexión · datos anteriores", (err&&err.message?err.message+" ":"No se pudo actualizar. ")+"Seguís viendo los últimos datos cargados; podés reintentar o abrir una copia local.");
       if(manual)toast("No se pudo actualizar. Se conservan los datos anteriores.");
       return;
     }else{
       setStatus("error","Sin conexión",(err&&err.message?err.message+" ":"")+"No se pudieron cargar los datos. Reintentá con «Actualizar del Sheet» o abrí una copia local del Sheet.");
       return;
     }
   }
   if(my!==seq||!logged)return;
   applyData(d);
   if(!(d.connection&&d.connection.fallback)){
     if(state.source==="auto"||state.source==="snapshot")$("#fallbackBox").hidden=true;
   }
   showConnection(d);refresh();
   if(previous&&previous.id){
     if(previous.id==="orphans"){state.openId="orphans";state.member=previous.member;redrawFicha()}
     else{
       var found=C.filter(function(c){return previous.cid&&c.cid===previous.cid})[0];
       if(found){state.openId=found.id;state.member=previous.member;redrawFicha()}else closeFicha();
     }
   }
   if(manual)toast(d.connection&&d.connection.mode==="live"?(d.connection.source==="n8n"?"Datos actualizados en vivo vía n8n":"Datos actualizados en vivo desde el Sheet"):"Se cargó el snapshot local del Sheet");
 }finally{
   if(my===seq){loading=false;$("#refreshBtn").disabled=false;$("#refreshBtn").textContent="↻ Actualizar del Sheet"}
 }
}
function syncN8nUI(){
 var box=$("#n8nAuth");if(!box)return;
 box.hidden=!(logged&&isN8n());
 if(!box.hidden){
   var has=!!(n8nSessionToken||((CONFIG.n8n||{}).token));
   $("#n8nAuthInfo").textContent=has?"Token de n8n cargado para esta sesión.":"Ingresá el token de lectura de n8n. Se borra al cerrar sesión.";
   $("#n8nClear").hidden=!has;
 }
}
$("#n8nAuth").addEventListener("submit",function(e){
 e.preventDefault();
 var token=$("#n8nToken").value.trim();if(!token)return;
 n8nSessionToken=token;$("#n8nToken").value="";
 state.source="auto";$("#sourceSel").value="auto";
 syncN8nUI();loadData(true);
});
$("#n8nClear").addEventListener("click",function(){
 n8nSessionToken="";if(CONFIG.n8n)CONFIG.n8n.token="";
 syncN8nUI();loadData(true);
});
$("#refreshBtn").addEventListener("click",function(){
 // El botón siempre vuelve a consultar la fuente configurada.
 state.source="auto";$("#sourceSel").value="auto";loadData(true);
});
$("#sourceSel").addEventListener("change",function(){state.source=this.value;loadData(true)});
$("#importFile").addEventListener("change",async function(){
 var file=this.files&&this.files[0];if(!file)return;
 try{
   if(file.size>10*1024*1024)throw new Error("El archivo es demasiado grande.");
   var d=validateData(JSON.parse(await file.text()));
   if(!logged)return;
   ++seq;loading=false;$("#refreshBtn").disabled=false;$("#refreshBtn").textContent="↻ Actualizar del Sheet";
   d.connection={mode:"snapshot",message:"Estás viendo una copia local abierta desde un archivo.",fallback:true};
   closeFicha();applyData(d);showConnection(d);refresh();toast("Copia local cargada");
 }catch(e){toast("No se pudo abrir el archivo: "+e.message)}
 this.value="";
});

/* ================= ACCESO (demo local) ================= */
var DEMO_PW="demo-visa",SK="ttv_v2_sheet_session";
function isIn(){try{return sessionStorage.getItem(SK)==="1"}catch(e){return false}}
function showApp(focus){
 logged=true;$("#login").hidden=true;$("#app").hidden=false;
 if(focus)$("#t-tab-tablero").focus();
 syncPeriod();syncN8nUI();loadData(false);
}
function showLogin(){
 logged=false;++seq;loading=false;
 n8nSessionToken="";$("#n8nToken").value="";$("#n8nAuth").hidden=true;
 closeFicha();closeChat();
 DATA=null;C=[];AL=[];ORPHANS=[];WARNINGS=[];
 ["#kpis","#prioSum","#funnel","#funTip","#payFunnel","#payTip","#ads","#dashTbl tbody","#board","#listTbl tbody","#alist","#metaTbl tbody","#metaTbl tfoot","#metaK","#metaTip","#dBody","#dName","#dPhone","#msgs","#connMsg","#connTime"].forEach(function(s){var el=$(s);if(el)el.innerHTML=""});
 greeted=false;
 $("#app").hidden=true;$("#login").hidden=false;$("#pw").value="";$("#loginErr").textContent="";
 $("#refreshBtn").disabled=false;$("#refreshBtn").textContent="↻ Actualizar del Sheet";
 setTimeout(function(){$("#pw").focus()},30);
}
$("#showPw").addEventListener("change",function(){$("#pw").type=this.checked?"text":"password"});
$("#loginForm").addEventListener("submit",function(e){
 e.preventDefault();
 if($("#pw").value===DEMO_PW){try{sessionStorage.setItem(SK,"1")}catch(x){}showApp(true);toast("Bienvenida/o al panel (demo local)")}
 else{$("#loginErr").textContent="Contraseña incorrecta. En esta demo es: demo-visa";$("#pw").select()}
});
$("#logout").addEventListener("click",function(){try{sessionStorage.removeItem(SK)}catch(e){}showLogin();toast("Cerraste sesión")});

/* ================= BOT LOCAL ================= */
function clientLink(c,why){return '<li><a data-id="'+esc(c.id)+'">'+esc(c.name)+'</a><span class="why">'+esc(why)+'</span></li>'}
var QS=[
 ["¿A quién tengo que escribirle hoy?",function(){
   var L=AL.filter(function(a){return !state.done[a.key]&&(a.g==="u"||a.g==="h")});
   return "Tenés <b>"+L.length+"</b> alertas para revisar hoy:<ul>"+L.map(function(a){return clientLink(byId(a.c),G[a.g]+": "+a.a+" → "+a.b)}).join("")+"</ul>";
 }],
 ["¿Quién mandó comprobante?",function(){
   var L=C.filter(function(c){return payCat(c.pay)===1});
   return "Hay <b>"+L.length+"</b> comprobante"+(L.length===1?"":"s")+" para verificar:<ul>"+L.map(function(c){return clientLink(c,tipoTxt(c)+" · "+stageName(c.stage))}).join("")+"</ul>";
 }],
 ["¿Qué anuncio convierte más?",function(){
   var rows=adGroups(stats().E).filter(function(g){return g.key});
   if(!rows.length)return "No hay consultas con un anuncio registrado en "+esc(PN[state.period])+".";
   rows.sort(function(a,b){return b.x.c/b.x.e-a.x.c/a.x.e});
   var b=rows[0];return "En "+esc(PN[state.period])+", el anuncio con mejor conversión es <b>"+esc(b.name)+"</b>: "+b.x.c+" cerradas de "+b.x.e+" consultas.";
 }],
 ["¿Cómo viene la semana?",function(){
   var s=stats();return "Resumen de "+esc(PN[state.period])+":<ul><li>📩 <b>"+s.e+"</b> consultas entraron</li><li>👥 <b>"+s.people+"</b> solicitantes vinculados</li><li>🧾 <b>"+s.p+"</b> con comprobante o pagadas</li><li>📅 <b>"+s.b+"</b> con turno agendado</li><li>🏆 <b>"+s.c+"</b> cerraron</li></ul>";
 }]
];
function addMsg(html,who){var d=document.createElement("div");d.className="m "+who;d.innerHTML=html+"<small>"+esc(new Intl.DateTimeFormat("es-AR",{timeZone:TZ,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date()))+"</small>";$("#msgs").appendChild(d);$("#msgs").scrollTop=1e6;return d}
function renderSugs(){$("#sugs").innerHTML=QS.map(function(q,i){return '<button data-q="'+i+'">'+esc(q[0])+'</button>'}).join("")}
function ask(i){
 addMsg(esc(QS[i][0]),"me");
 var t=document.createElement("div");t.className="typing";t.innerHTML="<i></i><i></i><i></i>";$("#msgs").appendChild(t);
 setTimeout(function(){t.remove();if(logged)addMsg(QS[i][1](),"bot")},300);
}
var greeted=false;
function openChat(){$("#chat").classList.add("on");$("#chat").setAttribute("aria-hidden","false");$("#fab").style.display="none";$("#fab").setAttribute("aria-expanded","true");
 if(!greeted){greeted=true;addMsg("¡Hola! 👋 Soy tu asistente local. Preguntame sobre las consultas, los pagos o los anuncios.","bot")}}
function closeChat(){$("#chat").classList.remove("on");$("#chat").setAttribute("aria-hidden","true");$("#fab").style.display="";$("#fab").setAttribute("aria-expanded","false")}

/* ================= NAVEGACIÓN ================= */
function goView(v0){
 $$(".tab").forEach(function(b){b.setAttribute("aria-selected",b.dataset.v===v0?"true":"false")});
 $$(".view").forEach(function(s){s.classList.toggle("on",s.id==="v-"+v0)});
 window.scrollTo(0,0);
}
function localChange(c){c.localChanged=true;buildAlerts();refresh();redrawFicha();toast("Cambio local de prueba: Google Sheets no se modificó")}

document.addEventListener("click",function(e){
 var t=e.target;if(!t.closest)return;
 var tb=t.closest(".tab");if(tb){goView(tb.dataset.v);return}
 var pb=t.closest("[data-p]");if(pb){setPeriod(pb.dataset.p);return}
 var mb=t.closest("[data-m]");if(mb){state.mode=mb.dataset.m;savePrefs();renderBoard();return}
 var mem=t.closest("[data-member]");if(mem){state.member=+mem.dataset.member;redrawFicha();var again=$('[data-member="'+state.member+'"]');if(again)again.focus({preventScroll:true});return}
 if(t.closest("[data-orphans]")){openFicha("orphans");return}
 if(t.closest("#custBtn")){var p=$("#custPanel");p.hidden=!p.hidden;$("#custBtn").setAttribute("aria-expanded",p.hidden?"false":"true");return}
 if(t.closest("#custReset")){state.hidden=[];state.pinned=[];state.custom=[];state.showEmpty=false;state.cols=DEFAULT_COLS.slice();C.forEach(function(c){if(c.stage.indexOf("cu_local_")===0)c.stage=c.baseStage});savePrefs();refresh();toast("Columnas como al principio");return}
 if(t.closest("#addStage")){var n=prompt("Nombre de la etapa propia (solo en este navegador):","");if(n&&n.trim()){state.custom.push({id:"cu_local_"+Date.now(),name:n.trim()});savePrefs();renderBoard();toast("Etapa agregada solo en este navegador")}return}
 var ds=t.closest("[data-delstage]");if(ds){var del=ds.dataset.delstage;state.custom=state.custom.filter(function(c){return c.id!==del});state.hidden=state.hidden.filter(function(s){return s!==del});C.forEach(function(c){if(c.stage===del)c.stage=c.baseStage});savePrefs();refresh();return}
 var pf=t.closest("[data-pf]");if(pf){state.payf=pf.dataset.pf;renderBoard();return}
 var af=t.closest("#afil [data-f]");if(af){state.filter=af.dataset.f;syncAlertFilter();renderAlerts();return}
 var gt=t.closest("[data-goto]");if(gt){state.filter=gt.dataset.goto;syncAlertFilter();renderAlerts();goView("alertas");return}
 var dn=t.closest("[data-done]");if(dn){var ad=AL[+dn.dataset.done];if(ad){state.done[ad.key]=1;saveDone();renderAlerts();toast("Listo, la marcaste como hecha en este navegador")}}
 var un=t.closest("[data-undo]");if(un){var au=AL[+un.dataset.undo];if(au){delete state.done[au.key];saveDone();renderAlerts();toast("Alerta reabierta")}}
 var current=byId(state.openId);
 if(current&&t.closest("[data-sim]")){current.pay="comprobante_recibido_pendiente_revision";localChange(current);return}
 if(current&&t.closest("[data-verify]")){current.pay="pagado";localChange(current);return}
 if(current&&t.closest("[data-resetlocal]")){current.pay=v(current.raw,"estado_pago");current.stage=current.baseStage;current.localChanged=false;buildAlerts();refresh();redrawFicha();return}
 var q=t.closest("[data-q]");if(q){ask(+q.dataset.q);return}
 var idEl=t.closest("[data-id]");if(idEl){
   if(idEl.closest("#msgs")&&window.matchMedia("(max-width:680px)").matches)closeChat();
   openFicha(idEl.dataset.id);return}
});
function syncAlertFilter(){$$("#afil button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.f===state.filter?"true":"false")})}
document.addEventListener("change",function(e){
 var t=e.target;
 if(t.matches("[data-cs]")){
   var k=t.dataset.cs;
   state.hidden=state.hidden.filter(function(s){return s!==k});
   state.pinned=(state.pinned||[]).filter(function(s){return s!==k});
   if(t.checked)state.pinned.push(k);else state.hidden.push(k);
   savePrefs();renderBoard();return;
 }
 if(t.matches("[data-cc]")){var k2=t.dataset.cc;state.cols=state.cols.filter(function(s){return s!==k2});if(t.checked)state.cols.push(k2);savePrefs();renderBoard();return}
 if(t.id==="hideDemo"){state.hideDemo=t.checked;renderBoard();return}
 if(t.id==="showEmptyStages"){state.showEmpty=t.checked;savePrefs();renderBoard();return}
 if(t.id==="hideEmpty"){state.hideEmpty=t.checked;redrawFicha();return}
 var c=byId(state.openId);if(!c)return;
 if(t.id==="stSel"){c.stage=t.value;localChange(c);return}
 if(t.id==="paySel"){c.pay=t.value;localChange(c);return}
});
$("#search").addEventListener("input",function(){state.search=this.value.trim();renderBoard()});
document.addEventListener("keydown",function(e){
 if((e.key==="Enter"||e.key===" ")&&e.target.matches("tr[data-id],a[data-id]")){e.preventDefault();openFicha(e.target.dataset.id)}
 if(e.key==="Escape"){if($("#drawer").classList.contains("on"))closeFicha();else if($("#chat").classList.contains("on"))closeChat()}
 if(e.key==="Tab"&&$("#drawer").classList.contains("on")){
   var f=$$('#drawer button:not([disabled]),#drawer a[href],#drawer input,#drawer select,#drawer summary').filter(function(el){return el.getClientRects().length>0});
   if(f.length){var first=f[0],last=f[f.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}
 }
});
$("#scrim").addEventListener("click",closeFicha);$("#dClose").addEventListener("click",closeFicha);$("#dClose2").addEventListener("click",closeFicha);
$("#fab").addEventListener("click",openChat);$("#cClose").addEventListener("click",closeChat);

if(CONFIG.autoRefreshMs>0){
 setInterval(function(){
   if(!logged||document.hidden||loading||state.source!=="auto")return;
   if(C.some(function(c){return c.localChanged}))return;
   loadData(false);
 },Math.max(CONFIG.autoRefreshMs,15000));
}
renderSugs();
if(isIn())showApp(false);else showLogin();
})();
