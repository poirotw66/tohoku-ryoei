function makePhotos(assets) {
  const previews = new Map();
  async function read(file, size) {
    const response = await fetch(assets[file][size]);
    if (!response.ok) throw Error("Photo unavailable");
    const data = await decrypt(new Uint8Array(await response.arrayBuffer()));
    return URL.createObjectURL(new Blob([data],{type:file.endsWith(".jpg") && size==="full" ? "image/jpeg" : "image/webp"}));
  }
  const pending = new WeakMap();
  function load(img) {
    if (!pending.has(img)) pending.set(img, display(img).finally(() => pending.delete(img)));
    return pending.get(img);
  }
  async function display(img) {
    if (img.naturalWidth) return;
    const file = img.dataset.file;
    const size = img.dataset.size || "small";
    const id = file + size;
    try {
      if (!previews.has(id)) previews.set(id,read(file,size));
      img.src = await previews.get(id);
      await img.decode();
      img.classList.add("ready");
      img.closest(".unavailable")?.classList.remove("unavailable");
    } catch {
      previews.delete(id);
      img.removeAttribute("src");
      img.parentElement?.classList.add("unavailable");
    }
  }
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) if (isIntersecting) {
      observer.unobserve(target);
      load(target);
    }
  },{rootMargin:"450px"});
  function watch(scope) {
    scope.querySelectorAll("img[data-file]:not([src])").forEach(img => observer.observe(img));
  }
  window.addEventListener("online",() => watch(document));
  return {read,watch,load};
}

function makeViewer(photos) {
  const dialog = $("#viewer"), stage = $("#stage");
  let list, index, timer, currentURL, sequence = 0;
  let scale = 1, x = 0, y = 0, start;
  function transform(value, dx=0, dy=0) {
    scale = Math.max(1,Math.min(5,value));
    const limit = length => length * (scale - 1) / 2;
    const clamp = (n,max) => Math.max(-max,Math.min(max,n));
    x = clamp(dx,limit(stage.clientWidth));
    y = clamp(dy,limit(stage.clientHeight));
    const img = stage.querySelector("img");
    if (img) img.style.transform = `translate(${x}px,${y}px) scale(${scale}) rotate(${img.classList.contains("turn-left") ? -90 : 0}deg)`;
    $("#zoom").textContent = scale > 1 ? "還原" : "放大";
  }
  function autoplay(on) {
    clearInterval(timer);
    timer = on ? setInterval(() => move(1),5000) : null;
    $("#auto").textContent = on ? "暫停" : "播放";
  }
  async function move(delta) {
    const seq = ++sequence;
    index = (index + delta + list.length) % list.length;
    const p = list[index];
    $("#position").textContent = `${index+1} / ${list.length}`;
    $("#caption").textContent = `8.${12+p.day}　${p.caption}`;
    URL.revokeObjectURL(currentURL);
    stage.textContent = "讀取中…";
    transform(1);
    try {
      const url = await photos.read(p.file,"full");
      if (seq !== sequence) return URL.revokeObjectURL(url);
      currentURL = url;
      const img = new Image();
      img.alt = p.alt;
      img.classList.toggle("turn-left", !!p.turnLeft);
      img.src = url;
      await img.decode();
      if (seq === sequence) stage.replaceChildren(img);
    } catch {
      if (seq !== sequence) return;
      autoplay(false);
      stage.innerHTML = "<button>相片未載入，點此重試</button>";
      stage.firstChild.onclick = () => move(0);
    }
  }
  $("#auto").onclick = () => autoplay(!timer);
  $("#back").onclick = () => move(-1);
  $("#next").onclick = () => move(1);
  $("#close").onclick = () => dialog.close();
  $("#zoom").onclick = stage.ondblclick = () => {autoplay(false); transform(scale>1?1:2);};
  dialog.onkeydown = e => {
    if (e.key === "ArrowRight") move(1);
    if (e.key === "ArrowLeft") move(-1);
  };
  dialog.onclose = () => {
    sequence++;
    autoplay(false);
    URL.revokeObjectURL(currentURL);
    stage.replaceChildren();
  };
  const distance = ([a,b]) => b ? Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY) : 0;
  stage.ontouchstart = e => {
    autoplay(false);
    const t = e.touches[0];
    start = {left:t.clientX,top:t.clientY,d:distance(e.touches),scale,x,y};
  };
  stage.ontouchmove = e => {
    if (!start) return;
    const t = e.touches[0];
    if (start.d && e.touches.length===2) transform(start.scale*distance(e.touches)/start.d);
    else if (!start.d && scale>1) transform(scale,start.x+t.clientX-start.left,start.y+t.clientY-start.top);
  };
  stage.ontouchend = e => {
    if (!start) return;
    const t = e.changedTouches[0], dx = t.clientX-start.left;
    if (!start.d && scale===1 && Math.abs(dx)>50 && Math.abs(dx)>Math.abs(t.clientY-start.top)) move(dx<0?1:-1);
    start = null;
  };
  let drag;
  stage.onpointerdown = e => {
    if (e.pointerType==="mouse" && scale>1) {
      e.preventDefault();
      stage.setPointerCapture(e.pointerId);
      drag = [e.clientX-x,e.clientY-y];
    }
  };
  stage.onpointermove = e => {if(drag) transform(scale,e.clientX-drag[0],e.clientY-drag[1]);};
  stage.onlostpointercapture = () => drag=null;
  return (items, first=0, play=false) => {
    list = items;
    index = first;
    dialog.showModal();
    move(0);
    autoplay(play);
  };
}
