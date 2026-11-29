(async () => {
  try {
    const fragment=location.hash.slice(1);
    if(!fragment)throw Error('Open the private storyboard link from your chat.');
    const bytes=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
    const key=await crypto.subtle.importKey('raw',bytes(fragment.replace(/-/g,'+').replace(/_/g,'/')),'AES-GCM',false,['decrypt']);
    async function decryptParts(files){
      const parts=await Promise.all(files.map(async route=>{
        const r=await fetch(route+'?v=5');
        if(!r.ok)throw Error('Storyboard media unavailable.');
        return new Uint8Array(await r.arrayBuffer());
      }));
      const sealed=new Uint8Array(parts.reduce((total,part)=>total+part.length,0));
      let offset=0;
      for(const part of parts){sealed.set(part,offset);offset+=part.length;}
      return await crypto.subtle.decrypt({name:'AES-GCM',iv:sealed.subarray(0,12)},key,sealed.subarray(12));
    }
    const [board,audio]=await Promise.all([decryptParts(["board-01.bin", "board-02.bin", "board-03.bin", "board-04.bin", "board-05.bin", "board-06.bin", "board-07.bin", "board-08.bin"]),decryptParts(["song-01.bin", "song-02.bin", "song-03.bin", "song-04.bin", "song-05.bin", "song-06.bin", "song-07.bin", "song-08.bin"])]);
    const length=new DataView(board).getUint32(0,true);
    const {plan,assets}=JSON.parse(new TextDecoder().decode(new Uint8Array(board,4,length)));
    window.boardPlan=plan;
    window.boardMedia=Object.create(null);
    let offset=4+length;
    for(const [path,size] of assets){
      window.boardMedia[path]=URL.createObjectURL(new Blob([new Uint8Array(board,offset,size)],{type:'image/webp'}));
      offset+=size;
    }
    window.boardMedia[plan.audioSrc]=URL.createObjectURL(new Blob([audio],{type:'audio/mpeg'}));
    const script=document.createElement('script');
    script.src='../../editor.js';
    document.body.append(script);
  }catch(error){
    document.querySelector('#title').textContent='Private storyboard';
    document.querySelector('.notice').textContent='Open the private storyboard link from your chat.';
    document.querySelector('#addTop').hidden=true;
  }
})();
