// 갑자기 꺼질 때를 위한 저장 사본. 크롬은 localStorage를 1분에 한 번쯤만 디스크에 써서, 강제 종료나 정전이면 방금 한 결정이 사라진다.
// IndexedDB에는 결정할 때마다 곧바로 쓴다. 여기가 막혀도 게임과 본래 저장에는 영향이 없다.

export function createDiskCopy(area, factory = globalThis.indexedDB) {
  let db = null;
  const open = () => new Promise((resolve, reject) => {
    const request = factory.open('nodap.v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('save');
    request.onsuccess = () => {
      request.result.onclose = () => { db = null; }; // 사용자가 인터넷 기록을 지우면 끊긴다. 다음 저장 때 다시 연다
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
  async function run(mode, act) {
    db ??= open().catch((error) => { db = null; throw error; }); // 한 번 열리지 않아도 다음 결정 때 다시 연다
    const tx = (await db).transaction('save', mode, { durability: 'strict' });
    const request = act(tx.objectStore('save'));
    await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onabort = () => reject(tx.error); });
    return request.result;
  }
  const quiet = (work) => work.catch(() => null);

  return {
    /** record는 { at: 저장한 때, text: 저장 글 } */
    write: (record) => quiet(run('readwrite', (store) => store.put(record, area))),
    clear: () => quiet(run('readwrite', (store) => store.delete(area))),
    /** 바쁜 PC에서는 처음 여는 데 10초도 걸린다. 게임이 이 대답을 기다리며 멈춰 있으면 안 된다. */
    read: () => quiet(run('readonly', (store) => store.get(area)))
  };
}
