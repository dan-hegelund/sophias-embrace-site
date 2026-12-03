(async () => {
  const status = document.querySelector('.notice');
  const revisionPages = ["part-01.bin","part-02.bin","part-03.bin","part-04.bin","part-05.bin","part-06.bin","part-07.bin","part-08.bin","part-09.bin","part-10.bin","part-11.bin","part-12.bin","part-13.bin","part-14.bin","part-15.bin","part-16.bin","part-17.bin","part-18.bin","part-19.bin","part-20.bin","part-21.bin","part-22.bin","part-23.bin","part-24.bin","part-25.bin","part-26.bin","part-27.bin","part-28.bin","part-29.bin","part-30.bin","part-31.bin"];
  function showLocked() {
    document.querySelector('#title').textContent = 'Private storyboard';
    status.textContent = 'Open the private review link from your chat.';
    document.querySelector('#addTop').hidden = true;
  }
  if (!/^#[A-Za-z0-9_-]{43}$/.test(location.hash)) {
    showLocked();
    return;
  }
  const encoded = location.hash.slice(1).replace(/-/g, '+').replace(/_/g, '/') + '=';
  status.textContent = 'Loading soundtrack and storyboard…';
  try {
    const key = await crypto.subtle.importKey('raw', Uint8Array.from(atob(encoded), c => c.charCodeAt(0)),
      'AES-GCM', false, ['decrypt']);
    async function readBundle(urls) {
      const parts = await Promise.all(urls.map(async url => {
        const response = await fetch(url);
        if (!response.ok) throw Error('A review file is unavailable. Reload this private link to retry.');
        return new Uint8Array(await response.arrayBuffer());
      }));
      const joined = new Uint8Array(parts.reduce((total, p) => total + p.byteLength, 0));
      let at = 0;
      for (const part of parts) { joined.set(part, at); at += part.byteLength; }
      return crypto.subtle.decrypt({name:'AES-GCM', iv:joined.subarray(0,12)}, key, joined.subarray(12));
    }
    let revision;
    try { revision = await readBundle(revisionPages); }
    catch(error) {
      if(error.name === 'OperationError'){ showLocked(); return; }
      throw error;
    }
    const media = Object.create(null);
    function readAssets(bundle) {
      const size = new DataView(bundle).getUint32(0,true);
      const header = JSON.parse(new TextDecoder().decode(new Uint8Array(bundle,4,size)));
      let at = 4+size;
      for (const [name,mime,length] of header.assets) {
        media[name] = URL.createObjectURL(new Blob([new Uint8Array(bundle,at,length)],{type:mime}));
        at += length;
      }
      if (at !== bundle.byteLength) throw Error('The storyboard bundle is incomplete.');
      return header;
    }
    const {plan} = readAssets(revision);
    if (!media[plan.audioSrc] || plan.shots.some(shot=>!media[shot.image])) throw Error('A storyboard image or the soundtrack did not load.');
    window.boardPlan = plan;
    window.boardMedia = media;
    const editor = document.createElement('script');
    editor.src = 'editor.js';
    editor.addEventListener('error', () => { status.textContent = 'The review player could not load. Reload to retry.'; });
    document.body.append(editor);
  } catch (error) {
    status.textContent = error.message;
  }
})();
