(async () => {
  const status = document.querySelector('.notice');
  const pages = ["part-01.bin", "part-02.bin", "part-03.bin", "part-04.bin", "part-05.bin", "part-06.bin", "part-07.bin", "part-08.bin", "part-09.bin", "part-10.bin", "part-11.bin", "part-12.bin", "part-13.bin", "part-14.bin", "part-15.bin", "part-16.bin", "part-17.bin", "part-18.bin", "part-19.bin", "part-20.bin", "part-21.bin", "part-22.bin"];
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
    const parts = await Promise.all(pages.map(async page => {
      const response = await fetch(page);
      if (!response.ok) throw Error('The storyboard is temporarily unavailable. Reload this private link to retry.');
      return new Uint8Array(await response.arrayBuffer());
    }));
    const sealed = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
    let cursor = 0;
    for (const part of parts) {
      sealed.set(part, cursor);
      cursor += part.length;
    }
    let opened;
    try {
      opened = await crypto.subtle.decrypt({name:'AES-GCM',iv:sealed.subarray(0,12)}, key, sealed.subarray(12));
    } catch {
      showLocked();
      return;
    }
    const size = new DataView(opened).getUint32(0, true);
    const {plan, assets} = JSON.parse(new TextDecoder().decode(new Uint8Array(opened, 4, size)));
    cursor = size + 4;
    const media = Object.create(null);
    for (const [name, mime, length] of assets) {
      media[name] = URL.createObjectURL(new Blob([new Uint8Array(opened,cursor,length)],{type:mime}));
      cursor += length;
    }
    if (cursor !== opened.byteLength || !media[plan.audioSrc] || plan.shots.some(shot => shot.image && !media[shot.image])) {
      throw Error('The storyboard did not load completely. Reload this private link to retry.');
    }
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
