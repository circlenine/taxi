// Companion to app.js. Publishing and retry scheduling stay with the single
// existing reader. Never infer a ride's identity from date, time or amount.
(() => {
  'use strict';
  if (typeof getRideSnapshot_ !== 'function') return;
  const read = getRideSnapshot_;
  let connection = 0;
  const invalidate = () => { connection++; };
  // Run before the app's normal online handler starts its new request.
  window.addEventListener('offline', invalidate, true);
  window.addEventListener('online', invalidate, true);

  function stale() { throw new Error('乗務記録の更新を確認し直します。'); }

  // A restored sheet can edit a fare or move a ride to a different workday
  // without changing the ID or the count. Use the existing confirmation pass
  // for the raw values too. Do not compare display aliases or inferred times.
  const rawFields=['user_id','date','dep','rawPlace','rawRide','wait','fare','method','note','made','source_key'];
  async function confirmRows(rows, check) {
    const pending = new Map(rows.map(row => [row.id,row]));
    if (pending.size !== rows.length) stale();
    let after = '', counted = false;
    for (;;) {
      // Use the same projection as the first pass. Older installations do
      // not all have source_key, and a missing optional column must not fail.
      let q = db.from('rides').select('*', after ? {} : {count:'exact'})
        .order('id', {ascending:true});
      if (after) q = q.gt('id', after);
      const {data,count,error} = await readWithTimeout_(q.limit(1000));
      check();
      if (error || !Array.isArray(data)) stale();
      // Remember a confirmed total across pages. A smaller server-side limit
      // is fine; it must not cause an additional empty page on every refresh.
      if (!after && Number.isInteger(count)) {
        if (count !== pending.size) stale();
        counted = true;
      }
      if (!data.length) {
        if (pending.size || (!after && !counted && records.length)) stale();
        return;
      }
      for (const row of data) {
        if (!row?.id || (after && row.id <= after)) stale();
        const expected=pending.get(row.id), observed=rowToRec(row);
        if (!expected || rawFields.some(key=>expected[key]!==observed[key])) stale();
        pending.delete(row.id);
        after = row.id;
      }
      if (counted && !pending.size) return;
    }
  }

  getRideSnapshot_ = async function (force) {
    const atStart = connection, owner = ME?.user?.id, account=ME?.accountSignal;
    const check = () => {
      if (!owner || account?.aborted || owner !== ME?.user?.id || connection !== atStart || liveRides_.offline) stale();
    };
    check();
    // A phone correcting its clock backwards must not freeze the age check.
    const snapshot = await read(force || lastRideLoad > Date.now());
    if (liveRides_.followUp >= 3) return null; // app.js will read again after the write
    check();
    if (!snapshot) return null;
    if (!Object.prototype.hasOwnProperty.call(snapshot.users, owner)) stale();
    if (!snapshot.version) await confirmRows(snapshot.rows || records, check);
    check();
    return snapshot;
  };

  // On a cold cache, the app can start its first fetch while this file loads.
  // Join the existing queue so that unguarded in-flight data is superseded.
  if (liveRides_.running) queueRides_(3);
  else if (lastRideLoad) queueRides_(2);
})();
