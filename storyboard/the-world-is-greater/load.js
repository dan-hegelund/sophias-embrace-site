(async () => {
  try {
    const fragment = location.hash.slice(1);
    if (!fragment) throw Error('Open the private storyboard link from your chat.');
    const bytes = encoded => Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', bytes(fragment.replace(/-/g, '+').replace(/_/g, '/')), 'AES-GCM', false, ['decrypt']);
    const files = ["board-01.bin","board-02.bin","board-03.bin","board-04.bin","board-05.bin","board-06.bin","board-07.bin","board-08.bin","board-09.bin","board-10.bin"];
    const segments = await Promise.all(files.map(async file => {
      const response = await fetch(file + '?v=1');
      if (!response.ok) throw Error('Storyboard review data is unavailable.');
      return new Uint8Array(await response.arrayBuffer());
    }));
    const bundle = new Uint8Array(segments.reduce((size, segment) => size + segment.length, 0));
    let offset = 0;
    for (const segment of segments) {
      bundle.set(segment, offset);
      offset += segment.length;
    }
    const clear = await crypto.subtle.decrypt({name: 'AES-GCM', iv: bundle.subarray(0, 12)}, key, bundle.subarray(12));
    const {plan, assets} = JSON.parse(new TextDecoder().decode(clear));
    window.boardPlan = plan;
    window.boardMedia = Object.fromEntries(Object.entries(assets).map(([id, data]) =>
      [id, URL.createObjectURL(new Blob([bytes(data)], {type: id === plan.audioSrc ? 'audio/mpeg' : 'image/jpeg'}))]));
    const script = document.createElement('script');
    script.src = '../editor.js';
    document.body.append(script);
  } catch (error) {
    document.querySelector('#title').textContent = 'Private storyboard';
    document.querySelector('.notice').textContent = 'Open the private storyboard link from your chat.';
    document.querySelector('#addTop').hidden = true;
  }
})();
