(async () => {
  const status=document.querySelector('.notice');
  try{
    const fragment=location.hash.slice(1);
    if(!fragment)throw Error('Private link required');
    status.textContent='Loading the 5:30 soundtrack and storyboard images…';
    const bytes=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
    const key=await crypto.subtle.importKey('raw',bytes(fragment.replace(/-/g,'+').replace(/_/g,'/')),'AES-GCM',false,['decrypt']);
    async function open(files){
      const parts=await Promise.all(files.map(async route=>{
        const r=await fetch(route);
        if(!r.ok)throw Error('Storyboard media unavailable');
        return new Uint8Array(await r.arrayBuffer());
      }));
      const sealed=new Uint8Array(parts.reduce((total,piece)=>total+piece.byteLength,0));
      let offset=0;
      for(const piece of parts){sealed.set(piece,offset);offset+=piece.byteLength;}
      return crypto.subtle.decrypt({name:'AES-GCM',iv:sealed.subarray(0,12)},key,sealed.subarray(12));
    }
    const [base,revision,technology,crowds,robots,production,celebration,perspective,ensemble,audio]=await Promise.all([open(["../review-05/board-01.bin?v=5", "../review-05/board-02.bin?v=5", "../review-05/board-03.bin?v=5", "../review-05/board-04.bin?v=5", "../review-05/board-05.bin?v=5", "../review-05/board-06.bin?v=5", "../review-05/board-07.bin?v=5", "../review-05/board-08.bin?v=5"]),open(["../review-06/review-01.bin?v=6", "../review-06/review-02.bin?v=6"]),open(["../review-07/technology.bin?v=7"]),open(["../review-08/crowds-01.bin?v=8", "../review-08/crowds-02.bin?v=8", "../review-08/crowds-03.bin?v=8", "../review-08/crowds-04.bin?v=8", "../review-08/crowds-05.bin?v=8", "../review-08/crowds-06.bin?v=8", "../review-08/crowds-07.bin?v=8", "../review-08/crowds-08.bin?v=8", "../review-08/crowds-09.bin?v=8"]),open(["../review-09/robots-01.bin?v=9", "../review-09/robots-02.bin?v=9", "../review-09/robots-03.bin?v=9", "../review-09/robots-04.bin?v=9", "../review-09/robots-05.bin?v=9", "../review-09/robots-06.bin?v=9", "../review-09/robots-07.bin?v=9", "../review-09/robots-08.bin?v=9", "../review-09/robots-09.bin?v=9"]),open(["../review-10/production-01.bin?v=10", "../review-10/production-02.bin?v=10", "../review-10/production-03.bin?v=10"]),open(["../review-12/celebration-01.bin?v=12", "../review-12/celebration-02.bin?v=12", "../review-12/celebration-03.bin?v=12"]),open(["../review-13/perspective.bin?v=13"]),open(["ensemble.bin?v=14"]),open(["../review-05/song-01.bin?v=5", "../review-05/song-02.bin?v=5", "../review-05/song-03.bin?v=5", "../review-05/song-04.bin?v=5", "../review-05/song-05.bin?v=5", "../review-05/song-06.bin?v=5", "../review-05/song-07.bin?v=5", "../review-05/song-08.bin?v=5"])]);
    const images=new Map();
    function read(board){
      const size=new DataView(board).getUint32(0,true);
      const {plan,assets}=JSON.parse(new TextDecoder().decode(new Uint8Array(board,4,size)));
      let offset=4+size;
      for(const [path,length] of assets){
        images.set(path,new Uint8Array(board,offset,length));
        offset+=length;
      }
      return plan;
    }
    read(base);
    read(revision);
    read(technology);
    read(crowds);
    read(robots);
    read(production);
    read(celebration);
    read(perspective);
    const plan=read(ensemble);
    window.boardPlan=plan;
    window.boardMedia=Object.create(null);
    for(const path of new Set(plan.shots.map(s=>s.image))){
      if(!images.has(path))throw Error('Missing storyboard image');
      window.boardMedia[path]=URL.createObjectURL(new Blob([images.get(path)],{type:'image/webp'}));
    }
    window.boardMedia[plan.audioSrc]=URL.createObjectURL(new Blob([audio],{type:'audio/mpeg'}));
    const script=document.createElement('script');
    script.src='../../editor.js';
    document.body.append(script);
  }catch(error){
    document.querySelector('#title').textContent='Private storyboard';
    status.textContent='Open the private storyboard link from your chat.';
    document.querySelector('#addTop').hidden=true;
  }
})();
