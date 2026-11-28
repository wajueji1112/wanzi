/* 丸子小食堂 · 家庭共享（Supabase）
 *
 * 没填配置时，整个模块不联网，App 行为和单机版完全一样。
 * 填上下面两个值就自动开启（Supabase 项目 → Settings → API 里能看到）：
 *
 *   1. 打开 https://supabase.com 建一个免费项目
 *   2. SQL Editor 里粘贴 supabase.sql 全文执行
 *   3. 把 Project URL 和 anon public key 填到下面
 *
 * 同步策略：整份状态存一行，谁后改谁赢（家庭用够了，不做逐条合并）。
 */
window.CLOUD_CONFIG = {
  url: 'https://bjtmnqauyxuuhljwpxfn.supabase.co',   // 新项目
  anonKey: 'sb_publishable_m1OX-fm9nypSqbxdi_sImw_5KB9sXo4',      // 例如 eyJhbGciOiJIUzI1NiIs...
  familyId: 'wanzi-home',
  imgBucket: 'dish-img'   // 菜品照片放在这个公开桶里
};

window.CLOUD = (function () {
  'use strict';

  var cfg = window.CLOUD_CONFIG || {};
  var on = !!(cfg.url && cfg.anonKey);
  var status = { on: on, state: on ? 'idle' : 'off', detail: '', at: 0 };
  var listeners = [];
  var pushTimer = null;
  var pushing = false;

  function setStatus(state, detail) {
    status.state = state;
    status.detail = detail || '';
    status.at = Date.now();
    listeners.forEach(function (fn) { try { fn(status); } catch (e) { /* 忽略 */ } });
  }

  function base() { return cfg.url.replace(/\/+$/, '') + '/rest/v1/family_state'; }

  function headers(extra) {
    var h = {
      apikey: cfg.anonKey,
      Authorization: 'Bearer ' + cfg.anonKey,
      'Content-Type': 'application/json'
    };
    for (var k in extra) h[k] = extra[k];
    return h;
  }

  /* 拉一次云端状态：
   *   返回 { payload, updatedAt } → 云端有数据
   *   返回 null                    → 云端是空的（可以放心推）
   *   返回 undefined               → 拉取失败（不要推，否则会拿本机初始数据覆盖全家）
   */
  function pull() {
    if (!on) return Promise.resolve(undefined);
    var url = base() + '?id=eq.' + encodeURIComponent(cfg.familyId) +
              '&select=payload,updated_at';
    return fetch(url, { headers: headers() })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (rows) {
        if (!rows || !rows.length) { setStatus('ok', '已连接，云端还没有数据'); return null; }
        setStatus('ok', '已同步');
        return { payload: rows[0].payload, updatedAt: Number(rows[0].updated_at) || 0 };
      })
      .catch(function (e) {
        setStatus('err', '同步失败：' + e.message);
        return undefined;
      });
  }

  /* 这几项是「本机在看哪儿」，不推到云端，免得家人一改动就把你拽到他那一页 */
  var UI_KEYS = ['tab', 'filter', 'searching', 'query', 'fridge', 'fridgeMode', 'libQuery', 'libFilter', 'favScope', 'me'];
  function snapshot(state) {
    var c = {};
    for (var k in state) { if (UI_KEYS.indexOf(k) < 0) c[k] = state[k]; }
    return c;
  }

  function doPush(state) {
    if (!on || pushing) return;
    pushing = true;
    state.updatedAt = Date.now();
    var body = JSON.stringify([{
      id: cfg.familyId,
      payload: snapshot(state),
      updated_at: state.updatedAt
    }]);
    setStatus('busy', '同步中…');
    fetch(base() + '?on_conflict=id', {
      method: 'POST',
      headers: headers({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: body
    })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        setStatus('ok', '已同步');
      })
      .catch(function (e) {
        setStatus('err', '同步失败：' + e.message);
      })
      .then(function () { pushing = false; });
  }

  /* 攒一下再推，避免每点一下就发一次请求 */
  function push(state) {
    if (!on) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { doPush(state); }, 800);
  }

  /* 清空云端这一行（「重置全家数据」用） */
  function drop() {
    if (!on) return Promise.resolve();
    return fetch(base() + '?id=eq.' + encodeURIComponent(cfg.familyId), {
      method: 'DELETE',
      headers: headers({ Prefer: 'return=minimal' })
    })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        setStatus('ok', '云端已清空');
      })
      .catch(function (e) {
        setStatus('err', '清空失败：' + e.message);
      });
  }

  /* 列出菜品照片桶里的文件（用来给每道菜配图） */
  function listImages() {
    var bucket = cfg.imgBucket;
    if (!on || !bucket) return Promise.resolve(null);
    return fetch(cfg.url.replace(/\/+$/, '') + '/storage/v1/object/list/' + bucket, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ prefix: '', limit: 1000, offset: 0, sortBy: { column: 'name', order: 'asc' } })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  /* 把一张照片传进桶里（App 里「换张图」用） */
  function uploadImage(name, blob) {
    if (!on) return Promise.reject(new Error('没连上云端'));
    var url = cfg.url.replace(/\/+$/, '') + '/storage/v1/object/' +
      encodeURIComponent(cfg.imgBucket) + '/' + encodeURIComponent(name);
    return fetch(url, {
      method: 'POST',
      headers: {
        apikey: cfg.anonKey,
        Authorization: 'Bearer ' + cfg.anonKey,
        'Content-Type': (blob && blob.type) || 'image/jpeg',
        'x-upsert': 'true'
      },
      body: blob
    }).then(function (r) {
      if (r.ok) return name;
      return r.text().then(function (t) {
        throw new Error('HTTP ' + r.status + ' ' + String(t).slice(0, 120));
      });
    });
  }

  /* 照片的公开地址 */
  function imgUrl(name) {
    if (!name) return '';
    if (/^https?:\/\//i.test(name)) return name;
    if (!on || !cfg.imgBucket) return '';
    return cfg.url.replace(/\/+$/, '') + '/storage/v1/object/public/' +
      encodeURIComponent(cfg.imgBucket) + '/' + encodeURI(name);
  }

  return {
    on: on,
    pull: pull,
    push: push,
    now: doPush,
    drop: drop,
    listImages: listImages,
    uploadImage: uploadImage,
    imgUrl: imgUrl,
    config: cfg,
    status: function () { return status; },
    onChange: function (fn) { listeners.push(fn); }
  };
})();
