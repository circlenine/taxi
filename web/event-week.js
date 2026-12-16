/* A seven-day history of published event schedules. No additional network requests. */
(() => {
  "use strict";
  if (typeof pastEventEntry_ !== "function" || typeof retainEventDays_ !== "function" ||
      typeof usableEventFeed !== "function" || typeof eventDates_ !== "function" ||
      typeof eventCacheKey !== "function") return;
  const originalEntry = pastEventEntry_;
  const originalRetain = retainEventDays_;
  const rank = (entry, date) =>
    !entry ? -1 : entry.day.last ? 0 : String(entry.source).slice(0,10) === date ? 2 : 1;
  const newer = (next, prev, date) => rank(next,date) > rank(prev,date) ||
    (rank(next,date) === rank(prev,date) && scheduledAt_(next.source) > (scheduledAt_(prev?.source) || 0));
  const published = (feed) => {
    const allowed = new Set(eventDates_());
    const now = Date.now();
    const result = new Map();
    for (const day of (Array.isArray(feed?.history) ? feed.history.slice(-8) : [])) {
      if (!day || !allowed.has(day.d) ||
          !usableEventFeed({days:[day]}) || day.last || !day.list.length ||
          typeof day.at !== "string" || day.at.slice(0,10) !== day.d ||
          !(scheduledAt_(day.at) <= now)) continue;
      const entry = {day, source:day.at, local:evReadFailed, archive:true};
      if (newer(entry, result.get(day.d), day.d)) result.set(day.d, entry);
    }
    return result;
  };
  pastEventEntry_ = function(date) {
    const current = originalEntry(date);
    if (!eventDates_().includes(date) || date >= evNight()) return current;
    const history = published(evData).get(date);
    return history && (newer(history, current, date) ||
      (current?.local && !evReadFailed && current.source === history.source &&
       rank(history,date) === rank(current,date))) ? history : current;
  };
  retainEventDays_ = function(feed, at) {
    originalRetain(feed,at);
    if (!Number.isFinite(at) || at > Date.now()) return;
    for (const [date, entry] of published(feed)) {
      if (newer(entry, eventArchive_[date], date)) {
        eventArchive_[date] = {day:entry.day, source:entry.source, fetched:at};
      }
    }
    try { localStorage.setItem(eventCacheKey()+":week",JSON.stringify(eventArchive_)); } catch(e) {}
  };
})();
