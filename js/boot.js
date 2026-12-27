'use strict';
/* 시작: 글꼴과 저장을 불러오고 첫 화면을 연다 */
(async () => {
  if (/(^|\.)github\.io$/.test(location.hostname) && !(await window.LOCK)) return; // 숫자 잠금을 풀어야 시작한다(js/lock.js)
  UI.init(); SAVE = loadLocal(); resize(); addEventListener('resize', resize); requestAnimationFrame(frame);
  await Promise.race([Promise.all([document.fonts.load('12px Galmuri11', '가A'), document.fonts.load('15px Galmuri14', '가A')]).catch(() => { }), later(4000)]); lab.clear(); inkLab.clear();
  if (window.claude && window.claude.use) await Promise.race([account().catch(() => { }), later(3500)]);
  if (SAVE) { Snd.bgm = SAVE.opt.bgm; Snd.sfx = SAVE.opt.sfx; } UI.title(); $('#fade').className = '';
})();
/* 클로드 페이지에서는 계정에도 저장해 두어 다른 기기에서도 이어 할 수 있다. 쓸 수 없으면 이 브라우저의 저장만 쓴다 */
async function account() {
  const [user, db] = await Promise.all([claude.use('user'), claude.use('db')]), id = user && db ? await user.id() : null; if (!id) return;
  const doc = db.doc(`data/users/${id}/save`), snap = await doc.get(), v = snap.exists ? snap.data() : null; if (!v && snap.metadata && snap.metadata.fromCache) return; let s = null; try { s = v && v.json ? fixSave(JSON.parse(v.json)) : null; } catch { /* 못 읽는 저장은 건너뛴다 */ }
  if (s && (!SAVE || s.at > SAVE.at)) { if (G.mode !== 'title' && G.mode !== 'boot') return; SAVE = s; if (G.mode === 'title' && !UI.scr) UI.title(); }
  let busy = false, next = null; cloud = { async put(o) { next = JSON.stringify(o); if (busy) return; busy = true; while (next) { const json = next; next = null; try { await doc.set({ json, at: Date.now() }); cloud.ok = 1; } catch { /* 다음 저장 때 다시 */ } } busy = false; } };
}
