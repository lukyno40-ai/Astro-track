 var cloudNote = (avgL<=15 && avgM<=15 && avgH<=15)
  ? t("cClean")
  : (avgL<=15 && avgM<=20 && avgH>50)
    ? "husté vysoké cirry"
    : (avgL<=15 && avgM<=20 && avgH>20)
      ? t("cCirrus")
      : (avgL>35)
        ? t("cLow")
        : t("cVar"); var AstroMath=(function(){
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

/* ---------- I18N (SK / CZ / EN / DE) ---------- */
var I18N={
  sk:{
    locale:"sk-SK",
    logoSub:"Radar nočnej oblohy & podmienok na pozorovanie",
    layoutBtn:"🧩 Rozloženie",layoutDone:"✓ Hotovo",dragHandle:"⠿ Presuň kartu",
    redModeOn:"🔴 Nočný režim",redModeOff:"🔵 Štandardný režim",
    searchPh:"Zadaj obec, mesto alebo horu (napr. Kľačno, Tatry, Alpy, Wien)...",
    geoBtn:"📍 Moja poloha",pinBtn:"📌 Pripnúť",pinnedBtn:"✓ Pripnuté",
    reportBtn:"📤 Hlásenie",darkSkyOpt:"🌌 Tmavé oblasti Európy ▾",lpMapBtn:"🗺️ Mapa tmy ↗",
    myPlaces:"Moje miesta:",myPlacesEmpty:"zatiaľ žiadne — vyhľadaj lokalitu a klikni na 📌 Pripnúť",
    noPlaceFound:"Žiadna lokalita sa nenašla.",searchOffline:"Vyhľadávanie je dočasne nedostupné.",
    geoUnsupported:"Prehliadač nepodporuje GPS polohu.",geoErr:"Nepodarilo sa získať polohu. Povoľ prístup v prehliadači.",
    myGps:"Moja poloha",
    togDetail:"Detail",togHide:"Skryť",togWeather:"Priebeh & tlak",togNight:"Súmraky",togMoon:"Výška v noci",togAurora:"48h graf",togIss:"Azimut & smer",
    lblCloudLayers:"Oblačnosť N / S / V",lblBestWindow:"Najlepšie okno & čistá tma",
    lblDetVis:"Min. dohľadnosť",lblDetDew:"Min. rezerva rosného bodu",lblDetWind:"Max. nárazy vetra",
    lblWeatherCard:"🌡️ Teplota, rosa & technika v noci",lblDewRisk:"Optika & rosný bod",lblTripod:"Zrážky & stabilita statívu",
    lblPressure:"Barometrický tlak",lblFeelsMin:"Pocitové minimum",lblHumAvg:"Priemerná vlhkosť",
    lblTempChart:"Vývoj teploty počas noci (18:00 – 06:00)",
    lblNightCard:"🌑 Astronomická noc (skutočná tma)",lblSunSet:"Západ Slnka",lblAstroDusk:"Začiatok astro noci (-18°)",lblAstroDawn:"Koniec astro noci (-18°)",lblSunRise:"Východ Slnka",
    lblTwCivil:"Občiansky (-6°)",lblTwNaut:"Nautický (-12°)",lblTwAstro:"Astronomický (-18°)",
    txtNightNote:"Skutočná tma pre hmloviny a galaxie nastáva až po -18°, kedy Slnko prestane osvetľovať hornú atmosféru.",
    lblMoonCard:"🌙 Mesiac & rušenie jasom",lblMoonRise:"Východ Mesiaca",lblMoonSet:"Západ Mesiaca",lblMoonPeak:"Max. výška v noci",lblMoonImpact:"Vplyv na fotenie",
    lblMoonChart:"Výška Mesiaca nad obzorom (18:00 – 06:00)",
    lblAuroraCard:"🌌 Polárna žiara & geomagnetická aktivita (NOAA)",
    txtAuroraNote:'Pre strednú Európu (~48–50° s. š.) začína šanca na fotenie pri <strong>Kp &ge; 6.0</strong> (G2), voľným okom pri <strong>Kp &ge; 7.5</strong>.',
    lblKpChart:"Predpoveď Kp indexu (3h bloky NOAA)",
    lblIssCard:"🛰️ ISS & jasné prelety družíc",lblIssDist:"Vzdialenosť ISS od teba",lblIssAlt:"Výška & rýchlosť",
    issPassesBtn:"📅 Časy preletov ISS ↗",satBtn:"✨ Družice ↗",
    lblIssBear:"Smer z tvojej polohy",lblIssLight:"Osvetlenie stanice",lblIssRef:"Obnovenie telemetrie",valIssRef:"každých 15 s",
    txtIssNote:'Viditeľný prelet nastáva len vtedy, keď je stanica <strong>nad obzorom (&gt; 0°)</strong>, osvetlená Slnkom a u teba je už tma.',
    thCols:["Čas","Astro Index","Celková oblačnosť","Nízka / Stredná / Vysoká","Teplota (pocitovo)","Rosný bod (riziko)","Vietor (nárazy)","Viditeľnosť"],
    daylight:"svetlo",loadingWeather:"Načítavam meteorologické dáta...",weatherErr:"Nepodarilo sa načítať počasie. Skús to neskôr.",noNightData:"Pre túto noc nie sú dáta.",
    todayNight:"Dnes v noci",tomorrowNight:"Zajtra v noci",bestWinTab:"Najlepšie okno: ",noAstroNight:"Bez astro noci",
    vExc:"Špičkové okno na fotografovanie",vGood:"Dobré okno na fotografovanie",vFair:"Zhoršené okno",vPoor:"Slabé okno",
    clearSky:"Jasná obloha",tagCloud:"oblačnosť",tagMoon:"Mesiac",tagWind:"vietor",tagHaze:"opar",
    cClean:"čistá obloha",cCirrus:"len vysoké cirry",cLow:"nízka oblačnosť",cVar:"premenlivá",
    clearOf:"čistých",
    advDew:"⚠️ Vysoké riziko orosenia optiky (Δ {d} °C) — zapni vyhrievací pásik na objektív.",
    advGood:"✅ Výborné podmienky na deep-sky aj širokouhlú astrofotografiu.",
    advInfo:"ℹ️ Sleduj hodinovú tabuľku nižšie pre presný prechod oblačnosti.",
    noAstroNightTitle:"Astronomická noc nenastane",noAstroNightShort:"Bez astronomickej tmy",
    thermalDrop:"Večer {e} °C → min. {m} °C (spád -{d} °C)",
    dewHigh:"Vysoké riziko rosy",dewMid:"Stredné (vyhrievanie)",dewMidShort:"Stredné riziko rosy",dewLow:"Bezpečné (suchý vzduch)",dewLowShort:"Suchý vzduch (bez rosy)",
    gusts:"Nárazy",dry:"Sucho",tripodShake:"trasie sklá",tripodShakeSub:"Sucho • trasie dlhé sklá",tripodMod:"mierny vietor",tripodModSub:"Sucho • mierny vietor",tripodSolid:"statív pevný",tripodSolidSub:"Sucho • statív pevný",
    pUp:"↗ stúpa",pDown:"↘ klesá",pSteady:"→ stály",
    polarDayNight:"Polárny deň / noc",darkDur:"Tma: ",
    sunSetIn:"Západ Slnka za ",twilightIn:"Súmrak • astro tma za ",darkEndIn:"🌑 Astro tma • končí za ",dawnIn:"Ranný súmrak • východ za ",sunAlreadyUp:"Slnko už vyšlo",
    untilSunset:"Do západu Slnka: ",nightSpan:"Priebeh noci (",
    moonNowUp:"Aktuálne nad obzorom (+{a}°)",moonMidUp:"O polnoci nad obzorom (+{a}°)",moonNowDown:"Aktuálne pod obzorom ({a}°)",moonMidDown:"O polnoci pod obzorom ({a}°)",
    moonAllNightDown:"🌑 Celá astro noc bez Mesiaca",moonAllNightUp:"🌕 Mesiac nad obzorom celú noc",noDarkMin:"0 min tmy",
    moonDownUntil:"🌑 Tma bez Mesiaca do ",moonDownFrom:"🌑 Tma bez Mesiaca od ",moonDownWin:"🌑 Bez Mesiaca: ",together:"Spolu: ",
    aboveHor:"nad obzorom",belowHor:"pod obzorom",
    impIdeal:"Ideálne na hmloviny & galaxie",impWin:"Využi okno bez Mesiaca na DSO",impMild:"Mierne ruší — DSO mimo Mesiaca",impStrong:"Silnejší jas — hviezdokopy / Ha",impFull:"Spln — Mesiac, planéty & Ha",
    mNew:"Nov (ideálne)",mWaxC:"Dorastajúci kosáčik",mFirstQ:"Prvá štvrť",mWaxG:"Dorastajúci Mesiac",mFull:"Spln (ruší jasom)",mWanG:"Cúvajúci Mesiac",mLastQ:"Posledná štvrť",mWanC:"Cúvajúci kosáčik",
    wmoClear:"Jasno",wmoPartly:"Polojasno",wmoOvercast:"Zamračené",wmoFog:"Hmla / námraza",wmoDrizzle:"Mrholenie",wmoRain:"Dážď",wmoSnow:"Sneženie",wmoShowers:"Prehánky",wmoSnowSh:"Sneh. prehánky",wmoStorm:"Búrka",wmoCloudy:"Oblačno",
    gFrostDrop:"🥶 Mráz + pokles -{d} °C — temperuj 30 min, baterky do vrecka",
    gFrost:"🔋 Silný mráz — Li-Ion baterky rýchlo padajú, náhradné drž v teple",
    gDrop:"🌡️ Prudký pokles (-{d} °C) — nechaj techniku 30 min temperovať",
    gZero:"❄️ Pod nulou — pozor na námrazu na tubuse a stuhnuté káble",
    gStable:"🔭 Tepelne stabilná noc — minimum prúdenia teplého vzduchu okolo skla",
    gComfy:"📷 Pohodové podmienky — stačí 15 min na vyrovnanie teploty optiky",
    kpMaxFc:"Max. predpoveď (najbližšie dni): Kp ",
    kpStorm:"🚨 Silná búrka (G3+): vysoká šanca vidieť žiaru aj voľným okom!",
    kpActive:"📸 Zvýšená aktivita (G2): sleduj severný obzor na dlhú expozíciu!",
    kpQuiet:"Pokojná magnetosféra (bez polárnej žiary v strednej Európe)",
    noaaErr:"NOAA dáta dočasne nedostupné.",
    issPos:"Poloha ISS: ",issApp:"↘ približuje sa ({r} km/s)",issRec:"↗ vzďaľuje sa (+{r} km/s)",issMeas:"Meriam rýchlosť priblíženia...",
    issAbove:"🟢 Nad obzorom: +{e}°",issBelow:"Pod obzorom: {e}°",
    issSun:"☀️ Osvetlená Slnkom",issEcl:"🌑 V tieni Zeme",issTwi:"🌗 Súmrak",issErr:"Telemetria ISS je dočasne nedostupná.",
    lblCalcCard:"📷 Astrofoto kalkulačka (expozícia bez čiarok)",lblSensor:"Snímač (crop)",lblFocal:"Ohnisko (mm)",lblAperture:"Clona (f/)",
    lblNpf:"NPF pravidlo (ostré hviezdy)",lblR500:"Pravidlo 500 (max. limit)",
    isoBrightMoon:"Mesiac silno svieti ({m} %) — drž ISO nižšie (800 – 1600), aby neprepálil oblohu.",
    isoDarkNight:"Tmavá noc — skús ISO 1600 – 3200 (na test kompozície pokojne ISO 6400).",
    isoDewWarn:" Pozor na rosu (Δ {d} °C)!",
    lblCamTipsCard:"🎛️ Rýchle nastavenie foťáku do tmy",
    camTipsHtml:'&bull; <strong>Formát &amp; expozícia:</strong> vždy fotíš do <strong>RAW</strong> v režime <strong>M</strong>, clonu otvor naplno (príp. o 1/3 EV pricloniť pre ostrejšie rohy).<br>&bull; <strong>Ostrenie:</strong> prepni na <strong>MF</strong>, zapni Live View, priblíž si najjasnejšiu hviezdu na <strong>10×</strong> a zaostri tak, aby bola čo najmenšia.<br>&bull; <strong>Statív &amp; otrasy:</strong> vypni stabilizáciu v tele aj v objektíve (<strong>IBIS / OIS OFF</strong>) a použi <strong>2s samospúšť</strong> alebo intervalometer.<br>&bull; <strong>Šum &amp; farby:</strong> vypni <em>Long Exposure Noise Reduction</em> (inak čakáš dvojnásobok času po každej fotke), vyváženie bielej daj pevne na <strong>3800 – 4200 K</strong>.',
    lblMeteorsCard:"☄️ Hlavné meteorické roje v roku",nextBadge:" (najbližší)",
    meteors:[
      {name:"Kvadrantidy",peak:"3. – 4. január",zhr:"110/hod",month:1,day:4},
      {name:"Lyridy",peak:"22. – 23. apríl",zhr:"18/hod",month:4,day:22},
      {name:"Eta Akvaridy",peak:"5. – 6. máj",zhr:"50/hod (od nás ~10)",month:5,day:6},
      {name:"Perzeidy",peak:"12. – 13. august",zhr:"100/hod",month:8,day:12},
      {name:"Orionidy",peak:"21. – 22. október",zhr:"20/hod",month:10,day:21},
      {name:"Leonidy",peak:"17. – 18. november",zhr:"15/hod",month:11,day:17},
      {name:"Geminidy",peak:"13. – 14. december",zhr:"150/hod",month:12,day:14}
    ],
    lblGuideCard:"📡 Ako čítať AstroTrack.eu",
    guideHtml:'&bull; <strong>Astro Index (0–100 %):</strong> kombinuje nízku, strednú a vysokú oblačnosť, osvetlenie Mesiaca (keď je nad obzorom), dohľadnosť a nárazy vetra. Počíta sa len pre hodiny, keď je Slnko pod obzorom.<br>&bull; <strong>Nízka / stredná / vysoká oblačnosť:</strong> vysoká oblačnosť (cirry) je na bežných radaroch ťažko vidieť, ale robí halo okolo hviezd a znižuje kontrast.<br>&bull; <strong>Rosný bod:</strong> ak je rozdiel medzi teplotou vzduchu a rosným bodom menší ako <strong>2.0 °C</strong>, na nevyhrievanom objektíve sa začne zrážať rosa.<br>&bull; <strong>Vlastné rozloženie &amp; detaily:</strong> kliknutím na kartu rozbalíš grafy; tlačidlom <strong>🧩 Rozloženie</strong> si karty presunieš podľa seba.',
    repTitle:"📤 Astro hlásenie pre posádku",repStep1:"1. Tvoj verdikt",repStep2:"2. Poznámka (nepovinné)",
    repNotePh:"Napr. Vyrážame o 20:30, ber aj 50-tku a čelovku...",
    vGo:"✅ Ber techniku, oplatí sa",vWarn:"⚠️ Riskneme to",vNo:"❌ Dnes sedíme doma",
    qn:["🕒 Zraz o 20:30","☕ Termoska povinná","🔭 Ber dlhé ohnisko","🚗 Beriem ťa autom"],
    tabImg:"🖼️ Obrázková karta (PNG)",tabTxt:"📝 Textový report",
    btnShareImg:"📤 Zdieľať obrázok",btnDownImg:"💾 Stiahnuť PNG",btnShareTxt:"📤 Zdieľať text",btnCopyTxt:"📋 Kopírovať text",
    cBrief:"PREDVÝJAZDOVÝ BRIEFING",cStampGo:"OPLATÍ SA VYRAZIŤ",cStampWarn:"NA VLASTNÉ RIZIKO",cStampNo:"DNES OSTAŇ DOMA",
    cLabelGo:"Ber techniku, oplatí sa",cLabelWarn:"Riskneme to na vlastnú zodpovednosť",cLabelNo:"Dnes nič, sedíme doma",
    cBestWin:"Najlepšie okno: ",cNoteTitle:"💬 POZNÁMKA K VÝJAZDU",
    cBox1:"🕒 POZOROVACIE OKNO",cBox2:"☁️ OBLAČNOSŤ (N / S / V)",cBox3:"🌙 MESIAC & TMA",cBox4:"🌡️ TERÉN & TECHNIKA",
    cAstroDark:"Astro tma: ",cVisMin:"Dohľadnosť min. ",cRise:"Východ ",cSet:"Západ ",
    cFootL:"Vygenerované cez AstroTrack.eu",cFootR:"Dáta: ECMWF / ICON • NOAA",
    fbDown:"✓ Obrázok stiahnutý do zariadenia",fbSent:"✓ Hlásenie odoslané",fbCopied:"✓ Text skopírovaný do schránky — stačí vložiť do chatu",
    dirs:["S","SV","V","JV","J","JZ","Z","SZ"],
    aboutBtn:"O projekte",
    footerData:"Dáta: Open-Meteo (ECMWF/ICON), NOAA SWPC, WhereTheISS",
    aboutTitle:"🔭 O projekte AstroTrack.eu",
    aboutSub:"Nezávislý nástroj pre astrofotografov a pozorovateľov nočnej oblohy",
    aboutOk:"✓ Zavrieť",
    aboutHtml:'<p><strong>Prečo vznikol AstroTrack.eu?</strong><br>Pred nočným výjazdom s technikou človek zvyčajne otvára päť rôznych webov a aplikácií — zvlášť radar na nízku a vysokú oblačnosť, zvlášť rosný bod, fázu Mesiaca, astronomický súmrak a slnečnú aktivitu. AstroTrack spája všetko podstatné do jedného prehľadného prístrojového panela.</p><p><strong>100 % zadarmo, bez reklám a bez sledovania</strong><br>Projekt beží ako čistá webová aplikácia bez registrácie, otravných bannerov a cookies. Tvoje uložené lokality aj nastavenia rozloženia ostávajú výhradne v tvojom prehliadači.</p><p><strong>Zdroje meteorologických a astro dát:</strong><br>&bull; <strong>Počasie &amp; vrstvy oblačnosti:</strong> Open-Meteo (modely ECMWF a ICON)<br>&bull; <strong>Geomagnetická aktivita (Kp):</strong> NOAA Space Weather Prediction Center<br>&bull; <strong>Telemetria ISS:</strong> WhereTheISS.at &bull; <strong>Astronomické výpočty:</strong> lokálne v prehliadači</p>'
  },
  cz:{
    locale:"cs-CZ",
    logoSub:"Radar noční oblohy & podmínek pro pozorování",
    layoutBtn:"🧩 Rozložení",layoutDone:"✓ Hotovo",dragHandle:"⠿ Přesunout kartu",
    redModeOn:"🔴 Noční režim",redModeOff:"🔵 Standardní režim",
    searchPh:"Zadej obec, město nebo horu (např. Jizerky, Šumava, Brno, Wien)...",
    geoBtn:"📍 Moje poloha",pinBtn:"📌 Připnout",pinnedBtn:"✓ Připnuto",
    reportBtn:"📤 Hlášení",darkSkyOpt:"🌌 Tmavé oblasti Evropy ▾",lpMapBtn:"🗺️ Mapa tmy ↗",
    myPlaces:"Moje místa:",myPlacesEmpty:"zatím žádná — vyhledej lokalitu a klikni na 📌 Připnout",
    noPlaceFound:"Žádná lokalita nebyla nalezena.",searchOffline:"Vyhledávání je dočasně nedostupné.",
    geoUnsupported:"Prohlížeč nepodporuje GPS polohu.",geoErr:"Nepodařilo se získat polohu. Povol přístup v prohlížeči.",
    myGps:"Moje poloha",
    togDetail:"Detail",togHide:"Skrýt",togWeather:"Průběh & tlak",togNight:"Soumraky",togMoon:"Výška v noci",togAurora:"48h graf",togIss:"Azimut & směr",
    lblCloudLayers:"Oblačnost N / S / V",lblBestWindow:"Nejlepší okno & čistá tma",
    lblDetVis:"Min. dohlednost",lblDetDew:"Min. rezerva rosného bodu",lblDetWind:"Max. nárazy větru",
    lblWeatherCard:"🌡️ Teplota, rosa & technika v noci",lblDewRisk:"Optika & rosný bod",lblTripod:"Srážky & stabilita stativu",
    lblPressure:"Barometrický tlak",lblFeelsMin:"Pocitové minimum",lblHumAvg:"Průměrná vlhkost",
    lblTempChart:"Vývoj teploty během noci (18:00 – 06:00)",
    lblNightCard:"🌑 Astronomická noc (skutečná tma)",lblSunSet:"Západ Slunce",lblAstroDusk:"Začátek astro noci (-18°)",lblAstroDawn:"Konec astro noci (-18°)",lblSunRise:"Východ Slunce",
    lblTwCivil:"Občanský (-6°)",lblTwNaut:"Nautický (-12°)",lblTwAstro:"Astronomický (-18°)",
    txtNightNote:"Skutečná tma pro mlhoviny a galaxie nastává až po -18°, kdy Slunce přestane osvětlovat horní atmosféru.",
    lblMoonCard:"🌙 Měsíc & rušení jasem",lblMoonRise:"Východ Měsíce",lblMoonSet:"Západ Měsíce",lblMoonPeak:"Max. výška v noci",lblMoonImpact:"Vliv na focení",
    lblMoonChart:"Výška Měsíce nad obzorem (18:00 – 06:00)",
    lblAuroraCard:"🌌 Polární záře & geomagnetická aktivita (NOAA)",
    txtAuroraNote:'Pro střední Evropu (~48–50° s. š.) začíná šance na focení při <strong>Kp &ge; 6.0</strong> (G2), pouhým okem při <strong>Kp &ge; 7.5</strong>.',
    lblKpChart:"Předpověď Kp indexu (3h bloky NOAA)",
    lblIssCard:"🛰️ ISS & jasné přelety družic",lblIssDist:"Vzdálenost ISS od tebe",lblIssAlt:"Výška & rychlost",
    issPassesBtn:"📅 Časy přeletů ISS ↗",satBtn:"✨ Družice ↗",
    lblIssBear:"Směr z tvé polohy",lblIssLight:"Osvětlení stanice",lblIssRef:"Obnovení telemetrie",valIssRef:"každých 15 s",
    txtIssNote:'Viditelný přelet nastává jen tehdy, když je stanice <strong>nad obzorem (&gt; 0°)</strong>, osvětlená Sluncem a u tebe je už tma.',
    thCols:["Čas","Astro Index","Celková oblačnost","Nízká / Střední / Vysoká","Teplota (pocitově)","Rosný bod (riziko)","Vítr (nárazy)","Viditelnost"],
    daylight:"světlo",loadingWeather:"Načítám meteorologická data...",weatherErr:"Nepodařilo se načíst počasí. Zkus to později.",noNightData:"Pro tuto noc nejsou data.",
    todayNight:"Dnes v noci",tomorrowNight:"Zítra v noci",bestWinTab:"Nejlepší okno: ",noAstroNight:"Bez astro noci",
    vExc:"Špičkové okno",vGood:"Dobré okno",vFair:"Zhoršené okno",vPoor:"Slabé okno",
    clearSky:"Jasná obloha",tagCloud:"oblačnost",tagMoon:"Měsíc",tagWind:"vítr",tagHaze:"opar",
    cClean:"čistá obloha",cCirrus:"jen vysoké cirry",cLow:"nízká oblačnost",cVar:"proměnlivá",
    clearOf:"čistých",
    advDew:"⚠️ Vysoké riziko orosení optiky (Δ {d} °C) — zapni vyhřívací pásek na objektiv.",
    advGood:"✅ Výborné podmínky pro deep-sky i širokoúhlou astrofotografii.",
    advInfo:"ℹ️ Sleduj hodinovou tabulku níže pro přesný přechod oblačnosti.",
    noAstroNightTitle:"Astronomická noc nenastane",noAstroNightShort:"Bez astronomické tmy",
    thermalDrop:"Večer {e} °C → min. {m} °C (pokles -{d} °C)",
    dewHigh:"Vysoké riziko rosy",dewMid:"Střední (vyhřívání)",dewMidShort:"Střední riziko rosy",dewLow:"Bezpečné (suchý vzduch)",dewLowShort:"Suchý vzduch (bez rosy)",
    gusts:"Nárazy",dry:"Sucho",tripodShake:"třese skla",tripodShakeSub:"Sucho • třese dlouhá skla",tripodMod:"mírný vítr",tripodModSub:"Sucho • mírný vítr",tripodSolid:"stativ pevný",tripodSolidSub:"Sucho • stativ pevný",
    pUp:"↗ stoupá",pDown:"↘ klesá",pSteady:"→ stálý",
    polarDayNight:"Polární den / noc",darkDur:"Tma: ",
    sunSetIn:"Západ Slunce za ",twilightIn:"Soumrak • astro tma za ",darkEndIn:"🌑 Astro tma • končí za ",dawnIn:"Ranní soumrak • východ za ",sunAlreadyUp:"Slunce už vyšlo",
    untilSunset:"Do západu Slunce: ",nightSpan:"Průběh noci (",
    moonNowUp:"Aktuálně nad obzorem (+{a}°)",moonMidUp:"O půlnoci nad obzorem (+{a}°)",moonNowDown:"Aktuálně pod obzorem ({a}°)",moonMidDown:"O půlnoci pod obzorem ({a}°)",
    moonAllNightDown:"🌑 Celá astro noc bez Měsíce",moonAllNightUp:"🌕 Měsíc nad obzorem celou noc",noDarkMin:"0 min tmy",
    moonDownUntil:"🌑 Tma bez Měsíce do ",moonDownFrom:"🌑 Tma bez Měsíce od ",moonDownWin:"🌑 Bez Měsíce: ",together:"Celkem: ",
    aboveHor:"nad obzorem",belowHor:"pod obzorem",
    impIdeal:"Ideální pro mlhoviny & galaxie",impWin:"Využij okno bez Měsíce na DSO",impMild:"Mírně ruší — DSO mimo Měsíc",impStrong:"Silnější jas — hvězdokupy / Ha",impFull:"Úplněk — Měsíc, planety & Ha",
    mNew:"Nov (ideální)",mWaxC:"Dorůstající srpek",mFirstQ:"První čtvrť",mWaxG:"Dorůstající Měsíc",mFull:"Úplněk (ruší jasem)",mWanG:"Couvající Měsíc",mLastQ:"Poslední čtvrť",mWanC:"Couvající srpek",
    wmoClear:"Jasno",wmoPartly:"Polojasno",wmoOvercast:"Zataženo",wmoFog:"Mlha / námraza",wmoDrizzle:"Mrholení",wmoRain:"Déšť",wmoSnow:"Sněžení",wmoShowers:"Přeháňky",wmoSnowSh:"Sněh. přeháňky",wmoStorm:"Bouřka",wmoCloudy:"Oblačno",
    gFrostDrop:"🥶 Mráz + pokles -{d} °C — temperuj 30 min, baterky do kapsy",
    gFrost:"🔋 Silný mráz — Li-Ion baterky rychle padají, náhradní drž v teple",
    gDrop:"🌡️ Prudký pokles (-{d} °C) — nech techniku 30 min temperovat",
    gZero:"❄️ Pod nulou — pozor na námrazu na tubusu a ztuhlé kabely",
    gStable:"🔭 Tepelně stabilní noc — minimum proudění teplého vzduchu kolem skla",
    gComfy:"📷 Pohodové podmínky — stačí 15 min na vyrovnání teploty optiky",
    kpMaxFc:"Max. předpověď (nejbližší dny): Kp ",
    kpStorm:"🚨 Silná bouře (G3+): vysoká šance vidět záři i pouhým okem!",
    kpActive:"📸 Zvýšená aktivita (G2): sleduj severní obzor na dlouhou expozici!",
    kpQuiet:"Klidná magnetosféra (bez polární záře ve střední Evropě)",
    noaaErr:"NOAA data dočasně nedostupná.",
    issPos:"Poloha ISS: ",issApp:"↘ přibližuje se ({r} km/s)",issRec:"↗ vzdaluje se (+{r} km/s)",issMeas:"Měřím rychlost přiblížení...",
    issAbove:"🟢 Nad obzorem: +{e}°",issBelow:"Pod obzorem: {e}°",
    issSun:"☀️ Osvětlená Sluncem",issEcl:"🌑 Ve stínu Země",issTwi:"🌗 Soumrak",issErr:"Telemetrie ISS je dočasně nedostupná.",
    lblCalcCard:"📷 Astrofoto kalkulačka (expozice bez čárek)",lblSensor:"Snímač (crop)",lblFocal:"Ohnisko (mm)",lblAperture:"Clona (f/)",
    lblNpf:"NPF pravidlo (ostré hvězdy)",lblR500:"Pravidlo 500 (max. limit)",
    isoBrightMoon:"Měsíc silně svítí ({m} %) — drž ISO níže (800 – 1600), aby nepřepálil oblohu.",
    isoDarkNight:"Tmavá noc — zkus ISO 1600 – 3200 (na test kompozice klidně ISO 6400).",
    isoDewWarn:" Pozor na rosu (Δ {d} °C)!",
    lblCamTipsCard:"🎛️ Rychlé nastavení foťáku do tmy",
    camTipsHtml:'&bull; <strong>Formát &amp; expozice:</strong> vždy foť do <strong>RAW</strong> v režimu <strong>M</strong>, clonu otevři naplno (příp. o 1/3 EV přicloň pro ostřejší rohy).<br>&bull; <strong>Ostření:</strong> přepni na <strong>MF</strong>, zapni Live View, přibliž si nejjasnější hvězdu na <strong>10×</strong> a zaostři tak, aby byla co nejmenší.<br>&bull; <strong>Stativ &amp; otřesy:</strong> vypni stabilizaci v těle i v objektivu (<strong>IBIS / OIS OFF</strong>) a použij <strong>2s samospoušť</strong> nebo intervalometer.<br>&bull; <strong>Šum &amp; barvy:</strong> vypni <em>Long Exposure Noise Reduction</em> (jinak čekáš dvojnásobek času po každé fotce), vyvážení bílé nastav pevně na <strong>3800 – 4200 K</strong>.',
    lblMeteorsCard:"☄️ Hlavní meteorické roje v roce",nextBadge:" (nejbližší)",
    meteors:[
      {name:"Kvadrantidy",peak:"3. – 4. leden",zhr:"110/hod",month:1,day:4},
      {name:"Lyridy",peak:"22. – 23. duben",zhr:"18/hod",month:4,day:22},
      {name:"Eta Akvaridy",peak:"5. – 6. květen",zhr:"50/hod (od nás ~10)",month:5,day:6},
      {name:"Perseidy",peak:"12. – 13. srpen",zhr:"100/hod",month:8,day:12},
      {name:"Orionidy",peak:"21. – 22. říjen",zhr:"20/hod",month:10,day:21},
      {name:"Leonidy",peak:"17. – 18. listopad",zhr:"15/hod",month:11,day:17},
      {name:"Geminidy",peak:"13. – 14. prosinec",zhr:"150/hod",month:12,day:14}
    ],
    lblGuideCard:"📡 Jak číst AstroTrack.eu",
    guideHtml:'&bull; <strong>Astro Index (0–100 %):</strong> kombinuje nízkou, střední a vysokou oblačnost, osvětlení Měsíce (když je nad obzorem), dohlednost a nárazy větru. Počítá se jen pro hodiny, kdy je Slunce pod obzorem.<br>&bull; <strong>Nízká / střední / vysoká oblačnost:</strong> vysoká oblačnost (cirry) je na běžných radarech těžko vidět, ale dělá halo kolem hvězd a snižuje kontrast.<br>&bull; <strong>Rosný bod:</strong> pokud je rozdíl mezi teplotou vzduchu a rosným bodem menší než <strong>2.0 °C</strong>, na nevyhřívaném objektivu se začne srážet rosa.<br>&bull; <strong>Vlastní rozložení &amp; detaily:</strong> kliknutím na kartu rozbalíš grafy; tlačítkem <strong>🧩 Rozložení</strong> si karty přesuneš podle sebe.',
    repTitle:"📤 Astro hlášení pro posádku",repStep1:"1. Tvůj verdikt",repStep2:"2. Poznámka (nepovinné)",
    repNotePh:"Např. Vyrážíme ve 20:30, vezmi i 50ku a čelovku...",
    vGo:"✅ Ber techniku, vyplatí se",vWarn:"⚠️ Riskneme to",vNo:"❌ Dnes sedíme doma",
    qn:["🕒 Sraz ve 20:30","☕ Termoska povinná","🔭 Vezmi dlouhé ohnisko","🚗 Beru tě autem"],
    tabImg:"🖼️ Obrázková karta (PNG)",tabTxt:"📝 Textový report",
    btnShareImg:"📤 Sdílet obrázok",btnDownImg:"💾 Stáhnout PNG",btnShareTxt:"📤 Sdílet text",btnCopyTxt:"📋 Kopírovat text",
    cBrief:"PŘEDVÝJEZDOVÝ BRIEFING",cStampGo:"VYPLATÍ SE VYRAZIT",cStampWarn:"NA VLASTNÍ RIZIKO",cStampNo:"DNES ZŮSTAŇ DOMA",
    cLabelGo:"Ber techniku, vyplatí se",cLabelWarn:"Riskneme to na vlastní odpovědnost",cLabelNo:"Dnes nic, sedíme doma",
    cBestWin:"Nejlepší okno: ",cNoteTitle:"💬 POZNÁMKA K VÝJEZDU",
    cBox1:"🕒 POZOROVACÍ OKNO",cBox2:"☁️ OBLAČNOST (N / S / V)",cBox3:"🌙 MĚSÍC & TMA",cBox4:"🌡️ TERÉN & TECHNIKA",
    cAstroDark:"Astro tma: ",cVisMin:"Dohlednost min. ",cRise:"Východ ",cSet:"Západ ",
    cFootL:"Vygenerováno přes AstroTrack.eu",cFootR:"Data: ECMWF / ICON • NOAA",
    fbDown:"✓ Obrázek stažen do zařízení",fbSent:"✓ Hlášení odesláno",fbCopied:"✓ Text zkopírován do schránky — stačí vložit do chatu",
    dirs:["S","SV","V","JV","J","JZ","Z","SZ"],
    aboutBtn:"O projektu",
    footerData:"Data: Open-Meteo (ECMWF/ICON), NOAA SWPC, WhereTheISS",
    aboutTitle:"🔭 O projektu AstroTrack.eu",
    aboutSub:"Nezávislý nástroj pro astrofotografy a pozorovatele noční oblohy",
    aboutOk:"✓ Zavřít",
    aboutHtml:'<p><strong>Proč vznikl AstroTrack.eu?</strong><br>Před nočním výjezdem s technikou člověk obvykle otevírá pět různých webů a aplikací — zvlášť radar na nízkou a vysokou oblačnost, zvlášť rosný bod, fázi Měsíce, astronomický soumrak a sluneční aktivitu. AstroTrack spojuje vše podstatné do jednoho přehledného panelu.</p><p><strong>100 % zdarma, bez reklam a bez sledování</strong><br>Projekt běží jako čistá webová aplikace bez registrace, otravných bannerů a cookies. Tvé uložené lokality i nastavení rozložení zůstávají výhradně ve tvém prohlížeči.</p><p><strong>Zdroje meteorologických a astro dat:</strong><br>&bull; <strong>Počasí &amp; vrstvy oblačnosti:</strong> Open-Meteo (modely ECMWF a ICON)<br>&bull; <strong>Geomagnetická aktivita (Kp):</strong> NOAA Space Weather Prediction Center<br>&bull; <strong>Telemetrie ISS:</strong> WhereTheISS.at &bull; <strong>Astronomické výpočty:</strong> lokálně v prohlížeči</p>'
  },
  en:{
    locale:"en-GB",
    logoSub:"Night Sky & Astrophotography Radar",
    layoutBtn:"🧩 Layout",layoutDone:"✓ Done",dragHandle:"⠿ Drag card",
    redModeOn:"🔴 Night Vision",redModeOff:"🔵 Standard Mode",
    searchPh:"Search town, mountain or dark sky spot (e.g. Vienna, Tatras, Alps, Prague)...",
    geoBtn:"📍 My Location",pinBtn:"📌 Pin",pinnedBtn:"✓ Pinned",
    reportBtn:"📤 Briefing",darkSkyOpt:"🌌 European Dark Sky Parks ▾",lpMapBtn:"🗺️ Dark Map ↗",
    myPlaces:"Saved spots:",myPlacesEmpty:"none yet — search a location and click 📌 Pin",
    noPlaceFound:"No matching location found.",searchOffline:"Search is temporarily unavailable.",
    geoUnsupported:"Geolocation is not supported by your browser.",geoErr:"Unable to get location. Please allow location access.",
    myGps:"My Location",
    togDetail:"Details",togHide:"Hide",togWeather:"Trend & Pressure",togNight:"Twilights",togMoon:"Night Altitude",togAurora:"48h Chart",togIss:"Azimuth & Path",
    lblCloudLayers:"Clouds Low / Mid / High",lblBestWindow:"Best Window & Clear Dark",
    lblDetVis:"Min. Visibility",lblDetDew:"Min. Dew Margin",lblDetWind:"Max. Wind Gusts",
    lblWeatherCard:"🌡️ Temperature, Dew & Night Gear",lblDewRisk:"Optics & Dew Point",lblTripod:"Precip & Tripod Stability",
    lblPressure:"Barometric Pressure",lblFeelsMin:"Feels-Like Min",lblHumAvg:"Average Humidity",
    lblTempChart:"Nighttime temperature trend (18:00 – 06:00)",
    lblNightCard:"🌑 Astronomical Night (True Darkness)",lblSunSet:"Sunset",lblAstroDusk:"Astro Dusk (-18°)",lblAstroDawn:"Astro Dawn (-18°)",lblSunRise:"Sunrise",
    lblTwCivil:"Civil (-6°)",lblTwNaut:"Nautical (-12°)",lblTwAstro:"Astronomical (-18°)",
    txtNightNote:"True darkness for nebulae and galaxies begins below -18°, when the Sun no longer illuminates the upper atmosphere.",
    lblMoonCard:"🌙 Moon & Brightness Interference",lblMoonRise:"Moonrise",lblMoonSet:"Moonset",lblMoonPeak:"Max Night Altitude",lblMoonImpact:"Imaging Impact",
    lblMoonChart:"Moon altitude above horizon (18:00 – 06:00)",
    lblAuroraCard:"🌌 Aurora & Geomagnetic Activity (NOAA)",
    txtAuroraNote:'For Central Europe (~48–50° N), photographic aurora starts around <strong>Kp &ge; 6.0</strong> (G2), naked-eye at <strong>Kp &ge; 7.5</strong>.',
    lblKpChart:"Kp Index Forecast (3h NOAA blocks)",
    lblIssCard:"🛰️ ISS & Bright Satellite Passes",lblIssDist:"ISS Distance From You",lblIssAlt:"Altitude & Speed",
    issPassesBtn:"📅 ISS Pass Times ↗",satBtn:"✨ Satellites ↗",
    lblIssBear:"Bearing From You",lblIssLight:"Station Illumination",lblIssRef:"Telemetry Refresh",valIssRef:"every 15 s",
    txtIssNote:'A visible pass occurs only when the ISS is <strong>above the horizon (&gt; 0°)</strong>, sunlit, and your sky is dark.',
    thCols:["Time","Astro Index","Total Cloud","Low / Mid / High","Temp (Feels)","Dew Margin","Wind (Gusts)","Visibility"],
    daylight:"daylight",loadingWeather:"Loading weather data...",weatherErr:"Failed to load weather data. Try again later.",noNightData:"No data available for this night.",
    todayNight:"Tonight",tomorrowNight:"Tomorrow Night",bestWinTab:"Best window: ",noAstroNight:"No astro night",
    vExc:"Prime Window",vGood:"Good Window",vFair:"Fair Window",vPoor:"Poor Window",
    clearSky:"Clear sky",tagCloud:"clouds",tagMoon:"Moon",tagWind:"wind",tagHaze:"haze",
    cClean:"clear sky",cCirrus:"high cirrus only",cLow:"low clouds",cVar:"variable",
    clearOf:"clear",
    advDew:"⚠️ High lens fogging risk (Δ {d} °C) — turn on your dew heater.",
    advGood:"✅ Great conditions for both deep-sky and wide-field astrophotography.",
    advInfo:"ℹ️ Check the hourly table below for exact cloud movement.",
    noAstroNightTitle:"No astronomical night",noAstroNightShort:"No astronomical darkness",
    thermalDrop:"Evening {e} °C → min {m} °C (drop -{d} °C)",
    dewHigh:"High dew risk",dewMid:"Moderate (use heater)",dewMidShort:"Moderate dew risk",dewLow:"Safe (dry air)",dewLowShort:"Dry air (no dew)",
    gusts:"Gusts",dry:"Dry",tripodShake:"shakes long lenses",tripodShakeSub:"Dry • shakes long lenses",tripodMod:"moderate breeze",tripodModSub:"Dry • moderate breeze",tripodSolid:"tripod steady",tripodSolidSub:"Dry • tripod steady",
    pUp:"↗ rising",pDown:"↘ falling",pSteady:"→ steady",
    polarDayNight:"Polar day / night",darkDur:"Dark: ",
    sunSetIn:"Sunset in ",twilightIn:"Twilight • astro dark in ",darkEndIn:"🌑 Astro dark • ends in ",dawnIn:"Morning twilight • sunrise in ",sunAlreadyUp:"Sun is already up",
    untilSunset:"Until sunset: ",nightSpan:"Night timeline (",
    moonNowUp:"Currently above horizon (+{a}°)",moonMidUp:"At midnight above horizon (+{a}°)",moonNowDown:"Currently below horizon ({a}°)",moonMidDown:"At midnight below horizon ({a}°)",
    moonAllNightDown:"🌑 Full astro night moon-free",moonAllNightUp:"🌕 Moon up all night",noDarkMin:"0 min dark",
    moonDownUntil:"🌑 Moon-free dark until ",moonDownFrom:"🌑 Moon-free dark from ",moonDownWin:"🌑 Moon-free: ",together:"Total: ",
    aboveHor:"above horizon",belowHor:"below horizon",
    impIdeal:"Ideal for nebulae & galaxies",impWin:"Use moon-free window for DSO",impMild:"Mild glare — DSO when Moon sets",impStrong:"Strong glare — star clusters / Ha",impFull:"Full Moon — lunar, planets & Ha",
    mNew:"New Moon (ideal)",mWaxC:"Waxing Crescent",mFirstQ:"First Quarter",mWaxG:"Waxing Gibbous",mFull:"Full Moon (glare)",mWanG:"Waning Gibbous",mLastQ:"Last Quarter",mWanC:"Waning Crescent",
    wmoClear:"Clear",wmoPartly:"Partly cloudy",wmoOvercast:"Overcast",wmoFog:"Fog / rime",wmoDrizzle:"Drizzle",wmoRain:"Rain",wmoSnow:"Snow",wmoShowers:"Showers",wmoSnowSh:"Snow showers",wmoStorm:"Thunderstorm",wmoCloudy:"Cloudy",
    gFrostDrop:"🥶 Frost + -{d} °C drop — acclimate 30 min, keep batteries warm",
    gFrost:"🔋 Hard frost — Li-Ion batteries drain fast, keep spares in pocket",
    gDrop:"🌡️ Steep drop (-{d} °C) — let optics acclimate for 30 min",
    gZero:"❄️ Below freezing — watch for frost on tube and stiff cables",
    gStable:"🔭 Thermally stable night — minimal tube currents around optics",
    gComfy:"📷 Comfortable conditions — 15 min thermal acclimation is plenty",
    kpMaxFc:"Max forecast (next days): Kp ",
    kpStorm:"🚨 Strong storm (G3+): high chance of naked-eye aurora!",
    kpActive:"📸 Elevated activity (G2): watch the northern horizon on long exposures!",
    kpQuiet:"Quiet magnetosphere (no aurora in Central Europe)",
    noaaErr:"NOAA data temporarily unavailable.",
    issPos:"ISS Position: ",issApp:"↘ approaching ({r} km/s)",issRec:"↗ receding (+{r} km/s)",issMeas:"Measuring approach rate...",
    issAbove:"🟢 Above horizon: +{e}°",issBelow:"Below horizon: {e}°",
    issSun:"☀️ Sunlit",issEcl:"🌑 In Earth's shadow",issTwi:"🌗 Twilight",issErr:"ISS telemetry temporarily unavailable.",
    lblCalcCard:"📷 Astrophotography Exposure Calculator",lblSensor:"Sensor (crop)",lblFocal:"Focal (mm)",lblAperture:"Aperture (f/)",
    lblNpf:"NPF Rule (pinpoint stars)",lblR500:"500 Rule (max limit)",
    isoBrightMoon:"Bright Moon ({m}%) — keep ISO lower (800 – 1600) to avoid blowing out the sky.",
    isoDarkNight:"Dark sky — try ISO 1600 – 3200 (or ISO 6400 for test framing shots).",
    isoDewWarn:" Watch out for dew (Δ {d} °C)!",
    lblCamTipsCard:"🎛️ Quick Night Camera Checklist",
    camTipsHtml:'&bull; <strong>Format &amp; Exposure:</strong> always shoot <strong>RAW</strong> in <strong>M</strong> mode, wide open (or stopped down 1/3 EV for sharper corners).<br>&bull; <strong>Focus:</strong> switch to <strong>MF</strong>, enable Live View, zoom <strong>10×</strong> on a bright star and focus until it is as tiny as possible.<br>&bull; <strong>Tripod &amp; Shake:</strong> turn off body and lens stabilization (<strong>IBIS / OIS OFF</strong>) and use a <strong>2s timer</strong> or intervalometer.<br>&bull; <strong>Noise &amp; Color:</strong> disable <em>Long Exposure Noise Reduction</em> (otherwise you wait double after every frame) and lock WB to <strong>3800 – 4200 K</strong>.',
    lblMeteorsCard:"☄️ Major Annual Meteor Showers",nextBadge:" (next)",
    meteors:[
      {name:"Quadrantids",peak:"Jan 3 – 4",zhr:"110/hr",month:1,day:4},
      {name:"Lyrids",peak:"Apr 22 – 23",zhr:"18/hr",month:4,day:22},
      {name:"Eta Aquariids",peak:"May 5 – 6",zhr:"50/hr (~10 mid-lat)",month:5,day:6},
      {name:"Perseids",peak:"Aug 12 – 13",zhr:"100/hr",month:8,day:12},
      {name:"Orionids",peak:"Oct 21 – 22",zhr:"20/hr",month:10,day:21},
      {name:"Leonids",peak:"Nov 17 – 18",zhr:"15/hr",month:11,day:17},
      {name:"Geminids",peak:"Dec 13 – 14",zhr:"150/hr",month:12,day:14}
    ],
    lblGuideCard:"📡 How to Read AstroTrack.eu",
    guideHtml:'&bull; <strong>Astro Index (0–100%):</strong> combines low, mid and high cloud layers, Moon brightness (when above horizon), visibility and wind gusts. Calculated only while the Sun is below the horizon.<br>&bull; <strong>Low / Mid / High Clouds:</strong> thin high cirrus is hard to spot on standard radars, yet creates star halos and reduces contrast.<br>&bull; <strong>Dew Margin:</strong> when the spread between air temp and dew point drops below <strong>2.0 °C</strong>, dew will form on unheated glass.<br>&bull; <strong>Custom Layout &amp; Details:</strong> click any top card for charts; use <strong>🧩 Layout</strong> to reorder cards your way.',
    repTitle:"📤 Night Field Briefing",repStep1:"1. Your Verdict",repStep2:"2. Note (optional)",
    repNotePh:"e.g. Leaving at 20:30, bring the 50mm lens and red headlamp...",
    vGo:"✅ Pack gear, worth it",vWarn:"⚠️ Worth a gamble",vNo:"❌ Stay home tonight",
    qn:["🕒 Meet at 20:30","☕ Bring a thermos","🔭 Bring long focal length","🚗 I'll drive"],
    tabImg:"🖼️ Image Card (PNG)",tabTxt:"📝 Text Report",
    btnShareImg:"📤 Share Image",btnDownImg:"💾 Download PNG",btnShareTxt:"📤 Share Text",btnCopyTxt:"📋 Copy Text",
    cBrief:"FIELD BRIEFING",cStampGo:"WORTH GOING OUT",cStampWarn:"AT YOUR OWN RISK",cStampNo:"STAY HOME TONIGHT",
    cLabelGo:"Pack your gear, conditions look great",cLabelWarn:"Worth a gamble if we watch the clouds",cLabelNo:"Skip tonight, stay warm inside",
    cBestWin:"Best window: ",cNoteTitle:"💬 FIELD NOTE",
    cBox1:"🕒 OBSERVING WINDOW",cBox2:"☁️ CLOUDS (L / M / H)",cBox3:"🌙 MOON & DARKNESS",cBox4:"🌡️ FIELD & GEAR",
    cAstroDark:"Astro dark: ",cVisMin:"Min visibility ",cRise:"Rise ",cSet:"Set ",
    cFootL:"Generated via AstroTrack.eu",cFootR:"Data: ECMWF / ICON • NOAA",
    fbDown:"✓ Image saved to your device",fbSent:"✓ Briefing shared",fbCopied:"✓ Text copied to clipboard — ready to paste",
    dirs:["N","NE","E","SE","S","SW","W","NW"],
    aboutBtn:"About",
    footerData:"Data: Open-Meteo (ECMWF/ICON), NOAA SWPC, WhereTheISS",
    aboutTitle:"🔭 About AstroTrack.eu",
    aboutSub:"Independent night-sky dashboard for astrophotographers & stargazers",
    aboutOk:"✓ Close",
    aboutHtml:'<p><strong>Why AstroTrack.eu?</strong><br>Planning an imaging session usually means juggling five different websites and apps — one for low/high cloud layers, another for dew point, astronomical twilight, Moon altitude, and aurora activity. AstroTrack brings every critical metric into one clean, night-vision-friendly dashboard.</p><p><strong>100% Free, Ad-Free &amp; Privacy-First</strong><br>Built as a fast, lightweight web app with zero ads, zero paywalls, and zero tracking cookies. Your pinned locations and custom card layout stay locally in your browser.</p><p><strong>Data Sources:</strong><br>&bull; <strong>Weather &amp; Cloud Layers:</strong> Open-Meteo (ECMWF &amp; ICON models)<br>&bull; <strong>Geomagnetic Activity (Kp):</strong> NOAA Space Weather Prediction Center<br>&bull; <strong>ISS Telemetry:</strong> WhereTheISS.at &bull; <strong>Ephemeris &amp; NPF Math:</strong> computed locally in your browser</p>'
  },
  de:{
    locale:"de-DE",
    logoSub:"Nachthimmel- & Astrofotografie-Radar",
    layoutBtn:"🧩 Layout",layoutDone:"✓ Fertig",dragHandle:"⠿ Karte ziehen",
    redModeOn:"🔴 Nachtmodus",redModeOff:"🔵 Standardmodus",
    searchPh:"Ort, Berg oder Sternenpark suchen (z. B. Wien, Alpen, Großglockner, Prag)...",
    geoBtn:"📍 Mein Standort",pinBtn:"📌 Anheften",pinnedBtn:"✓ Angeheftet",
    reportBtn:"📤 Briefing",darkSkyOpt:"🌌 Sternenparks Europa ▾",lpMapBtn:"🗺️ Lichtkarte ↗",
    myPlaces:"Meine Orte:",myPlacesEmpty:"noch keine — Ort suchen und auf 📌 Anheften klicken",
    noPlaceFound:"Kein passender Ort gefunden.",searchOffline:"Suche vorübergehend nicht verfügbar.",
    geoUnsupported:"Standortbestimmung wird vom Browser nicht unterstützt.",geoErr:"Standort konnte nicht ermittelt werden.",
    myGps:"Mein Standort",
    togDetail:"Details",togHide:"Ausblenden",togWeather:"Verlauf & Druck",togNight:"Dämmerung",togMoon:"Nachthöhe",togAurora:"48h-Grafik",togIss:"Azimut & Kurs",
    lblCloudLayers:"Bewölkung T / M / H",lblBestWindow:"Bestes Fenster & klare Nacht",
    lblDetVis:"Min. Sichtweite",lblDetDew:"Min. Taupunkt-Reserve",lblDetWind:"Max. Windböen",
    lblWeatherCard:"🌡️ Temperatur, Tau & Ausrüstung",lblDewRisk:"Optik & Taupunkt",lblTripod:"Niederschlag & Stativ",
    lblPressure:"Luftdruck",lblFeelsMin:"Gefühltes Minimum",lblHumAvg:"Ø Luftfeuchtigkeit",
    lblTempChart:"Temperaturverlauf in der Nacht (18:00 – 06:00)",
    lblNightCard:"🌑 Astronomische Nacht (echte Dunkelheit)",lblSunSet:"Sonnenuntergang",lblAstroDusk:"Astro-Dämmerung (-18°)",lblAstroDawn:"Astro-Morgen (-18°)",lblSunRise:"Sonnenaufgang",
    lblTwCivil:"Bürgerlich (-6°)",lblTwNaut:"Nautisch (-12°)",lblTwAstro:"Astronomisch (-18°)",
    txtNightNote:"Echte Dunkelheit für Nebel und Galaxien beginnt erst unter -18°, wenn die Sonne die obere Atmosphäre nicht mehr beleuchtet.",
    lblMoonCard:"🌙 Mond & Aufhellung",lblMoonRise:"Mondaufgang",lblMoonSet:"Monduntergang",lblMoonPeak:"Max. Nachthöhe",lblMoonImpact:"Einfluss auf Fotos",
    lblMoonChart:"Mondhöhe über dem Horizont (18:00 – 06:00)",
    lblAuroraCard:"🌌 Polarlicht & Geomagnetik (NOAA)",
    txtAuroraNote:'In Mitteleuropa (~48–50° N) beginnen fotografische Chancen ab <strong>Kp &ge; 6.0</strong> (G2), visuell ab <strong>Kp &ge; 7.5</strong>.',
    lblKpChart:"Kp-Index Vorhersage (3h-Blöcke NOAA)",
    lblIssCard:"🛰️ ISS & helle Satellitenüberflüge",lblIssDist:"ISS-Entfernung zu dir",lblIssAlt:"Höhe & Geschwindigkeit",
    issPassesBtn:"📅 ISS-Überflüge ↗",satBtn:"✨ Satelliten ↗",
    lblIssBear:"Richtung von dir",lblIssLight:"Beleuchtung",lblIssRef:"Telemetrie-Intervall",valIssRef:"alle 15 s",
    txtIssNote:'Sichtbar ist die ISS nur, wenn sie <strong>über dem Horizont (&gt; 0°)</strong> steht, von der Sonne beleuchtet wird und es bei dir dunkel ist.',
    thCols:["Zeit","Astro-Index","Gesamtwolken","Tief / Mittel / Hoch","Temp. (gefühlt)","Taupunkt-Abstand","Wind (Böen)","Sichtweite"],
    daylight:"Taglicht",loadingWeather:"Wetterdaten werden geladen...",weatherErr:"Wetterdaten konnten nicht geladen werden.",noNightData:"Keine Daten für diese Nacht.",
    todayNight:"Heute Nacht",tomorrowNight:"Morgen Nacht",bestWinTab:"Bestes Fenster: ",noAstroNight:"Keine Astro-Nacht",
    vExc:"Top-Fenster",vGood:"Gutes Fenster",vFair:"Mäßiges Fenster",vPoor:"Schwaches Fenster",
    clearSky:"Klarer Himmel",tagCloud:"Wolken",tagMoon:"Mond",tagWind:"Wind",tagHaze:"Dunst",
    cClean:"klarer Himmel",cCirrus:"nur hohe Zirren",cLow:"tiefe Wolken",cVar:"wechselhaft",
    clearOf:"klar",
    advDew:"⚠️ Hohes Beschlagsrisiko (Δ {d} °C) — Tauheizung einschalten!",
    advGood:"✅ Top-Bedingungen für Deep-Sky und Weitfeld-Astrofotografie.",
    advInfo:"ℹ️ Sieh dir die Stundentabelle unten für den genauen Wolkenzug an.",
    noAstroNightTitle:"Keine astronomische Nacht",noAstroNightShort:"Keine astronomische Dunkelheit",
    thermalDrop:"Abend {e} °C → Min. {m} °C (Abfall -{d} °C)",
    dewHigh:"Hohes Taurisiko",dewMid:"Mittel (Heizung nutzen)",dewMidShort:"Mittleres Taurisiko",dewLow:"Sicher (trockene Luft)",dewLowShort:"Trockene Luft (kein Tau)",
    gusts:"Böen",dry:"Trocken",tripodShake:"erschüttert Teleobjektive",tripodShakeSub:"Trocken • erschüttert Tele",tripodMod:"mäßiger Wind",tripodModSub:"Trocken • mäßiger Wind",tripodSolid:"Stativ stabil",tripodSolidSub:"Trocken • Stativ stabil",
    pUp:"↗ steigend",pDown:"↘ fallend",pSteady:"→ stabil",
    polarDayNight:"Polartag / Polarnacht",darkDur:"Dunkel: ",
    sunSetIn:"Sonnenuntergang in ",twilightIn:"Dämmerung • Astro-Nacht in ",darkEndIn:"🌑 Astro-Nacht • endet in ",dawnIn:"Morgendämmerung • Aufgang in ",sunAlreadyUp:"Sonne bereits aufgegangen",
    untilSunset:"Bis Sonnenuntergang: ",nightSpan:"Nachtverlauf (",
    moonNowUp:"Aktuell über Horizont (+{a}°)",moonMidUp:"Um Mitternacht über Horizont (+{a}°)",moonNowDown:"Aktuell unter Horizont ({a}°)",moonMidDown:"Um Mitternacht unter Horizont ({a}°)",
    moonAllNightDown:"🌑 Ganze Astro-Nacht ohne Mond",moonAllNightUp:"🌕 Mond die ganze Nacht sichtbar",noDarkMin:"0 Min. dunkel",
    moonDownUntil:"🌑 Mondfrei dunkel bis ",moonDownFrom:"🌑 Mondfrei dunkel ab ",moonDownWin:"🌑 Mondfrei: ",together:"Gesamt: ",
    aboveHor:"über Horizont",belowHor:"unter Horizont",
    impIdeal:"Ideal für Nebel & Galaxien",impWin:"Mondfreies Fenster für DSO nutzen",impMild:"Leichte Aufhellung — DSO ohne Mond",impStrong:"Starkes Mondlicht — Sternhaufen / Ha",impFull:"Vollmond — Mond, Planeten & Ha",
    mNew:"Neumond (ideal)",mWaxC:"Zunehmende Sichel",mFirstQ:"Erstes Viertel",mWaxG:"Zunehmender Mond",mFull:"Vollmond (stört)",mWanG:"Abnehmender Mond",mLastQ:"Letztes Viertel",mWanC:"Abnehmende Sichel",
    wmoClear:"Klar",wmoPartly:"Heiter",wmoOvercast:"Bedeckt",wmoFog:"Nebel / Reif",wmoDrizzle:"Nieselregen",wmoRain:"Regen",wmoSnow:"Schneefall",wmoShowers:"Schauer",wmoSnowSh:"Schneeschauer",wmoStorm:"Gewitter",wmoCloudy:"Bewölkt",
    gFrostDrop:"🥶 Frost + -{d} °C Abfall — 30 Min. auskühlen, Akkus warm halten",
    gFrost:"🔋 Starker Frost — Li-Ion-Akkus entladen schnell, Ersatz in die Tasche",
    gDrop:"🌡️ Starker Temperaturabfall (-{d} °C) — Optik 30 Min. akklimatisieren",
    gZero:"❄️ Unter Null — auf Reif am Tubus und steife Kabel achten",
    gStable:"🔭 Thermisch stabile Nacht — kaum Tubus-Seeing",
    gComfy:"📷 Angenehme Bedingungen — 15 Min. Auskühlzeit reichen",
    kpMaxFc:"Max. Vorhersage (nächste Tage): Kp ",
    kpStorm:"🚨 Starker Sturm (G3+): hohe Chance auf sichtbare Polarlichter!",
    kpActive:"📸 Erhöhte Aktivität (G2): Nordhorizont für Langzeitbelichtung beobachten!",
    kpQuiet:"Ruhige Magnetosphäre (kein Polarlicht in Mitteleuropa)",
    noaaErr:"NOAA-Daten vorübergehend nicht verfügbar.",
    issPos:"ISS-Position: ",issApp:"↘ nähert sich ({r} km/s)",issRec:"↗ entfernt sich (+{r} km/s)",issMeas:"Messe Annäherung...",
    issAbove:"🟢 Über Horizont: +{e}°",issBelow:"Unter Horizont: {e}°",
    issSun:"☀️ Sonnenbeleuchtet",issEcl:"🌑 Im Erdschatten",issTwi:"🌗 Dämmerung",issErr:"ISS-Telemetrie vorübergehend nicht verfügbar.",
    lblCalcCard:"📷 Astrofoto-Belichtungsrechner",lblSensor:"Sensor (Crop)",lblFocal:"Brennweite (mm)",lblAperture:"Blende (f/)",
    lblNpf:"NPF-Regel (punktförmige Sterne)",lblR500:"500er-Regel (Maximalwert)",
    isoBrightMoon:"Heller Mond ({m} %) — ISO niedriger halten (800 – 1600), damit der Himmel nicht ausbrennt.",
    isoDarkNight:"Dunkler Himmel — ISO 1600 – 3200 testen (für Testaufnahmen gerne ISO 6400).",
    isoDewWarn:" Achtung Taubildung (Δ {d} °C)!",
    lblCamTipsCard:"🎛️ Schnelle Kamera-Checkliste für die Nacht",
    camTipsHtml:'&bull; <strong>Format &amp; Belichtung:</strong> immer in <strong>RAW</strong> und Modus <strong>M</strong> fotografieren, Blende ganz öffnen (oder 1/3 EV abblenden für scharfe Ecken).<br>&bull; <strong>Fokus:</strong> auf <strong>MF</strong> stellen, Live View aktivieren, <strong>10×</strong> auf einen hellen Stern zoomen und möglichst klein fokussieren.<br>&bull; <strong>Stativ &amp; Verwacklung:</strong> Bildstabilisator aus (<strong>IBIS / OIS OFF</strong>) und <strong>2s-Selbstauslöser</strong> oder Fernauslöser nutzen.<br>&bull; <strong>Rauschen &amp; Farbe:</strong> <em>Langzeit-Rauschunterdrückung</em> ausschalten (sonst doppelte Wartezeit) und Weißabgleich fest auf <strong>3800 – 4200 K</strong> setzen.',
    lblMeteorsCard:"☄️ Wichtige Meteorströme des Jahres",nextBadge:" (nächster)",
    meteors:[
      {name:"Quadrantiden",peak:"3. – 4. Januar",zhr:"110/Std.",month:1,day:4},
      {name:"Lyriden",peak:"22. – 23. April",zhr:"18/Std.",month:4,day:22},
      {name:"Eta-Aquariiden",peak:"5. – 6. Mai",zhr:"50/Std. (~10 bei uns)",month:5,day:6},
      {name:"Perseiden",peak:"12. – 13. August",zhr:"100/Std.",month:8,day:12},
      {name:"Orioniden",peak:"21. – 22. Oktober",zhr:"20/Std.",month:10,day:21},
      {name:"Leoniden",peak:"17. – 18. November",zhr:"15/Std.",month:11,day:17},
      {name:"Geminiden",peak:"13. – 14. Dezember",zhr:"150/Std.",month:12,day:14}
    ],
    lblGuideCard:"📡 So liest du AstroTrack.eu",
    guideHtml:'&bull; <strong>Astro-Index (0–100 %):</strong> kombiniert tiefe, mittlere und hohe Wolken, Mondhelligkeit (über dem Horizont), Sichtweite und Windböen. Wird nur berechnet, wenn die Sonne unter dem Horizont steht.<br>&bull; <strong>Tiefe / mittlere / hohe Wolken:</strong> dünne hohe Zirren sind auf normalen Radaren kaum sichtbar, erzeugen aber Halos um Sterne.<br>&bull; <strong>Taupunkt-Abstand:</strong> sinkt die Differenz unter <strong>2.0 °C</strong>, beschlägt ungeschütztes Glas.<br>&bull; <strong>Eigenes Layout &amp; Details:</strong> Klick auf eine Karte öffnet Grafiken; mit <strong>🧩 Layout</strong> kannst du Karten frei anordnen.',
    repTitle:"📤 Nacht-Briefing für die Crew",repStep1:"1. Dein Fazit",repStep2:"2. Notiz (optional)",
    repNotePh:"z. B. Abfahrt 20:30, 50mm-Objektiv und Rotlicht-Stirnlampe einpacken...",
    vGo:"✅ Ausrüstung packen, lohnt sich",vWarn:"⚠️ Wir riskieren es",vNo:"❌ Heute bleiben wir zu Hause",
    qn:["🕒 Treffpunkt 20:30","☕ Thermoskanne Pflicht","🔭 Lange Brennweite mitnehmen","🚗 Ich fahre"],
    tabImg:"🖼️ Bildkarte (PNG)",tabTxt:"📝 Textbericht",
    btnShareImg:"📤 Bild teilen",btnDownImg:"💾 PNG speichern",btnShareTxt:"📤 Text teilen",btnCopyTxt:"📋 Text kopieren",
    cBrief:"BEOBACHTUNGS-BRIEFING",cStampGo:"LOHNT SICH RAUSZUGEHEN",cStampWarn:"AUF EIGENES RISIKO",cStampNo:"HEUTE ZU HAUSE BLEIBEN",
    cLabelGo:"Ausrüstung packen, Bedingungen passen",cLabelWarn:"Ein Versuch wert, Wolken im Blick behalten",cLabelNo:"Heute nichts, lieber drinnen bleiben",
    cBestWin:"Bestes Fenster: ",cNoteTitle:"💬 NOTIZ ZUR TOUR",
    cBox1:"🕒 BEOBACHTUNGSFENSTER",cBox2:"☁️ BEWÖLKUNG (T / M / H)",cBox3:"🌙 MOND & DUNKELHEIT",cBox4:"🌡️ TERRAIN & TECHNIK",
    cAstroDark:"Astro-Nacht: ",cVisMin:"Sichtweite min. ",cRise:"Aufgang ",cSet:"Untergang ",
    cFootL:"Erstellt mit AstroTrack.eu",cFootR:"Daten: ECMWF / ICON • NOAA",
    fbDown:"✓ Bild auf dem Gerät gespeichert",fbSent:"✓ Briefing geteilt",fbCopied:"✓ Text in die Zwischenablage kopiert",
    dirs:["N","NO","O","SO","S","SW","W","NW"],
    aboutBtn:"Über das Projekt",
    footerData:"Daten: Open-Meteo (ECMWF/ICON), NOAA SWPC, WhereTheISS",
    aboutTitle:"🔭 Über AstroTrack.eu",
    aboutSub:"Unabhängiges Nachthimmel-Dashboard für Astrofotografen & Sternengucker",
    aboutOk:"✓ Schließen",
    aboutHtml:'<p><strong>Warum AstroTrack.eu?</strong><br>Vor einer Beobachtungsnacht öffnet man oft fünf verschiedene Webseiten und Apps — für tiefe/hohe Wolken, Taupunkt, astronomische Dämmerung, Mondhöhe und Polarlicht-Aktivität. AstroTrack bündelt alle wichtigen Werte in einem übersichtlichen Dashboard.</p><p><strong>100 % kostenlos, werbefrei &amp; datenschutzfreundlich</strong><br>Entwickelt als schnelle Web-App ohne Werbung, Paywalls oder Tracking-Cookies. Deine gespeicherten Orte und dein Karten-Layout bleiben lokal in deinem Browser.</p><p><strong>Datenquellen:</strong><br>&bull; <strong>Wetter &amp; Wolkenschichten:</strong> Open-Meteo (ECMWF &amp; ICON Modelle)<br>&bull; <strong>Geomagnetik (Kp):</strong> NOAA Space Weather Prediction Center<br>&bull; <strong>ISS-Telemetrie:</strong> WhereTheISS.at &bull; <strong>Astronomie &amp; NPF-Rechner:</strong> lokal im Browser berechnet</p>'
  }
};

function detectInitialLang(){
  try{
    var saved=localStorage.getItem("astro_track_lang");
    if(saved&&I18N[saved])return saved;
  }catch(e){}
  var nav=(navigator.language||"sk").toLowerCase();
  if(nav.indexOf("cs")===0)return "cz";
  if(nav.indexOf("de")===0)return "de";
  if(nav.indexOf("en")===0)return "en";
  return "sk";
}
var currentLang=detectInitialLang();
function t(key){return (I18N[currentLang]&&I18N[currentLang][key]!=null)?I18N[currentLang][key]:I18N.sk[key]}
function tf(key,vars){
  var s=String(t(key));
  if(vars)Object.keys(vars).forEach(function(k){s=s.split("{"+k+"}").join(vars[k])});
  return s;
}

var $=function(id){return document.getElementById(id)};
var urlParams=new URLSearchParams(location.search);
var hasExplicitUrlLoc=urlParams.has("lat")&&urlParams.has("lon");
var currentLat=parseFloat(urlParams.get("lat"))||49.18;
var currentLon=parseFloat(urlParams.get("lon"))||19.03;
var currentName=urlParams.get("name")||"Malá Fatra (Vrátna)";
var weather=null,tz="Europe/Bratislava",utcOffset=0,selectedNight=0,loadSeq=0;
var prevIss=null,nightContext={moonIll:0,minSpread:5};
var reportSummary=null,selectedVerdict="go";

var DARK_SKY_AREAS=[
  {lat:49.18,lon:19.03,name:"Malá Fatra — Vrátna (SK)"},
  {lat:48.575,lon:19.528,name:"Poľana / Hriňová (SK)"},
  {lat:49.045,lon:22.256,name:"Poloniny Dark Sky Park (SK)"},
  {lat:48.774,lon:19.988,name:"Muránska planina (SK)"},
  {lat:50.818,lon:15.356,name:"Jizerky Dark Sky Park (CZ)"},
  {lat:49.992,lon:13.232,name:"Manětín Dark Sky Park (CZ)"},
  {lat:47.074,lon:12.694,name:"Großglockner / Hohe Tauern (AT)"},
  {lat:47.583,lon:21.150,name:"Hortobágy Starry Sky Park (HU)"},
  {lat:42.936,lon:0.142,name:"Pic du Midi Reserve (FR)"},
  {lat:28.754,lon:-17.885,name:"Roque de los Muchachos / La Palma (ES)"}
];

/* ---------- Aplikovanie jazyka do celého UI ---------- */
function applyLanguage(){
  document.documentElement.lang=currentLang==="cz"?"cs":currentLang;
  $("langSelect").value=currentLang;
  $("uiLogoSub").textContent=t("logoSub");
  var isEdit=document.body.classList.contains("edit-layout");
  $("layoutModeBtn").textContent=isEdit?t("layoutDone"):t("layoutBtn");
  document.querySelectorAll("[data-t='dragHandle']").forEach(function(el){el.textContent=t("dragHandle")});
  var isRed=document.body.classList.contains("red-mode");
  $("redModeBtn").textContent=isRed?t("redModeOff"):t("redModeOn");

  $("cityInput").placeholder=t("searchPh");
  $("geoBtn").textContent=t("geoBtn");
  $("reportBtn").textContent=t("reportBtn");
  $("lpMapLink").textContent=t("lpMapBtn");
  $("darkSkySelect").options[0].textContent=t("darkSkyOpt");

  $("lblCloudLayers").textContent=t("lblCloudLayers");
  $("lblBestWindow").textContent=t("lblBestWindow");
  $("lblDetVis").textContent=t("lblDetVis");
  $("lblDetDew").textContent=t("lblDetDew");
  $("lblDetWind").textContent=t("lblDetWind");

  $("lblWeatherCard").textContent=t("lblWeatherCard");
  $("lblDewRisk").textContent=t("lblDewRisk");
  $("lblTripod").textContent=t("lblTripod");
  $("lblPressure").textContent=t("lblPressure");
  $("lblFeelsMin").textContent=t("lblFeelsMin");
  $("lblHumAvg").textContent=t("lblHumAvg");
  $("lblTempChart").textContent=t("lblTempChart");

  $("lblNightCard").textContent=t("lblNightCard");
  $("lblSunSet").textContent=t("lblSunSet");
  $("lblAstroDusk").textContent=t("lblAstroDusk");
  $("lblAstroDawn").textContent=t("lblAstroDawn");
  $("lblSunRise").textContent=t("lblSunRise");
  $("lblTwCivil").textContent=t("lblTwCivil");
  $("lblTwNaut").textContent=t("lblTwNaut");
  $("lblTwAstro").textContent=t("lblTwAstro");
  $("txtNightNote").textContent=t("txtNightNote");

  $("lblMoonCard").textContent=t("lblMoonCard");
  $("lblMoonRise").textContent=t("lblMoonRise");
  $("lblMoonSet").textContent=t("lblMoonSet");
  $("lblMoonPeak").textContent=t("lblMoonPeak");
  $("lblMoonImpact").textContent=t("lblMoonImpact");
  $("lblMoonChart").textContent=t("lblMoonChart");

  $("lblAuroraCard").textContent=t("lblAuroraCard");
  $("txtAuroraNote").innerHTML=t("txtAuroraNote");
  $("lblKpChart").textContent=t("lblKpChart");

  $("lblIssCard").textContent=t("lblIssCard");
  $("lblIssDist").textContent=t("lblIssDist");
  $("lblIssAlt").textContent=t("lblIssAlt");
  $("issPassLink").textContent=t("issPassesBtn");
  $("starlinkLink").textContent=t("satBtn");
  $("lblIssBear").textContent=t("lblIssBear");
  $("lblIssLight").textContent=t("lblIssLight");
  $("lblIssRef").textContent=t("lblIssRef");
  $("valIssRef").textContent=t("valIssRef");
  $("txtIssNote").innerHTML=t("txtIssNote");

  var ths=$("hourlyHeadRow").children;
  var cols=t("thCols");
  for(var i=0;i<ths.length&&i<cols.length;i++)ths[i].textContent=cols[i];

  $("lblCalcCard").textContent=t("lblCalcCard");
  $("lblSensor").textContent=t("lblSensor");
  $("lblFocal").textContent=t("lblFocal");
  $("lblAperture").textContent=t("lblAperture");
  $("lblNpf").textContent=t("lblNpf");
  $("lblR500").textContent=t("lblR500");

  $("lblCamTipsCard").textContent=t("lblCamTipsCard");
  $("camTipsBody").innerHTML=t("camTipsHtml");
  $("lblMeteorsCard").textContent=t("lblMeteorsCard");
  $("lblGuideCard").textContent=t("lblGuideCard");
  $("guideBody").innerHTML=t("guideHtml");

  $("reportModalTitle").textContent=t("repTitle");
  $("lblRepStep1").textContent=t("repStep1");
  $("lblRepStep2").textContent=t("repStep2");
  $("reportNoteInput").placeholder=t("repNotePh");
  $("vPillGo").textContent=t("vGo");
  $("vPillWarn").textContent=t("vWarn");
  $("vPillNo").textContent=t("vNo");
  var qns=t("qn");
  ["qn1","qn2","qn3","qn4"].forEach(function(id,idx){
    var el=$(id);
    if(el&&qns[idx]){
      el.textContent=qns[idx];
      el.dataset.note=qns[idx].replace(/^[^\w\u00C0-\u024F]+\s*/,"");
    }
  });
  $("reportTabImg").textContent=t("tabImg");
  $("reportTabTxt").textContent=t("tabTxt");
  $("shareImgBtn").textContent=t("btnShareImg");
  $("downloadImgBtn").textContent=t("btnDownImg");
  $("shareTxtBtn").textContent=t("btnShareTxt");
  $("copyTxtBtn").textContent=t("btnCopyTxt");

  if($("aboutBtn"))$("aboutBtn").textContent=t("aboutBtn");
  if($("footerDataTxt"))$("footerDataTxt").textContent=t("footerData");
  if($("aboutModalTitle"))$("aboutModalTitle").textContent=t("aboutTitle");
  if($("aboutModalSub"))$("aboutModalSub").textContent=t("aboutSub");
  if($("closeAboutOkBtn"))$("closeAboutOkBtn").textContent=t("aboutOk");
  if($("aboutModalBody"))$("aboutModalBody").innerHTML=t("aboutHtml");

  var toggleMap=[
    ["scoreCard","togScore","togDetail"],
    ["weatherCard","togWeather","togWeather"],
    ["nightCard","togNight","togNight"],
    ["moonCard","togMoon","togMoon"],
    ["auroraCard","togAurora","togAurora"],
    ["issCard","togIss","togIss"]
  ];
  toggleMap.forEach(function(item){
    var c=$(item[0]),b=$(item[1]),lbl=t(item[2]);
    if(c&&b)b.textContent=c.classList.contains("expanded")?("▴ "+t("togHide")):("▾ "+lbl);
  });

  updatePinBtn();
  renderPresets();
  renderMeteors();
  updateCamCalc();
  if(nights.length)renderNight();
  loadAuroraData();
  loadIssData();
  if($("reportModal").classList.contains("open"))refreshReportModal();
}

$("langSelect").onchange=function(){
  currentLang=$("langSelect").value;
  try{localStorage.setItem("astro_track_lang",currentLang)}catch(e){}
  applyLanguage();
};

/* ---------- Plynulé schovanie hlavičky pri rolovaní nadol ---------- */
(function(){
  var hdr=$("mainHeader"),lastY=window.scrollY||0,ticking=false;
  if(!hdr)return;
  window.addEventListener("scroll",function(){
    if(!ticking){
      window.requestAnimationFrame(function(){
        var y=window.scrollY||0;
        if(y>85&&y>lastY+6)hdr.classList.add("header-hidden");
        else if(y<lastY-4||y<=50)hdr.classList.remove("header-hidden");
        lastY=y;
        ticking=false;
      });
      ticking=true;
    }
  },{passive:true});
})();

/* ---------- Vlastné rozloženie kariet ---------- */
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
  btn.textContent=enabled?t("layoutDone"):t("layoutBtn");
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
var TOGGLE_KEY_MAP={scoreCard:"togDetail",weatherCard:"togWeather",nightCard:"togNight",moonCard:"togMoon",auroraCard:"togAurora",issCard:"togIss"};

document.querySelectorAll(".card").forEach(function(card){
  card.addEventListener("mousemove",function(ev){
    var r=card.getBoundingClientRect();
    card.style.setProperty("--mx",(ev.clientX-r.left)+"px");
    card.style.setProperty("--my",(ev.clientY-r.top)+"px");
  });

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
    card.addEventListener("dragleave",function(){card.classList.remove("drag-over")});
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

  if(card.classList.contains("interactive")){
    var toggleBtn=card.querySelector(".card-toggle");
    function toggleCard(){
      if(document.body.classList.contains("edit-layout"))return;
      var exp=card.classList.toggle("expanded");
      if(toggleBtn){
        var baseLbl=t(TOGGLE_KEY_MAP[card.id]||"togDetail");
        toggleBtn.setAttribute("aria-expanded",String(exp));
        toggleBtn.textContent=exp?("▴ "+t("togHide")):("▾ "+baseLbl);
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
  $("redModeBtn").textContent=document.body.classList.contains("red-mode")?t("redModeOff"):t("redModeOn");
};

/* ---------- Roletka: Tmavé oblasti Európy ---------- */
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
    ?tf("isoBrightMoon",{m:Math.round(nightContext.moonIll*100)})
    :t("isoDarkNight");
  var dewTip=nightContext.minSpread<2?tf("isoDewWarn",{d:nightContext.minSpread.toFixed(1)}):"";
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
    btn.textContent=t("pinnedBtn");btn.disabled=true;
  }else{
    btn.textContent=t("pinBtn");btn.disabled=false;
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
  var lbl=document.createElement("span");lbl.className="preset-label";lbl.textContent=t("myPlaces");
  bar.appendChild(lbl);

  var customs=getCustomLocs();
  if(!customs.length){
    var empty=document.createElement("span");
    empty.className="preset-empty";
    empty.textContent=t("myPlacesEmpty");
    bar.appendChild(empty);
    return;
  }

  customs.forEach(function(p,idx){
    var chip=document.createElement("div");
    chip.className="chip"+(Math.abs(p.lat-currentLat)<1e-3&&Math.abs(p.lon-currentLon)<1e-3?" active":"");
    chip.tabIndex=0;
    var txt=document.createElement("span");txt.textContent="📌 "+(p.short||p.name);
    var del=document.createElement("span");del.className="chip-del";del.textContent="×";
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

async function resolveGpsLocation(lat,lon){
  var fallback=t("myGps")+" ("+lat.toFixed(2)+", "+lon.toFixed(2)+")";
  setLocation(lat,lon,fallback);
  try{
    var apiLang=currentLang==="cz"?"cs":currentLang;
    var r=await (await fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat="+lat.toFixed(5)+"&lon="+lon.toFixed(5)+"&accept-language="+apiLang)).json();
    if(r&&r.address){
      var a=r.address;
      var city=a.village||a.town||a.city||a.municipality||a.county;
      var region=a.state||a.region;
      var cc=a.country_code?a.country_code.toUpperCase():"";
      if(city){
        var nice=city+(region&&region!==city?", "+region:"")+(cc?" ("+cc+")":"");
        currentName=nice;
        $("locHeader").textContent="📍 "+nice;
        var u=new URL(location.href);
        u.searchParams.set("name",nice);
        try{history.replaceState(null,"",u)}catch(e){}
        updatePinBtn();
      }
    }
  }catch(e){}
}

$("geoBtn").onclick=function(){
  if(!navigator.geolocation){alert(t("geoUnsupported"));return}
  navigator.geolocation.getCurrentPosition(function(p){
    resolveGpsLocation(p.coords.latitude,p.coords.longitude);
  },function(){alert(t("geoErr"))},{timeout:8000});
};

/* ---------- Globálne vyhľadávanie lokalít ---------- */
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
      var apiLang=currentLang==="cz"?"cs":currentLang;
      var url="https://geocoding-api.open-meteo.com/v1/search?name="+encodeURIComponent(q)+"&count=10&language="+apiLang+"&format=json";
      var data=await (await fetch(url)).json();
      if(my!==searchSeq)return;
      var list=data.results||[];
      if(!list.length){showMsg(t("noPlaceFound"));return}
      sugBox.textContent="";
      list.forEach(function(r){
        var label=r.name+(r.admin1?", "+r.admin1:"")+(r.country_code?" ("+r.country_code+")":"");
        var d=document.createElement("div");d.className="sug-item";d.textContent=label;
        d.addEventListener("click",function(){
          cityInput.value=label;sugBox.classList.remove("open");
          setLocation(r.latitude,r.longitude,label);
        });
        sugBox.appendChild(d);
      });
      sugBox.classList.add("open");
    }catch(err){if(my===searchSeq)showMsg(t("searchOffline"))}
  },300);
};
document.addEventListener("click",function(ev){if(!ev.target.closest(".search-wrap"))sugBox.classList.remove("open")});

/* ---------- Pomocné funkcie ---------- */
function formatTime(d){
  if(!d||isNaN(d.getTime()))return "--:--";
  return d.toLocaleTimeString(t("locale"),{hour:"2-digit",minute:"2-digit",timeZone:tz});
}
function formatDur(ms){
  var mins=Math.max(0,Math.round(ms/60000));
  var h=Math.floor(mins/60),m=mins%60;
  return h>0?(h+" h "+m+" min"):(m+" min");
}
function wmoDesc(code){
  if(code===0)return t("wmoClear");
  if(code<=2)return t("wmoPartly");
  if(code===3)return t("wmoOvercast");
  if(code===45||code===48)return t("wmoFog");
  if(code>=51&&code<=57)return t("wmoDrizzle");
  if(code>=61&&code<=67)return t("wmoRain");
  if(code>=71&&code<=77)return t("wmoSnow");
  if(code>=80&&code<=82)return t("wmoShowers");
  if(code>=85&&code<=86)return t("wmoSnowSh");
  if(code>=95)return t("wmoStorm");
  return t("wmoCloudy");
}
function gearAdvice(minT,drop){
  if(minT<=-5&&drop>=6)return tf("gFrostDrop",{d:drop.toFixed(0)});
  if(minT<=-5)return t("gFrost");
  if(drop>=6)return tf("gDrop",{d:drop.toFixed(0)});
  if(minT<=0)return t("gZero");
  if(drop<=3)return t("gStable");
  return t("gComfy");
}
function moonPhaseName(p){
  if(p<.03||p>.97)return t("mNew");
  if(p<.22)return t("mWaxC");
  if(p<.28)return t("mFirstQ");
  if(p<.47)return t("mWaxG");
  if(p<.53)return t("mFull");
  if(p<.72)return t("mWanG");
  if(p<.78)return t("mLastQ");
  return t("mWanC");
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
  if(totalMs<=0)return{status:t("noAstroNightShort"),dur:"--",ratio:0};

  var step=600000,noMoonMs=0,intervals=[],curStart=null;
  for(var tm=tStart.getTime();tm<tEnd.getTime();tm+=step){
    var segEnd=Math.min(tm+step,tEnd.getTime());
    var mid=new Date((tm+segEnd)/2);
    var down=AstroMath.getMoonPosition(mid,currentLat,currentLon).altitude<=0;
    if(down){
      noMoonMs+=(segEnd-tm);
      if(curStart===null)curStart=tm;
    }else if(curStart!==null){
      intervals.push([curStart,tm]);
      curStart=null;
    }
  }
  if(curStart!==null)intervals.push([curStart,tEnd.getTime()]);

  var ratio=noMoonMs/totalMs;
  if(ratio>=0.98)return{status:t("moonAllNightDown"),dur:formatDur(totalMs),ratio:1};
  if(noMoonMs===0||!intervals.length)return{status:t("moonAllNightUp"),dur:t("noDarkMin"),ratio:0};
  var bestIv=intervals[0];
  intervals.forEach(function(iv){if((iv[1]-iv[0])>(bestIv[1]-bestIv[0]))bestIv=iv});
  var wStart=new Date(bestIv[0]),wEnd=new Date(bestIv[1]);
  var statusTxt;
  if(bestIv[0]<=tStart.getTime()+step)statusTxt=t("moonDownUntil")+formatTime(wEnd);
  else if(bestIv[1]>=tEnd.getTime()-step)statusTxt=t("moonDownFrom")+formatTime(wStart);
  else statusTxt=t("moonDownWin")+formatTime(wStart)+" – "+formatTime(wEnd);
  return{status:statusTxt,dur:t("together")+formatDur(noMoonMs),ratio:ratio};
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
  var dirs=t("dirs");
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
        var tm=Date.parse(String(fc[i][0]).replace(" ","T")+"Z"),v=parseFloat(fc[i][1]);
        if(tm>=now-3*36e5&&!isNaN(v)){
          if(tm>=now&&v>maxFc)maxFc=v;
          if(fcSlots.length<16)fcSlots.push({time:new Date(tm),kp:v});
        }
      }
    }catch(e2){}
    var kpEl=$("kpCurrent"),st=$("kpStatus"),bar=$("kpBar"),card=$("auroraCard");
    kpEl.textContent="Kp "+kp.toFixed(1);
    $("kpForecastMax").textContent=t("kpMaxFc")+maxFc.toFixed(1);
    bar.style.width=Math.min(100,kp/9*100)+"%";
    if(kp>=7.5){
      kpEl.className="big-score score-good";bar.style.background="var(--aurora)";
      st.textContent=t("kpStorm");card.classList.add("card-aurora-alert");
    }else if(kp>=6){
      kpEl.className="big-score score-mid";bar.style.background="var(--mid)";
      st.textContent=t("kpActive");card.classList.add("card-aurora-alert");
    }else{
      kpEl.className="big-score";bar.style.background="var(--accent)";
      st.textContent=t("kpQuiet");card.classList.remove("card-aurora-alert");
    }
    var chart=$("kpChart");chart.textContent="";
    fcSlots.forEach(function(s){
      var col=document.createElement("div");col.className="mini-bar-col";
      col.title=s.time.toLocaleString(t("locale"),{weekday:"short",hour:"2-digit",minute:"2-digit",timeZone:tz})+": Kp "+s.kp.toFixed(1);
      var b=document.createElement("div");
      b.className="mini-bar"+(s.kp>=7?" storm":s.kp>=5?" high":"");
      b.style.height=Math.max(8,Math.min(100,(s.kp/9)*100))+"%";
      var l=document.createElement("div");l.className="mini-bar-lbl";
      l.textContent=s.time.toLocaleTimeString(t("locale"),{hour:"2-digit",timeZone:tz}).replace(/\s.*$/,"")+"h";
      col.appendChild(b);col.appendChild(l);chart.appendChild(col);
    });
  }catch(e){$("kpStatus").textContent=t("noaaErr")}
}

/* ---------- ISS ---------- */
async function loadIssData(){
  try{
    var d=await (await fetch("https://api.wheretheiss.at/v1/satellites/25544")).json();
    var dist=haversineKm(currentLat,currentLon,d.latitude,d.longitude);
    var now=Date.now();
    var locFmt=t("locale");
    $("issDist").textContent=dist.toLocaleString(locFmt)+" km";
    $("issAlt").textContent=Math.round(d.altitude)+" km • "+Math.round(d.velocity).toLocaleString(locFmt)+" km/h";
    $("issCoords").textContent=t("issPos")+d.latitude.toFixed(2)+"°, "+d.longitude.toFixed(2)+"°";

    var trendEl=$("issTrend");
    if(prevIss&&(now-prevIss.time)>3000&&(now-prevIss.time)<60000){
      var rate=(dist-prevIss.dist)/((now-prevIss.time)/1000);
      if(Math.abs(rate)>0.05){
        if(rate<0){
          trendEl.textContent=tf("issApp",{r:Math.abs(rate).toFixed(1)});
          trendEl.style.color="var(--good)";
        }else{
          trendEl.textContent=tf("issRec",{r:rate.toFixed(1)});
          trendEl.style.color="var(--muted)";
        }
      }
    }else{
      trendEl.textContent=t("issMeas");
      trendEl.style.color="var(--muted)";
    }
    prevIss={dist:dist,time:now};

    var Re=6371,r=Re+d.altitude,psi=dist/Re;
    var elev=Math.atan2(Math.cos(psi)-Re/r,Math.sin(psi))*180/Math.PI;
    var elevEl=$("issElev");
    if(elev>0){
      elevEl.textContent=tf("issAbove",{e:elev.toFixed(1)});
      elevEl.style.color="var(--good)";
    }else{
      elevEl.textContent=tf("issBelow",{e:elev.toFixed(0)});
      elevEl.style.color="var(--muted)";
    }

    $("issBearing").textContent=bearingInfo(currentLat,currentLon,d.latitude,d.longitude);
    $("issLight").textContent=d.visibility==="daylight"?t("issSun"):d.visibility==="eclipsed"?t("issEcl"):t("issTwi");
    $("issCard").classList.toggle("card-iss-near",dist<1500||elev>0);
  }catch(e){$("issCoords").textContent=t("issErr")}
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
  $("hourlyBody").innerHTML='<tr><td colspan="8" style="padding:24px;color:var(--muted)">'+t("loadingWeather")+'</td></tr>';
  try{
    var url="https://api.open-meteo.com/v1/forecast?latitude="+currentLat+"&longitude="+currentLon+
      "&hourly=temperature_2m,apparent_temperature,dew_point_2m,relative_humidity_2m,precipitation,precipitation_probability,weather_code,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,wind_speed_10m,wind_gusts_10m,visibility,pressure_msl"+
      "&timezone=auto&past_days=1&forecast_days=7&wind_speed_unit=kmh";
    var data=await (await fetch(url)).json();
    if(my!==loadSeq)return;
    if(!data.hourly)throw new Error("no data");
    tz=data.timezone||tz;utcOffset=data.utc_offset_seconds||0;
    weather=data.hourly;
    buildNights();
    renderNight();
  }catch(e){
    $("hourlyBody").innerHTML='<tr><td colspan="8" style="padding:24px;color:var(--bad)">'+t("weatherErr")+'</td></tr>';
    $("astroScore").textContent="--%";$("astroVerdict").textContent="--";
  }
}

var nights=[];
function buildNights(){
  nights=[];
  var days=[];
  weather.time.forEach(function(tm){var d=tm.slice(0,10);if(days.indexOf(d)<0)days.push(d)});
  var nowMs=Date.now();
  var todayLocalStr=new Date(nowMs+utcOffset*1000).toISOString().slice(0,10);
  var startIdx=0;
  for(var dIdx=0;dIdx<days.length-1;dIdx++){
    var morningEnd=hourInstant(days[dIdx+1]+"T07:00").getTime();
    if(days[dIdx+1]===todayLocalStr&&nowMs<morningEnd){
      startIdx=dIdx;
      break;
    }
    if(days[dIdx]>=todayLocalStr){
      startIdx=dIdx;
      break;
    }
  }
  for(var i=startIdx;i<days.length-1&&nights.length<6;i++){
    var noon=hourInstant(days[i]+"T12:00"),noon2=hourInstant(days[i+1]+"T12:00");
    var s1=AstroMath.getSunTimes(noon,currentLat,currentLon),s2=AstroMath.getSunTimes(noon2,currentLat,currentLon);
    var rows=[];
    weather.time.forEach(function(tm,idx){
      var inst=hourInstant(tm);
      if(inst<hourInstant(days[i]+"T18:00")||inst>hourInstant(days[i+1]+"T07:00"))return;
      var dark=false;
      if(s1.night&&s2.nightEnd)dark=inst>=s1.night&&inst<=s2.nightEnd;
      var sunDown=s1.sunset&&s2.sunrise?(inst>=s1.sunset&&inst<=s2.sunrise):false;
      var low=weather.cloud_cover_low[idx],mid=weather.cloud_cover_mid[idx],high=weather.cloud_cover_high[idx];
      var gust=weather.wind_gusts_10m[idx];
      var visM=weather.visibility[idx];
      var moonPos=AstroMath.getMoonPosition(inst,currentLat,currentLon);
      var moonUp=moonPos.altitude>0;
      var ill=AstroMath.getMoonIllumination(inst).fraction;
      var cloudPen=Math.round(low*.55+mid*.3+high*.15);
      var moonPen=moonUp?Math.round(ill*35):0;
      var windPen=gust>35?15:gust>20?7:0;
      var visPen=(visM!=null&&visM<10000)?Math.min(20,Math.round((10000-visM)/500)):0;
      var score=Math.max(0,Math.min(100,100-cloudPen-moonPen-windPen-visPen));
      rows.push({
        time:inst,idx:idx,dark:dark,sunDown:sunDown,score:score,
        cloudPen:cloudPen,moonPen:moonPen,windPen:windPen,visPen:visPen,
        moonAltDeg:Math.round(moonPos.altitude*180/Math.PI)
      });
    });
    nights.push({date:days[i],noon:noon,s1:s1,s2:s2,rows:rows});
  }
}

function nightBest(n){
  var dark=n.rows.filter(function(r){return r.dark||(!n.s1.night&&r.sunDown)});
  if(!dark.length)return null;
  var cutoff=Date.now()-36e5;
  var futureDark=dark.filter(function(r){return r.time.getTime()>=cutoff});
  var pool=futureDark.length?futureDark:dark;
  var best=null;
  for(var i=0;i<pool.length;i++){
    var w=pool.slice(i,i+3);
    var avg=w.reduce(function(a,r){return a+r.score},0)/w.length;
    if(!best||avg>best.avg){
      best={avg:Math.round(avg),from:w[0].time,to:new Date(w[w.length-1].time.getTime()+36e5),rows:w};
    }
  }
  return best;
}

function verdict(s){
  return s>=75?t("vExc"):s>=50?t("vGood"):s>=30?t("vFair"):t("vPoor");
}

function updateNightTimeline(){
  if(!nights.length)return;
  var n=nights[selectedNight];
  var sSet=n.s1.sunset,sRise=n.s2.sunrise,dusk=n.s1.night,dawn=n.s2.nightEnd;
  var nowDot=$("nightNowDot"),cdEl=$("nightCountdown"),durEl=$("nightDuration");
  var segTw=$("segTwilight"),segDk=$("segDark");

  if(!sSet||!sRise){
    cdEl.textContent=t("polarDayNight");durEl.textContent="--";nowDot.style.display="none";return;
  }
  var totalSpan=sRise.getTime()-sSet.getTime();
  segTw.style.left="0%";segTw.style.width="100%";
  if(dusk&&dawn&&totalSpan>0){
    var leftPct=Math.max(0,Math.min(100,((dusk.getTime()-sSet.getTime())/totalSpan)*100));
    var widthPct=Math.max(0,Math.min(100-leftPct,((dawn.getTime()-dusk.getTime())/totalSpan)*100));
    segDk.style.left=leftPct.toFixed(1)+"%";
    segDk.style.width=widthPct.toFixed(1)+"%";
    durEl.textContent=t("darkDur")+formatDur(dawn.getTime()-dusk.getTime());
  }else{
    segDk.style.width="0%";
    durEl.textContent=t("noAstroNight");
  }

  var now=Date.now();
  if(selectedNight===0&&now>=sSet.getTime()-36e5&&now<=sRise.getTime()+36e5){
    var pct=Math.max(0,Math.min(100,((now-sSet.getTime())/totalSpan)*100));
    nowDot.style.display="block";
    nowDot.style.left=pct.toFixed(1)+"%";
    if(now<sSet.getTime())cdEl.textContent=t("sunSetIn")+formatDur(sSet.getTime()-now);
    else if(dusk&&now<dusk.getTime())cdEl.textContent=t("twilightIn")+formatDur(dusk.getTime()-now);
    else if(dusk&&dawn&&now<=dawn.getTime())cdEl.textContent=t("darkEndIn")+formatDur(dawn.getTime()-now);
    else if(now<sRise.getTime())cdEl.textContent=t("dawnIn")+formatDur(sRise.getTime()-now);
    else cdEl.textContent=t("sunAlreadyUp");
  }else{
    nowDot.style.display="none";
    if(selectedNight===0&&now<sSet.getTime())cdEl.textContent=t("untilSunset")+formatDur(sSet.getTime()-now);
    else cdEl.textContent=t("nightSpan")+formatTime(sSet)+" – "+formatTime(sRise)+")";
  }
}

function renderNight(){
  if(!nights.length)return;
  var n=nights[selectedNight],best=nightBest(n),locFmt=t("locale");
  var dtNight=new Date(n.date+"T12:00:00Z");
  var nightLabel=selectedNight===0?t("todayNight"):selectedNight===1?t("tomorrowNight"):dtNight.toLocaleDateString(locFmt,{weekday:"long",day:"numeric",month:"numeric",timeZone:"UTC"});
  var dateStr=dtNight.toLocaleDateString(locFmt,{day:"numeric",month:"numeric",year:"numeric",timeZone:"UTC"});

  var tabs=$("dayTabs");tabs.textContent="";
  nights.forEach(function(nt,i){
    var b=nightBest(nt),btn=document.createElement("button");
    btn.className="day-tab"+(i===selectedNight?" active":"");
    var dt=new Date(nt.date+"T12:00:00Z");
    var t1=document.createElement("div");t1.className="day-tab-title";
    t1.textContent=i===0?t("todayNight"):i===1?t("tomorrowNight"):dt.toLocaleDateString(locFmt,{weekday:"short",day:"numeric",month:"numeric",timeZone:"UTC"});
    var t2=document.createElement("div");t2.className="day-tab-sub";
    t2.textContent=b?(t("bestWinTab")+b.avg+" %"):t("noAstroNight");
    btn.appendChild(t1);btn.appendChild(t2);
    btn.onclick=function(){selectedNight=i;renderNight()};
    tabs.appendChild(btn);
  });

  var scoreCard=$("scoreCard"),factorsEl=$("scoreFactors");
  scoreCard.classList.remove("card-good","card-mid");
  factorsEl.textContent="";
  var darkRows=n.rows.filter(function(r){return r.dark||(!n.s1.night&&r.sunDown)});
  var repWindow=t("noAstroNight"),repClear="0 h",repClouds="--",repCloudNote="--",repVis="--";
  if(best){
    var c=best.avg>=65?"score-good":best.avg>=35?"score-mid":"score-bad";
    if(best.avg>=65)scoreCard.classList.add("card-good");
    else if(best.avg>=35)scoreCard.classList.add("card-mid");
    $("astroScore").className="big-score "+c;
    $("astroScore").textContent=best.avg+"%";
    repWindow=formatTime(best.from)+" – "+formatTime(best.to);
    $("astroVerdict").textContent=verdict(best.avg);

    var avgCloud=Math.round(best.rows.reduce(function(a,r){return a+r.cloudPen},0)/best.rows.length);
    var avgMoon=Math.round(best.rows.reduce(function(a,r){return a+r.moonPen},0)/best.rows.length);
    var avgWind=Math.round(best.rows.reduce(function(a,r){return a+r.windPen},0)/best.rows.length);
    var avgVisPen=Math.round(best.rows.reduce(function(a,r){return a+(r.visPen||0)},0)/best.rows.length);

    function addTag(txt,tone){
      var sp=document.createElement("span");sp.className="factor-tag "+tone;sp.textContent=txt;factorsEl.appendChild(sp);
    }
    if(avgCloud>0)addTag("-"+avgCloud+" % "+t("tagCloud"),avgCloud>30?"bad":"warn");
    else if(avgVisPen===0)addTag(t("clearSky"),"ok");
    if(avgMoon>0)addTag("-"+avgMoon+" % "+t("tagMoon"),avgMoon>18?"bad":"warn");
    if(avgWind>0)addTag("-"+avgWind+" % "+t("tagWind"),"warn");
    if(avgVisPen>0)addTag("-"+avgVisPen+" % "+t("tagHaze"),avgVisPen>10?"bad":"warn");

    var avgL=Math.round(best.rows.reduce(function(a,r){return a+weather.cloud_cover_low[r.idx]},0)/best.rows.length);
    var avgM=Math.round(best.rows.reduce(function(a,r){return a+weather.cloud_cover_mid[r.idx]},0)/best.rows.length);
    var avgH=Math.round(best.rows.reduce(function(a,r){return a+weather.cloud_cover_high[r.idx]},0)/best.rows.length);
    var cloudNote=(avgL<=15&&avgM<=15&&avgH<=15)?t("cClean"):(avgL<=15&&avgM<=20&&avgH>20)?t("cCirrus"):(avgL>35)?t("cLow"):t("cVar");
    repClouds=avgL+" / "+avgM+" / "+avgH+" %";
    repCloudNote=cloudNote.charAt(0).toUpperCase()+cloudNote.slice(1);
    $("cloudLayersSummary").textContent=repClouds+" ("+cloudNote+")";

    var clearHours=darkRows.filter(function(r){return weather.cloud_cover[r.idx]<=25}).length;
    repClear=t("clearOf")+" "+clearHours+"/"+darkRows.length+" h";
    $("bestWindowInfo").textContent=repWindow+" ("+repClear+")";

    var minVisKm=Math.min.apply(null,best.rows.map(function(r){return weather.visibility[r.idx]!=null?weather.visibility[r.idx]/1000:99}));
    repVis=minVisKm<99?Math.round(minVisKm)+" km":"--";
    $("detVis").textContent=repVis;
    var minSpread=Math.min.apply(null,best.rows.map(function(r){return weather.temperature_2m[r.idx]-weather.dew_point_2m[r.idx]}));
    nightContext.minSpread=minSpread;
    var maxGust=Math.max.apply(null,best.rows.map(function(r){return weather.wind_gusts_10m[r.idx]}));
    $("detDew").textContent="Δ "+minSpread.toFixed(1)+" °C";
    $("detWind").textContent=Math.round(maxGust)+" km/h";
    $("detAdvice").textContent=minSpread<2
      ?tf("advDew",{d:minSpread.toFixed(1)})
      :(best.avg>=70?t("advGood"):t("advInfo"));
  }else{
    $("astroScore").className="big-score";$("astroScore").textContent="--%";
    $("astroVerdict").textContent=t("noAstroNightTitle");
    $("cloudLayersSummary").textContent="--";
    $("bestWindowInfo").textContent=t("noAstroNightShort");
    $("detVis").textContent="--";$("detDew").textContent="--";$("detWind").textContent="--";
    nightContext.minSpread=5;
  }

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
    $("weatherThermalDrop").textContent=tf("thermalDrop",{e:eveningT.toFixed(1),m:minT.toFixed(1),d:drop.toFixed(1)});

    repDewStr="Δ "+minNightSpread.toFixed(1)+" °C";
    if(minNightSpread<1.5){
      repDewShort=t("dewHigh");
      $("weatherDewRisk").textContent=repDewStr+" • "+repDewShort;
    }else if(minNightSpread<3.0){
      repDewShort=t("dewMidShort");
      $("weatherDewRisk").textContent=repDewStr+" • "+t("dewMid");
    }else{
      repDewShort=t("dewLowShort");
      $("weatherDewRisk").textContent=repDewStr+" • "+t("dewLow");
    }

    if(totalPrecip>=0.2||maxProb>=50){
      repTripodMain=condTxt+" ("+totalPrecip.toFixed(1)+" mm)";
      repTripodSub=t("gusts")+" "+Math.round(maxNightGust)+" km/h";
      $("weatherTripod").textContent=repTripodMain+" • "+Math.round(maxNightGust)+" km/h";
    }else if(maxNightGust>=30){
      repTripodMain=t("gusts")+" "+Math.round(maxNightGust)+" km/h";
      repTripodSub=t("tripodShakeSub");
      $("weatherTripod").textContent=t("dry")+" • "+repTripodMain+" ("+t("tripodShake")+")";
    }else if(maxNightGust>=18){
      repTripodMain=t("gusts")+" "+Math.round(maxNightGust)+" km/h";
      repTripodSub=t("tripodModSub");
      $("weatherTripod").textContent=t("dry")+" • "+repTripodMain+" ("+t("tripodMod")+")";
    }else{
      repTripodMain=t("gusts")+" "+Math.round(maxNightGust)+" km/h";
      repTripodSub=t("tripodSolidSub");
      $("weatherTripod").textContent=t("dry")+" • "+repTripodMain+" ("+t("tripodSolid")+")";
    }

    if(weather.pressure_msl){
      var presses=nightRows.map(function(r){return weather.pressure_msl[r.idx]}).filter(function(v){return v!=null});
      if(presses.length){
        var avgP=Math.round(presses.reduce(function(a,v){return a+v},0)/presses.length);
        var pDiff=presses[presses.length-1]-presses[0];
        var pTrend=pDiff>=2?t("pUp"):pDiff<=-2?t("pDown"):t("pSteady");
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
      var hh=r.time.toLocaleTimeString(locFmt,{hour:"2-digit",timeZone:tz}).replace(/\s.*$/,"");
      col.title=hh+":00 — "+tVal.toFixed(1)+" °C ("+aVal.toFixed(1)+" °C)";
      var b=document.createElement("div");
      b.className="mini-bar"+(tVal<=0?" cold":"");
      var pct=Math.max(12,Math.min(96,((tVal-baseT)/spanT)*100));
      b.style.height=pct+"%";
      var l=document.createElement("div");l.className="mini-bar-lbl";l.textContent=hh;
      col.appendChild(b);col.appendChild(l);tChart.appendChild(col);
    });
    $("tempChartRange").textContent="Min "+minT.toFixed(1)+" °C • Max "+maxT.toFixed(1)+" °C";
  }

  $("sunSet").textContent=formatTime(n.s1.sunset);
  $("astroDusk").textContent=formatTime(n.s1.night);
  $("astroDawn").textContent=formatTime(n.s2.nightEnd);
  $("sunRise").textContent=formatTime(n.s2.sunrise);
  $("twCivil").textContent=formatTime(n.s1.civilDusk)+" / "+formatTime(n.s2.civilDawn);
  $("twNaut").textContent=formatTime(n.s1.nautDusk)+" / "+formatTime(n.s2.nautDawn);
  $("twAstro").textContent=formatTime(n.s1.night)+" / "+formatTime(n.s2.nightEnd);
  updateNightTimeline();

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
    badge.textContent=tf(selectedNight===0?"moonNowUp":"moonMidUp",{a:curMoonAlt});
  }else{
    badge.className="moon-badge c-good";
    badge.textContent=tf(selectedNight===0?"moonNowDown":"moonMidDown",{a:curMoonAlt});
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
    var hh=r.time.toLocaleTimeString(locFmt,{hour:"2-digit",timeZone:tz}).replace(/\s.*$/,"");
    col.title=hh+":00 — "+(r.moonAltDeg>0?"+":"")+r.moonAltDeg+"°";
    var b=document.createElement("div");
    b.className="mini-bar"+(r.moonAltDeg<=0?" below":ill.fraction>0.5?" high":"");
    var norm=Math.max(6,Math.min(100,((r.moonAltDeg+45)/110)*100));
    b.style.height=norm+"%";
    var l=document.createElement("div");l.className="mini-bar-lbl";l.textContent=hh;
    col.appendChild(b);col.appendChild(l);mChart.appendChild(col);
  });
  $("moonMaxAlt").textContent="Max: "+(maxMAlt>0?"+":"")+maxMAlt+"°";
  $("moonNightPeak").textContent=maxMAlt>0?("+"+maxMAlt+"° "+t("aboveHor")):(maxMAlt+"° ("+t("belowHor")+")");

  var impactTxt;
  if(illPct<15||moonWin.ratio>=0.95)impactTxt=t("impIdeal");
  else if(moonWin.ratio>=0.35)impactTxt=t("impWin");
  else if(illPct<45)impactTxt=t("impMild");
  else if(illPct<75)impactTxt=t("impStrong");
  else impactTxt=t("impFull");
  $("moonPhotoImpact").textContent=impactTxt;

  var astroDarkStr=(n.s1.night&&n.s2.nightEnd)?(formatTime(n.s1.night)+" – "+formatTime(n.s2.nightEnd)):t("noAstroNight");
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
    moonRiseSet:t("cRise")+formatTime(mt.rise)+" • "+t("cSet")+formatTime(mt.set),
    tempDew:repTempRange+" • "+repDewStr,
    dewShort:repDewShort,
    tripodMain:repTripodMain,
    tripodSub:repTripodSub
  };
  $("reportBtn").disabled=false;

  updateCamCalc();

  $("hourlyBody").innerHTML=n.rows.map(function(r){
    var i=r.idx,w=weather,gust=Math.round(w.wind_gusts_10m[i]),spread=w.temperature_2m[i]-w.dew_point_2m[i];
    var vis=w.visibility[i]!=null?Math.round(w.visibility[i]/1000)+" km":"--";
    var darkRow=r.dark||(!n.s1.night&&r.sunDown);
    var hh=r.time.toLocaleTimeString(locFmt,{hour:"2-digit",minute:"2-digit",timeZone:tz});
    var tStr=w.temperature_2m[i].toFixed(1)+' °C <span style="color:var(--muted)">('+w.apparent_temperature[i].toFixed(0)+'°)</span>';
    return '<tr class="'+(darkRow?"":"dim")+'"><td><strong>'+hh+'</strong></td>'+
      '<td>'+(darkRow?pill(r.score+"%",cls(r.score,60,35)):'<span style="color:var(--muted)">'+t("daylight")+'</span>')+'</td>'+
      '<td>'+pill(Math.round(w.cloud_cover[i])+"%",cls(w.cloud_cover[i],25,60,true))+'</td>'+
      '<td>'+Math.round(w.cloud_cover_low[i])+' / '+Math.round(w.cloud_cover_mid[i])+' / '+Math.round(w.cloud_cover_high[i])+' %</td>'+
      '<td>'+tStr+'</td>'+
      '<td>'+pill(spread.toFixed(1)+' °C',spread<2?"c-bad":spread<4?"c-mid":"c-good")+'</td>'+
      '<td>'+Math.round(w.wind_speed_10m[i])+' ('+gust+') km/h</td>'+
      '<td>'+vis+'</td></tr>';
  }).join("")||'<tr><td colspan="8" style="padding:24px;color:var(--muted)">'+t("noNightData")+'</td></tr>';
}

/* ---------- Modal: Predvýjazdové hlásenie ---------- */
function getVerdictMeta(v){
  if(v==="warn")return{emoji:"⚠️",label:t("cLabelWarn"),stamp:t("cStampWarn"),color:"#f59e0b",bg:"rgba(245,158,11,0.16)"};
  if(v==="no")return{emoji:"❌",label:t("cLabelNo"),stamp:t("cStampNo"),color:"#ef4444",bg:"rgba(239,68,68,0.16)"};
  return{emoji:"✅",label:t("cLabelGo"),stamp:t("cStampGo"),color:"#10b981",bg:"rgba(16,185,129,0.16)"};
}

function setReportFeedback(msg,isErr){
  var el=$("reportFeedback");
  el.textContent=msg||"";
  el.style.color=isErr?"var(--bad)":"var(--good)";
}

function buildReportText(){
  if(!reportSummary)return "";
  var s=reportSummary,vm=getVerdictMeta(selectedVerdict);
  var note=$("reportNoteInput").value.trim();
  var scoreTxt=s.score!=null?(s.score+" %"):"--";
  var lines=[
    "🔭 ASTROTRACK.EU — "+s.location+" ("+s.nightLabel+", "+s.dateStr+")",
    vm.emoji+" "+vm.label+" (Astro Index "+scoreTxt+")"
  ];
  if(note)lines.push("💬 "+note);
  lines.push(
    "🕒 "+t("cBestWin")+s.window+" ("+s.clearStr+")",
    "☁️ "+s.clouds+" ("+s.cloudNote+")",
    "🌙 "+s.moonMain+" — "+s.moonDark,
    "🌡️ "+s.tempDew+" ("+s.dewShort+"), "+s.tripodMain+" ("+s.tripodSub+")"
  );
  if(location.protocol.indexOf("http")===0)lines.push("📍 "+location.href);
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
  var s=reportSummary,vm=getVerdictMeta(selectedVerdict);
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
  ctx.fillText("ASTROTRACK.EU",68,94);

  ctx.fillStyle="#8b9bb4";
  ctx.font="600 21px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
  ctx.fillText(t("cBrief"),68,126);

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
  drawRoundRect(ctx,rightX,curY+32,360,42,21);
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
  ctx.fillText(t("cBestWin")+s.window,rightX,curY+196);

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
    ctx.fillText(t("cNoteTitle"),92,curY+38);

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
    {title:t("cBox1"),big:s.window,sub:s.clearStr,sub2:t("cAstroDark")+s.astroDark},
    {title:t("cBox2"),big:s.clouds,sub:s.cloudNote,sub2:t("cVisMin")+s.vis},
    {title:t("cBox3"),big:s.moonMain,sub:s.moonDark,sub2:s.moonRiseSet},
    {title:t("cBox4"),big:s.tempDew,sub:s.dewShort,sub2:s.tripodMain+" • "+s.tripodSub}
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
  ctx.fillText(t("cFootL"),68,footY);
  ctx.textAlign="right";
  ctx.fillText(t("cFootR"),W-68,footY);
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

function closeReportModal(){$("reportModal").classList.remove("open")}

$("reportBtn").onclick=openReportModal;
$("closeReportBtn").onclick=closeReportModal;
$("reportModal").addEventListener("click",function(ev){if(ev.target===$("reportModal"))closeReportModal()});
document.addEventListener("keydown",function(ev){if(ev.key==="Escape"&&$("reportModal").classList.contains("open"))closeReportModal()});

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
  link.download="astrotrack-"+slug+".png";
  link.href=canvas.toDataURL("image/png");
  link.click();
}

$("downloadImgBtn").onclick=function(){
  triggerCanvasDownload();
  setReportFeedback(t("fbDown"));
};

$("shareImgBtn").onclick=function(){
  var canvas=$("reportCanvas");
  canvas.toBlob(async function(blob){
    if(!blob){triggerCanvasDownload();return}
    var file=new File([blob],"astrotrack-briefing.png",{type:"image/png"});
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      try{
        await navigator.share({
          files:[file],
          title:"AstroTrack.eu",
          text:reportSummary?(reportSummary.location+" ("+reportSummary.nightLabel+")"):""
        });
        setReportFeedback(t("fbSent"));
      }catch(err){
        if(err&&err.name!=="AbortError"){
          triggerCanvasDownload();
          setReportFeedback(t("fbDown"));
        }
      }
    }else{
      triggerCanvasDownload();
      setReportFeedback(t("fbDown"));
    }
  },"image/png");
};

async function copyReportText(){
  var txt=$("reportTextPreview").value;
  try{
    await navigator.clipboard.writeText(txt);
    setReportFeedback(t("fbCopied"));
  }catch(e){
    $("reportTextPreview").select();
    document.execCommand("copy");
    setReportFeedback(t("fbCopied"));
  }
}

$("copyTxtBtn").onclick=copyReportText;
$("shareTxtBtn").onclick=async function(){
  var txt=$("reportTextPreview").value;
  if(navigator.share){
    try{
      await navigator.share({title:"AstroTrack.eu",text:txt});
      setReportFeedback(t("fbSent"));
      return;
    }catch(err){
      if(err&&err.name==="AbortError")return;
    }
  }
  await copyReportText();
};

/* ---------- Modal: O projekte (About) ---------- */
function openAboutModal(){
  if($("aboutModal"))$("aboutModal").classList.add("open");
}
function closeAboutModal(){
  if($("aboutModal"))$("aboutModal").classList.remove("open");
}
if($("aboutBtn"))$("aboutBtn").onclick=openAboutModal;
if($("closeAboutBtn"))$("closeAboutBtn").onclick=closeAboutModal;
if($("closeAboutOkBtn"))$("closeAboutOkBtn").onclick=closeAboutModal;
if($("aboutModal"))$("aboutModal").addEventListener("click",function(ev){if(ev.target===$("aboutModal"))closeAboutModal()});
document.addEventListener("keydown",function(ev){if(ev.key==="Escape"&&$("aboutModal")&&$("aboutModal").classList.contains("open"))closeAboutModal()});

/* ---------- Meteorické roje ---------- */
function renderMeteors(){
  var list=t("meteors")||[];
  var now=new Date(),y=now.getFullYear(),nextIdx=-1,best=Infinity;
  list.forEach(function(m,i){
    var d=new Date(y,m.month-1,m.day);if(d<new Date(y,now.getMonth(),now.getDate()))d=new Date(y+1,m.month-1,m.day);
    var diff=d-now;if(diff<best){best=diff;nextIdx=i}
  });
  var box=$("meteorList");box.textContent="";
  list.forEach(function(m,i){
    var row=document.createElement("div");row.className="event-item"+(i===nextIdx?" next":"");
    var a=document.createElement("span");a.textContent=m.name+" – "+m.peak+(i===nextIdx?t("nextBadge"):"");
    var b=document.createElement("span");b.textContent=m.zhr;b.style.whiteSpace="nowrap";
    row.appendChild(a);row.appendChild(b);box.appendChild(row);
  });
}

/* ---------- Štart v1.0 ---------- */
loadSavedLayout();
initDarkSkySelect();
loadCamPrefs();
applyLanguage();

if(!hasExplicitUrlLoc){
  var pinned=getCustomLocs();
  if(pinned.length){
    setLocation(pinned[0].lat,pinned[0].lon,pinned[0].name);
  }else if(navigator.geolocation){
    setLocation(currentLat,currentLon,currentName);
    navigator.geolocation.getCurrentPosition(function(p){
      resolveGpsLocation(p.coords.latitude,p.coords.longitude);
    },function(){},{timeout:6000});
  }else{
    setLocation(currentLat,currentLon,currentName);
  }
}else{
  setLocation(currentLat,currentLon,currentName);
}

setInterval(loadIssData,15000);
setInterval(loadAuroraData,300000);
setInterval(updateNightTimeline,30000);
