'use strict';
const $=id=>document.getElementById(id), app=$('app'),stage=$('stage'),photo=$('photo'),content=$('content'),modal=$('panel'),music=$('music');
const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const sets=['deck'];
const worlds=[
 ['Iona','Great Britain','iona','Rhegos','A sail tears in the wind. In the market, Rhegos finds the woman who made it.','The harbor','From the observation deck of Rhema, Rhegos sees a sailmaker looking at the torn canvas. He comes down to walk beside her.','I Wish You Knew · The sail','The harbor','iona.jpg','iona'],
 ['St. Zemlya','Neo-Orthodox Imperium','station','Alexey Bulgakov','A city built on the dignity of human work. A theologian about to hear a machine speak.','The promise of Zemlya','At St. John’s Seminary, Alexey has an answer for anyone who asks if a machine can think. Then he opens a box.','The Prophet and the Machines','Winter above the Empire','alexey.webp','st-zemlya'],
 ['Tokyo','Symbiotic Collective','ferry','Sophia','The ferry is running again. From the bank, a boy watches the lights cross the river.','The lantern crossing','Alexey knows one face of Sophia. In each realm she wears another. What makes her the same person?','I Wish You Knew · The ferry','The Lantern Ferry','sophia.webp','tokyo'],
 ['Gem','Village of Gem','gem','Mr. Tang','A man stops in a field. Far above him, someone is watching.','The broken furrow','The plough has struck a stone. Tang looks down at the broken line in the earth. Rhegos is about to walk beside him.','I Wish You Knew','Tang’s field','tang.jpg','']
];
const notes=[
 'After the fall of London, Iona became a capital. The abbey and the harbor belong to a civilization where an ancient dragon can be built from thousands of moving parts.',
 'Nevin Zemlya offered people a way back to the work machines had taken from them. His city still bears his name. At the museum, golden eagles guard the entrance.',
 'Humans and machines share the same city. From the corporate towers to the homes along the canals, the comforts of the future are far from equally shared.',
 'Shared work and shared meals hold the village together. A repaired plough means something here. Tomorrow there will be another row to turn.'
];
const base='https://sophiasembrace.com/',yt='https://www.youtube.com/watch?v=';
const btn=(name,key,val,cls='')=>'<button class="'+cls+'" data-'+key+'="'+val+'">'+name+'</button>';
const link=(text,url,cls='')=>'<a target="_blank" rel="noopener" class="'+cls+'" href="'+url+'">'+text+' ↗</a>';
let mode=0,realm=-1,sel=0,moving=!navigator.connection?.saveData&&!matchMedia('(prefers-reduced-motion: reduce)').matches,activeTrack=-1,busy=false,cut=0,cycle=0,timeout,hasPlayed=false;
const narrow=()=>app.clientWidth/app.clientHeight<1.01;
const choice=i=>btn(worlds[i][0],'visit',i);
const openBtn=(text,type,cls='')=>btn(text,'open',type,cls);
const label=(s)=>'<div class="eyebrow">'+s+'</div>';
const title=(over,s)=>'<div class="intro">'+label(over)+'<h1>'+s+'</h1></div>';
const actions=(a,b='')=>'<div class="actions">'+a+b+'</div>';
const startBtn=()=>'<a class="primary" href="#watch-e1">'+svg('play')+'Watch Episode 1</a>';
const backBtn=()=>btn(svg('back')+'Back to Rhema','go','home','backDeck');
const media=(k,loop=false)=>'<video muted playsinline '+(loop?'loop ':'')+'poster="rhema/v1/assets/'+k+'.jpg" src="rhema/v1/assets/'+k+'.mp4" preload="none" aria-hidden="true"></video>';
function portal(i,x,y,d,opts={}){
 const [name,,k]=worlds[i];
 return '<button aria-label="'+(opts.bare&&mode>1?"Travel to ":"Enter ")+name+'" data-visit="'+i+'" class="lens '+(opts.cls||'')+'" style="--x:'+x+'%;--y:'+y+'%;--d:'+d+'px;--tilt:'+[-17,12,-11,16][i]+'deg"><span class="bowl"><img alt="" src="rhema/v1/assets/'+k+'.jpg">'+media(k,true)+'<canvas></canvas><span class="glass"></span><span class="orbit"></span></span>'+(opts.bare?'':'<span class="name">'+name+'</span>')+'</button>'
}
function arrange(){
 const w=app.clientWidth,h=app.clientHeight,s=Math.min(w,h*1.78),mobile=narrow();
 const d=Math.min(w*.166,h*.247);
 const abs=(xx,yy)=>[50+(xx-.5)*Math.max(100,h*1.778/w*100),50+(yy-.5)*Math.max(100,w/1.778/h*100)];
 let rings='';
 if(mode===0){
  let locs=mobile?[[17,42,1],[21,62,.77],[83,42,1],[79,62,.77]]:[[13.3,44,1],[32,54,.78],[86.7,44,1],[68,54,.78]];
  rings=locs.map(([x,y,scale],i)=>portal(i,x,y,scale*(mobile?Math.min(w*.242,h*.13):d),{cls:'reflected'})).join('')
 }
 stage.innerHTML=rings;window.SE?.apply(stage);lenses.bind(stage,moving&&!modal.open&&!app.classList.contains('inFilm'))
}
function still(k){
 photo.innerHTML='<img src="rhema/v1/assets/'+k+'.jpg" alt="">';
}
function compose(){
 if(realm>=0)return;
 app.dataset.design=mode;app.classList.remove('world','inFilm','travel');
 $('deckname').textContent='The great window';$('sceneAction').innerHTML='<span>↻</span> Play scene';
  content.innerHTML=title('Aboard Rhema','The Observation Deck')+'<div class="invite"><p class="invitation">Choose a sphere to step into the story.</p>'+actions(startBtn(),openBtn('Explore the world','guide','secondary'))+'</div>'
 arrange();syncSound()
}
function home(k=mode){
 clearTimeout(timeout);cycle++;busy=false;cut++;realm=-1;window.SE?.place(-1);mode=k;sel=k===2?3:0;still(sets[mode]);compose();
 if(!hasPlayed&&moving&&mode===0){
  hasPlayed=true;photo.innerHTML=media('deck').replace("deck.jpg","arrival.jpg");
  const v=photo.firstElementChild;v.muted=true;v.play().catch(()=>{if(photo.firstElementChild===v)still('deck')})
 }
}
function playScene(toGem=false){
 if(busy)return;
 const dest=toGem?3:-1,key=toGem?'glass':sets[mode],id=++cut;
 if(app.classList.contains('inFilm')){const done=photo.querySelector('video')?.onended; if(done)done();else home(mode);return}
 if(!moving&&toGem)return enter(3);
 app.classList.add('inFilm');lenses.stop();$('sceneAction').textContent=window.SE?.t('Skip scene →')||'Skip scene →';
 photo.innerHTML=media(key);
 const v=photo.firstElementChild;v.muted=true;
 const finish=()=>{if(cut!==id)return;cut++;if(dest===3){app.classList.remove('inFilm');enter(3)}else{still(sets[mode]);compose()}};
 v.onended=finish;v.onerror=finish;v.play().catch(finish)
}
function enter(i,from){
 if(busy)return;
 if(modal.open)modal.close();
 window.scrollTo({top:0,behavior:'instant'});
 const source=from?.closest('.lens')||stage.querySelector('[data-visit="'+i+'"]');
 const r=source?.getBoundingClientRect(),x=r?r.left+r.width/2:app.clientWidth/2,y=r?r.top+r.height/2:app.clientHeight/2;
 const w=worlds[i],id=++cycle;
 busy=true;cut++;app.classList.remove('inFilm');app.classList.add('travel');
 let portal=document.createElement('div');portal.className='flight';portal.innerHTML=media(w[2]);app.appendChild(portal);
 const v=portal.querySelector('video');v.muted=true;if(moving)v.play().catch(()=>{});
 const amount=Math.hypot(app.clientWidth,app.clientHeight),radius=r?r.width/2:12;
 const masking=(a,b,c)=>'circle('+c+'px at '+a+'px '+b+'px)';
 const anim=portal.animate([{clipPath:masking(x,y,radius),filter:'brightness(1.4)'},{clipPath:masking(app.clientWidth/2,app.clientHeight/2,amount*.55),filter:'brightness(1)'}],{duration:moving?990:1,easing:'cubic-bezier(.55,0,.16,1)',fill:'forwards'});
 anim.finished.then(()=>{
  if(cycle!==id){portal.remove();return}
  realm=i;window.SE?.place(i);busy=false;lenses.bind(document.createElement('div'),false);stage.replaceChildren();photo.replaceChildren(v);portal.remove();
  app.classList.remove('travel');app.classList.add('world');
  const who=['Rhegos','Alexey','Sophia','Mr. Tang'][i];
  content.innerHTML=backBtn()+'<div class="placeCopy">'+title(w[1],w[0])+'<p>'+w[4]+'</p>'+actions(openBtn('Meet '+who,'person','primary'),openBtn('Local lore','lore','secondary'))+'<div class="strip">'+openBtn('Watch','story')+openBtn('Listen','music')+openBtn(i===3?'Other places':i===0?'The dragon':'View art',i===3?'guide':i===0?'dragon':'painting')+'</div></div>';
  $('deckname').textContent=w[1];$('sceneAction').innerHTML='<span>↻</span> Replay';
  $('motion').disabled=false;syncSound();content.querySelector('h1').tabIndex=-1;content.querySelector('h1').focus({preventScroll:true});
 })
}
function syncSound(){
 $('sound').classList.toggle('live',!music.paused);$('audioName').textContent=music.paused?'Sound off':'Sound on';
 $('sound').setAttribute('aria-label',music.paused?'Play soundtrack':'Pause soundtrack');
 $('motion').textContent=moving?'Ⅱ':'▷';
 $('motion').title=moving?'Pause motion':'Resume motion';$('motion').setAttribute('aria-label',$('motion').title);
 document.querySelectorAll('[data-music]').forEach(b=>b.innerHTML=(!music.paused&&+b.dataset.music===activeTrack?'Ⅱ Pause':'▶ Listen'));
 for (const el of [content,app.querySelector('header'),app.querySelector('footer'),modal])window.SE?.apply(el)
}
function hear(i){
 const idx=Math.min(i,2);
 if(idx===activeTrack&&!music.paused)music.pause();
 else{
  if(idx!==activeTrack){activeTrack=idx;music.src=idx===0?'rhema/v1/assets/market.m4a':'rhema/v1/assets/music'+idx+'.m4a'}
  music.play().catch(syncSound)
 }
}
music.onplay=music.onpause=music.onended=syncSound;
function sheet(type,i=realm<0?(mode<2?0:sel):realm){
 const w=worlds[i],story=openBtn('Watch the story','story:'+i),visit=btn('Visit '+w[0],'visit',i),meet=openBtn('Meet '+w[3],'person:'+i),art=openBtn(w[8],'painting:'+i),lore=openBtn('Local lore','lore:'+i),listen=btn('Listen','music',Math.min(i,2)),ep=[6,4,6,6][i],pic=name=>'<img class="still" alt="" src="rhema/v1/assets/'+name+'">';
 let lead='',heading='',body='',mediaBlock='',links='',more='';
 const row=(s)=>'<div class="row">'+s+'</div>';
 const songRow=j=>row('<span>'+worlds[j][7]+'</span>'+btn('Listen','music',j)+btn('Visit '+worlds[j][0],'visit',j));
 const primary=window.SE?.preferred?2:1;
 const entry=n=>link('▶ '+films[n][0],yt+films[n][primary])+link(primary===2?'Original':'Subtitled',yt+films[n][3-primary])+(films[n][3]?link('Commentary',yt+films[n][3]):'');
 switch(type){
 case 'guide':heading='Choose a path';lead='The observation deck';body='Rhegos sees the lives below through glass spheres. Travel to a place, meet someone, or discover a story.';
 more=worlds.map((a,k)=>row('<img class="mini" alt="" src="rhema/v1/assets/'+a[2]+'.jpg">'+choice(k)+openBtn(a[3],'person:'+k)+openBtn('Lore','lore:'+k))).join('');links=link('World guide',base+'world/')+link('Meet Rhegos · Episode 7',yt+films[6][primary]);break;
 case 'art':lead='The gallery';heading='Fine art';more='<div class="gallery">'+[1,2].map(k=>openBtn(pic('art'+k+'.jpg')+worlds[k][8],'painting:'+k)).join('')+'</div>';links=link('A Quiet Friend',base+'art/#a-quiet-friend')+link('One More Song',base+'art/#one-more-song')+link('The Eclipse',base+'art/#the-eclipse')+link('You were always loved',base+'art/#always-loved')+link('Full gallery',base+'art/');break;
 case 'music':lead='Original music';heading='Listen as you explore';body='Close this panel to keep listening. Each selection plays for 22 seconds.';more=[0,1,2].map(songRow).join('');links=link('Sophia’s Embrace on Spotify','https://open.spotify.com/artist/7qrsdbpyh0qtLHlfTKz4ru');break;
 case 'painting':lead=w[0]+' · Fine art';heading=w[8];mediaBlock=pic(i<3?'art'+i+'.jpg':'gem.jpg');links=(i===2?link('The Lantern Ferry',base+'art/#the-lantern-ferry'):'')+visit+meet+story+listen;break;
 case 'story':lead=w[0]+' · Film';heading=films[ep][0];body=w[4];links=entry(ep)+meet+visit+(ep===8?'':'<a href="#watch">All episodes ↓</a>');break;
 case 'person':lead=w[0]+' · '+w[1];heading=w[3];body=w[6];mediaBlock=i===0||i===3?media(i===0?'iona':'tang'):pic(w[9]);links=story+visit+lore+(i===0?openBtn('See the dragon','dragon'):i<3?art:'')+listen;break;
 case 'lore':lead=w[0]+' · '+w[1];heading=w[5];body=notes[i];mediaBlock=pic(['britain.webp','imperium.webp','collective.webp','gem.jpg'][i]);links=visit+meet+story+(i===0?openBtn('See the dragon','dragon'):'')+(w[10]?link('Read more',base+'world/places/#'+w[10]):'');break;
 case 'dragon':lead='Project Morrigan';heading='Mark VII';body='When the dragon lands, watch its wings fold. What looks alive is a flight of drones.';mediaBlock=pic('dragon.webp');links=choice(0)+entry(0);break;
 default:return
 }
 lenses.stop();photo.querySelector('video')?.pause();
 $('pane').innerHTML=mediaBlock+'<div class="pad"><small>'+lead+'</small><h2 id="paneltitle">'+heading+'</h2>'+(body?'<p>'+body+'</p>':'')+more+'<div class="links">'+links+'</div></div>';
 modal.className=type;if(!modal.open)modal.showModal();modal.scrollTop=0;$('x').focus({preventScroll:true});syncSound();
 let v=$('pane').querySelector('video[muted]');if(v&&moving){v.muted=true;v.play().catch(()=>{})}
}
modal.onclose=()=>{$('pane').replaceChildren();checkVisibility()};
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b){if(e.target===modal)modal.close();return}
 const d=b.dataset;
 if(b.tagName==='A'){if(b.hreflang)return;if(modal.open)modal.close();if(!b.hash||b.origin!==location.origin)music.pause();if(b.hash==='#main')home();return}
 if(b.id==='x')modal.close();
 else if(b.id==='sound'){if(music.paused)hear(realm>=0?realm:mode<2?2:sel);else music.pause()}
 else if(b.id==='motion'){
  moving=!moving;syncSound();lenses.start(moving&&!app.classList.contains('inFilm'));
  let v=photo.querySelector('video');if(v&&!v.ended){if(moving)v.play().catch(()=>{});else v.pause()}
 }else if(b.id==='sceneAction'){
  if(realm!==-1){const v=photo.querySelector('video');v.currentTime=0;v.play().catch(()=>{})}
  else if(mode===2&&!app.classList.contains('inFilm')){sel=3;compose();playScene(true)}
  else playScene()
 }
 else if(d.go)home();
 else if(d.visit!==undefined){if(+d.visit===3&&b.classList.contains('lens')&&mode===0)playScene(true);else enter(+d.visit,b)}
 else if(d.open){let [a,k]=d.open.split(':');sheet(a,k==null?undefined:+k)}
 else if(d.music!==undefined)hear(+d.music);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!modal.open&&!e.defaultPrevented&&(realm>=0||busy||app.classList.contains('inFilm')))home()
});
let debounce;addEventListener('resize',()=>{clearTimeout(debounce);debounce=setTimeout(()=>{if(realm<0&&!busy)arrange()},90)});
home();
const initialPlace=location.hash.match(/^#place-([0-3])$/);
if(initialPlace)enter(+initialPlace[1]);
function checkVisibility(){
 const visible=!document.hidden&&app.getBoundingClientRect().bottom>0&&!modal.open;
 const v=photo.querySelector('video');
 if(!visible){lenses.stop();v?.pause()}
 else if(moving&&!busy){
  if(realm<0&&!app.classList.contains('inFilm'))lenses.start(true);
  if(v&&!v.ended)v.play().catch(()=>{})
 }
}
new IntersectionObserver(checkVisibility).observe(app);
document.addEventListener('visibilitychange',checkVisibility);
