var AstroMath=(function(){
  var rad=Math.PI/180,dayMs=864e5,J1970=2440588,J2000=2451545,e=rad*23.4397;
  function toJulian(d){return d.valueOf()/dayMs-.5+J1970}
  function fromJulian(j){return new Date((j+.5-J1970)*dayMs)}
  function toDays(d){return toJulian(d)-J2000}
  function ra(l,b){return Math.atan2(Math.sin(l)*Math.cos(e)-Math.tan(b)*Math.sin(e),Math.cos(l))}
  function dec(l,b){return Math.asin(Math.sin(b)*Math.cos(e)+Math.cos(b)*Math.sin(e)*Math.sin(l))}
  function alt(H,phi,d){return Math.asin(Math.sin(phi)*Math.sin(d)+Math.cos(phi)*Math.cos(d)*Math.cos(H))}
  function sidereal(d,lw){return rad*(280.16+360.9856235*d)-lw}
  function sunM(d){return rad*(357.5291+.98560028*d)}
  function eclLon(M){var C=rad*(1.9148*Math.sin(M)+.02*Math.sin(2*M)+.0003*Math.sin(3*M));return M+C+rad*102.9372+Math.PI}
  function sunCoords(d){var L=eclLon(sunM(d));return{dec:dec(L,0),ra:ra(L,0)}}
  function getSunTimes(date,lat,lng){
    var lw=rad*-lng,phi=rad*lat,d=toDays(date);
    var n=Math.round(d-.0009-lw/(2*Math.PI)),ds=.0009+lw/(2*Math.PI)+n;
    var M=sunM(ds),L=eclLon(M),de=dec(L,0);
    var Jnoon=J2000+ds+.0053*Math.sin(M)-.0069*Math.sin(2*L);
    function calc(h0){
      var w0=Math.acos((Math.sin(h0*rad)-Math.sin(phi)*Math.sin(de))/(Math.cos(phi)*Math.cos(de)));
      if(isNaN(w0))return{rise:null,set:null};
      var Js=J2000+.0009+(w0+lw)/(2*Math.PI)+n+.0053*Math.sin(M)-.0069*Math.sin(2*L);
      return{rise:fromJulian(Jnoon-(Js-Jnoon)),set:fromJulian(Js)};
    }
    var s=calc(-.833),civ=calc(-6),naut=calc(-12),ast=calc(-18);
    return{
      sunrise:s.rise,sunset:s.set,
      civilDawn:civ.rise,civilDusk:civ.set,
      nautDawn:naut.rise,nautDusk:naut.set,
      night:ast.set,nightEnd:ast.rise
    };
  }
  function moonCoords(d){
    var L=rad*(218.316+13.176396*d),M=rad*(134.963+13.064993*d),F=rad*(93.272+13.22935*d);
    var l=L+rad*6.289*Math.sin(M),b=rad*5.128*Math.sin(F);
    return{ra:ra(l,b),dec:dec(l,b),dist:385001-20905*Math.cos(M)};
  }
  function getMoonPosition(date,lat,lng){
    var lw=rad*-lng,phi=rad*lat,d=toDays(date),c=moonCoords(d);
    var h=alt(sidereal(d,lw)-c.ra,phi,c.dec);
    h=h+rad*.017/Math.tan(h+rad*10.26/(h+rad*5.1));
    return{altitude:h};
  }
  function getMoonIllumination(date){
    var d=toDays(date),s=sunCoords(d),m=moonCoords(d),sd=149598000;
    var phi=Math.acos(Math.sin(s.dec)*Math.sin(m.dec)+Math.cos(s.dec)*Math.cos(m.dec)*Math.cos(s.ra-m.ra));
    var inc=Math.atan2(sd*Math.sin(phi),m.dist-sd*Math.cos(phi));
    var angle=Math.atan2(Math.cos(s.dec)*Math.sin(s.ra-m.ra),Math.sin(s.dec)*Math.cos(m.dec)-Math.cos(s.dec)*Math.sin(m.dec)*Math.cos(s.ra-m.ra));
    return{fraction:(1+Math.cos(inc))/2,phase:.5+.5*inc*(angle<0?-1:1)/Math.PI};
  }
  function getMoonTimes(start,lat,lng){
    var t=new Date(start.getTime()),hc=.133*rad;
    var h0=getMoonPosition(t,lat,lng).altitude-hc,rise=null,set=null;
    for(var i=1;i<=24;i+=2){
      var h1=getMoonPosition(new Date(t.valueOf()+i*36e5),lat,lng).altitude-hc;
      var h2=getMoonPosition(new Date(t.valueOf()+(i+1)*36e5),lat,lng).altitude-hc;
      var a=(h0+h2)/2-h1,b=(h2-h0)/2,xe=-b/(2*a),ye=(a*xe+b)*xe+h1,disc=b*b-4*a*h1,roots=0,x1=0,x2=0;
      if(disc>=0){
        var dx=Math.sqrt(disc)/(Math.abs(a)*2);x1=xe-dx;x2=xe+dx;
        if(Math.abs(x1)<=1)roots++;if(Math.abs(x2)<=1)roots++;if(x1<-1)x1=x2;
      }
      if(roots===1){if(h0<0)rise=i+x1;else set=i+x1}
      else if(roots===2){rise=i+(ye<0?x2:x1);set=i+(ye<0?x1:x2)}
      if(rise&&set)break;
      h0=h2;
    }
    return{rise:rise?new Date(t.valueOf()+rise*36e5):null,set:set?new Date(t.valueOf()+set*36e5):null};
  }
  return{getSunTimes:getSunTimes,getMoonPosition:getMoonPosition,getMoonIllumination:getMoonIllumination,getMoonTimes:getMoonTimes};
})();

var $=function(id){return document.getElementById(id)};
var urlParams=new URLSearchParams(location.search);
var currentLat=parseFloat(urlParams.get("lat"))||49.18;
var currentLon=parseFloat(urlParams.get("lon"))||19.03;
var currentName=urlParams.get("name")||"Malá Fatra (Vrátna)";
var weather=null,tz="Europe/Bratislava",utcOffset=0,selectedNight=0,loadSeq=0;
var prevIss=null,nightContext={moonIll:0,minSpread:5};
var reportSummary=null,selectedVerdict="go";

var DARK_SKY_AREAS=[
  {lat:49.18,lon:19.03,name:"Malá Fatra (Vrátna)"},
  {lat:48.575,lon:19.528,name:"Hriňová / Poľana"},
  {lat:49.045,lon:22.256,name:"Poloniny (SK)"},
  {lat:48.884,lon:19.124,name:"Veľká Fatra (SK)"},
  {lat:48.774,lon:19.988,name:"Muránska planina"},
  {lat:49.493,lon:18.431,name:"Beskydy (CZ/SK)"},
  {lat:50.818,lon:15.356,name:"Jizerky (CZ)"},
  {lat:49.992,lon:13.232,name:"Manětín (CZ)"}
];

var METEORS=[
  {name:"Kvadrantidy",peak:"3. – 4. január",zhr:"110/hod",month:1,day:4},
  {name:"Lyridy",peak:"22. – 23. apríl",zhr:"18/hod",month:4,day:22},
  {name:"Eta Akvaridy",peak:"5. – 6. máj",zhr:"50/hod (od nás ~10)",month:5,day:6},
  {name:"Perzeidy",peak:"12. – 13. august",zhr:"100/hod",month:8,day:12},
  {name:"Orionidy",peak:"21. – 22. október",zhr:"20/hod",month:10,day:21},
  {name:"Leonidy",peak:"17. – 18. november",zhr:"15/hod",month:11,day:17},
  {name:"Geminidy",peak:"13. – 14. december",zhr:"150/hod",month:12,day:14}
];

/* ---------- Plynulé schovanie hlavičky pri rolovaní nadol ---------- */
(function(){
  var hdr=$("mainHeader"),lastY=window.scrollY||0,ticking=false;
  if(!hdr)return;
  window.addEventListener("scroll",function(){
    if(!ticking){
      window.requestAnimationFrame(function(){
        var y=window.scrollY||0;
        if(y>85&&y>lastY+6){
          hdr.classList.add("header-hidden");
        }else if(y<lastY-4||y<=50){
          hdr.classList.remove("header-hidden");
        }
        lastY=y;
        ticking=false;
      });
      ticking=true;
    }
  },{passive:true});
})();

/* ---------- Vlastné rozloženie kariet (Drag & Drop + šípky + localStorage) ---------- */
var DEFAULT_TOP_ORDER=["scoreCard","weatherCard","nightCard","moonCard","auroraCard","issCard"];
var DEFAULT_BOTTOM_ORDER=["calcCard","camTipsCard","meteorsCard","guideCard"];
var dragSrcCard=null;

function applyCardOrder(gridId,order){
  var grid=$(gridId);
  if(!grid||!Array.isArray(order))return;
  order.forEach(function(id){
    var el=$(id);
    if(el&&el.parentElement===grid)grid.appendChild(el);
  });
}

function loadSavedLayout(){
  try{
    var saved=JSON.parse(localStorage.getItem("astro_track_layout")||"null");
    if(!saved)return;
    if(saved.top)applyCardOrder("topCardsGrid",saved.top);
    if(saved.bottom)applyCardOrder("bottomCardsGrid",saved.bottom);
  }catch(e){}
}

function saveLayout(){
  try{
    var top=Array.from($("topCardsGrid").children).map(function(c){return c.id}).filter(Boolean);
    var bottom=Array.from($("bottomCardsGrid").children).map(function(c){return c.id}).filter(Boolean);
    localStorage.setItem("astro_track_layout",JSON.stringify({top:top,bottom:bottom}));
  }catch(e){}
}

function setLayoutEditMode(enabled){
  document.body.classList.toggle("edit-layout",enabled);
  var btn=$("layoutModeBtn"),rst=$("resetLayoutBtn");
  btn.textContent=enabled?"✓ Hotovo":"🧩 Rozloženie";
  btn.classList.toggle("btn-accent",enabled);
  rst.style.display=enabled?"inline-flex":"none";
  document.querySelectorAll(".card[data-card-id]").forEach(function(card){
    card.setAttribute("draggable",enabled?"true":"false");
  });
}

$("layoutModeBtn").onclick=function(){
  setLayoutEditMode(!document.body.classList.contains("edit-layout"));
};

$("resetLayoutBtn").onclick=function(){
  try{localStorage.removeItem("astro_track_layout")}catch(e){}
  applyCardOrder("topCardsGrid",DEFAULT_TOP_ORDER);
  applyCardOrder("bottomCardsGrid",DEFAULT_BOTTOM_ORDER);
};

/* ---------- Spotlight, Accordion & Drag/Drop na kartách ---------- */
document.querySelectorAll(".card").forEach(function(card){
  card.addEventListener("mousemove",function(ev){
    var r=card.getBoundingClientRect();
    card.style.setProperty("--mx",(ev.clientX-r.left)+"px");
    card.style.setProperty("--my",(ev.clientY-r.top)+"px");
  });

  // Tlačidlá šípok pre presun karty (ideálne na mobil)
  card.querySelectorAll(".move-btn").forEach(function(mBtn){
    mBtn.addEventListener("click",function(ev){
      ev.stopPropagation();
      var dir=parseInt(mBtn.dataset.dir,10);
      var parent=card.parentElement;
      if(!parent)return;
      if(dir<0&&card.previousElementSibling){
        parent.insertBefore(card,card.previousElementSibling);
        saveLayout();
      }else if(dir>0&&card.nextElementSibling){
        parent.insertBefore(card.nextElementSibling,card);
        saveLayout();
      }
    });
  });

  // Desktop Drag & Drop
  if(card.dataset.cardId){
    card.addEventListener("dragstart",function(ev){
      if(!document.body.classList.contains("edit-layout")){ev.preventDefault();return}
      dragSrcCard=card;
      card.classList.add("dragging");
      if(ev.dataTransfer){
        ev.dataTransfer.effectAllowed="move";
        try{ev.dataTransfer.setData("text/plain",card.id)}catch(e){}
      }
    });
    card.addEventListener("dragover",function(ev){
      if(!dragSrcCard||dragSrcCard===card||dragSrcCard.parentElement!==card.parentElement)return;
      ev.preventDefault();
      if(ev.dataTransfer)ev.dataTransfer.dropEffect="move";
      card.classList.add("drag-over");
    });
    card.addEventListener("dragleave",function(){
      card.classList.remove("drag-over");
    });
    card.addEventListener("drop",function(ev){
      if(!dragSrcCard||dragSrcCard===card||dragSrcCard.parentElement!==card.parentElement)return;
      ev.preventDefault();
      card.classList.remove("drag-over");
      var parent=card.parentElement;
      var siblings=Array.from(parent.children);
      var srcIdx=siblings.indexOf(dragSrcCard);
      var dstIdx=siblings.indexOf(card);
      if(srcIdx<dstIdx)parent.insertBefore(dragSrcCard,card.nextSibling);
      else parent.insertBefore(dragSrcCard,card);
      saveLayout();
    });
    card.addEventListener("dragend",function(){
      card.classList.remove("dragging");
      document.querySelectorAll(".card.drag-over").forEach(function(el){el.classList.remove("drag-over")});
      dragSrcCard=null;
    });
  }

  // Rozbaľovanie detailov
  if(card.classList.contains("interactive")){
    var toggleBtn=card.querySelector(".card-toggle");
    var baseLabel=toggleBtn?toggleBtn.textContent.replace(/^[▾▴]\s*/,""):"Detail";
    function toggleCard(){
      if(document.body.classList.contains("edit-layout"))return;
      var exp=card.classList.toggle("expanded");
      if(toggleBtn){
        toggleBtn.setAttribute("aria-expanded",String(exp));
        toggleBtn.textContent=(exp?"▴ Skryť":"▾ "+baseLabel);
      }
    }
    card.addEventListener("click",function(ev){
      if(document.body.classList.contains("edit-layout"))return;
      if(ev.target.closest("a,input,select,.card-toggle,.card-move-bar"))return;
      toggleCard();
    });
    if(toggleBtn){
      toggleBtn.addEventListener("click",function(ev){
        ev.stopPropagation();
        toggleCard();
      });
    }
  }
});

/* ---------- Nočný červený režim ---------- */
$("redModeBtn").onclick=function(){
  document.body.classList.toggle("red-mode");
  $("redModeBtn").textContent=document.body.classList.contains("red-mode")?"🔵 Štandardný režim":"🔴 Nočný režim";
};

/* ---------- Roletka: Tmavé oblasti SK/CZ ---------- */
function initDarkSkySelect(){
  var sel=$("darkSkySelect");
  DARK_SKY_AREAS.forEach(function(p,idx){
    var opt=document.createElement("option");
    opt.value=String(idx);
    opt.textContent=p.name;
    sel.appendChild(opt);
  });
  sel.onchange=function(){
    if(sel.value==="")return;
    var p=DARK_SKY_AREAS[parseInt(sel.value,10)];
    if(p){
      cityInput.value="";
      setLocation(p.lat,p.lon,p.name);
    }
  };
}
function syncDarkSkySelect(){
  var sel=$("darkSkySelect");
  var matchIdx=DARK_SKY_AREAS.findIndex(function(p){
    return Math.abs(p.lat-currentLat)<1e-3&&Math.abs(p.lon-currentLon)<1e-3;
  });
  sel.value=matchIdx>=0?String(matchIdx):"";
}

/* ---------- Astrofoto kalkulačka (NPF & Pravidlo 500) ---------- */
var SENSORS={
  ff:{crop:1.0,pitch:5.9},
  apsc15:{crop:1.5,pitch:3.9},
  apsc16:{crop:1.6,pitch:3.7},
  mft:{crop:2.0,pitch:3.3}
};
function loadCamPrefs(){
  try{
    var saved=JSON.parse(localStorage.getItem("astro_track_cam")||"null");
    if(saved){
      if(saved.sensor&&SENSORS[saved.sensor])$("camSensor").value=saved.sensor;
      if(saved.focal)$("camFocal").value=saved.focal;
      if(saved.aperture)$("camAperture").value=saved.aperture;
    }
  }catch(e){}
}
function saveCamPrefs(){
  try{
    localStorage.setItem("astro_track_cam",JSON.stringify({
      sensor:$("camSensor").value,
      focal:$("camFocal").value,
      aperture:$("camAperture").value
    }));
  }catch(e){}
}
function updateCamCalc(){
  var sKey=$("camSensor").value;
  var s=SENSORS[sKey]||SENSORS.ff;
  var f=Math.max(6,Math.min(600,parseFloat($("camFocal").value)||24));
  var ap=parseFloat($("camAperture").value)||1.8;

  var npf=(35*ap+30*s.pitch)/f;
  var r500=500/(f*s.crop);

  $("npfResult").textContent=npf.toFixed(1)+" s";
  $("r500Result").textContent=(r500>=10?Math.round(r500):r500.toFixed(1))+" s";

  document.querySelectorAll("#focalPresets .cam-chip").forEach(function(b){
    b.classList.toggle("active",parseFloat(b.dataset.f)===f);
  });

  var isoTip=nightContext.moonIll>0.55
    ?"Mesiac silno svieti ("+Math.round(nightContext.moonIll*100)+" %) — drž ISO nižšie (800 – 1600), aby neprepálil oblohu."
    :"Tmavá noc — skús ISO 1600 – 3200 (na test kompozície pokojne ISO 6400).";
  var dewTip=nightContext.minSpread<2?" Pozor na rosu (Δ "+nightContext.minSpread.toFixed(1)+" °C)!":"";
  $("camNightTip").textContent=isoTip+dewTip;
  saveCamPrefs();
}
$("camSensor").onchange=updateCamCalc;
$("camFocal").oninput=updateCamCalc;
$("camAperture").onchange=updateCamCalc;
document.querySelectorAll("#focalPresets .cam-chip").forEach(function(btn){
  btn.onclick=function(){
    $("camFocal").value=btn.dataset.f;
    updateCamCalc();
  };
});

/* ---------- Moje pripnuté lokality (localStorage) ---------- */
function getCustomLocs(){
  try{return JSON.parse(localStorage.getItem("astro_track_custom_locs")||"[]")}catch(e){return[]}
}
function saveCustomLocs(list){
  try{localStorage.setItem("astro_track_custom_locs",JSON.stringify(list))}catch(e){}
}
function isLocPinned(lat,lon){
  return getCustomLocs().some(function(p){return Math.abs(p.lat-lat)<1e-3&&Math.abs(p.lon-lon)<1e-3});
}
function updatePinBtn(){
  var btn=$("pinLocBtn");
  if(isLocPinned(currentLat,currentLon)){
    btn.textContent="✓ Pripnuté";btn.disabled=true;
  }else{
    btn.textContent="📌 Pripnúť";btn.disabled=false;
  }
}
$("pinLocBtn").onclick=function(){
  if(isLocPinned(currentLat,currentLon))return;
  var list=getCustomLocs();
  var shortName=currentName.split(",")[0].trim();
  list.unshift({lat:currentLat,lon:currentLon,name:currentName,short:shortName});
  saveCustomLocs(list.slice(0,10));
  renderPresets();
  updatePinBtn();
};

function renderPresets(){
  var bar=$("presetsBar");bar.textContent="";
  var lbl=document.createElement("span");lbl.className="preset-label";lbl.textContent="Moje miesta:";
  bar.appendChild(lbl);

  var customs=getCustomLocs();
  if(!customs.length){
    var empty=document.createElement("span");
    empty.className="preset-empty";
    empty.textContent="zatiaľ žiadne — vyhľadaj obec a klikni na 📌 Pripnúť";
    bar.appendChild(empty);
    return;
  }

  customs.forEach(function(p,idx){
    var chip=document.createElement("div");
    chip.className="chip"+(Math.abs(p.lat-currentLat)<1e-3&&Math.abs(p.lon-currentLon)<1e-3?" active":"");
    chip.tabIndex=0;
    var txt=document.createElement("span");txt.textContent="📌 "+(p.short||p.name);
    var del=document.createElement("span");del.className="chip-del";del.textContent="×";del.title="Odstrániť lokalitu";
    del.addEventListener("click",function(ev){
      ev.stopPropagation();
      var next=getCustomLocs();next.splice(idx,1);saveCustomLocs(next);
      renderPresets();updatePinBtn();
    });
    chip.appendChild(txt);chip.appendChild(del);
    chip.onclick=function(){setLocation(p.lat,p.lon,p.name)};
    chip.onkeydown=function(ev){if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();setLocation(p.lat,p.lon,p.name)}};
    bar.appendChild(chip);
  });
}

$("geoBtn").onclick=function(){
  if(!navigator.geolocation){alert("Prehliadač nepodporuje GPS polohu.");return}
  navigator.geolocation.getCurrentPosition(function(p){
    setLocation(p.coords.latitude,p.coords.longitude,"Moja GPS poloha ("+p.coords.latitude.toFixed(2)+", "+p.coords.longitude.toFixed(2)+")");
  },function(){alert("Nepodarilo sa získať polohu. Povoľ prístup k polohe v prehliadači.")});
};

/* ---------- Vyhľadávanie obcí ---------- */
var searchTimer=null,searchSeq=0,cityInput=$("cityInput"),sugBox=$("suggestionsBox");
function showMsg(text){
  sugBox.textContent="";
  var d=document.createElement("div");d.className="sug-item";d.style.color="var(--muted)";d.textContent=text;
  sugBox.appendChild(d);sugBox.classList.add("open");
}
cityInput.oninput=function(){
  clearTimeout(searchTimer);
  var q=cityInput.value.trim();
  if(q.length<2){sugBox.classList.remove("open");return}
  searchTimer=setTimeout(async function(){
    var my=++searchSeq;
    try{
      var urls=["SK","CZ"].map(function(cc){
        return "https://geocoding-api.open-meteo.com/v1/search?name="+encodeURIComponent(q)+"&count=6&language=sk&format=json&countryCode="+cc;
      });
      var parts=await Promise.all(urls.map(function(u){return fetch(u).then(function(r){return r.json()}).catch(function(){return{}})}));
      if(my!==searchSeq)return;
      var seen={},list=[];
      parts.forEach(function(p){(p.results||[]).forEach(function(r){if(!seen[r.id]){seen[r.id]=1;list.push(r)}})});
      if(!list.length){showMsg("Žiadna obec v SK/CZ sa nenašla.");return}
      sugBox.textContent="";
      list.slice(0,10).forEach(function(r){
        var label=r.name+(r.admin1?", "+r.admin1:"")+" ("+r.country_code+")";
        var d=document.createElement("div");d.className="sug-item";d.textContent=label;
        d.addEventListener("click",function(){
          cityInput.value=label;sugBox.classList.remove("open");
          setLocation(r.latitude,r.longitude,label);
        });
        sugBox.appendChild(d);
      });
      sugBox.classList.add("open");
    }catch(err){if(my===searchSeq)showMsg("Vyhľadávanie je dočasne nedostupné.")}
  },300);
};
document.addEventListener("click",function(ev){if(!ev.target.closest(".search-wrap"))sugBox.classList.remove("open")});

/* ---------- Pomocné funkcie ---------- */
function formatTime(d){
  if(!d||isNaN(d.getTime()))return "--:--";
  return d.toLocaleTimeString("sk-SK",{hour:"2-digit",minute:"2-digit",timeZone:tz});
}
function formatDur(ms){
  var mins=Math.max(0,Math.round(ms/60000));
  var h=Math.floor(mins/60),m=mins%60;
  return h>0?(h+" h "+m+" min"):(m+" min");
}
function wmoDesc(code){
  if(code===0)return "Jasno";
  if(code<=2)return "Polojasno";
  if(code===3)return "Zamračené";
  if(code===45||code===48)return "Hmla / námraza";
  if(code>=51&&code<=57)return "Mrholenie";
  if(code>=61&&code<=67)return "Dážď";
  if(code>=71&&code<=77)return "Sneženie";
  if(code>=80&&code<=82)return "Prehánky";
  if(code>=85&&code<=86)return "Sneh. prehánky";
  if(code>=95)return "Búrka";
  return "Oblačno";
}
function gearAdvice(minT,drop){
  if(minT<=-5&&drop>=6)return "🥶 Mráz + pokles -"+drop.toFixed(0)+" °C — temperuj 30 min, baterky do vrecka";
  if(minT<=-5)return "🔋 Silný mráz — Li-Ion baterky rýchlo padajú, náhradné drž v teple";
  if(drop>=6)return "🌡️ Prudký pokles (-"+drop.toFixed(0)+" °C) — nechaj techniku 30 min temperovať";
  if(minT<=0)return "❄️ Pod nulou — pozor na námrazu na tubuse a stuhnuté káble";
  if(drop<=3)return "🔭 Tepelne stabilná noc — minimum prúdenia teplého vzduchu okolo skla";
  return "📷 Pohodové podmienky — stačí 15 min na vyrovnanie teploty optiky";
}
function moonPhaseName(p){
  if(p<.03||p>.97)return "Nov (ideálne)";
  if(p<.22)return "Dorastajúci kosáčik";
  if(p<.28)return "Prvá štvrť";
  if(p<.47)return "Dorastajúci Mesiac";
  if(p<.53)return "Spln (ruší jasom)";
  if(p<.72)return "Cúvajúci Mesiac";
  if(p<.78)return "Posledná štvrť";
  return "Cúvajúci kosáčik";
}
function updateMoonSvg(fraction,phase){
  var pathEl=$("moonLitPath");
  if(!pathEl)return;
  var f=Math.max(0,Math.min(1,fraction));
  if(f<0.01){pathEl.setAttribute("d","");return}
  if(f>0.99){pathEl.setAttribute("d","M 24 4 A 20 20 0 1 1 24 44 A 20 20 0 1 1 24 4 Z");return}
  var rx=Math.abs(1-2*f)*20;
  var waxing=phase<=0.5;
  var limbSweep=waxing?1:0;
  var termSweep=waxing?(f<0.5?0:1):(f<0.5?1:0);
  var d="M 24 4 A 20 20 0 0 "+limbSweep+" 24 44 A "+rx.toFixed(2)+" 20 0 0 "+termSweep+" 24 4 Z";
  pathEl.setAttribute("d",d);
}
function calcMoonDarkWindow(n){
  var tStart=n.s1.night||n.s1.sunset||hourInstant(n.date+"T21:00");
  var tEnd=n.s2.nightEnd||n.s2.sunrise||new Date(tStart.getTime()+7*36e5);
  var totalMs=tEnd.getTime()-tStart.getTime();
  if(totalMs<=0)return{status:"Bez astronomickej tmy",dur:"--",ratio:0};

  var step=600000;
  var noMoonMs=0;
  var intervals=[],curStart=null;
  for(var t=tStart.getTime();t<tEnd.getTime();t+=step){
    var segEnd=Math.min(t+step,tEnd.getTime());
    var mid=new Date((t+segEnd)/2);
    var down=AstroMath.getMoonPosition(mid,currentLat,currentLon).altitude<=0;
    if(down){
      noMoonMs+=(segEnd-t);
      if(curStart===null)curStart=t;
    }else if(curStart!==null){
      intervals.push([curStart,t]);
      curStart=null;
    }
  }
  if(curStart!==null)intervals.push([curStart,tEnd.getTime()]);

  var ratio=noMoonMs/totalMs;
  if(ratio>=0.98){
    return{status:"🌑 Celá astro noc bez Mesiaca",dur:formatDur(totalMs),ratio:1};
  }
  if(noMoonMs===0||!intervals.length){
    return{status:"🌕 Mesiac nad obzorom celú noc",dur:"0 min tmy",ratio:0};
  }
  var bestIv=intervals[0];
  intervals.forEach(function(iv){if((iv[1]-iv[0])>(bestIv[1]-bestIv[0]))bestIv=iv});
  var wStart=new Date(bestIv[0]),wEnd=new Date(bestIv[1]);
  var statusTxt;
  if(bestIv[0]<=tStart.getTime()+step){
    statusTxt="🌑 Tma bez Mesiaca do "+formatTime(wEnd);
  }else if(bestIv[1]>=tEnd.getTime()-step){
    statusTxt="🌑 Tma bez Mesiaca od "+formatTime(wStart);
  }else{
    statusTxt="🌑 Bez Mesiaca: "+formatTime(wStart)+" – "+formatTime(wEnd);
  }
  return{status:statusTxt,dur:"Spolu: "+formatDur(noMoonMs),ratio:ratio};
}
function haversineKm(la1,lo1,la2,lo2){
  var R=6371,dLa=(la2-la1)*Math.PI/180,dLo=(lo2-lo1)*Math.PI/180;
  var a=Math.sin(dLa/2)*Math.sin(dLa/2)+Math.cos(la1*Math.PI/180)*Math.cos(la2*Math.PI/180)*Math.sin(dLo/2)*Math.sin(dLo/2);
  return Math.round(R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a)));
}
function bearingInfo(la1,lo1,la2,lo2){
  var p1=la1*Math.PI/180,p2=la2*Math.PI/180,dL=(lo2-lo1)*Math.PI/180;
  var y=Math.sin(dL)*Math.cos(p2);
  var x=Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dL);
  var deg=(Math.atan2(y,x)*180/Math.PI+360)%360;
  var dirs=["S","SV","V","JV","J","JZ","Z","SZ"];
  return dirs[Math.round(deg/45)%8]+" ("+Math.round(deg)+"°)";
}
function cls(v,good,mid,inv){
  if(inv)return v<=good?"c-good":v<=mid?"c-mid":"c-bad";
  return v>=good?"c-good":v>=mid?"c-mid":"c-bad";
}
function pill(text,c){return '<span class="pill '+c+'">'+text+'</span>'}
function hourInstant(str){return new Date(Date.parse(str+":00Z")-utcOffset*1000)}

/* ---------- Polárna žiara ---------- */
async function loadAuroraData(){
  try{
    var live=await (await fetch("https://services.swpc.noaa.gov/json/planetary_k_index_1m.json")).json();
    var latest=live[live.length-1]||{};
    var kp=parseFloat(latest.estimated_kp!=null?latest.estimated_kp:latest.kp_index)||0;
    var maxFc=kp,fcSlots=[];
    try{
      var fc=await (await fetch("https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json")).json();
      var now=Date.now();
      for(var i=1;i<fc.length;i++){
        var t=Date.parse(String(fc[i][0]).replace(" ","T")+"Z"),v=parseFloat(fc[i][1]);
        if(t>=now-3*36e5&&!isNaN(v)){
          if(t>=now&&v>maxFc)maxFc=v;
          if(fcSlots.length<16)fcSlots.push({time:new Date(t),kp:v});
        }
      }
    }catch(e2){}
    var kpEl=$("kpCurrent"),st=$("kpStatus"),bar=$("kpBar"),card=$("auroraCard");
    kpEl.textContent="Kp "+kp.toFixed(1);
    $("kpForecastMax").textContent="Max. predpoveď (najbližšie dni): Kp "+maxFc.toFixed(1);
    bar.style.width=Math.min(100,kp/9*100)+"%";
    if(kp>=7.5){
      kpEl.className="big-score score-good";bar.style.background="var(--aurora)";
      st.textContent="🚨 Silná búrka (G3+): vysoká šanca vidieť žiaru aj voľným okom!";card.classList.add("card-aurora-alert");
    }else if(kp>=6){
      kpEl.className="big-score score-mid";bar.style.background="var(--mid)";
      st.textContent="📸 Zvýšená aktivita (G2): sleduj severný obzor na dlhú expozíciu!";card.classList.add("card-aurora-alert");
    }else{
      kpEl.className="big-score";bar.style.background="var(--accent)";
      st.textContent="Pokojná magnetosféra (bez polárnej žiary v strednej Európe)";card.classList.remove("card-aurora-alert");
    }
    var chart=$("kpChart");chart.textContent="";
    fcSlots.forEach(function(s){
      var col=document.createElement("div");col.className="mini-bar-col";
      col.title=s.time.toLocaleString("sk-SK",{weekday:"short",hour:"2-digit",minute:"2-digit",timeZone:tz})+": Kp "+s.kp.toFixed(1);
      var b=document.createElement("div");
      b.className="mini-bar"+(s.kp>=7?" storm":s.kp>=5?" high":"");
      b.style.height=Math.max(8,Math.min(100,(s.kp/9)*100))+"%";
      var l=document.createElement("div");l.className="mini-bar-lbl";
      l.textContent=s.time.toLocaleTimeString("sk-SK",{hour:"2-digit",timeZone:tz})+"h";
      col.appendChild(b);col.appendChild(l);chart.appendChild(col);
    });
  }catch(e){$("kpStatus").textContent="NOAA dáta dočasne nedostupné."}
}

/* ---------- ISS ---------- */
async function loadIssData(){
  try{
    var d=await (await fetch("https://api.wheretheiss.at/v1/satellites/25544")).json();
    var dist=haversineKm(currentLat,currentLon,d.latitude,d.longitude);
    var now=Date.now();
    $("issDist").textContent=dist.toLocaleString("sk-SK")+" km";
    $("issAlt").textContent=Math.round(d.altitude)+" km • "+Math.round(d.velocity).toLocaleString("sk-SK")+" km/h";
    $("issCoords").textContent="Poloha ISS: "+d.latitude.toFixed(2)+"°, "+d.longitude.toFixed(2)+"°";

    var trendEl=$("issTrend");
    if(prevIss&&(now-prevIss.time)>3000&&(now-prevIss.time)<60000){
      var rate=(dist-prevIss.dist)/((now-prevIss.time)/1000);
      if(Math.abs(rate)>0.05){
        if(rate<0){
          trendEl.textContent="↘ približuje sa ("+Math.abs(rate).toFixed(1)+" km/s)";
          trendEl.style.color="var(--good)";
        }else{
          trendEl.textContent="↗ vzďaľuje sa (+"+rate.toFixed(1)+" km/s)";
          trendEl.style.color="var(--muted)";
        }
      }
    }else{
      trendEl.textContent="Meriam rýchlosť priblíženia...";
      trendEl.style.color="var(--muted)";
    }
    prevIss={dist:dist,time:now};

    var Re=6371,r=Re+d.altitude,psi=dist/Re;
    var elev=Math.atan2(Math.cos(psi)-Re/r,Math.sin(psi))*180/Math.PI;
    var elevEl=$("issElev");
    if(elev>0){
      elevEl.textContent="🟢 Nad obzorom: +"+elev.toFixed(1)+"°";
      elevEl.style.color="var(--good)";
    }else{
      elevEl.textContent="Pod obzorom: "+elev.toFixed(0)+"°";
      elevEl.style.color="var(--muted)";
    }

    $("issBearing").textContent=bearingInfo(currentLat,currentLon,d.latitude,d.longitude);
    $("issLight").textContent=d.visibility==="daylight"?"☀️ Osvetlená Slnkom":d.visibility==="eclipsed"?"🌑 V tieni Zeme":"🌗 Súmrak";
    $("issCard").classList.toggle("card-iss-near",dist<1500||elev>0);
  }catch(e){$("issCoords").textContent="Telemetria ISS je dočasne nedostupná."}
}

/* ---------- Počasie & Astro Index ---------- */
function setLocation(lat,lon,name){
  currentLat=lat;currentLon=lon;currentName=name;selectedNight=0;prevIss=null;
  var u=new URL(location.href);
  u.searchParams.set("lat",lat.toFixed(4));u.searchParams.set("lon",lon.toFixed(4));u.searchParams.set("name",name);
  try{history.replaceState(null,"",u)}catch(e){}
  $("lpMapLink").href="https://www.lightpollutionmap.info/#zoom=9&lat="+lat.toFixed(4)+"&lon="+lon.toFixed(4);
  $("issPassLink").href="https://www.heavens-above.com/PassSummary.aspx?satid=25544&lat="+lat.toFixed(4)+"&lng="+lon.toFixed(4);
  $("starlinkLink").href="https://www.heavens-above.com/?lat="+lat.toFixed(4)+"&lng="+lon.toFixed(4);
  $("locHeader").textContent="📍 "+name;
  syncDarkSkySelect();
  renderPresets();
  updatePinBtn();
  loadWeather();
  loadIssData();
}

async function loadWeather(){
  var my=++loadSeq;
  $("reportBtn").disabled=true;
  $("hourlyBody").innerHTML='<tr><td colspan="8" style="padding:24px;color:var(--muted)">Načítavam meteorologické dáta...</td></tr>';
  try{
    var url="https://api.open-meteo.com/v1/forecast?latitude="+currentLat+"&longitude="+currentLon+
      "&hourly=temperature_2m,apparent_temperature,dew_point_2m,relative_humidity_2m,precipitation,precipitation_probability,weather_code,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,wind_speed_10m,wind_gusts_10m,visibility,pressure_msl"+
      "&timezone=auto&forecast_days=7&wind_speed_unit=kmh";
    var data=await (await fetch(url)).json();
    if(my!==loadSeq)return;
    if(!data.hourly)throw new Error("no data");
    tz=data.timezone||tz;utcOffset=data.utc_offset_seconds||0;
    weather=data.hourly;
    buildNights();
    renderNight();
  }catch(e){
    $("hourlyBody").innerHTML='<tr><td colspan="8" style="padding:24px;color:var(--bad)">Nepodarilo sa načítať počasie. Skús to neskôr.</td></tr>';
    $("astroScore").textContent="--%";$("astroVerdict").textContent="Dáta nedostupné";
  }
}

var nights=[];
function buildNights(){
  nights=[];
  var days=[];
  weather.time.forEach(function(t){var d=t.slice(0,10);if(days.indexOf(d)<0)days.push(d)});
  for(var i=0;i<days.length-1&&i<6;i++){
    var noon=hourInstant(days[i]+"T12:00"),noon2=hourInstant(days[i+1]+"T12:00");
    var s1=AstroMath.getSunTimes(noon,currentLat,currentLon),s2=AstroMath.getSunTimes(noon2,currentLat,currentLon);
    var rows=[];
    weather.time.forEach(function(t,idx){
      var inst=hourInstant(t);
      if(inst<hourInstant(days[i]+"T18:00")||inst>hourInstant(days[i+1]+"T07:00"))return;
      var dark=false;
      if(s1.night&&s2.nightEnd)dark=inst>=s1.night&&inst<=s2.nightEnd;
      var sunDown=s1.sunset&&s2.sunrise?(inst>=s1.sunset&&inst<=s2.sunrise):false;
      var low=weather.cloud_cover_low[idx],mid=weather.cloud_cover_mid[idx],high=weather.cloud_cover_high[idx];
      var gust=weather.wind_gusts_10m[idx];
      var moonPos=AstroMath.getMoonPosition(inst,currentLat,currentLon);
      var moonUp=moonPos.altitude>0;
      var ill=AstroMath.getMoonIllumination(inst).fraction;
      var cloudPen=Math.round(low*.55+mid*.3+high*.15);
      var moonPen=moonUp?Math.round(ill*35):0;
      var windPen=gust>35?15:gust>20?7:0;
      var score=Math.max(0,Math.min(100,100-cloudPen-moonPen-windPen));
      rows.push({
        time:inst,idx:idx,dark:dark,sunDown:sunDown,score:score,
        cloudPen:cloudPen,moonPen:moonPen,windPen:windPen,
        moonAltDeg:Math.round(moonPos.altitude*180/Math.PI)
      });
    });
    nights.push({date:days[i],noon:noon,s1:s1,s2:s2,rows:rows});
  }
}

function nightBest(n){
  var dark=n.rows.filter(function(r){return r.dark||(!n.s1.night&&r.sunDown)});
  if(!dark.length)return null;
  var best=null;
  for(var i=0;i<dark.length;i++){
    var w=dark.slice(i,i+3);
    var avg=w.reduce(function(a,r){return a+r.score},0)/w.length;
    if(!best||avg>best.avg){
      best={
        avg:Math.round(avg),
        from:w[0].time,
        to:new Date(w[w.length-1].time.getTime()+36e5),
        rows:w
      };
    }
  }
  return best;
}

function verdict(s){
  return s>=75?"Výborné podmienky":s>=50?"Dobré podmienky":s>=30?"Zhoršené podmienky":"Slabé podmienky";
}

function updateNightTimeline(){
  if(!nights.length)return;
  var n=nights[selectedNight];
  var sSet=n.s1.sunset,sRise=n.s2.sunrise,dusk=n.s1.night,dawn=n.s2.nightEnd;
  var nowDot=$("nightNowDot"),cdEl=$("nightCountdown"),durEl=$("nightDuration");
  var segTw=$("segTwilight"),segDk=$("segDark");

  if(!sSet||!sRise){
    cdEl.textContent="Polárny deň / noc";durEl.textContent="--";nowDot.style.display="none";return;
  }
  var totalSpan=sRise.getTime()-sSet.getTime();
  segTw.style.left="0%";segTw.style.width="100%";
  if(dusk&&dawn&&totalSpan>0){
    var leftPct=Math.max(0,Math.min(100,((dusk.getTime()-sSet.getTime())/totalSpan)*100));
    var widthPct=Math.max(0,Math.min(100-leftPct,((dawn.getTime()-dusk.getTime())/totalSpan)*100));
    segDk.style.left=leftPct.toFixed(1)+"%";
    segDk.style.width=widthPct.toFixed(1)+"%";
    durEl.textContent="Tma: "+formatDur(dawn.getTime()-dusk.getTime());
  }else{
    segDk.style.width="0%";
    durEl.textContent="Bez astro tmy";
  }

  var now=Date.now();
  if(selectedNight===0&&now>=sSet.getTime()-36e5&&now<=sRise.getTime()+36e5){
    var pct=Math.max(0,Math.min(100,((now-sSet.getTime())/totalSpan)*100));
    nowDot.style.display="block";
    nowDot.style.left=pct.toFixed(1)+"%";
    if(now<sSet.getTime())cdEl.textContent="Západ Slnka za "+formatDur(sSet.getTime()-now);
    else if(dusk&&now<dusk.getTime())cdEl.textContent="Súmrak • astro tma za "+formatDur(dusk.getTime()-now);
    else if(dusk&&dawn&&now<=dawn.getTime())cdEl.textContent="🌑 Astro tma • končí za "+formatDur(dawn.getTime()-now);
    else if(now<sRise.getTime())cdEl.textContent="Ranný súmrak • východ za "+formatDur(sRise.getTime()-now);
    else cdEl.textContent="Slnko už vyšlo";
  }else{
    nowDot.style.display="none";
    if(selectedNight===0&&now<sSet.getTime())cdEl.textContent="Do západu Slnka: "+formatDur(sSet.getTime()-now);
    else cdEl.textContent="Priebeh noci ("+formatTime(sSet)+" – "+formatTime(sRise)+")";
  }
}

function renderNight(){
  if(!nights.length)return;
  var n=nights[selectedNight],best=nightBest(n);
  var dtNight=new Date(n.date+"T12:00:00Z");
  var nightLabel=selectedNight===0?"Dnes v noci":selectedNight===1?"Zajtra v noci":dtNight.toLocaleDateString("sk-SK",{weekday:"long",day:"numeric",month:"numeric",timeZone:"UTC"});
  var dateStr=dtNight.toLocaleDateString("sk-SK",{day:"numeric",month:"numeric",year:"numeric",timeZone:"UTC"});

  // Záložky nocí
  var tabs=$("dayTabs");tabs.textContent="";
  nights.forEach(function(nt,i){
    var b=nightBest(nt),btn=document.createElement("button");
    btn.className="day-tab"+(i===selectedNight?" active":"");
    var dt=new Date(nt.date+"T12:00:00Z");
    var t1=document.createElement("div");t1.className="day-tab-title";
    t1.textContent=i===0?"Dnes v noci":i===1?"Zajtra v noci":dt.toLocaleDateString("sk-SK",{weekday:"short",day:"numeric",month:"numeric",timeZone:"UTC"});
    var t2=document.createElement("div");t2.className="day-tab-sub";
    t2.textContent=b?"Najlepšie okno: "+b.avg+" %":"Bez astro noci";
    btn.appendChild(t1);btn.appendChild(t2);
    btn.onclick=function(){selectedNight=i;renderNight()};
    tabs.appendChild(btn);
  });

  // KARTA 1: Astro Index + faktory + spodné boxy + detail
  var scoreCard=$("scoreCard"),factorsEl=$("scoreFactors");
  scoreCard.classList.remove("card-good","card-mid");
  factorsEl.textContent="";
  var darkRows=n.rows.filter(function(r){return r.dark||(!n.s1.night&&r.sunDown)});
  var repWindow="Bez astro tmy",repClear="0 h",repClouds="--",repCloudNote="nedostupné",repVis="--";
  if(best){
    var c=best.avg>=65?"score-good":best.avg>=35?"score-mid":"score-bad";
    if(best.avg>=65)scoreCard.classList.add("card-good");
    else if(best.avg>=35)scoreCard.classList.add("card-mid");
    $("astroScore").className="big-score "+c;
    $("astroScore").textContent=best.avg+"%";
    $("astroVerdict").textContent=verdict(best.avg);

    var avgCloud=Math.round(best.rows.reduce(function(a,r){return a+r.cloudPen},0)/best.rows.length);
    var avgMoon=Math.round(best.rows.reduce(function(a,r){return a+r.moonPen},0)/best.rows.length);
    var avgWind=Math.round(best.rows.reduce(function(a,r){return a+r.windPen},0)/best.rows.length);

    function addTag(txt,tone){
      var sp=document.createElement("span");sp.className="factor-tag "+tone;sp.textContent=txt;factorsEl.appendChild(sp);
    }
    if(avgCloud>0)addTag("-"+avgCloud+" % oblačnosť",avgCloud>30?"bad":"warn");
    else addTag("Jasná obloha","ok");
    if(avgMoon>0)addTag("-"+avgMoon+" % Mesiac",avgMoon>18?"bad":"warn");
    if(avgWind>0)addTag("-"+avgWind+" % vietor","warn");

    var avgL=Math.round(best.rows.reduce(function(a,r){return a+weather.cloud_cover_low[r.idx]},0)/best.rows.length);
    var avgM=Math.round(best.rows.reduce(function(a,r){return a+weather.cloud_cover_mid[r.idx]},0)/best.rows.length);
    var avgH=Math.round(best.rows.reduce(function(a,r){return a+weather.cloud_cover_high[r.idx]},0)/best.rows.length);
    var cloudNote=(avgL<=15&&avgM<=15&&avgH<=15)?"čistá obloha":(avgL<=15&&avgM<=20&&avgH>20)?"len vysoké cirry":(avgL>35)?"nízka oblačnosť":"premenlivá";
    repClouds=avgL+" / "+avgM+" / "+avgH+" %";
    repCloudNote=cloudNote.charAt(0).toUpperCase()+cloudNote.slice(1);
    $("cloudLayersSummary").textContent=repClouds+" ("+cloudNote+")";

    var clearHours=darkRows.filter(function(r){return weather.cloud_cover[r.idx]<=25}).length;
    repWindow=formatTime(best.from)+" – "+formatTime(best.to);
    repClear="čistých "+clearHours+" z "+darkRows.length+" h";
    $("bestWindowInfo").textContent=repWindow+" (čistých "+clearHours+"/"+darkRows.length+" h)";

    var minVisKm=Math.min.apply(null,best.rows.map(function(r){return weather.visibility[r.idx]!=null?weather.visibility[r.idx]/1000:99}));
    repVis=minVisKm<99?Math.round(minVisKm)+" km":"--";
    $("detVis").textContent=repVis;
    var minSpread=Math.min.apply(null,best.rows.map(function(r){return weather.temperature_2m[r.idx]-weather.dew_point_2m[r.idx]}));
    nightContext.minSpread=minSpread;
    var maxGust=Math.max.apply(null,best.rows.map(function(r){return weather.wind_gusts_10m[r.idx]}));
    $("detDew").textContent="Δ "+minSpread.toFixed(1)+" °C";
    $("detWind").textContent=Math.round(maxGust)+" km/h";
    $("detAdvice").textContent=minSpread<2
      ?"⚠️ Vysoké riziko orosenia optiky (Δ "+minSpread.toFixed(1)+" °C) — zapni vyhrievací pásik na objektív."
      :(best.avg>=70?"✅ Výborné podmienky na deep-sky aj širokouhlú astrofotografiu.":"ℹ️ Sleduj hodinovú tabuľku nižšie pre presný prechod oblačnosti.");
  }else{
    $("astroScore").className="big-score";$("astroScore").textContent="--%";
    $("astroVerdict").textContent="Astronomická noc nenastane";
    $("cloudLayersSummary").textContent="--";
    $("bestWindowInfo").textContent="Bez astronomickej tmy";
    $("detVis").textContent="--";$("detDew").textContent="--";$("detWind").textContent="--";
    nightContext.minSpread=5;
  }

  // KARTA 2: Teplota, rosa & technika v noci
  var repTempRange="--",repDewStr="--",repDewShort="--",repTripodMain="--",repTripodSub="--";
  if(n.rows.length>0){
    var nightRows=n.rows.filter(function(r){return r.sunDown});
    if(!nightRows.length)nightRows=n.rows;

    var temps=n.rows.map(function(r){return weather.temperature_2m[r.idx]});
    var apps=n.rows.map(function(r){return weather.apparent_temperature[r.idx]});
    var minT=Math.min.apply(null,temps),maxT=Math.max.apply(null,temps);
    var minA=Math.min.apply(null,apps);
    var eveningT=temps[0];
    var drop=Math.max(0,eveningT-minT);

    var minNightSpread=Math.min.apply(null,nightRows.map(function(r){
      return weather.temperature_2m[r.idx]-weather.dew_point_2m[r.idx];
    }));
    var totalPrecip=nightRows.reduce(function(a,r){return a+(weather.precipitation[r.idx]||0)},0);
    var maxProb=Math.max.apply(null,nightRows.map(function(r){return weather.precipitation_probability[r.idx]||0}));
    var maxNightGust=Math.max.apply(null,nightRows.map(function(r){return weather.wind_gusts_10m[r.idx]||0}));
    var avgHum=Math.round(nightRows.reduce(function(a,r){return a+(weather.relative_humidity_2m[r.idx]||0)},0)/nightRows.length);
    var midRow=nightRows[Math.floor(nightRows.length/2)];
    var condTxt=wmoDesc(weather.weather_code[midRow.idx]);

    repTempRange=Math.round(minT)+"° / "+Math.round(maxT)+"°";
    $("weatherTempRange").textContent=repTempRange;
    $("weatherGearVerdict").textContent=gearAdvice(minT,drop);
    $("weatherThermalDrop").textContent="Večer "+eveningT.toFixed(1)+" °C → min. "+minT.toFixed(1)+" °C (spád -"+drop.toFixed(1)+" °C)";

    repDewStr="Δ "+minNightSpread.toFixed(1)+" °C";
    if(minNightSpread<1.5){
      repDewShort="Vysoké riziko rosy";
      $("weatherDewRisk").textContent=repDewStr+" • "+repDewShort;
    }else if(minNightSpread<3.0){
      repDewShort="Stredné riziko rosy";
      $("weatherDewRisk").textContent=repDewStr+" • Stredné (vyhrievanie)";
    }else{
      repDewShort="Suchý vzduch (bez rosy)";
      $("weatherDewRisk").textContent=repDewStr+" • Bezpečné (suchý vzduch)";
    }

    if(totalPrecip>=0.2||maxProb>=50){
      repTripodMain=condTxt+" ("+totalPrecip.toFixed(1)+" mm)";
      repTripodSub="Nárazy "+Math.round(maxNightGust)+" km/h";
      $("weatherTripod").textContent=repTripodMain+" • "+Math.round(maxNightGust)+" km/h";
    }else if(maxNightGust>=30){
      repTripodMain="Nárazy "+Math.round(maxNightGust)+" km/h";
      repTripodSub="Sucho • trasie dlhé sklá";
      $("weatherTripod").textContent="Sucho • Nárazy "+Math.round(maxNightGust)+" km/h (trasie sklá)";
    }else if(maxNightGust>=18){
      repTripodMain="Nárazy "+Math.round(maxNightGust)+" km/h";
      repTripodSub="Sucho • mierny vietor";
      $("weatherTripod").textContent="Sucho • Nárazy "+Math.round(maxNightGust)+" km/h (mierny vietor)";
    }else{
      repTripodMain="Nárazy "+Math.round(maxNightGust)+" km/h";
      repTripodSub="Sucho • statív pevný";
      $("weatherTripod").textContent="Sucho • Nárazy "+Math.round(maxNightGust)+" km/h (statív pevný)";
    }

    if(weather.pressure_msl){
      var presses=nightRows.map(function(r){return weather.pressure_msl[r.idx]}).filter(function(v){return v!=null});
      if(presses.length){
        var avgP=Math.round(presses.reduce(function(a,v){return a+v},0)/presses.length);
        var pDiff=presses[presses.length-1]-presses[0];
        var pTrend=pDiff>=2?"↗ stúpa":pDiff<=-2?"↘ klesá":"→ stály";
        $("weatherPressure").textContent=avgP+" hPa ("+pTrend+")";
      }else{
        $("weatherPressure").textContent="--";
      }
    }
    $("weatherFeelsMin").textContent=minA.toFixed(1)+" °C";
    $("weatherHumAvg").textContent=avgHum+" %";

    var tChart=$("tempChart");tChart.textContent="";
    var spanT=Math.max(4,(maxT-minT)+3);
    var baseT=minT-1.5;
    n.rows.forEach(function(r){
      var tVal=weather.temperature_2m[r.idx];
      var aVal=weather.apparent_temperature[r.idx];
      var col=document.createElement("div");col.className="mini-bar-col";
      var hh=r.time.toLocaleTimeString("sk-SK",{hour:"2-digit",timeZone:tz});
      col.title=hh+":00 — "+tVal.toFixed(1)+" °C (pocitovo "+aVal.toFixed(1)+" °C)";
      var b=document.createElement("div");
      b.className="mini-bar"+(tVal<=0?" cold":"");
      var pct=Math.max(12,Math.min(96,((tVal-baseT)/spanT)*100));
      b.style.height=pct+"%";
      var l=document.createElement("div");l.className="mini-bar-lbl";l.textContent=hh;
      col.appendChild(b);col.appendChild(l);tChart.appendChild(col);
    });
    $("tempChartRange").textContent="Min "+minT.toFixed(1)+" °C • Max "+maxT.toFixed(1)+" °C";
  }

  // KARTA 3: Astronomická noc + súmraky
  $("sunSet").textContent=formatTime(n.s1.sunset);
  $("astroDusk").textContent=formatTime(n.s1.night);
  $("astroDawn").textContent=formatTime(n.s2.nightEnd);
  $("sunRise").textContent=formatTime(n.s2.sunrise);
  $("twCivil").textContent=formatTime(n.s1.civilDusk)+" / "+formatTime(n.s2.civilDawn);
  $("twNaut").textContent=formatTime(n.s1.nautDusk)+" / "+formatTime(n.s2.nautDawn);
  $("twAstro").textContent=formatTime(n.s1.night)+" / "+formatTime(n.s2.nightEnd);
  updateNightTimeline();

  // KARTA 4: Mesiac + SVG + okno tmy bez Mesiaca + 4 boxy + graf výšky
  var mid=new Date((n.s1.sunset?n.s1.sunset.getTime():n.noon.getTime()+6*36e5)+4*36e5);
  var ill=AstroMath.getMoonIllumination(mid);
  var illPct=Math.round(ill.fraction*100);
  nightContext.moonIll=ill.fraction;
  $("moonIllum").textContent=illPct+"%";
  $("moonPhaseName").textContent=moonPhaseName(ill.phase);
  updateMoonSvg(ill.fraction,ill.phase);

  var refTime=selectedNight===0?new Date():mid;
  var curMoonAlt=Math.round(AstroMath.getMoonPosition(refTime,currentLat,currentLon).altitude*180/Math.PI);
  var badge=$("moonHorizonBadge");
  if(curMoonAlt>0){
    badge.className="moon-badge c-mid";
    badge.textContent=(selectedNight===0?"Aktuálne nad obzorom (+"+curMoonAlt+"°)":"O polnoci nad obzorom (+"+curMoonAlt+"°)");
  }else{
    badge.className="moon-badge c-good";
    badge.textContent=(selectedNight===0?"Aktuálne pod obzorom ("+curMoonAlt+"°)":"O polnoci pod obzorom ("+curMoonAlt+"°)");
  }

  var moonWin=calcMoonDarkWindow(n);
  $("moonDarkStatus").textContent=moonWin.status;
  $("moonDarkDur").textContent=moonWin.dur;

  var mt=AstroMath.getMoonTimes(new Date(n.noon.getTime()+3*36e5),currentLat,currentLon);
  $("moonRise").textContent=formatTime(mt.rise);
  $("moonSet").textContent=formatTime(mt.set);

  var mChart=$("moonChart");mChart.textContent="";
  var maxMAlt=-90;
  n.rows.forEach(function(r){
    if(r.moonAltDeg>maxMAlt)maxMAlt=r.moonAltDeg;
    var col=document.createElement("div");col.className="mini-bar-col";
    var hh=r.time.toLocaleTimeString("sk-SK",{hour:"2-digit",timeZone:tz});
    col.title=hh+":00 — výška Mesiaca "+(r.moonAltDeg>0?"+":"")+r.moonAltDeg+"°";
    var b=document.createElement("div");
    b.className="mini-bar"+(r.moonAltDeg<=0?" below":ill.fraction>0.5?" high":"");
    var norm=Math.max(6,Math.min(100,((r.moonAltDeg+45)/110)*100));
    b.style.height=norm+"%";
    var l=document.createElement("div");l.className="mini-bar-lbl";l.textContent=hh;
    col.appendChild(b);col.appendChild(l);mChart.appendChild(col);
  });
  $("moonMaxAlt").textContent="Max: "+(maxMAlt>0?"+":"")+maxMAlt+"°";
  $("moonNightPeak").textContent=maxMAlt>0?("+"+maxMAlt+"° nad obzorom"):(maxMAlt+"° (pod obzorom)");

  var impactTxt;
  if(illPct<15||moonWin.ratio>=0.95)impactTxt="Ideálne na hmloviny & galaxie";
  else if(moonWin.ratio>=0.35)impactTxt="Využi okno bez Mesiaca na DSO";
  else if(illPct<45)impactTxt="Mierne ruší — DSO mimo Mesiaca";
  else if(illPct<75)impactTxt="Silnejší jas — hviezdokopy / Ha";
  else impactTxt="Spln — Mesiac, planéty & Ha";
  $("moonPhotoImpact").textContent=impactTxt;

  // Uloženie súhrnu pre hlásenie kamošovi
  var astroDarkStr=(n.s1.night&&n.s2.nightEnd)?(formatTime(n.s1.night)+" – "+formatTime(n.s2.nightEnd)):"Bez astro tmy";
  reportSummary={
    location:currentName,
    nightLabel:nightLabel,
    dateStr:dateStr,
    score:best?best.avg:null,
    window:repWindow,
    clearStr:repClear,
    astroDark:astroDarkStr,
    clouds:repClouds,
    cloudNote:repCloudNote,
    vis:repVis,
    moonMain:illPct+" % • "+moonPhaseName(ill.phase).replace(/\s*\(.*?\)/,""),
    moonDark:moonWin.status.replace(/^🌑\s*|^🌕\s*/,""),
    moonRiseSet:"Východ "+formatTime(mt.rise)+" • Západ "+formatTime(mt.set),
    tempDew:repTempRange+" • "+repDewStr,
    dewShort:repDewShort,
    tripodMain:repTripodMain,
    tripodSub:repTripodSub
  };
  $("reportBtn").disabled=false;

  updateCamCalc();

  // Hodinová tabuľka
  $("hourlyBody").innerHTML=n.rows.map(function(r){
    var i=r.idx,w=weather,gust=Math.round(w.wind_gusts_10m[i]),spread=w.temperature_2m[i]-w.dew_point_2m[i];
    var vis=w.visibility[i]!=null?Math.round(w.visibility[i]/1000)+" km":"--";
    var darkRow=r.dark||(!n.s1.night&&r.sunDown);
    var hh=r.time.toLocaleTimeString("sk-SK",{hour:"2-digit",minute:"2-digit",timeZone:tz});
    var tStr=w.temperature_2m[i].toFixed(1)+' °C <span style="color:var(--muted)">('+w.apparent_temperature[i].toFixed(0)+'°)</span>';
    return '<tr class="'+(darkRow?"":"dim")+'"><td><strong>'+hh+'</strong></td>'+
      '<td>'+(darkRow?pill(r.score+"%",cls(r.score,60,35)):'<span style="color:var(--muted)">svetlo</span>')+'</td>'+
      '<td>'+pill(Math.round(w.cloud_cover[i])+"%",cls(w.cloud_cover[i],25,60,true))+'</td>'+
      '<td>'+Math.round(w.cloud_cover_low[i])+' / '+Math.round(w.cloud_cover_mid[i])+' / '+Math.round(w.cloud_cover_high[i])+' %</td>'+
      '<td>'+tStr+'</td>'+
      '<td>'+pill(spread.toFixed(1)+' °C',spread<2?"c-bad":spread<4?"c-mid":"c-good")+'</td>'+
      '<td>'+Math.round(w.wind_speed_10m[i])+' ('+gust+') km/h</td>'+
      '<td>'+vis+'</td></tr>';
  }).join("")||'<tr><td colspan="8" style="padding:24px;color:var(--muted)">Pre túto noc nie sú dáta.</td></tr>';
}

/* ---------- Modal: Predvýjazdové hlásenie (Text + PNG karta) ---------- */
var VERDICT_META={
  go:{emoji:"✅",label:"Ber techniku, oplatí sa",stamp:"OPLATÍ SA VYRAZIŤ",color:"#10b981",bg:"rgba(16,185,129,0.16)"},
  warn:{emoji:"⚠️",label:"Riskneme to na vlastnú zodpovednosť",stamp:"NA VLASTNÉ RIZIKO",color:"#f59e0b",bg:"rgba(245,158,11,0.16)"},
  no:{emoji:"❌",label:"Dnes nič, sedíme doma",stamp:"DNES OSTAŇ DOMA",color:"#ef4444",bg:"rgba(239,68,68,0.16)"}
};

function setReportFeedback(msg,isErr){
  var el=$("reportFeedback");
  el.textContent=msg||"";
  el.style.color=isErr?"var(--bad)":"var(--good)";
}

function buildReportText(){
  if(!reportSummary)return "";
  var s=reportSummary,vm=VERDICT_META[selectedVerdict]||VERDICT_META.go;
  var note=$("reportNoteInput").value.trim();
  var scoreTxt=s.score!=null?(s.score+" %"):"--";
  var lines=[
    "🔭 ASTRO HLÁSENIE — "+s.location+" ("+s.nightLabel+", "+s.dateStr+")",
    vm.emoji+" Verdikt: "+vm.label+" (Astro Index "+scoreTxt+")"
  ];
  if(note)lines.push("💬 Poznámka: "+note);
  lines.push(
    "🕒 Najlepšie okno: "+s.window+" ("+s.clearStr+")",
    "☁️ Obloha (N/S/V): "+s.clouds+" ("+s.cloudNote+")",
    "🌙 Mesiac: "+s.moonMain+" — "+s.moonDark,
    "🌡️ Terén: "+s.tempDew+" ("+s.dewShort+"), "+s.tripodMain+" ("+s.tripodSub+")"
  );
  if(location.protocol.indexOf("http")===0){
    lines.push("📍 Poloha v appke: "+location.href);
  }
  return lines.join("\n");
}

function drawRoundRect(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}

function wrapCanvasLines(ctx,text,maxW,maxLines){
  var words=String(text).split(/\s+/),lines=[],cur="";
  for(var i=0;i<words.length;i++){
    var test=cur?(cur+" "+words[i]):words[i];
    if(ctx.measureText(test).width<=maxW){
      cur=test;
    }else{
      if(cur)lines.push(cur);
      cur=words[i];
      if(lines.length>=maxLines)break;
    }
  }
  if(cur&&lines.length<maxLines)lines.push(cur);
  if(lines.length===maxLines&&words.length>0){
    while(ctx.measureText(lines[maxLines-1]).width>maxW&&lines[maxLines-1].length>3){
      lines[maxLines-1]=lines[maxLines-1].slice(0,-2)+"…";
    }
  }
  return lines;
}

function renderReportCanvas(){
  if(!reportSummary)return;
  var s=reportSummary,vm=VERDICT_META[selectedVerdict]||VERDICT_META.go;
  var note=$("reportNoteInput").value.trim();
  var canvas=$("reportCanvas");
  var W=1080,H=note?1320:1185;
  canvas.width=W;canvas.height=H;
  var ctx=canvas.getContext("2d");

  var bgGrad=ctx.createLinearGradient(0,0,W,H);
  bgGrad.addColorStop(0,"#060911");
  bgGrad.addColorStop(0.5,"#0c1424");
  bgGrad.addColorStop(1,"#070b14");
  ctx.fillStyle=bgGrad;
  ctx.fillRect(0,0,W,H);

  var glow=ctx.createRadialGradient(230,330,20,230,330,420);
  glow.addColorStop(0,vm.bg);
  glow.addColorStop(1,"rgba(7,10,16,0)");
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,W,H);

  for(var i=0;i<48;i++){
    var sx=((i*197+43)%1020)+30;
    var sy=((i*311+89)%(H-80))+40;
    var sr=(i%3===0)?2.1:1.3;
    ctx.fillStyle="rgba(226,232,240,"+(0.14+(i%5)*0.07).toFixed(2)+")";
    ctx.beginPath();ctx.arc(sx,sy,sr,0,Math.PI*2);ctx.fill();
  }

  drawRoundRect(ctx,28,28,W-56,H-56,34);
  ctx.strokeStyle="#23304a";
  ctx.lineWidth=3;
  ctx.stroke();

  ctx.fillStyle="#38bdf8";
  ctx.font="800 26px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
  ctx.fillText("ASTRO TRACK",68,94);

  ctx.fillStyle="#8b9bb4";
  ctx.font="600 21px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
  ctx.fillText("PREDVÝJAZDOVÝ BRIEFING",68,126);

  ctx.textAlign="right";
  ctx.fillStyle="#e2e8f0";
  ctx.font="700 24px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
  ctx.fillText(s.nightLabel.toUpperCase(),W-68,94);
  ctx.fillStyle="#8b9bb4";
  ctx.font="600 21px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
  ctx.fillText(s.dateStr,W-68,126);
  ctx.textAlign="left";

  ctx.fillStyle="#f8fafc";
  ctx.font="800 44px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
  var locLines=wrapCanvasLines(ctx,"📍 "+s.location,W-136,2);
  locLines.forEach(function(line,idx){
    ctx.fillText(line,68,192+idx*52);
  });
  var curY=192+(locLines.length-1)*52+34;

  drawRoundRect(ctx,64,curY,W-128,225,24);
  ctx.fillStyle="#0f172a";
  ctx.fill();
  ctx.strokeStyle=vm.color;
  ctx.lineWidth=3;
  ctx.stroke();

  var scoreText=s.score!=null?(s.score+"%"):"--%";
  ctx.fillStyle=vm.color;
  ctx.font="900 102px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
  ctx.fillText(scoreText,98,curY+132);

  ctx.fillStyle="#8b9bb4";
  ctx.font="700 20px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
  ctx.fillText("ASTRO INDEX",102,curY+172);

  var rightX=375;
  drawRoundRect(ctx,rightX,curY+32,330,42,21);
  ctx.fillStyle=vm.bg;
  ctx.fill();
  ctx.fillStyle=vm.color;
  ctx.font="800 20px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
  ctx.fillText(vm.stamp,rightX+20,curY+60);

  ctx.fillStyle="#f8fafc";
  ctx.font="800 32px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
  var vLines=wrapCanvasLines(ctx,vm.emoji+" "+vm.label,W-rightX-90,2);
  vLines.forEach(function(ln,idx){
    ctx.fillText(ln,rightX,curY+116+idx*40);
  });

  ctx.fillStyle="#94a3b8";
  ctx.font="600 22px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
  ctx.fillText("Najlepšie okno: "+s.window,rightX,curY+196);

  curY+=250;

  if(note){
    drawRoundRect(ctx,64,curY,W-128,112,20);
    ctx.fillStyle="#131c31";
    ctx.fill();
    ctx.strokeStyle="#293856";
    ctx.lineWidth=2;
    ctx.stroke();

    ctx.fillStyle="#38bdf8";
    ctx.font="700 19px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
    ctx.fillText("💬 POZNÁMKA K VÝJAZDU",92,curY+38);

    ctx.fillStyle="#f1f5f9";
    ctx.font="600 25px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
    var noteLines=wrapCanvasLines(ctx,"„"+note+"“",W-184,2);
    noteLines.forEach(function(ln,idx){
      ctx.fillText(ln,92,curY+74+idx*30);
    });
    curY+=136;
  }

  var boxW=(W-128-24)/2,boxH=235;
  var cardsData=[
    {title:"🕒 POZOROVACIE OKNO",big:s.window,sub:s.clearStr,sub2:"Astro tma: "+s.astroDark},
    {title:"☁️ OBLAČNOSŤ (N / S / V)",big:s.clouds,sub:s.cloudNote,sub2:"Dohľadnosť min. "+s.vis},
    {title:"🌙 MESIAC & TMA",big:s.moonMain,sub:s.moonDark,sub2:s.moonRiseSet},
    {title:"🌡️ TERÉN & TECHNIKA",big:s.tempDew,sub:s.dewShort,sub2:s.tripodMain+" • "+s.tripodSub}
  ];

  cardsData.forEach(function(item,idx){
    var col=idx%2,row=Math.floor(idx/2);
    var bx=64+col*(boxW+24),by=curY+row*(boxH+24);

    drawRoundRect(ctx,bx,by,boxW,boxH,22);
    ctx.fillStyle="#0b111e";
    ctx.fill();
    ctx.strokeStyle="#1e293b";
    ctx.lineWidth=2;
    ctx.stroke();

    ctx.fillStyle="#8b9bb4";
    ctx.font="700 20px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
    ctx.fillText(item.title,bx+26,by+44);

    ctx.fillStyle="#f8fafc";
    ctx.font="800 30px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
    var bigLine=wrapCanvasLines(ctx,item.big,boxW-52,1)[0]||item.big;
    ctx.fillText(bigLine,bx+26,by+104);

    ctx.fillStyle="#cbd5e1";
    ctx.font="600 23px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
    var subLine=wrapCanvasLines(ctx,item.sub,boxW-52,1)[0]||item.sub;
    ctx.fillText(subLine,bx+26,by+152);

    ctx.fillStyle="#64748b";
    ctx.font="600 20px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
    var sub2Line=wrapCanvasLines(ctx,item.sub2,boxW-52,1)[0]||item.sub2;
    ctx.fillText(sub2Line,bx+26,by+194);
  });

  var footY=H-54;
  ctx.fillStyle="#64748b";
  ctx.font="600 20px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
  ctx.fillText("Vygenerované cez Astro Track",68,footY);
  ctx.textAlign="right";
  ctx.fillText("Dáta: ECMWF / ICON • NOAA",W-68,footY);
  ctx.textAlign="left";
}

function refreshReportModal(){
  if(!reportSummary)return;
  $("reportModalSub").textContent=reportSummary.location+" • "+reportSummary.nightLabel+" ("+reportSummary.dateStr+")";
  document.querySelectorAll("#reportVerdictGroup .v-pill").forEach(function(b){
    b.classList.toggle("active",b.dataset.v===selectedVerdict);
  });
  $("reportTextPreview").value=buildReportText();
  renderReportCanvas();
}

function openReportModal(){
  if(!reportSummary)return;
  if(reportSummary.score==null||reportSummary.score<35)selectedVerdict="no";
  else if(reportSummary.score<55)selectedVerdict="warn";
  else selectedVerdict="go";
  setReportFeedback("");
  refreshReportModal();
  $("reportModal").classList.add("open");
}

function closeReportModal(){
  $("reportModal").classList.remove("open");
}

$("reportBtn").onclick=openReportModal;
$("closeReportBtn").onclick=closeReportModal;
$("reportModal").addEventListener("click",function(ev){
  if(ev.target===$("reportModal"))closeReportModal();
});
document.addEventListener("keydown",function(ev){
  if(ev.key==="Escape"&&$("reportModal").classList.contains("open"))closeReportModal();
});

document.querySelectorAll("#reportVerdictGroup .v-pill").forEach(function(btn){
  btn.onclick=function(){
    selectedVerdict=btn.dataset.v;
    setReportFeedback("");
    refreshReportModal();
  };
});

$("reportNoteInput").oninput=function(){
  setReportFeedback("");
  refreshReportModal();
};

document.querySelectorAll("#reportQuickNotes .cam-chip").forEach(function(chip){
  chip.onclick=function(){
    var inp=$("reportNoteInput");
    var add=chip.dataset.note;
    var cur=inp.value.trim();
    if(!cur)inp.value=add;
    else if(cur.indexOf(add)<0)inp.value=(cur+" • "+add).slice(0,110);
    setReportFeedback("");
    refreshReportModal();
  };
});

$("reportTabImg").onclick=function(){
  $("reportTabImg").classList.add("active");
  $("reportTabTxt").classList.remove("active");
  $("reportPanelImg").style.display="flex";
  $("reportPanelTxt").style.display="none";
  setReportFeedback("");
};
$("reportTabTxt").onclick=function(){
  $("reportTabTxt").classList.add("active");
  $("reportTabImg").classList.remove("active");
  $("reportPanelTxt").style.display="flex";
  $("reportPanelImg").style.display="none";
  setReportFeedback("");
};

function triggerCanvasDownload(){
  var canvas=$("reportCanvas");
  var slug=(reportSummary?reportSummary.location:"astro").split(",")[0].trim().toLowerCase().replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"")||"astro";
  var link=document.createElement("a");
  link.download="astro-hlasenie-"+slug+".png";
  link.href=canvas.toDataURL("image/png");
  link.click();
}

$("downloadImgBtn").onclick=function(){
  triggerCanvasDownload();
  setReportFeedback("✓ Obrázok stiahnutý do zariadenia");
};

$("shareImgBtn").onclick=function(){
  var canvas=$("reportCanvas");
  canvas.toBlob(async function(blob){
    if(!blob){triggerCanvasDownload();return}
    var file=new File([blob],"astro-hlasenie.png",{type:"image/png"});
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      try{
        await navigator.share({
          files:[file],
          title:"Astro Track — hlásenie",
          text:reportSummary?(reportSummary.location+" ("+reportSummary.nightLabel+")"):""
        });
        setReportFeedback("✓ Hlásenie odoslané");
      }catch(err){
        if(err&&err.name!=="AbortError"){
          triggerCanvasDownload();
          setReportFeedback("✓ Obrázok stiahnutý (pripravený na odoslanie)");
        }
      }
    }else{
      triggerCanvasDownload();
      setReportFeedback("✓ Prehliadač nepodporuje priame zdieľanie súboru — PNG stiahnuté");
    }
  },"image/png");
};

async function copyReportText(){
  var txt=$("reportTextPreview").value;
  try{
    await navigator.clipboard.writeText(txt);
    setReportFeedback("✓ Text skopírovaný do schránky — stačí vložiť do chatu");
  }catch(e){
    $("reportTextPreview").select();
    document.execCommand("copy");
    setReportFeedback("✓ Text skopírovaný do schránky");
  }
}

$("copyTxtBtn").onclick=copyReportText;
$("shareTxtBtn").onclick=async function(){
  var txt=$("reportTextPreview").value;
  if(navigator.share){
    try{
      await navigator.share({title:"Astro Track hlásenie",text:txt});
      setReportFeedback("✓ Hlásenie odoslané");
      return;
    }catch(err){
      if(err&&err.name==="AbortError")return;
    }
  }
  await copyReportText();
};

/* ---------- Meteorické roje ---------- */
function renderMeteors(){
  var now=new Date(),y=now.getFullYear(),nextIdx=-1,best=Infinity;
  METEORS.forEach(function(m,i){
    var d=new Date(y,m.month-1,m.day);if(d<new Date(y,now.getMonth(),now.getDate()))d=new Date(y+1,m.month-1,m.day);
    var diff=d-now;if(diff<best){best=diff;nextIdx=i}
  });
  var box=$("meteorList");box.textContent="";
  METEORS.forEach(function(m,i){
    var row=document.createElement("div");row.className="event-item"+(i===nextIdx?" next":"");
    var a=document.createElement("span");a.textContent=m.name+" – "+m.peak+(i===nextIdx?" (najbližší)":"");
    var b=document.createElement("span");b.textContent=m.zhr;b.style.whiteSpace="nowrap";
    row.appendChild(a);row.appendChild(b);box.appendChild(row);
  });
}

/* ---------- Štart ---------- */
loadSavedLayout();
initDarkSkySelect();
loadCamPrefs();
updateCamCalc();
renderMeteors();
loadAuroraData();
setLocation(currentLat,currentLon,currentName);
setInterval(loadIssData,15000);
setInterval(loadAuroraData,300000);
setInterval(updateNightTimeline,30000);
