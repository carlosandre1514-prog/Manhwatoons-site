/* Efeitos da tela de login/cadastro/recuperar. Não mexe em nenhum id usado pelo Firebase. */
(function(){
var AV=["login","cadastro","recuperar","autor","envio","denuncia"],B=document.body,fr=document.createDocumentFragment();
var bg=document.createElement("div");bg.className="auth-bg";bg.setAttribute("aria-hidden","true");
function R(a,z){return a+Math.random()*(z-a)}
function cena(){var h='<div class="moon"></div><div class="shoot"></div>';
for(var i=0;i<46;i++)h+='<i class="st" style="--x:'+R(0,100).toFixed(1)+'%;--y:'+R(0,58).toFixed(1)+'%;--s:'+R(1,2.6).toFixed(1)+'px;--d:'+R(2.5,6).toFixed(1)+'s;--l:-'+R(0,6).toFixed(1)+'s"></i>';
h+='<svg class="m1" viewBox="0 0 800 400" preserveAspectRatio="none"><path d="M0 250 L70 160 L130 215 L230 90 L320 200 L410 135 L500 225 L610 110 L700 200 L800 150 L800 400 L0 400Z" fill="#0b3a22" stroke="rgba(0,224,92,.4)" stroke-width="1.5"/></svg>';
h+='<svg class="m2" viewBox="0 0 800 400" preserveAspectRatio="none"><path d="M0 290 L100 200 L170 250 L270 150 L360 245 L460 175 L560 260 L660 170 L760 240 L800 215 L800 400 L0 400Z" fill="#06210f"/></svg>';
h+='<div class="mist"></div>';
h+='<svg class="m3" viewBox="0 0 800 400" preserveAspectRatio="none"><path d="M0 320 L80 260 L150 300 L250 220 L340 295 L440 250 L540 310 L640 240 L730 295 L800 270 L800 400 L0 400Z" fill="#020a05"/></svg>';
for(var j=0;j<7;j++)h+='<i class="qi" style="--x:'+R(0,100).toFixed(1)+'%;--s:'+R(3,6).toFixed(1)+'px;--d:'+R(8,15).toFixed(1)+'s;--l:-'+R(0,12).toFixed(1)+'s"></i>';
bg.innerHTML=h;}
B.insertBefore(bg,B.firstChild);
/* vídeo de fundo (se falhar, economizar dados ou carregar devagar, continua o cenário em CSS) */
var VS=window.__loginBg||"assets/video/login-bg.mp4",VP=window.__loginPoster||"assets/video/login-poster.jpg",vd=null,rm=matchMedia("(prefers-reduced-motion: reduce)").matches,sd=navigator.connection&&navigator.connection.saveData;
if(sd)cena();else{bg.classList.add("pv");bg.style.background="#02100a url("+VP+") center/cover no-repeat"}
function vid(on){
if(on&&!vd&&!sd){vd=document.createElement("video");vd.className="bgv";vd.muted=true;vd.loop=true;vd.playsInline=true;vd.setAttribute("playsinline","");vd.setAttribute("aria-hidden","true");vd.poster=VP;vd.preload="auto";
vd.onerror=function(){vd.remove();vd=null;bg.classList.remove("pv");bg.style.background="";cena()};vd.oncanplay=function(){vd.classList.add("ok")};vd.src=VS;bg.insertBefore(vd,bg.firstChild)}
if(vd){if(on&&!rm){var q=vd.play();if(q&&q.catch)q.catch(function(){})}else vd.pause()}}

/* barra de fundo e menus somem nas telas de acesso */
function sync(){B.classList.toggle("auth",AV.some(function(id){var e=document.getElementById(id);return e&&e.classList.contains("on")}));vid(B.classList.contains("auth"))}
AV.forEach(function(id){var e=document.getElementById(id);if(e)new MutationObserver(sync).observe(e,{attributes:true,attributeFilter:["class"]})});sync();
/* frases que trocam */
var T=["Leia. Suba de nível. Ascenda.","Cada capítulo é um passo no cultivo.","Sua jornada continua de onde parou."],k=0,tg=document.querySelectorAll(".au-tag");
function tx(){tg.forEach(function(t){t.textContent=T[k]})}tx();
setInterval(function(){if(!B.classList.contains("auth"))return;tg.forEach(function(t){t.classList.add("f")});setTimeout(function(){k=(k+1)%T.length;tx();tg.forEach(function(t){t.classList.remove("f")})},350)},3200);
/* olho para mostrar/ocultar a senha */
document.querySelectorAll(".au input[type=password]").forEach(function(inp){
var w=document.createElement("span");w.className="pwf";inp.replaceWith(w);w.appendChild(inp);
var b=document.createElement("button");b.type="button";b.className="eye";b.textContent="👁";b.setAttribute("aria-label","Mostrar senha");b.setAttribute("aria-pressed","false");
b.onclick=function(){var s=inp.type==="password";inp.type=s?"text":"password";b.setAttribute("aria-pressed",s);b.setAttribute("aria-label",s?"Ocultar senha":"Mostrar senha")};w.appendChild(b)});
/* força da senha no cadastro */
var cp=document.getElementById("cp");
if(cp){var m=document.createElement("div");m.className="pw";m.innerHTML="<i></i>";var t=document.createElement("span");t.className="pwt";
var h=cp.closest("label");h.insertBefore(m,h.querySelector(".er"));h.insertBefore(t,h.querySelector(".er"));
cp.addEventListener("input",function(){var v=cp.value,s=0;if(v.length>=6)s++;if(v.length>=10)s++;if(/[a-z]/.test(v)&&/[A-Z]/.test(v))s++;if(/\d/.test(v))s++;if(/[^A-Za-z0-9]/.test(v))s++;
var n=v?Math.max(1,s):0;m.firstChild.style.width=n*20+"%";m.firstChild.style.background=n<3?"#c8475b":n<4?"#e0b400":"#00e05c";t.textContent=v?["","Fraca","Fraca","Média","Boa","Forte"][n]:""})}
/* tremida quando um campo dá erro */
new MutationObserver(function(ms){ms.forEach(function(r){var e=r.target;if(e.classList.contains("bad")&&e.closest(".au")){var l=e.closest("label")||e;l.classList.remove("shake");void l.offsetWidth;l.classList.add("shake")}})}).observe(document.body,{subtree:true,attributes:true,attributeFilter:["class"]});
})();
