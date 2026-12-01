(async () => {
  const status = document.querySelector('.notice');
  const baseFiles = ["../review-02/part-01.bin", "../review-02/part-02.bin", "../review-02/part-03.bin", "../review-02/part-04.bin", "../review-02/part-05.bin", "../review-02/part-06.bin", "../review-02/part-07.bin", "../review-02/part-08.bin", "../review-02/part-09.bin", "../review-02/part-10.bin", "../review-02/part-11.bin", "../review-02/part-12.bin", "../review-02/part-13.bin", "../review-02/part-14.bin", "../review-02/part-15.bin", "../review-02/part-16.bin", "../review-02/part-17.bin"];
  const priorFiles = ["../review-04/art-01.bin", "../review-04/art-02.bin", "../review-04/art-03.bin", "../review-04/art-04.bin", "../review-04/art-05.bin", "../review-04/art-06.bin", "../review-04/art-07.bin", "../review-04/art-08.bin", "../review-04/art-09.bin", "../review-04/art-10.bin", "../review-04/art-11.bin"];
  const artworkFiles = ["../review-06/art-01.bin", "../review-06/art-02.bin", "../review-06/art-03.bin", "../review-06/art-04.bin", "../review-06/art-05.bin", "../review-06/art-06.bin"];
  const castFiles = ["../review-08/festival-01.bin?v=08b", "../review-08/festival-02.bin?v=08b", "../review-08/festival-03.bin?v=08b", "../review-08/festival-04.bin?v=08b", "../review-08/festival-05.bin?v=08b", "../review-08/festival-06.bin?v=08b", "../review-08/festival-07.bin?v=08b"];
  const newFiles = ["../review-10/signs-01.bin", "../review-10/signs-02.bin", "../review-10/signs-03.bin", "../review-10/signs-04.bin", "../review-10/signs-05.bin"];
  const danFiles = ["../review-11/dan-cut-01.bin", "../review-11/dan-cut-02.bin"];
  const finalFiles = ["../review-12/final-01.bin", "../review-12/final-02.bin", "../review-12/final-03.bin", "../review-12/final-04.bin"];
  const sophiaFiles = ["../review-13/sophia-01.bin"];
  const gemFiles = ["gem-01.bin"];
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
    async function download(files){
      const parts = await Promise.all(files.map(async file => {
        const response = await fetch(file);
        if (!response.ok) throw Error('The storyboard is temporarily unavailable. Reload this private link to retry.');
        return new Uint8Array(await response.arrayBuffer());
      }));
      const sealed = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
      let cursor = 0;
      for (const part of parts) {
        sealed.set(part, cursor);
        cursor += part.length;
      }
      return sealed;
    }
    const blocks = await Promise.all([download(baseFiles), download(priorFiles), download(artworkFiles), download(castFiles), download(newFiles), download(danFiles), download(finalFiles), download(sophiaFiles), download(gemFiles)]);
    let opened;
    try {
      opened = await Promise.all(blocks.map(sealed =>
        crypto.subtle.decrypt({name:'AES-GCM',iv:sealed.subarray(0,12)}, key, sealed.subarray(12))));
    } catch {
      showLocked();
      return;
    }
    const media = Object.create(null);
    function read(block) {
      const size = new DataView(block).getUint32(0, true);
      const {plan, assets} = JSON.parse(new TextDecoder().decode(new Uint8Array(block, 4, size)));
      let cursor = size + 4;
      for (const [name, mime, length] of assets) {
        if(media[name]) URL.revokeObjectURL(media[name]);
        media[name] = URL.createObjectURL(new Blob([new Uint8Array(block,cursor,length)],{type:mime}));
        cursor += length;
      }
      if(cursor !== block.byteLength) throw Error('The storyboard did not load completely. Reload this private link to retry.');
      return plan;
    }
    read(opened[0]);
    read(opened[1]);
    read(opened[2]);
    read(opened[3]);
    read(opened[4]);
    read(opened[5]);
    read(opened[6]);
    read(opened[7]);
    const plan = read(opened[8]);
    if (!media[plan.audioSrc] || plan.shots.some(shot => (shot.image && !media[shot.image])||(shot.cutaway && !media[shot.cutaway.video]))) {
      throw Error('The storyboard did not load completely. Reload this private link to retry.');
    }
    window.boardPlan = plan;
    window.boardMedia = media;
    const editor = document.createElement('script');
    editor.src = '../review-02/editor.js';
    editor.addEventListener('error', () => { status.textContent = 'The review player could not load. Reload to retry.'; });
    document.body.append(editor);
  } catch (error) {
    status.textContent = error.message;
  }
})();
