/* A local visualization. The selected point never replaces the beacon target. */
window.astral = (() => {
  const translations = {
    "en": {
      "title": "Astral projection",
      "practice": "Sit or lie down comfortably. Breathe naturally. Notice a detail, close your eyes if you like, and picture yourself drifting closer. To finish, feel your feet, look around, and tap Return.",
      "type": "Guided visualization",
      "dest": "Destination",
      "custom": "Choose a point on Earth",
      "map": "Tap the map or enter coordinates.",
      "lat": "Latitude",
      "lon": "Longitude",
      "start": "Start loop",
      "back": "Return",
      "pause": "Pause",
      "resume": "Resume",
      "listen": "Listen",
      "close": "Close",
      "invalid": "Enter a latitude from -90 to 90 and longitude from -180 to 180.",
      "planets": [
        "Mercury",
        "Venus",
        "Earth",
        "Moon",
        "Mars",
        "Jupiter",
        "Saturn",
        "Uranus",
        "Neptune"
      ],
      "how": "How to begin",
      "stop": "Stop audio"
    },
    "ja": {
      "title": "アストラル投射",
      "practice": "楽に座るか横になり、自然に呼吸します。景色の一点を見つめ、よければ目を閉じて、そこにゆっくり近づく自分を想像します。終わるときは足の感覚を確かめ、周りを見て「戻る」をタップします。",
      "type": "イメージ誘導",
      "dest": "目的地",
      "custom": "地球上の地点を選択",
      "map": "地図をタップするか座標を入力します。",
      "lat": "緯度",
      "lon": "経度",
      "start": "ループ開始",
      "back": "戻る",
      "pause": "一時停止",
      "resume": "再開",
      "listen": "聞く",
      "close": "閉じる",
      "invalid": "緯度は -90 から 90、経度は -180 から 180 で入力してください。",
      "planets": [
        "水星",
        "金星",
        "地球",
        "月",
        "火星",
        "木星",
        "土星",
        "天王星",
        "海王星"
      ],
      "how": "始め方",
      "stop": "音声を停止"
    },
    "es": {
      "title": "Proyección astral",
      "practice": "Siéntate o recuéstate a gusto. Respira con naturalidad. Fíjate en un detalle y, si quieres, cierra los ojos. Imagina que te acercas flotando. Para terminar, siente los pies, mira alrededor y toca Volver.",
      "type": "Visualización guiada",
      "dest": "Destino",
      "custom": "Elige un punto en la Tierra",
      "map": "Toca el mapa o introduce las coordenadas.",
      "lat": "Latitud",
      "lon": "Longitud",
      "start": "Iniciar bucle",
      "back": "Volver",
      "pause": "Pausa",
      "resume": "Reanudar",
      "listen": "Escuchar",
      "close": "Cerrar",
      "invalid": "Latitud de -90 a 90 y longitud de -180 a 180.",
      "planets": [
        "Mercurio",
        "Venus",
        "Tierra",
        "Luna",
        "Marte",
        "Júpiter",
        "Saturno",
        "Urano",
        "Neptuno"
      ],
      "how": "Cómo empezar",
      "stop": "Detener audio"
    },
    "fr": {
      "title": "Projection astrale",
      "practice": "Installez-vous confortablement. Respirez naturellement. Observez un détail, fermez les yeux si vous voulez et imaginez que vous flottez vers lui. Pour finir, sentez vos pieds, regardez autour de vous et touchez Retour.",
      "type": "Visualisation guidée",
      "dest": "Destination",
      "custom": "Choisir un point sur Terre",
      "map": "Touchez la carte ou saisissez les coordonnées.",
      "lat": "Latitude",
      "lon": "Longitude",
      "start": "Lancer la boucle",
      "back": "Retour",
      "pause": "Pause",
      "resume": "Reprendre",
      "listen": "Écouter",
      "close": "Fermer",
      "invalid": "Latitude de -90 à 90 et longitude de -180 à 180.",
      "planets": [
        "Mercure",
        "Vénus",
        "Terre",
        "Lune",
        "Mars",
        "Jupiter",
        "Saturne",
        "Uranus",
        "Neptune"
      ],
      "how": "Pour commencer",
      "stop": "Arrêter le son"
    },
    "de": {
      "title": "Astralreise",
      "practice": "Setze oder lege dich bequem hin. Atme ruhig. Betrachte ein Detail, schließe auf Wunsch die Augen und stelle dir vor, wie du näher schwebst. Spüre zum Abschluss deine Füße, sieh dich um und tippe auf Zurück.",
      "type": "Geführte Visualisierung",
      "dest": "Ziel",
      "custom": "Ort auf der Erde wählen",
      "map": "Tippe auf die Karte oder gib Koordinaten ein.",
      "lat": "Breitengrad",
      "lon": "Längengrad",
      "start": "Schleife starten",
      "back": "Zurück",
      "pause": "Pause",
      "resume": "Fortsetzen",
      "listen": "Anhören",
      "close": "Schließen",
      "invalid": "Breitengrad von -90 bis 90 und Längengrad von -180 bis 180 eingeben.",
      "planets": [
        "Merkur",
        "Venus",
        "Erde",
        "Mond",
        "Mars",
        "Jupiter",
        "Saturn",
        "Uranus",
        "Neptun"
      ],
      "how": "So geht es",
      "stop": "Ton stoppen"
    },
    "pt": {
      "title": "Projeção astral",
      "practice": "Sente-se ou deite-se confortavelmente. Respire naturalmente. Observe um detalhe, feche os olhos se quiser e imagine que se aproxima flutuando. Para terminar, sinta os pés, olhe ao redor e toque em Voltar.",
      "type": "Visualização guiada",
      "dest": "Destino",
      "custom": "Escolha um ponto na Terra",
      "map": "Toque no mapa ou digite as coordenadas.",
      "lat": "Latitude",
      "lon": "Longitude",
      "start": "Iniciar ciclo",
      "back": "Voltar",
      "pause": "Pausar",
      "resume": "Retomar",
      "listen": "Ouvir",
      "close": "Fechar",
      "invalid": "Latitude de -90 a 90 e longitude de -180 a 180.",
      "planets": [
        "Mercúrio",
        "Vênus",
        "Terra",
        "Lua",
        "Marte",
        "Júpiter",
        "Saturno",
        "Urano",
        "Netuno"
      ],
      "how": "Como começar",
      "stop": "Parar áudio"
    },
    "ru": {
      "title": "Астральное путешествие",
      "practice": "Сядьте или лягте поудобнее. Дышите естественно. Заметьте одну деталь. Если хотите, закройте глаза и представьте, как плавно приближаетесь к ней. В конце почувствуйте свои стопы, осмотритесь и нажмите «Назад».",
      "type": "Визуализация",
      "dest": "Цель",
      "custom": "Выберите точку на Земле",
      "map": "Коснитесь карты или введите координаты.",
      "lat": "Широта",
      "lon": "Долгота",
      "start": "Запустить цикл",
      "back": "Назад",
      "pause": "Пауза",
      "resume": "Продолжить",
      "listen": "Слушать",
      "close": "Закрыть",
      "invalid": "Введите широту от -90 до 90 и долготу от -180 до 180.",
      "planets": [
        "Меркурий",
        "Венера",
        "Земля",
        "Луна",
        "Марс",
        "Юпитер",
        "Сатурн",
        "Уран",
        "Нептун"
      ],
      "how": "Как начать",
      "stop": "Остановить звук"
    },
    "zh": {
      "title": "星体投射",
      "practice": "舒适地坐下或躺下，自然呼吸。留意一个细节，如果愿意就闭上眼睛，想象自己慢慢飘近。要结束时，感受双脚，看看四周，点按返回。",
      "type": "引导式想象",
      "dest": "目的地",
      "custom": "选择地球上的地点",
      "map": "点按地图或输入坐标。",
      "lat": "纬度",
      "lon": "经度",
      "start": "开始循环",
      "back": "返回",
      "pause": "暂停",
      "resume": "继续",
      "listen": "收听",
      "close": "关闭",
      "invalid": "纬度范围为 -90 至 90，经度范围为 -180 至 180。",
      "planets": [
        "水星",
        "金星",
        "地球",
        "月球",
        "火星",
        "木星",
        "土星",
        "天王星",
        "海王星"
      ],
      "how": "如何开始",
      "stop": "停止播放"
    },
    "hi": {
      "title": "सूक्ष्म यात्रा",
      "practice": "आराम से बैठें या लेटें। सहज साँस लें। किसी एक चीज़ पर ध्यान दें। चाहें तो आँखें बंद करें और उसके करीब जाने की कल्पना करें। अंत में पैरों को महसूस करें, आसपास देखें और वापस दबाएँ।",
      "type": "निर्देशित कल्पना",
      "dest": "मंज़िल",
      "custom": "पृथ्वी पर जगह चुनें",
      "map": "नक्शे को छुएँ या निर्देशांक भरें।",
      "lat": "अक्षांश",
      "lon": "देशांतर",
      "start": "लूप शुरू करें",
      "back": "वापस",
      "pause": "रोकें",
      "resume": "जारी रखें",
      "listen": "सुनें",
      "close": "बंद करें",
      "invalid": "अक्षांश -90 से 90 और देशांतर -180 से 180 तक भरें।",
      "planets": [
        "बुध",
        "शुक्र",
        "पृथ्वी",
        "चंद्रमा",
        "मंगल",
        "बृहस्पति",
        "शनि",
        "अरुण",
        "वरुण"
      ],
      "how": "कैसे शुरू करें",
      "stop": "आवाज़ रोकें"
    },
    "ar": {
      "title": "الإسقاط النجمي",
      "practice": "اجلس أو استلقِ براحة. تنفس بشكل طبيعي. ركز على تفصيل واحد، وأغمض عينيك إن شئت، وتخيل أنك تطفو نحوه. في النهاية اشعر بقدميك وانظر حولك واضغط على رجوع.",
      "type": "تخيّل موجّه",
      "dest": "الوجهة",
      "custom": "اختر مكاناً على الأرض",
      "map": "اضغط على الخريطة أو أدخل الإحداثيات.",
      "lat": "خط العرض",
      "lon": "خط الطول",
      "start": "ابدأ العرض المتكرر",
      "back": "رجوع",
      "pause": "إيقاف مؤقت",
      "resume": "متابعة",
      "listen": "استمع",
      "close": "إغلاق",
      "invalid": "أدخل خط عرض بين -90 و90 وخط طول بين -180 و180.",
      "planets": [
        "عطارد",
        "الزهرة",
        "الأرض",
        "القمر",
        "المريخ",
        "المشتري",
        "زحل",
        "أورانوس",
        "نبتون"
      ],
      "how": "كيف تبدأ",
      "stop": "إيقاف الصوت"
    }
  };
  const panel = $("astralPick"), scene = $("astralScene"), ctx = scene.getContext("2d");
  const picker = $("astralDest"), lat = $("astralLat"), lon = $("astralLon");
  const bodies = ["mercury", "venus", "earth", "moon", "mars", "jupiter", "saturn", "uranus", "neptune"];
  let words, view = false, paused = false, elapsed = 0, last = 0, frame = 0, ownsWake = false;
  let target = null, sphere = {}, surface = null, selected = "", stars = [];

  function language() {
    words = translations[uiLang] || translations.en;
    const labels = {astralTitle:"title", astralType:"type", astralDestLabel:"dest", astralHow:"how",
      astralGuide:"practice", astralListen:"listen", astralStart:"start", astralMapHelp:"map",
      astralLatLabel:"lat", astralLonLabel:"lon", astralReturn:"back", astralHint:"title"};
    for (const [id,key] of Object.entries(labels)) $(id).textContent = words[key];
    $("bAstral").setAttribute("aria-label", words.title);
    $("bAstral").title = words.title;
    $("bAstralInfo").textContent = words.title + " · " + words.type;
    $("astralClose").setAttribute("aria-label", words.close);
    const old = picker.value;
    picker.replaceChildren(...words.planets.map((name,i) => new Option(name,bodies[i])), new Option(words.custom,"point"));
    for (const site of SKY_SITES) picker.add(new Option(words.planets[2] + " · " + site.n, "site-" + site.id));
    picker.value = old || "saturn";
    $("astralError").textContent = "";
    panel.dir = uiLang === "ar" ? "rtl" : "ltr";
    refresh();
  }
  function coordinates() {
    if (picker.value === "point") {
      if (!lat.validity.valid || !lon.validity.valid) return null;
      return {lat:lat.valueAsNumber, lon:lon.valueAsNumber};
    }
    return SKY_SITES.find(s => picker.value === "site-" + s.id) || null;
  }
  function refresh() {
    const custom = picker.value === "point";
    $("astralGeo").hidden = !custom;
    target = coordinates();
    if (custom && target) {
      const dot = $("astralMap").querySelector("i");
      dot.style.left = (target.lon+180)/3.6 + "%";
      dot.style.top = (90-target.lat)/1.8 + "%";
    }
    $("astralMap").querySelector("i").hidden = !target;
    $("astralError").textContent = custom && !target ? words.invalid : "";
    $("astralName").textContent = custom && target ? words.planets[2]+" · "+target.lat.toFixed(2)+"°, "+target.lon.toFixed(2)+"°" : picker.selectedOptions[0].text;
    selected = bodies.includes(picker.value) ? picker.value : "earth";
    surface = null;
    sphere = {dirty:true};
    if (!panel.classList.contains("hide")) draw();
  }
  // Deterministic, seamless longitude noise for illustrated planets.
  function randomSource(seed) {
    return () => { seed = (Math.imul(1664525,seed)+1013904223)>>>0; return seed / 4294967296; };
  }
  function texture(name) {
    const rand = randomSource(257+bodies.indexOf(name));
    const grid = Float32Array.from({length:65536},()=>rand()-.5);
    const smooth = f => f*f*(3-2*f);
    function noise(x,y) {
      const i=Math.floor(x), j=Math.floor(y), u=smooth(x-i), v=smooth(y-j);
      const a=(i&255), b=((i+1)&255), c=(j&255)*256, d=((j+1)&255)*256;
      return ((1-u)*grid[c+a]+u*grid[c+b])*(1-v)+((1-u)*grid[d+a]+u*grid[d+b])*v;
    }
    const cv=document.createElement("canvas"), w=cv.width=768,h=cv.height=384;
    const g=cv.getContext("2d"), pixels=g.createImageData(w,h);
    const colors={mercury:[172,158,139],venus:[238,181,108],mars:[209,109,71],
      jupiter:[217,174,137],saturn:[231,204,158],uranus:[145,212,220],neptune:[69,114,214]};
    const base=colors[name], gas=["jupiter","saturn","uranus","neptune"].includes(name);
    for (let y=0; y<h; y++) {
      const v=y/h, band=noise(4,v*34)+.34*noise(2,v*115);
      for (let x=0; x<w; x++) {
        const u=x/w, warp=noise(u*256,v*65), swirls=noise(u*256,v*150+warp*4);
        const rough=noise(u*256,v*256);
        let shade, pale=0;
        if (gas || name==="venus") {
          const slope=name==="venus" ? .12*Math.sin(2*Math.PI*u) : .003;
          const z=v+slope+warp*.009+swirls*.003+.005*Math.sin(6.283185*u*4+v*15);
          const wind=noise(11,z*38)+noise(7,z*108)*.45+noise(9,z*240)*.14;
          const depth={jupiter:.56,saturn:.24,uranus:.075,neptune:.3,venus:.35}[name];
          shade=1+depth*(wind+.32*band)+.055*(swirls+rough);
          pale=Math.max(0,wind)*depth;
          const storm=Math.hypot((u-.55)/.055,(v-.61)/.042);
          if (name==="jupiter" && storm<1.14) {
            pale=storm>1 ? .36 : -.23+.045*Math.sin(storm*23+swirls);
            shade=1.02+rough*.1;
          }
        } else {
          const terrain=noise(4*Math.cos(u*2*Math.PI)+10, v*6+Math.sin(u*2*Math.PI)*3);
          shade=.94+.6*terrain+.21*warp+.24*rough+.1*swirls;
          if (name==="mars" && Math.abs(v-.5)>.415+.04*warp) pale=.8;
        }
        const k=(y*w+x)*4;
        for(let c=0;c<3;c++) pixels.data[k+c]=base[c]*shade+pale*(255-base[c]);
        pixels.data[k+3]=255;
      }
    }
    g.putImageData(pixels,0,0);
    if (name==="mercury") for(let i=0;i<1100;i++){
      const x=rand()*w,y=rand()*h,r=1+Math.pow(rand(),6)*13;
      const grad=g.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,"#160e1044"); grad.addColorStop(.8,"#33221852"); grad.addColorStop(.9,"#fff0cc52"); grad.addColorStop(1,"#fff0cc00");
      g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);
    }
    return cv;
  }
  function ring(r,front) {
    const rand=randomSource(22);
    for(let i=0;i<150;i++) {
      const radius=r*(1.19+i*.0065), gap=i>96 && i<105;
      const a=(gap ? .05 : i<25 ? .26 : i<100 ? .8 : .5)*(.6+.4*rand());
      ctx.strokeStyle="rgba(235,212,170,"+a+")";
      ctx.lineWidth=Math.max(.65,r*.008);
      ctx.beginPath();ctx.ellipse(0,0,radius,radius*.295,0,front?0:Math.PI,front?Math.PI:Math.PI*2);ctx.stroke();
    }
  }
  function draw() {
    const w=scene.clientWidth,h=scene.clientHeight;
    if (!w || !h) return;
    const scale=Math.min(window.devicePixelRatio||1,2);
    if (scene.width!==Math.round(w*scale) || scene.height!==Math.round(h*scale)) {
      scene.width=Math.round(w*scale); scene.height=Math.round(h*scale);
    }
    ctx.setTransform(scale,0,0,scale,0,0);
    const theta=elapsed*2*Math.PI/48000, near=view ? (1-Math.cos(theta))/2 : .28;
    const saturn=selected==="saturn", earth=selected==="earth", moon=selected==="moon";
    const r=Math.min(w/(saturn?4.9:2.55),h/(view?3.6:2.7))*(view ? .78+near*(target?2.4:.52) : 1);
    ctx.fillStyle="#020410";ctx.fillRect(0,0,w,h);
    if (!stars.length) {
      const random=randomSource(178);
      stars=Array.from({length:750},()=>[random(),random(),random()]);
    }
    for (const [x,y,z] of stars) {
      const zoom=1+near*z*.13;
      ctx.fillStyle="rgba(208,218,255,"+(.16+z*.71)+")";
      ctx.fillRect(w*(.5+(x-.5)*zoom),h*(.5+(y-.5)*zoom),.3+z*z,.3+z*z);
    }
    ctx.save();
    ctx.translate(w*.5,h*.49);
    const halo=ctx.createRadialGradient(0,0,r*.85,0,0,r*1.55);
    halo.addColorStop(0,saturn?"#eabf7438":"#638cff48");halo.addColorStop(1,"#11163100");
    ctx.fillStyle=halo; ctx.fillRect(-2*r,-2*r,4*r,4*r);
    if (saturn) { ctx.rotate(-.36); ring(r,false); }
    if (!surface) surface=earth ? photoTex||earthTex : moon ? photoMoon||moonTex : texture(selected);
    if (surface) {
      const angle=target ? -target.lon : -10+Math.sin(theta)*32;
      const tilt=target ? target.lat : saturn ? 17 : 0;
      const radius=Math.min(310/DPR,view ? Math.min(w,h)*.54 : r);
      const sun={x:-.95,y:.44,z:target?1.45:.52};
      const disc=paintSphere(sphere,surface,null,null,radius,angle,tilt,sun,{fast:false});
      ctx.drawImage(disc,-r,-r,r*2,r*2);
    }
    if (saturn) ring(r,true);
    if (target) {
      ctx.strokeStyle="#ffe4a6";ctx.lineWidth=1.6;
      ctx.beginPath();ctx.arc(0,0,6+near*4,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle="white";ctx.fillRect(-1.5,-1.5,3,3);
    }
    ctx.restore();
  }
  function tick(now) {
    if (!view || paused) return;
    if (!last || now-last>=50) {
      if (last) elapsed=(elapsed+Math.min(now-last,250))%48000;
      last=now;
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function pause(value) {
    paused=value; last=0; cancelAnimationFrame(frame);
    $("astralPause").textContent=paused ? words.resume : words.pause;
    if (!paused && view) frame=requestAnimationFrame(tick);
  }
  function stopReading() {
    if (voiceName==="guide-20") voiceStop();
    $("astralListen").textContent=words.listen;
  }
  function open() {
    if (phase!=="chart" || intro || guideAt>=0 || cardUp()) return;
    fsCalloutOff(); voiceStop();
    if (!lat.value && !lon.value) {
      lat.value=TARGET.lat.toFixed(4); lon.value=TARGET.lon.toFixed(4);
    }
    panel.classList.remove("hide");
    $("astralListen").hidden=muted || !S.voice;
    language();
    picker.focus({preventScroll:true});
  }
  function setView(on) {
    stopReading();
    view=on; elapsed=0;
    panel.classList.toggle("viewing",on);
    $("astralSetup").hidden=$("astralClose").hidden=on;
    $("astralControls").hidden=!on;
    $("astralCard").scrollTop=0;
    pause(!on || reduced || reducedPref);
    if (on) { ownsWake=!wakeWant; wakeOn(); }
    else if (ownsWake) { if (!schedArmed && phase==="chart") wakeOff(); ownsWake=false; }
    draw();
    (on ? $("astralReturn") : picker).focus({preventScroll:true});
  }
  function close() {
    if (view) setView(false);
    stopReading();
    panel.classList.add("hide"); sphere={}; surface=null;
    $("bAstral").focus({preventScroll:true});
  }
  $("bAstral").onclick=open;
  $("bAstralInfo").onclick=()=>{
    $("info").classList.add("hide");
    if (phase!=="chart") return log("THAT OPENS FROM THE CHART \u00b7 FINISH OR ABORT THIS RUN FIRST","alert");
    open();
  };
  document.addEventListener("visibilitychange",()=>{ if (document.hidden && !panel.classList.contains("hide")) stopReading(); });
  $("astralClose").onclick=close;
  $("astralStart").onclick=()=>{
    if (picker.value==="point" && !coordinates()) { (lat.validity.valid ? lon : lat).focus(); return; }
    setView(true);
  };
  $("astralReturn").onclick=()=>setView(false);
  $("astralPause").onclick=()=>pause(!paused);
  $("astralListen").onclick=()=>{
    if (voiceName==="guide-20") return stopReading();
    const button=$("astralListen");
    if (voiceSay("guide-20",stopReading)) {
      button.textContent=words.stop;
      const audio=voiceEl;
      audio?.addEventListener("error",()=>{ if (voiceEl===audio || !voiceEl) stopReading(); },{once:true});
    }
  };
  $("astralMap").onclick=e=>{
    const r=$("astralMap").getBoundingClientRect();
    lat.value=(90-180*(e.clientY-r.top)/r.height).toFixed(4);
    lon.value=(360*(e.clientX-r.left)/r.width-180).toFixed(4);
    refresh();
  };
  picker.onchange=lat.oninput=lon.oninput=refresh;
  panel.onclick=e=>{ if (e.target===panel && !view) close(); };
  window.addEventListener("resize",()=>{ if (!panel.classList.contains("hide")) draw(); });
  panel.addEventListener("keydown", e => {
    if (e.key !== "Tab") return;
    const keys = [...panel.querySelectorAll("button,select,input")].filter(el=>el.getClientRects().length);
    const first = keys[0], last = keys[keys.length-1];
    if (e.shiftKey && document.activeElement===first) { e.preventDefault(); last.focus(); }
    if (!e.shiftKey && document.activeElement===last) { e.preventDefault(); first.focus(); }
  });
  language();
  if (new URLSearchParams(location.search).get("astral")==="1") open();
  return {language,close,back:()=>view ? setView(false) : close(),get viewing(){return view;}};
})();
