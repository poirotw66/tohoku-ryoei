function startBook({days, archive, assets, addresses}) {
  const photos = makePhotos(assets);
  const openViewer = makeViewer(photos);
  const all = [];
  days.forEach((d,i) => {
    d.pictures = d.notes.flatMap(n => n.photos);
    d.pictures.forEach(p => {
      p.day = i+1;
      p.id = all.length;
      all.push(p);
    });
  });
  const picks = days.map(d => d.pictures[d.cover]);
  const image = (p, size="small") => {
    const {width,height} = assets[p.file];
    const tag = `<img data-file="${p.file}" data-size="${size}" width="${width}" height="${height}" alt="${p.alt}">`;
    return p.turnLeft ? `<div class="turned" style="--ratio:${height}/${width}">${tag}</div>` : tag;
  };
  const tile = (p, caption=true) => `<button class="tile" data-id="${p.id}">
    ${image(p)}${caption?`<span>${p.caption}</span>`:""}</button>`;
  const covers = [days[5].pictures[15], picks[2], picks[1], picks[6]];
  let slide = 0;
  function renderCover(delta) {
    slide = (slide + delta + covers.length) % covers.length;
    const p = covers[slide];
    $("#landscape").innerHTML = image(p,"full");
    photos.watch($("#landscape"));
    $("#heroTools span").textContent = `${pad(slide+1)} / 04　${p.caption}`;
  }
  renderCover(0);
  $("#heroTools button:first-child").onclick = () => renderCover(-1);
  $("#heroTools button:last-child").onclick = () => renderCover(1);
  const station = (name,day) => `<a href="#day${day}">${name}</a>`;
  $(".pathway").innerHTML = ["高雄","成田","仙台","松島","猊鼻溪","盛岡","輕井澤","東京"]
    .map((name,i) => station(name,[1,1,1,2,3,4,5,6][i])).join("<i></i>");
  $("#selection .features").innerHTML = [1,3,6].map(i =>
    `<a href="#day${i+1}">${image(picks[i])}<small>DAY ${pad(i+1)}　/　08.${13+i}</small>${days[i].title}</a>`).join("");
  $("#days").innerHTML = days.map((d,i) =>
    `<a href="#day${i+1}">Day ${pad(i+1)}<span>8.${13+i}</span></a>`).join("");

  const labels = ["A 線　高尾山","B 線　淺草","B 線　根津","兩路會合　雷門"];
  function note(n, i, day) {
    return `<section class="story">
      <div>${day===6?`<small>${labels[i]}</small>`:""}<h3>${n.title}</h3><p>${n.body}</p></div>
      <div class="contact">${n.photos.map(p => tile(p)).join("")}</div></section>`;
  }
  $("#chapters").innerHTML = days.map((d,i) => {
    const day = i+1;
    return `<article id="day${day}" hidden>
      <div class="opener">
        <div><small>2026.08.${13+i}　/　${d.place}</small><h2>${d.title}</h2></div>
        ${tile(picks[i],false)}
      </div>
      <div class="${day===6?"fork":""}">${d.notes.map((n,j)=>note(n,j,day)).join("")}</div>
      <details class="schedule"><summary>當日交通與時間表 · 含原訂計畫</summary></details>
      <div class="pager">
        <a href="${i?"#day"+i:"#top"}">←　${i?"前一天":"封面"}</a>
        <a href="#album" data-day="${day}">本日相簿 · ${d.pictures.length} 張</a>
        <a href="${day<7?"#day"+(day+1):"#route"}">${day<7?"下一天":"足跡"}　→</a>
      </div>
    </article>`;
  }).join("");

  let filtered = all;
  const date = $("#date"), topic = $("#topic");
  date.add(new Option("所有日期",""));
  days.forEach((d,i)=>date.add(new Option(`8.${13+i} · Day ${i+1}`,i+1)));
  topic.add(new Option("所有主題",""));
  for (const t of new Set(all.map(p=>p.topic))) topic.add(new Option(t,t));
  function filter() {
    filtered = all.filter(p=>(!date.value || p.day===+date.value) && (!topic.value || p.topic===topic.value));
    $("#gallery").innerHTML = days.map((d,i) => {
      const group = filtered.filter(p=>p.day===i+1);
      return group.length ? `<section><h3>08.${13+i}　${d.place}</h3><div>${group.map(p=>tile(p,false)).join("")}</div></section>` : "";
    }).join("") || "<p>這天沒有這類照片，換個主題看看。</p>";
    $("#play").disabled = !filtered.length;
    $("#play").textContent = date.value || topic.value ? "播放篩選結果 ▷" : "播放精選 ▷";
    $("#count").textContent = filtered.length+" 張";
    photos.watch($("#gallery"));
  }
  date.onchange = topic.onchange = filter;
  filter();
  $("#play").onclick = () => openViewer(date.value || topic.value ? filtered : picks,0,true);
  const meals = all.filter(p=>p.topic==="美食");
  $("#meals .features").innerHTML = ["day1-dinner-2.jpg","day2-lunch-3.jpg","day4-morioka-dinner-4.webp","day5-ueno-3.webp"]
    .map(file => {
      const p = meals.find(m=>m.file===file);
      return `<div>${tile(p,false)}<small>08.${12+p.day}　${["仙台","松島","","盛岡","上野"][p.day-1]}</small>${p.caption}</div>`;
    }).join("") + '<a href="#album" data-meals>翻閱所有美食照片　⟶</a>';

  const stops = [
    [44,56,"高雄",1],[166,56,"成田",1],[166,125,"仙台",1],[301,125,"松島",2],
    [301,198,"猊鼻溪",3],[166,249,"盛岡",4],[166,318,"輕井澤",5],[166,387,"上野",5],
    [46,457,"高尾山",6],[210,457,"淺草",6],[310,457,"根津",6],[166,522,"雷門",6],
    [166,590,"隅田川",7],[296,590,"今戶神社",7],[166,661,"成田",7],[44,661,"高雄",7]
  ];
  $(".rail").innerHTML = `<svg viewBox="0 0 360 695" role="group" aria-label="七日旅行路線示意圖">
    <path d="M44 56H166 M44 661H166" stroke-dasharray="5 5"/>
    <path d="M166 56V387L46 457L166 522V661 M166 125H301 M166 156L209 198H301 M166 590H296"/>
    <path class="branch" d="M166 387L210 457H310L245 522H166"/>
    ${stops.map(([x,y,name,d])=>`<a href="#day${d}" aria-label="${name} 第${d}天"><circle cx="${x}" cy="${y}" r="6"/><text x="${x}" y="${y-16}">${name}</text></a>`).join("")}
    </svg><div>${days.map((d,i)=>`<a href="#day${i+1}"><small>08.${13+i}</small>${d.place}</a>`).join("")}</div>`;

  const plans = $("#plans");
  plans.innerHTML = archive;
  $$(".detail").forEach((plan,i)=>{
    const schedule = $$("#chapters .schedule")[i];
    for (const sel of [".day-meta",".day-maps",".timeline"]) {
      const part = plan.querySelector(sel);
      if (part) schedule.append(part.cloneNode(true));
    }
  });
  [...plans.children].forEach((section,i)=>{
    const details = document.createElement("details");
    const label = ["住宿概要","交通與車次備忘","行前準備與預訂","地圖與地址","原訂七日總表","逐日計畫與參考照片","原訂美食與體驗"][i];
    details.innerHTML = `<summary>${label}</summary>`;
    section.replaceWith(details);
    details.append(section);
  });
  restoreArchive(showStatus, addresses);

  function navigate(scroll=true) {
    const hash = location.hash.slice(1);
    const match = /^day([1-7])$/.exec(hash);
    if (match || !$("#chapters article:not([hidden])")) {
      const day = match ? +match[1] : 1;
      $$("#chapters article").forEach((article,i)=>article.hidden=i+1!==day);
      $$("#days a").forEach((a,i)=>a.setAttribute("aria-current",i+1===day?"true":"false"));
    }
    const target = document.getElementById(hash);
    if (target && scroll) {
      for(let node=target;node;node=node.parentElement) if(node.tagName==="DETAILS") node.open=true;
      (match ? $("#days") : target).scrollIntoView();
    }
  }
  const menu = $("#menu");
  function toggle(open) {
    $("#links").classList.toggle("open",open);
    menu.setAttribute("aria-expanded",String(open));
  }
  menu.onclick = () => toggle(menu.getAttribute("aria-expanded")!=="true");
  document.addEventListener("keydown",e=>{if(e.key==="Escape") toggle(false);});
  document.addEventListener("click",e=>{
    if (!menu.contains(e.target)) toggle(false);
    const link = e.target.closest("a");
    if (link?.dataset.day || link?.hasAttribute("data-meals")) {
      date.value = link.dataset.day || "";
      topic.value = link.dataset.day ? "" : "美食";
      filter();
    }
    if (link?.hash && link.hash===location.hash) navigate();
    const tile = e.target.closest(".tile");
    if (!tile) return;
    const p = all[tile.dataset.id];
    const list = tile.closest("#gallery") ? filtered : tile.closest("#meals") ? meals : days[p.day-1].pictures;
    openViewer(list,list.indexOf(p));
  });
  window.addEventListener("hashchange",()=>navigate());
  navigate();
  photos.watch($("#reader"));
  setupOffline(assets);
  $("#print").onclick = async () => {
    const button = $("#print");
    button.disabled = true;
    button.textContent = "準備七日照片中…";
    const imgs = $$("#chapters img");
    await Promise.all(imgs.map(photos.load));
    button.disabled = false;
    button.textContent = "列印紀念冊 / 儲存 PDF";
    if (imgs.some(img=>!img.naturalWidth)) return showStatus("部分照片尚未載入，請連線後重試。");
    window.print();
  };
}

function setupOffline(assets) {
  const button = $("#download");
  const files = Object.values(assets).flatMap(a=>[a.small,a.full]);
  const label = `下載完整離線包 · ${(totalBytes/1e6).toFixed(1)} MB`;
  button.textContent = label;
  button.onclick = async () => {
    button.disabled = true;
    try {
      if (!navigator.serviceWorker?.controller) throw Error("not ready");
      const cache = await caches.open("tohoku-ryoei-"+release);
      let done=0;
      const queue = [...files];
      async function worker() {
        while(queue.length) {
          const file = queue.shift();
          if (!await cache.match(file)) {
            const res = await fetch(file,{signal:AbortSignal.timeout(45000)});
            if (!res.ok) throw Error(file);
            await cache.put(file,res);
          }
          button.textContent = `儲存中　${++done} / ${files.length}`;
        }
      }
      await Promise.allSettled(Array.from({length:5},worker));
      if (done!==files.length) throw Error("incomplete");
      $("#offline").textContent = "本版旅記與照片已儲存在此裝置，離線時也能翻閱。外部地圖與連結仍需網路。";
    } catch {
      $("#offline").textContent = "尚未完成。請確認連線、裝置空間與瀏覽器離線支援，再試一次。";
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  };
}
