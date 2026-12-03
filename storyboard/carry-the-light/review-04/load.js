(async () => {
  const status = document.querySelector('.notice');
  const pages = ["../review-01/part-01.bin", "../review-01/part-02.bin", "../review-01/part-03.bin", "../review-01/part-04.bin", "../review-01/part-05.bin", "../review-01/part-06.bin", "../review-01/part-07.bin", "../review-01/part-08.bin", "../review-01/part-09.bin", "../review-01/part-10.bin", "../review-01/part-11.bin", "../review-01/part-12.bin", "../review-01/part-13.bin", "../review-01/part-14.bin", "../review-01/part-15.bin", "../review-01/part-16.bin", "../review-01/part-17.bin", "../review-01/part-18.bin", "../review-01/part-19.bin", "../review-01/part-20.bin", "../review-01/part-21.bin", "../review-01/part-22.bin"];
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
    const revised = await fetch('timing.bin');
    if (!revised.ok) throw Error('The timing revision could not load.');
    const timing = new Uint8Array(await revised.arrayBuffer());
    let opened, timingOpened;
    try {
      [opened, timingOpened] = await Promise.all([sealed, timing].map(block => crypto.subtle.decrypt({name:'AES-GCM',iv:block.subarray(0,12)}, key, block.subarray(12))));
    } catch {
      showLocked();
      return;
    }
    const size = new DataView(opened).getUint32(0, true);
    const {assets} = JSON.parse(new TextDecoder().decode(new Uint8Array(opened, 4, size)));
    const timingSize = new DataView(timingOpened).getUint32(0, true);
    if(timingSize+4!==timingOpened.byteLength) throw Error('The timing revision is incomplete.');
    const {plan} = JSON.parse(new TextDecoder().decode(new Uint8Array(timingOpened, 4, timingSize)));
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
    editor.src = '../review-01/editor.js';
    editor.addEventListener('error', () => { status.textContent = 'The review player could not load. Reload to retry.'; });
    document.body.append(editor);
  } catch (error) {
    status.textContent = error.message;
  }
})();
