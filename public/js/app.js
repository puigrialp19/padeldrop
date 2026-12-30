/* RALLYBOX · portada: packs, frecuencia, cesta y pago (Stripe Payment Links), «Mi cuenta», Interpàdel, mapa de recogida
   y páginas legales. Los precios y enlaces vienen de js/config.js y js/links.js: aquí no se calcula ningún precio nuevo. */
var botes=function(n){return n===1?'1 bote':n+' botes'};
var eur=function(n){return new Intl.NumberFormat("es-ES",{style:"currency",currency:"EUR"}).format(n)};
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
var pl=document.getElementById("pl");
/* Enlaces de pago (js/links.js): LINKS[entrega][meses][pack]. Solo se ofrece lo que tiene sus 3 enlaces. */
var full=function(u){return !!(u&&u.start&&u.player&&u.pro)};
var linksOf=function(kind,m){return ((window.LINKS||{})[kind]||{})[m]};
var CLUBS=(CONFIG.pickupClubs||[]).join(", ").replace(/, ([^,]*)$/," o $1");
/* La recogida gratis en el club va la primera: es la ventaja que una tienda no puede ofrecer. */
var DLV_ALL=[
  {id:"club",ship:0,title:"Recogida en tu club",desc:"Tu caja te espera en el club el día 1. Solo para jugadores de "+CLUBS+"; eliges el club al pagar.",what:"Recogida en club",li:"recogida gratis en tu club*"},
  {id:"home",ship:CONFIG.shipping,title:"Envío a domicilio",desc:"Te llega a casa.",what:"Envío a domicilio",li:"envío a domicilio"},
  {id:"office",ship:CONFIG.officeShipping,title:"Oficina de Correos o CityPaq",desc:"Lo recoges en la oficina o el locker CityPaq que indiques al pagar (si no, el más cercano a tu dirección).",what:"Envío a Correos o CityPaq",li:"recogida en Correos o CityPaq"}
];
/* Frecuencia: meses entre cajas. Mismo precio por caja; solo cambia cada cuánto se envía y se cobra. */
var FREQS=[1,2,3].filter(function(m){return full(linksOf("home",m))});
var freq=1;
var each=function(m){return m===1?"cada mes":"cada "+m+" meses"};
var per=function(m){return m===1?"mes":m+" meses"};
var cap=function(s){return s.charAt(0).toUpperCase()+s.slice(1)};
function dlvList(){return DLV_ALL.filter(function(d){return full(linksOf(d.id,freq))})}
function dlvOf(id){var l=dlvList();return l.filter(function(d){return d.id===id})[0]||l.filter(function(d){return d.id!=="club"})[0]||l[0]}
var CLUB=dlvList().some(function(d){return d.id==="club"});
var DLV_LI=cap(dlvList().map(function(d){return d.li}).join(", ").replace(/, ([^,]*)$/," o $1"));
function planOf(id){return PLANS.filter(function(x){return x.id===id})[0]}

/* ---------- Origen: QR o enlace de club (?ref=club-guissona) y código de club ----------
   Solo identifica de dónde viene la suscripción (viaja a Stripe como client_reference_id). No cambia precios. */
var QS=new URLSearchParams(location.search);
var REF=(QS.get("ref")||"").toLowerCase().replace(/[^a-z0-9_-]/g,"").slice(0,60);
var CLUBS_CFG=CONFIG.clubs||{};
function clubOfRef(r){var m=/^club-([a-z0-9-]+)$/.exec(r||"");return m&&CLUBS_CFG[m[1]]?m[1]:""}
var clubSlug=clubOfRef(REF);
/* Si se llega desde un QR de club con ?codigo=XXX, el código promocional se aplica solo en la página de pago de Stripe */
var PROMO=(QS.get("codigo")||"").toUpperCase().replace(/[^A-Z0-9-]/g,"").slice(0,40);
/* Oferta de cartel (CONFIG.offers): un código distinto por club y pack. Sin un club conocido en ?ref= no hay oferta. Cualquier otro código va igual para todos. */
var OFFERS=CONFIG.offers||{},own=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)},OFFER=own(OFFERS,PROMO)?OFFERS[PROMO]:null,OFFCLUB=OFFER&&own(OFFER.refs,REF)?OFFER.refs[REF]:"";
if(OFFER&&!OFFCLUB){OFFER=null;PROMO=""}
var REF0=REF,offMoved=true,offGo=function(){}; /* REF0: el club del QR, aunque luego se escriba otro código de club */
/* Con una oferta en el enlace (QR de un cartel) se abre directamente en los packs. */
if(OFFER&&!location.hash){
  history.replaceState(null,"",location.pathname+location.search+"#planes");
  /* Sin animación y otra vez al terminar de cargar (imágenes y fuentes mueven la página), salvo que la persona ya se haya movido. */
  offMoved=false;offGo=function(){if(!offMoved&&location.hash==="#planes")document.getElementById("planes").scrollIntoView({behavior:"instant"})};
  ["wheel","touchstart","keydown","pointerdown"].forEach(function(t){addEventListener(t,function(){offMoved=true},{once:true,passive:true})});
  document.getElementById("pl").classList.add("in"); /* tarjetas visibles ya, sin esperar a la animación de entrada */
  setTimeout(offGo,0);if(document.readyState==="complete")offGo();else addEventListener("load",function(){offGo();setTimeout(offGo,300)});
}
/* Cajas con descuento que quedan en el club, según Stripe (/api/offer). null = aún no se sabe: se muestra la oferta y Stripe decide al pagar. */
var LEFT=null;
function soldOut(id){return !!(OFFER&&LEFT&&LEFT[id]===0)}
function allSold(){return ["start","player","pro"].every(soldOut)}
function offClubName(){var c=CLUBS_CFG[OFFCLUB.toLowerCase()];return c?c.name:"este club"}
function promoOf(id){return OFFER?(OFFER[id]&&!soldOut(id)?OFFER[id].code+"-"+OFFCLUB:""):PROMO}
/* Descuento del primer cobro en €, redondeado al céntimo como en Stripe. Solo sobre el pack, nunca sobre el envío. */
function discOf(p){var o=OFFER&&!soldOut(p.id)&&OFFER[p.id];return o?Math.round(Math.round(p.price*100)*o.pct/100)/100:0}
/* Entrega propuesta: desde un QR o enlace de un club con recogida, la recogida en club. */
var deliv=CLUB&&(/^qr-(interpadel|sio|noguera)/.test(REF)||(OFFER&&/^qr-/.test(REF))||(clubSlug&&CLUBS_CFG[clubSlug].pickup))?"club":"home";
function payUrl(id){var u=linksOf(dlvOf(deliv).id,freq);return u&&u[id]}
function checkoutLink(id){
  var u=payUrl(id),p=[];
  var pc=promoOf(id);if(pc)p.push("prefilled_promo_code="+encodeURIComponent(pc));
  if(REF)p.push("client_reference_id="+encodeURIComponent(REF));
  return p.length?u+(u.indexOf("?")>-1?"&":"?")+p.join("&"):u;
}

/* ---------- Tarjetas de packs ---------- */
function kit(p){
  var c="",g="",i;
  for(i=0;i<p.cans;i++)c+='<svg viewBox="0 0 56 120" aria-hidden="true"><use href="#s-can"/></svg>';
  for(i=0;i<p.grips;i++)g+='<svg class="gp" viewBox="0 0 60 60" aria-hidden="true"><use href="#s-grip"/></svg>';
  return c+'<span class="plus" aria-hidden="true">+</span>'+g;
}
function drawPlans(){
  pl.innerHTML=PLANS.map(function(p){
    return '<article class="plan '+(p.featured?"f":p.id)+'" aria-label="'+esc(p.name)+'">'+(p.featured?'<span class="badge">Mejor equilibrio</span>':'')+
    '<div class="pn"><h3>'+esc(p.short||p.name)+'</h3><small>'+esc(p.tag||"")+'</small></div>'+
    '<p class="who">'+esc(p.who||"")+'</p>'+
    '<div class="kit" role="img" aria-label="'+botes(p.cans)+' de pelotas HEAD y '+p.grips+' overgrips">'+kit(p)+'</div>'+
    '<ul><li><span><b>'+botes(p.cans)+'</b> de pelotas HEAD <span class="each">'+each(freq)+'</span></span></li><li><span><b>'+p.grips+' overgrips</b> <span class="each">'+each(freq)+'</span></span></li><li>'+DLV_LI+'</li><li>Renovación automática, sin permanencia</li></ul>'+
    (discOf(p)?'<div class="price"><strong>'+eur(p.price-discOf(p))+'</strong><span class="per"><s aria-label="Antes '+eur(p.price)+'">'+eur(p.price)+'</s> −'+OFFER[p.id].pct+' %</span></div><p class="vat">Primera caja, mientras queden plazas. Después '+eur(p.price)+' / '+per(freq)+'. IVA incluido · gastos de envío según la entrega</p>':
    '<div class="price"><strong>'+eur(p.price)+'</strong><span class="per">/ '+per(freq)+'</span></div><p class="vat">'+(soldOut(p.id)?'<b class="off-x">Oferta del '+OFFER[p.id].pct+' % agotada en '+esc(offClubName())+'.</b> ':'')+'IVA incluido · gastos de envío según la entrega</p>')+
    '<button class="btn wide'+(p.featured?" dark":"")+'" type="button" data-id="'+p.id+'">Elegir '+esc((p.short||p.name).toUpperCase())+'<span class="bi"><svg><use href="#i-arrow"/></svg></span></button></article>';
  }).join("");
}
var seg=function(name){return FREQS.length>1?'<span class="seg">'+FREQS.map(function(m){
  return '<label><input type="radio" name="'+name+'" value="'+m+'"'+(m===freq?' checked':'')+'><span>'+cap(each(m))+'</span></label>'}).join('')+'</span>':''};
var fq=document.getElementById("fq");
function drawFreq(){
  if(fq)fq.innerHTML=FREQS.length>1?'<fieldset class="freq"><legend>¿Cada cuánto?</legend>'+seg("fqp")+'<p class="freq-n">Mismo precio por caja, la elijas cada mes, cada 2 o cada 3 meses.</p></fieldset>':'';
  drawPlans();
}
drawFreq();
if(fq)fq.addEventListener("change",function(e){if(e.target.name==="fqp"){freq=+e.target.value;drawPlans()}});
document.getElementById("pn").innerHTML=CLUB?'* Recogida gratis solo para jugadores de '+esc(CLUBS)+'. <a href="#recogida">Ver puntos de recogida</a>.':esc(CONFIG.shippingNote||"");

/* ---------- Cesta ---------- */
var codeOpen=!!clubSlug;
var dlg=document.getElementById("dlg"),cb=document.getElementById("cb"),cn=document.getElementById("cn"),cart=null;
function codeMsg(){
  if(!clubSlug)return "";
  return 'Tu suscripción quedará asociada a <b>'+esc(CLUBS_CFG[clubSlug].name)+'</b>. No cambia el precio.';
}
function drawCart(){
  cn.hidden=!cart;
  if(!cart){cb.innerHTML='<div class="empty-c"><p>Tu cesta está vacía. Elige un pack para empezar.</p><a class="btn" style="margin-top:18px" href="#planes" data-close>Ver packs<span class="bi"><svg><use href="#i-arrow"/></svg></span></a></div>';return}
  var p=planOf(cart),d=dlvOf(deliv),ship=d.ship,DLV=dlvList(),disc=discOf(p),today=p.price+ship-disc;
  cb.innerHTML=
  '<div class="sum"><div class="sp"><span><b>'+esc(p.name)+'</b><small>'+botes(p.cans)+' de pelotas HEAD + '+p.grips+' overgrips</small></span></div>'+
  '<dl><div><dt>Pack</dt><dd>'+eur(p.price)+'</dd></div><div><dt>Frecuencia</dt><dd>'+cap(each(freq))+'</dd></div>'+
  '<div><dt>'+esc(d.what)+'</dt><dd>'+(ship?eur(ship):'Gratis')+'</dd></div>'+
  (disc?'<div><dt>Descuento '+OFFER[p.id].pct+' % (primer cobro)</dt><dd>−'+eur(disc)+'</dd></div>':'')+
  '<div class="tot"><dt>Total hoy<br><small>IVA incluido</small></dt><dd>'+eur(today)+'</dd></div></dl>'+
  '<p class="ren">'+(disc?'Después se':'Se')+' renueva '+each(freq)+' por '+eur(p.price+ship)+' hasta que la canceles. Sin permanencia.</p></div>'+
  (FREQS.length>1?'<fieldset class="cfs"><legend>¿Cada cuánto quieres tu caja?</legend>'+seg("fqc")+'</fieldset>':'')+
  (DLV.length>1?'<fieldset class="cfs dl"><legend>¿Cómo quieres recibirlo?</legend>'+DLV.map(function(o){
    return '<label><input type="radio" name="dlv" value="'+o.id+'"'+(o.id===d.id?' checked':'')+'><span><strong><span>'+esc(o.title)+'</span><span>'+(o.ship?'+'+eur(o.ship):'Gratis')+'</span></strong>'+esc(o.desc)+'</span></label>'}).join('')+'</fieldset>':'')+
  /* El código de club va plegado: no es un descuento y no debe parecer que falta uno. Abierto si se llega con el enlace de un club. */
  '<details class="cfs ccd" id="ccd"'+(codeOpen?' open':'')+'><summary>¿Te ha recomendado RALLYBOX tu club? <span>(opcional)</span></summary>'+
  '<div class="code"><label for="ccode" class="sr">Código de club</label><input id="ccode" placeholder="RALLYBOX-CLUB" autocomplete="off" autocapitalize="characters" value="'+(clubSlug?esc(CLUBS_CFG[clubSlug].code):"")+'"><button type="button" id="ccok">Aplicar</button></div>'+
  '<p class="code-m'+(clubSlug?" ok":"")+'" id="ccm" role="status">'+codeMsg()+'</p></details>'+
  (soldOut(p.id)?'<p class="code-m ko">'+(allSold()?'Las 10 cajas con descuento de '+esc(offClubName())+' ya se han agotado.':'Las cajas de '+esc(p.short||p.name)+' con descuento de '+esc(offClubName())+' ya se han agotado.')+' El precio es el normal.</p>':'')+
  (promoOf(p.id)?'<p class="code-m ok">Código promocional <b>'+esc(promoOf(p.id))+'</b>: '+(OFFER?OFFER[p.id].pct+' % de descuento en el pack, solo en el primer cobro y mientras queden plazas. Si se han agotado, en Stripe verás el precio sin descuento antes de pagar.':'se aplicará automáticamente al pagar.')+'</p>':'')+
  '<div class="chk"><label><input type="checkbox" id="k1"><span>He leído y acepto las <a href="#/condiciones" data-close>condiciones de contratación</a>, el <a href="#/aviso-legal" data-close>aviso legal</a> y la <a href="#/privacidad" data-close>política de privacidad</a>.</span></label>'+
  '<label><input type="checkbox" id="k2"><span>Entiendo que es una suscripción con renovación automática '+each(freq)+' y que tengo derecho de desistimiento según la ley.</span></label></div>'+
  '<a class="btn wide" id="go" role="button" target="_blank" rel="noopener" aria-disabled="true">Contratar y pagar · '+eur(today)+'<span class="bi"><svg><use href="#i-arrow"/></svg></span></a><p id="cm" role="status"></p>'+
  '<p class="secure"><svg aria-hidden="true"><use href="#i-lock"/></svg>Pago seguro en Stripe. Los gastos de envío se muestran desglosados antes de pagar.</p>'+
  '<button class="lnk" id="rm" type="button">Quitar de la cesta</button>';
  var k1=document.getElementById("k1"),k2=document.getElementById("k2"),go=document.getElementById("go");
  k1.checked=!!drawCart.k1;k2.checked=!!drawCart.k2;
  function sync(){drawCart.k1=k1.checked;drawCart.k2=k2.checked;var ok=k1.checked&&k2.checked&&payUrl(cart);go.setAttribute("aria-disabled",ok?"false":"true");if(ok)go.href=checkoutLink(cart);else go.removeAttribute("href")}
  k1.onchange=k2.onchange=sync;sync();
  /* Cambiar la entrega o la frecuencia redibuja el resumen y el total sin perder las casillas marcadas */
  [].forEach.call(cb.querySelectorAll('input[name="dlv"]'),function(r){r.onchange=function(){deliv=r.value;drawCart()}});
  [].forEach.call(cb.querySelectorAll('input[name="fqc"]'),function(r){r.onchange=function(){freq=+r.value;drawFreq();drawCart()}});
  document.getElementById("ccd").ontoggle=function(){codeOpen=this.open};
  document.getElementById("ccok").onclick=applyCode;
  document.getElementById("ccode").onkeydown=function(e){if(e.key==="Enter"){e.preventDefault();applyCode()}};
  go.onclick=function(e){var m=document.getElementById("cm");
    if(!(k1.checked&&k2.checked)){e.preventDefault();m.textContent="Marca las dos casillas para continuar.";var u=k1.checked?k2:k1,l=u.closest("label");l.classList.remove("need");void l.offsetWidth;l.classList.add("need");l.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});u.focus({preventScroll:true})}
    else if(!payUrl(cart)){e.preventDefault();m.textContent="El pago de este pack aún no está activado. No se ha hecho ningún cargo."}
    else{m.textContent="Se abre el pago seguro de Stripe en una pestaña nueva.";RB.track("begin_checkout",{pack:cart,freq:freq,delivery:d.id})}};
}
/* Código de club: RALLYBOX-GUISSONA… Solo asocia la suscripción al club (sin descuento). */
function applyCode(){
  var v=(document.getElementById("ccode").value||"").trim().toUpperCase(),m=document.getElementById("ccm"),found="";
  Object.keys(CLUBS_CFG).forEach(function(k){if(CLUBS_CFG[k].code===v)found=k});
  if(!v){clubSlug="";REF=REF.indexOf("club-")===0?"":REF;drawCart();return}
  if(!found){m.className="code-m ko";m.textContent="Ese código de club no existe. Revisa que esté bien escrito.";return}
  clubSlug=found;REF="club-"+found;
  if(CLUBS_CFG[found].pickup&&dlvList().some(function(x){return x.id==="club"}))deliv="club";
  RB.track("club_code_used",{ref:REF});drawCart();
}
/* Pregunta cuántas cajas con descuento quedan y redibuja tarjetas, aviso y cesta si algo ha cambiado. */
function checkOffer(){
  if(!OFFER||!window.fetch)return;
  fetch("/api/offer?ref="+encodeURIComponent(REF0),{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(j){
    if(!j||!j.left||JSON.stringify(j.left)===JSON.stringify(LEFT))return;
    var cp=cart&&planOf(cart),was=cp?discOf(cp):0;LEFT=j.left;drawPlans();
    /* Si cambia el precio con la cesta abierta, hay que volver a aceptar las condiciones */
    if(cp&&discOf(cp)!==was)drawCart.k1=drawCart.k2=false;if(dlg.open)drawCart();
    var b=document.getElementById("offx");
    if(!allSold()){if(b)b.remove();return}
    if(!b){b=document.createElement("div");b.id="offx";b.className="offx";b.setAttribute("role","status");var h=document.querySelector("#planes .px-head");h.parentNode.insertBefore(b,h)}
    b.innerHTML="<strong>Las 10 cajas con descuento ya se han agotado</strong><p>Las 10 primeras cajas de "+esc(offClubName())+" ya tienen dueño. Puedes suscribirte igualmente al precio normal, sin permanencia y con recogida gratis en el club.</p>";
    if(!offMoved)offGo();
  }).catch(function(){});
}
checkOffer();
function openCart(){checkOffer();drawCart();if(!dlg.open)dlg.showModal()}
function selectPack(id){if(cart!==id)drawCart.k1=drawCart.k2=false;cart=id;RB.track("select_pack",{pack:id});openCart()}
pl.addEventListener("click",function(e){var b=e.target.closest("button[data-id]");if(b)selectPack(b.dataset.id)});
document.getElementById("ct").onclick=openCart;
dlg.addEventListener("click",function(e){
  if(e.target===dlg||e.target.closest("#dc")||e.target.closest("[data-close]"))dlg.close();
  if(e.target.closest("#rm")){cart=null;drawCart()}
});
/* Para el recomendador (js/site.js) */
window.RBShop={plans:PLANS,eur:eur,botes:botes,kit:kit,select:selectPack};

/* ---------- Mi cuenta: explica el acceso y lleva al portal de cliente de Stripe ---------- */
var acd=document.getElementById("acd");
function openAcc(){RB.closeMenu();if(!acd.open)acd.showModal()}
if(CONFIG.portalUrl){var ac=document.getElementById("acc");ac.hidden=false;document.getElementById("ago").href=CONFIG.portalUrl;
document.addEventListener("click",function(e){var a=e.target.closest('a[href="#mi-cuenta"],a[href="/#mi-cuenta"]');if(a){e.preventDefault();openAcc()}});
acd.addEventListener("click",function(e){if(e.target===acd||e.target.closest("#ac"))acd.close()});
var accHash=function(){if(location.hash==="#mi-cuenta"){openAcc();history.replaceState(null,"",location.pathname+location.search)}};
addEventListener("hashchange",accHash);accHash()}
drawCart();
/* Enlaces /#pack-start, /#pack-player o /#pack-pro (asistente, recomendador u otras páginas): abren la cesta con ese pack */
function packHash(){var m=/^#pack-(start|player|pro)$/.exec(location.hash);if(!m||!planOf(m[1]))return;history.replaceState(null,"",location.pathname+location.search+"#planes");var s=document.getElementById("planes");if(s)s.scrollIntoView();selectPack(m[1])}
addEventListener("hashchange",packHash);packHash();

/* ---------- Puntos de recogida: elegir club en la lista o en el mapa; Google Maps solo se carga al pulsar el botón ---------- */
var mframe=document.getElementById("mframe"),mname=document.getElementById("mname"),gmap=null;
function pickClub(id){
  document.querySelectorAll(".clb").forEach(function(b){var on=b.dataset.club===id;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);if(on){mname.textContent=b.querySelector("b").textContent;if(gmap)gmap.src="https://www.google.com/maps?q="+b.dataset.q+"&output=embed"}});
  document.querySelectorAll(".mpin").forEach(function(p){p.classList.toggle("on",p.dataset.club===id)});
}
document.querySelectorAll(".clb").forEach(function(b){b.addEventListener("click",function(){pickClub(b.dataset.club)})});
document.querySelectorAll(".mpin").forEach(function(p){p.addEventListener("click",function(){pickClub(p.dataset.club)});p.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();pickClub(p.dataset.club)}})});
document.getElementById("mload").addEventListener("click",function(){
  var b=document.querySelector(".clb.on");
  if(!gmap){gmap=document.createElement("iframe");gmap.title="Mapa de Google del club seleccionado";gmap.loading="lazy";gmap.referrerPolicy="no-referrer-when-downgrade";gmap.setAttribute("allowfullscreen","");mframe.appendChild(gmap);document.getElementById("map").classList.add("live");this.querySelector("span").textContent="Mapa de Google cargado"}
  gmap.src="https://www.google.com/maps?q="+b.dataset.q+"&output=embed";
});

/* ---------- Páginas legales (#/condiciones, #/privacidad…) dentro de la portada ---------- */
var T={gracias:"Gracias por tu suscripción",condiciones:"Condiciones de contratación",privacidad:"Política de privacidad",cookies:"Política de cookies","aviso-legal":"Aviso legal",envios:"Política de envíos",devoluciones:"Devoluciones y desistimiento",garantia:"Garantía legal","avis-legal":"Avís legal",privacitat:"Política de privacitat",galetes:"Política de galetes",condicions:"Condicions de contractació"};
var CA={"avis-legal":1,privacitat:1,galetes:1,condicions:1};
var SUB={envios:"envios",devoluciones:"desistimiento",garantia:"garantia"};
var HOME_TITLE=document.title;
function route(){var h=location.hash,r=h.indexOf("#/")===0?h.slice(2):"",on=!!T[r],m=document.getElementById("top");
document.getElementById("legal").hidden=!on;m.hidden=on;document.documentElement.classList.toggle("no-hero",on);
var rr=SUB[r]?"condiciones":r;document.querySelectorAll("[data-r]").forEach(function(a){a.hidden=a.dataset.r!==rr});
document.title=on?T[r]+" · RALLYBOX":HOME_TITLE;document.documentElement.lang=CA[r]?"ca":"es";
if(on){var sec=SUB[r]&&document.getElementById(SUB[r]);scrollTo(0,0);if(sec){setTimeout(function(){sec.scrollIntoView()},120)}}else if(h.length>1&&h!=="#mi-cuenta"){var t=document.getElementById(h.slice(1));if(t)t.scrollIntoView()}}
addEventListener("hashchange",route);route();
/* Enlaces internos (#seccion o /#seccion): un solo desplazamiento suave, sin el segundo salto del hashchange */
document.addEventListener("click",function(e){var l=e.target.closest('a[href^="#"],a[href^="/#"]');if(!l||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey)return;
  var h=l.getAttribute("href").replace(/^\//,"");if(h.length<2||h.indexOf("#/")===0||h==="#mi-cuenta"||/^#pack-/.test(h)||!document.getElementById("legal").hidden)return;
  var t=document.getElementById(h.slice(1));if(!t)return;e.preventDefault();RB.closeMenu();if(location.hash!==h)history.pushState(null,"",h);t.scrollIntoView()});

/* Precio «desde»: el pack más barato */
var from=eur(Math.min.apply(null,PLANS.map(function(p){return p.price})));
["hfrom","hfrom2"].forEach(function(id){var el=document.getElementById(id);if(el)el.textContent=from});
