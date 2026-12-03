(async () => {
  const status = document.querySelector('.notice');
  const pages = ["../review-01/part-01.bin", "../review-01/part-02.bin", "../review-01/part-03.bin", "../review-01/part-04.bin", "../review-01/part-05.bin", "../review-01/part-06.bin", "../review-01/part-07.bin", "../review-01/part-08.bin", "../review-01/part-09.bin", "../review-01/part-10.bin", "../review-01/part-11.bin", "../review-01/part-12.bin", "../review-01/part-13.bin", "../review-01/part-14.bin", "../review-01/part-15.bin", "../review-01/part-16.bin", "../review-01/part-17.bin", "../review-01/part-18.bin", "../review-01/part-19.bin", "../review-01/part-20.bin", "../review-01/part-21.bin", "../review-01/part-22.bin"];
  const earlierArtwork = ["../review-05/part-01.bin","../review-05/part-02.bin","../review-05/part-03.bin","../review-05/part-04.bin","../review-05/part-05.bin","../review-05/part-06.bin","../review-05/part-07.bin","../review-05/part-08.bin","../review-05/part-09.bin","../review-05/part-10.bin","../review-05/part-11.bin"];
  const outdoorsArtwork = ["../review-06/part-01.bin","../review-06/part-02.bin","../review-06/part-03.bin","../review-06/part-04.bin","../review-06/part-05.bin","../review-06/part-06.bin"];
  const revisionPages = ["story.bin"];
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
    let source, earlier, outdoors, revision;
    try {
      [source, earlier, outdoors, revision] = await Promise.all([readBundle(pages),readBundle(earlierArtwork),readBundle(outdoorsArtwork),readBundle(revisionPages)]);
    } catch(error) {
      if (error.name === 'OperationError') { showLocked(); return; }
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
    readAssets(source);
    readAssets(earlier);
    readAssets(outdoors);
    const {plan} = readAssets(revision);
    if (!media[plan.audioSrc] || plan.shots.some(shot=>!media[shot.image])) throw Error('A storyboard image or the soundtrack did not load.');
    window.boardPlan = plan;
    window.boardMedia = media;
    const editor = document.createElement('script');
    editor.src = '../review-05/editor.js';
    editor.addEventListener('error', () => { status.textContent = 'The review player could not load. Reload to retry.'; });
    document.body.append(editor);
  } catch (error) {
    status.textContent = error.message;
  }
})();
