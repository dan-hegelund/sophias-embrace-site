(()=>{
  'use strict';
  const watch=document.getElementById('watch'), cinema=document.getElementById('cinema');
  const one=sel=>cinema.querySelector(sel), fallback=document.getElementById('watch-links');
  const list=one('.reels'), screen=one('.projection'), versions=one('.editions');
  const categories=[...one('.categories').children], [prev,next]=one('.stepper').children;
  const sound=document.getElementById('music');
  const groups=['Episode','Tutorial'], names=['Original','International','Commentary'];
  const getId=a=>new URL(a.href).searchParams.get('v');
  const library=[
    [...fallback.querySelectorAll('article')].map(a=>({name:a.querySelector('h3').textContent,ids:[...a.querySelectorAll('a')].map(getId)})),
    [...fallback.querySelectorAll('.watch-tutorial-list a')].map(a=>({name:a.firstChild.textContent.trim(),ids:[getId(a)]}))
  ];
  const label=(group,index)=>groups[group]+' '+String(index+1).padStart(2,'0');
  const ytOrigin='https://www.youtube-nocookie.com';
  let group=0,index=0,edition=0,browsing=0,frame;
  function pauseFilm(){
    frame?.contentWindow?.postMessage(JSON.stringify({event:'command',func:'pauseVideo',args:[]}),ytOrigin);
  }
  function browse(section){
    browsing=section;
    categories.forEach((button,k)=>button.setAttribute('aria-pressed',k===section));
    list.setAttribute('aria-label',groups[section]+'s');
    list.replaceChildren(...library[section].map((film,i)=>{
      const row=document.createElement('button');
      row.innerHTML='<img loading="lazy" alt=""><span><small></small></span>';
      const image=row.querySelector('img');
      image.onerror=()=>{image.onerror=null;image.src='rhema/v1/assets/deck.jpg'};
      image.src='https://i.ytimg.com/vi/'+film.ids[0]+'/mqdefault.jpg';
      row.querySelector('small').textContent=label(section,i);
      row.querySelector('span').append(film.name);
      row.onclick=()=>select(section,i,section||group?0:edition,true);
      return row;
    }));
    list.scrollTop=0;
    markCurrent();
  }
  function markCurrent(){
    for(const b of list.children)b.removeAttribute('aria-current');
    if(browsing!==group)return;
    const row=list.children[index];
    row.setAttribute('aria-current','true');
    const r=row.getBoundingClientRect(), box=list.getBoundingClientRect();
    if(r.bottom>box.bottom)list.scrollTop+=r.bottom-box.bottom;
    else if(r.top<box.top)list.scrollTop-=box.top-r.top;
  }
  function select(g,i,e,play=false){
    if(!library[g]?.[i])return;
    const film=library[g][i];
    group=g;index=i;edition=film.ids[e]?e:0;
    const id=film.ids[edition], title=label(g,i), labelText=g?'Tutorial':names[edition];
    const ytLink=one('.details a');
    ytLink.href='https://www.youtube.com/watch?v='+id;
    ytLink.setAttribute('aria-label','Watch '+film.name+' on YouTube');
    one('#film-number').textContent=title;
    one('#film-title').textContent=film.name;
    one('.details span').textContent=g?'Tutorial · English audio':[
      'English audio · No translated subtitles',
      'English audio · Japanese, Russian and Hindi subtitles',
      'Creator commentary · English narration'
    ][edition];
    prev.disabled=i===0;next.disabled=i===library[g].length-1;
    for(const [k,b] of [prev,next].entries())b.setAttribute('aria-label',(k?'Next ':'Previous ')+groups[g].toLowerCase());
    versions.hidden=!!g;
    [...versions.children].forEach((btn,k)=>{
      btn.hidden=!film.ids[k];btn.setAttribute('aria-pressed',k===edition);
    });
    if(play)sound.pause();
    const player=document.createElement('iframe');
    player.title=title+' · '+film.name+' · '+labelText;
    player.allow='autoplay; encrypted-media; picture-in-picture; fullscreen; web-share';
    player.allowFullscreen=true;
    player.referrerPolicy='strict-origin-when-cross-origin';
    screen.style.backgroundImage='url("https://i.ytimg.com/vi/'+id+'/hqdefault.jpg")';
    if(!play)player.loading='lazy';
    player.src=ytOrigin+'/embed/'+id+'?playsinline=1&rel=0&enablejsapi=1&origin='+encodeURIComponent(location.origin)+(play?'&autoplay=1':'');
    frame=player;
    screen.replaceChildren(player);
    markCurrent();
    if(play){
      history.replaceState(null,'','#watch-'+(g?'t':'e')+(i+1)+['','-sub','-commentary'][edition]);
      const r=screen.getBoundingClientRect();
      if(r.top<0||r.bottom>innerHeight){
        const start=innerHeight>r.height+152?watch:screen;
        start.scrollIntoView({block:'start'});
      }
    }
  }
  function route(){
    const m=location.hash.match(/^#watch-([et])(\d+)(?:-(sub|commentary))?$/);
    if(!m)return;
    const g=Number(m[1]==='t'), i=Number(m[2])-1;
    if(!library[g][i])return;
    browse(g);
    select(g,i,({sub:1,commentary:2})[m[3]]||0);
    watch.scrollIntoView({block:'start'});markCurrent();
  }
  categories.forEach((b,g)=>{
    b.querySelector('span').textContent=library[g].length;
    b.onclick=()=>browse(g);
  });
  names.forEach((name,k)=>{
    const b=document.createElement('button');
    b.textContent=name;b.onclick=()=>{if(edition!==k)select(group,index,k,true)};
    versions.append(b);
  });
  prev.onclick=()=>select(group,index-1,edition,true);
  next.onclick=()=>select(group,index+1,edition,true);
  browse(0);select(0,0,0);
  fallback.hidden=true;cinema.hidden=false;
  route();
  window.addEventListener('hashchange',route);
  window.addEventListener('resize',markCurrent);
  sound.addEventListener('play',pauseFilm);
  new IntersectionObserver(([entry])=>{if(entry.isIntersecting)sound.pause();else pauseFilm()}).observe(screen);
  document.addEventListener('click',event=>{
    const a=event.target.closest('a');
    if(!a||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    if(a.hash==='#main')pauseFilm();
    if(a.hash==='#watch')sound.pause();
    if(a.hash==='#watch-e1' && a.closest('#app')){
      event.preventDefault();browse(0);select(0,0,0,true);return;
    }
    if(!a.closest('#app,#panel'))return;
    const id=getId(a);
    if(!id)return;
    const n=library[0].findIndex(f=>f.ids.includes(id));
    if(n<0)return;
    event.preventDefault();browse(0);select(0,n,library[0][n].ids.indexOf(id),true);
    watch.scrollIntoView({block:'start'});markCurrent();
  });
})();
