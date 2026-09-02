(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.BitacoraCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SCHEMA_VERSION = 5;
  const DEFAULT_CONTEXT_ID = "general";
  const MANUAL_ACTIVITY_TYPES = ["work", "in_progress", "blocked"];

  function createInitialState() {
    const now = new Date().toISOString();
    return {
      schemaVersion: SCHEMA_VERSION,
      revision: 0,
      settings: { weekStartsOn: 1, lastBackupAt: null, lastSavedAt: null, activeContextId: DEFAULT_CONTEXT_ID },
      contexts: [createDefaultContext(now)],
      topics: [],
      subtopics: [],
      tasks: [],
      activity: [],
      meetings: [],
      notes: [],
      resources: [],
      weeklyNotes: []
    };
  }

  function normalizeState(value) {
    if (!value || typeof value !== "object") return createInitialState();
    const base = createInitialState();
    const now = new Date().toISOString();
    let contexts = uniqueById(value.contexts, (item) => normalizeContext(item, now));
    if (!contexts.length) contexts = [createDefaultContext(now)];
    if (!contexts.some((item) => !item.archivedAt)) contexts[0].archivedAt = null;
    const contextIds = new Set(contexts.map((item) => item.id));
    const fallbackContextId = contexts.find((item) => !item.archivedAt)?.id || contexts[0].id;
    const requestedContextId = String(value.settings?.activeContextId || "");
    const activeContextId = contexts.some((item) => item.id === requestedContextId && !item.archivedAt)
      ? requestedContextId
      : fallbackContextId;

    const topics = uniqueById(value.topics, (item) => normalizeTopic(item, contextIds, fallbackContextId, now));
    const topicById = new Map(topics.map((item) => [item.id, item]));
    const subtopics = uniqueById(value.subtopics, (item) => normalizeSubtopic(item, topicById, now));
    const subtopicById = new Map(subtopics.map((item) => [item.id, item]));

    const meetings = uniqueById(value.meetings, (item) => normalizeMeeting(item, contextIds, fallbackContextId, topicById, subtopicById, now));
    const meetingById = new Map(meetings.map((item) => [item.id, item]));

    const tasks = uniqueById(value.tasks, (item) => normalizeTask(item, contextIds, fallbackContextId, topicById, subtopicById, meetingById, now));
    const taskById = new Map(tasks.map((item) => [item.id, item]));

    const activity = uniqueById(value.activity, (item) =>
      normalizeActivity(item, contextIds, fallbackContextId, topicById, subtopicById, taskById, now)
    );
    const notes = uniqueById(value.notes, (item) => normalizeNote(item, contextIds, fallbackContextId, topicById, subtopicById, meetingById, now));
    const resources = uniqueById(value.resources, (item) => normalizeResource(item, contextIds, fallbackContextId, topicById, subtopicById, now));
    const weeklyNotes = normalizeWeeklyNotes(value.weeklyNotes, contextIds, fallbackContextId, now);

    return {
      ...base,
      revision: Number.isInteger(value.revision) ? value.revision : 0,
      settings: {
        weekStartsOn: 1,
        lastBackupAt: isValidDate(value.settings?.lastBackupAt)
          ? value.settings.lastBackupAt
          : null,
        lastSavedAt: isValidDate(value.settings?.lastSavedAt) ? value.settings.lastSavedAt : null,
        activeContextId
      },
      contexts,
      topics,
      subtopics,
      tasks,
      activity,
      meetings,
      notes,
      resources,
      weeklyNotes
    };
  }

  function createDefaultContext(now) {
    return { id: DEFAULT_CONTEXT_ID, name: "General", createdAt: now, updatedAt: now, archivedAt: null };
  }

  function normalizeContext(item, now) {
    if (!item || !isSafeId(item.id) || !cleanText(item.name)) return null;
    return {
      id: String(item.id),
      name: cleanText(item.name).slice(0, 80),
      createdAt: isValidDate(item.createdAt) ? item.createdAt : now,
      updatedAt: isValidDate(item.updatedAt) ? item.updatedAt : now,
      archivedAt: isValidDate(item.archivedAt) ? item.archivedAt : null
    };
  }

  function normalizeTopic(item, contextIds, fallbackContextId, now) {
    if (!item || !isSafeId(item.id) || !cleanText(item.name)) return null;
    return {
      id: String(item.id),
      contextId: validContextId(item.contextId, contextIds, fallbackContextId),
      name: cleanText(item.name).slice(0, 120),
      createdAt: isValidDate(item.createdAt) ? item.createdAt : now,
      updatedAt: isValidDate(item.updatedAt) ? item.updatedAt : now,
      archivedAt: isValidDate(item.archivedAt) ? item.archivedAt : null
    };
  }

  function normalizeSubtopic(item, topicById, now) {
    if (!item || !isSafeId(item.id) || !cleanText(item.name)) return null;
    const topic = topicById.get(String(item.topicId));
    if (!topic) return null;
    return {
      id: String(item.id),
      contextId: topic.contextId,
      topicId: topic.id,
      name: cleanText(item.name).slice(0, 120),
      createdAt: isValidDate(item.createdAt) ? item.createdAt : now,
      updatedAt: isValidDate(item.updatedAt) ? item.updatedAt : now,
      archivedAt: isValidDate(item.archivedAt) ? item.archivedAt : null
    };
  }

  function normalizeMeeting(item, contextIds, fallbackContextId, topicById, subtopicById, now) {
    if (!item || !isSafeId(item.id) || !cleanText(item.title)) return null;
    const contextId = validContextId(item.contextId, contextIds, fallbackContextId);
    const topicId = validTopicId(item.topicId, contextId, topicById);
    return {
      id: String(item.id),
      contextId,
      title: cleanText(item.title).slice(0, 240),
      date: isDateKey(item.date) ? item.date : toDateKey(new Date()),
      topicId,
      subtopicId: validSubtopicId(item.subtopicId, topicId, subtopicById),
      notes: String(item.notes || "").trim().slice(0, 5000),
      createdAt: isValidDate(item.createdAt) ? item.createdAt : now,
      updatedAt: isValidDate(item.updatedAt) ? item.updatedAt : now,
      archivedAt: isValidDate(item.archivedAt) ? item.archivedAt : null
    };
  }

  function normalizeTask(item, contextIds, fallbackContextId, topicById, subtopicById, meetingById, now) {
    if (!item || !isSafeId(item.id) || !cleanText(item.title)) return null;
    const contextId = validContextId(item.contextId, contextIds, fallbackContextId);
    const topicId = validTopicId(item.topicId, contextId, topicById);
    const meeting = meetingById.get(String(item.meetingId));
    const status = ["pending", "waiting", "done"].includes(item.status)
      ? item.status
      : "pending";
    return {
      id: String(item.id),
      contextId,
      title: cleanText(item.title).slice(0, 240),
      description: String(item.description || "").trim().slice(0, 1000),
      status,
      dueDate: isDateKey(item.dueDate) ? item.dueDate : "",
      topicId,
      subtopicId: validSubtopicId(item.subtopicId, topicId, subtopicById),
      meetingId: meeting?.contextId === contextId ? meeting.id : null,
      createdAt: isValidDate(item.createdAt) ? item.createdAt : now,
      updatedAt: isValidDate(item.updatedAt) ? item.updatedAt : now,
      completedAt:
        status === "done"
          ? isValidDate(item.completedAt)
            ? item.completedAt
            : now
          : null,
      archivedAt: isValidDate(item.archivedAt) ? item.archivedAt : null
    };
  }

  function normalizeActivity(item, contextIds, fallbackContextId, topicById, subtopicById, taskById, now) {
    if (!item || !isSafeId(item.id) || !cleanText(item.note)) return null;
    const contextId = validContextId(item.contextId, contextIds, fallbackContextId);
    const task = taskById.get(String(item.taskId));
    const taskId = task?.contextId === contextId ? task.id : null;
    const explicitTopicId = validTopicId(item.topicId, contextId, topicById);
    const legacyType = item.type === "progress" ? "work" : item.type;
    return {
      id: String(item.id),
      contextId,
      taskId,
      topicId: explicitTopicId,
      subtopicId: validSubtopicId(item.subtopicId, explicitTopicId, subtopicById),
      at: isValidDate(item.at) ? item.at : now,
      type: ["work", "completed", "waiting", "reopened", "in_progress", "blocked"].includes(legacyType)
        ? legacyType
        : "work",
      note: cleanText(item.note).slice(0, 500),
      deletedAt: isValidDate(item.deletedAt) ? item.deletedAt : null
    };
  }

  function isManualActivityType(type) {
    return MANUAL_ACTIVITY_TYPES.includes(type);
  }

  function transitionManualActivityType(currentType, nextType) {
    if (!isManualActivityType(currentType) || !isManualActivityType(nextType)) return null;
    return nextType;
  }

  function normalizeNote(item, contextIds, fallbackContextId, topicById, subtopicById, meetingById, now) {
    if (!item || !isSafeId(item.id) || (!cleanText(item.title) && !cleanText(item.body))) return null;
    const contextId = validContextId(item.contextId, contextIds, fallbackContextId);
    const topicId = validTopicId(item.topicId, contextId, topicById);
    const meeting = meetingById.get(String(item.meetingId));
    return {
      id: String(item.id),
      contextId,
      title: cleanText(item.title || "Sin título").slice(0, 240),
      body: String(item.body || "").trim().slice(0, 10000),
      topicId,
      subtopicId: validSubtopicId(item.subtopicId, topicId, subtopicById),
      meetingId: meeting?.contextId === contextId ? meeting.id : null,
      createdAt: isValidDate(item.createdAt) ? item.createdAt : now,
      updatedAt: isValidDate(item.updatedAt) ? item.updatedAt : now,
      pinnedAt: isValidDate(item.pinnedAt) ? item.pinnedAt : null,
      archivedAt: isValidDate(item.archivedAt) ? item.archivedAt : null
    };
  }

  function normalizeResource(item, contextIds, fallbackContextId, topicById, subtopicById, now) {
    if (!item || !isSafeId(item.id) || !cleanText(item.title)) return null;
    const url = safeWebUrl(item.url);
    if (!url) return null;
    const contextId = validContextId(item.contextId, contextIds, fallbackContextId);
    const topicId = validTopicId(item.topicId, contextId, topicById);
    const tags = Array.isArray(item.tags)
      ? [...new Set(item.tags.map((tag) => cleanText(tag).slice(0, 40)).filter(Boolean))].slice(0, 12)
      : [];
    return {
      id: String(item.id),
      contextId,
      title: cleanText(item.title).slice(0, 240),
      url,
      description: String(item.description || "").trim().slice(0, 1200),
      topicId,
      subtopicId: validSubtopicId(item.subtopicId, topicId, subtopicById),
      tags,
      favoriteAt: isValidDate(item.favoriteAt) ? item.favoriteAt : null,
      lastOpenedAt: isValidDate(item.lastOpenedAt) ? item.lastOpenedAt : null,
      createdAt: isValidDate(item.createdAt) ? item.createdAt : now,
      updatedAt: isValidDate(item.updatedAt) ? item.updatedAt : now,
      archivedAt: isValidDate(item.archivedAt) ? item.archivedAt : null
    };
  }

  function safeWebUrl(value) {
    try {
      const parsed = new URL(String(value || "").trim());
      return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "";
    } catch { return ""; }
  }

  function normalizeWeeklyNotes(items, contextIds, fallbackContextId, now) {
    if (!Array.isArray(items)) return [];
    const seen = new Set();
    return items
      .filter((item) => item && isDateKey(item.weekStart))
      .map((item) => {
        const contextId = validContextId(item.contextId, contextIds, fallbackContextId);
        const key = `${contextId}|${item.weekStart}`;
        if (seen.has(key)) return null;
        seen.add(key);
        return {
          contextId,
          weekStart: item.weekStart,
          highlight: String(item.highlight || "").trim().slice(0, 800),
          updatedAt: isValidDate(item.updatedAt) ? item.updatedAt : now
        };
      })
      .filter(Boolean);
  }

  function uniqueById(items, normalizer) {
    if (!Array.isArray(items)) return [];
    const seen = new Set();
    const result = [];
    items.forEach((item) => {
      const normalized = normalizer(item);
      if (!normalized || seen.has(normalized.id)) return;
      seen.add(normalized.id);
      result.push(normalized);
    });
    return result;
  }

  function validContextId(value, contextIds, fallbackContextId) {
    const id = String(value || "");
    return contextIds.has(id) ? id : fallbackContextId;
  }

  function validTopicId(value, contextId, topicById) {
    const topic = topicById.get(String(value || ""));
    return topic?.contextId === contextId ? topic.id : null;
  }

  function validSubtopicId(value, topicId, subtopicById) {
    const id = String(value || "");
    const subtopic = subtopicById.get(id);
    return subtopic && subtopic.topicId === String(topicId || "") ? id : null;
  }

  function buildWeeklyReport(rawState, selectedWeekStart, contextId) {
    const state = normalizeState(rawState);
    const selectedContextId = state.contexts.some((item) => item.id === contextId)
      ? contextId
      : state.settings.activeContextId;
    const weekStart = getWeekStart(selectedWeekStart || new Date());
    const weekEnd = addDays(weekStart, 7);
    const startKey = toDateKey(weekStart);
    const endKey = toDateKey(weekEnd);
    const topicsById = new Map(state.topics.filter((topic) => topic.contextId === selectedContextId).map((topic) => [topic.id, topic]));
    const subtopicsById = new Map(state.subtopics.filter((subtopic) => subtopic.contextId === selectedContextId).map((subtopic) => [subtopic.id, subtopic]));

    const workItems = state.activity
      .filter((item) => item.contextId === selectedContextId && !item.deletedAt && ["work", "in_progress", "blocked", "completed"].includes(item.type))
      .filter((item) => {
        const date = new Date(item.at);
        return date >= weekStart && date < weekEnd;
      });

    const groupedWork = new Map();
    workItems.forEach((item) => {
      const topicId = item.topicId && topicsById.has(item.topicId) ? item.topicId : "";
      const subtopicId = item.subtopicId && subtopicsById.get(item.subtopicId)?.topicId === topicId ? item.subtopicId : "";
      const key = `${topicId}|${subtopicId}`;
      if (!groupedWork.has(key)) groupedWork.set(key, []);
      const note = sentence(item.note);
      if (!groupedWork.get(key).includes(note)) groupedWork.get(key).push(note);
    });

    const meetings = state.meetings
      .filter((meeting) => meeting.contextId === selectedContextId && !meeting.archivedAt && meeting.date >= startKey && meeting.date < endKey)
      .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, "es"));

    const categoryLabel = (key) => {
      const [topicId, subtopicId] = key.split("|");
      const topicName = topicsById.get(topicId)?.name || "Sin tema";
      const subtopicName = subtopicsById.get(subtopicId)?.name;
      return subtopicName ? `${topicName} / ${subtopicName}` : topicName;
    };
    const topicGroups = [...groupedWork.entries()].sort(([firstKey], [secondKey]) => {
      if (firstKey.startsWith("|")) return 1;
      if (secondKey.startsWith("|")) return -1;
      return categoryLabel(firstKey).localeCompare(categoryLabel(secondKey), "es");
    });

    const lines = ["Hola,", "", "Esta semana estuve trabajando en:", ""];
    if (topicGroups.length) {
      topicGroups.forEach(([categoryKey, items], index) => {
        lines.push(categoryLabel(categoryKey));
        items.forEach((item) => lines.push(`- ${item}`));
        if (index < topicGroups.length - 1) lines.push("");
      });
    } else {
      lines.push("- Todavía no registré trabajo esta semana.");
    }

    if (meetings.length) {
      lines.push("", "Reuniones:", "");
      meetings.forEach((meeting) => {
        const topic = meeting.topicId ? topicsById.get(meeting.topicId)?.name : "";
        const subtopic = meeting.subtopicId ? subtopicsById.get(meeting.subtopicId)?.name : "";
        const category = subtopic ? `${topic || "Sin tema"} / ${subtopic}` : topic || "Sin tema";
        lines.push(
          `- ${formatShortDate(meeting.date)} — ${category} — ${meeting.title}`
        );
      });
    }

    const highlight = state.weeklyNotes.find((item) => item.contextId === selectedContextId && item.weekStart === startKey)?.highlight;
    if (highlight) lines.push("", "Para destacar:", "", highlight);
    lines.push("", "Saludos,");

    return {
      text: lines.join("\n"),
      hasContent: workItems.length > 0 || meetings.length > 0 || Boolean(highlight),
      workCount: workItems.length,
      meetingCount: meetings.length,
      topicCount: new Set(workItems.map((item) => item.topicId).filter(Boolean)).size
    };
  }

  function getWeekStart(value) {
    const result = value instanceof Date ? new Date(value) : new Date(value);
    result.setHours(0, 0, 0, 0);
    const day = result.getDay();
    result.setDate(result.getDate() + (day === 0 ? -6 : 1 - day));
    return result;
  }

  function addDays(value, amount) {
    const result = new Date(value);
    result.setDate(result.getDate() + amount);
    return result;
  }

  function toDateKey(value) {
    const date = new Date(value);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
      date.getDate()
    ).padStart(2, "0")}`;
  }

  function formatShortDate(key) {
    const [year, month, day] = key.split("-").map(Number);
    return new Intl.DateTimeFormat("es-UY", { day: "numeric", month: "short" }).format(
      new Date(year, month - 1, day, 12)
    );
  }

  function sentence(value) {
    const text = cleanText(value);
    return /[.!?…]$/.test(text) ? text : `${text}.`;
  }

  function cleanText(value) {
    return String(value || "").trim();
  }

  function isDateKey(value) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
  }

  function isValidDate(value) {
    return typeof value === "string" && !Number.isNaN(new Date(value).getTime());
  }

  function isSafeId(value) {
    return /^[A-Za-z0-9._:-]{1,160}$/.test(String(value || ""));
  }

  function linkifyText(value) {
    const text = String(value || "");
    const pattern = /\[([^\]\r\n]{1,120})\]\((https?:\/\/[^\s<>"']+)\)|\bhttps?:\/\/[^\s<>"']+/giu;
    let result = "";
    let lastIndex = 0;
    for (const match of text.matchAll(pattern)) {
      result += escapeHtml(text.slice(lastIndex, match.index));
      const label = match[1]?.trim();
      let url = match[2] || match[0];
      let trailing = "";
      while (!label && /[.,;:!?]$/.test(url)) {
        trailing = url.slice(-1) + trailing;
        url = url.slice(0, -1);
      }
      try {
        const parsed = new URL(url);
        if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Unsupported protocol");
        const safeUrl = escapeHtml(url);
        const safeLabel = label ? escapeHtml(label) : safeUrl;
        result += `<a class="content-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeLabel}<span class="sr-only"> (abre en una pestaña nueva)</span></a>${escapeHtml(trailing)}`;
      } catch {
        result += escapeHtml(match[0]);
      }
      lastIndex = match.index + match[0].length;
    }
    return result + escapeHtml(text.slice(lastIndex));
  }

  function escapeHtml(value) {
    return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
  }

  function buildStatistics(state, period = "month", anchor = new Date(), contextId) {
    const selectedPeriod = ["week", "month", "year"].includes(period) ? period : "month";
    const selectedContextId = contextId || state.settings?.activeContextId || DEFAULT_CONTEXT_ID;
    const belongsToContext = (item) => (item.contextId || DEFAULT_CONTEXT_ID) === selectedContextId;
    const parsedAnchor = new Date(anchor);
    const anchorDate = Number.isNaN(parsedAnchor.getTime()) ? new Date() : parsedAnchor;
    const { start, end } = getStatisticsRange(selectedPeriod, anchorDate);
    const inRange = (value) => {
      const date = new Date(value);
      return !Number.isNaN(date.getTime()) && date >= start && date < end;
    };
    const visibleTasks = (state.tasks || []).filter((item) => belongsToContext(item) && !item.archivedAt);
    const workItems = (state.activity || []).filter(
      (item) => belongsToContext(item) && !item.deletedAt && ["work", "in_progress", "blocked", "completed"].includes(item.type) && inRange(item.at)
    );
    const meetings = (state.meetings || []).filter(
      (item) => belongsToContext(item) && !item.archivedAt && isDateKey(item.date) && inRange(parseLocalDateKey(item.date))
    );
    const completedTasks = (state.tasks || []).filter(
      (item) => belongsToContext(item) && item.completedAt && inRange(item.completedAt)
    );
    const buckets = createStatisticsBuckets(selectedPeriod, start, end);

    workItems.forEach((item) => incrementStatisticsBucket(buckets, new Date(item.at), "work"));
    meetings.forEach((item) => incrementStatisticsBucket(buckets, parseLocalDateKey(item.date), "meetings"));

    const topicNames = new Map((state.topics || []).filter(belongsToContext).map((item) => [item.id, item.name]));
    const subtopicNames = new Map((state.subtopics || []).filter(belongsToContext).map((item) => [item.id, item.name]));
    const topicMap = new Map();
    const categoryMap = new Map();
    const addTopicActivity = (topicId, subtopicId, kind) => {
      const key = topicId || "__none";
      if (!topicMap.has(key)) {
        topicMap.set(key, { id: key, name: topicNames.get(topicId) || "Sin tema", work: 0, meetings: 0, total: 0 });
      }
      const entry = topicMap.get(key);
      entry[kind] += 1;
      entry.total += 1;
      const categoryKey = `${key}|${subtopicId || "__none"}`;
      if (!categoryMap.has(categoryKey)) {
        const topicName = topicNames.get(topicId) || "Sin tema";
        const subtopicName = subtopicNames.get(subtopicId) || null;
        categoryMap.set(categoryKey, {
          id: categoryKey,
          name: topicName,
          subtopicName,
          label: subtopicName ? `${topicName} · ${subtopicName}` : `${topicName} · General`,
          work: 0,
          meetings: 0,
          total: 0
        });
      }
      const category = categoryMap.get(categoryKey);
      category[kind] += 1;
      category.total += 1;
    };
    workItems.forEach((item) => addTopicActivity(item.topicId, item.subtopicId, "work"));
    meetings.forEach((item) => addTopicActivity(item.topicId, item.subtopicId, "meetings"));

    const taskStates = {
      pending: visibleTasks.filter((item) => item.status === "pending").length,
      waiting: visibleTasks.filter((item) => item.status === "waiting").length,
      done: visibleTasks.filter((item) => item.status === "done").length
    };

    return {
      period: selectedPeriod,
      start,
      end,
      metrics: {
        workCount: workItems.length,
        manualWorkCount: workItems.filter((item) => ["work", "in_progress", "blocked"].includes(item.type)).length,
        meetingCount: meetings.length,
        completedTaskCount: completedTasks.length,
        activeTaskCount: taskStates.pending + taskStates.waiting,
        daysWithWork: new Set(workItems.map((item) => toDateKey(new Date(item.at)))).size
      },
      buckets,
      topics: [...topicMap.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "es")),
      categories: [...categoryMap.values()].sort((a, b) => b.total - a.total || a.label.localeCompare(b.label, "es")),
      taskStates
    };
  }

  function getStatisticsRange(period, anchor) {
    if (period === "week") {
      const start = getWeekStart(anchor);
      return { start, end: addDays(start, 7) };
    }
    if (period === "year") {
      return {
        start: new Date(anchor.getFullYear(), 0, 1),
        end: new Date(anchor.getFullYear() + 1, 0, 1)
      };
    }
    return {
      start: new Date(anchor.getFullYear(), anchor.getMonth(), 1),
      end: new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1)
    };
  }

  function createStatisticsBuckets(period, start, end) {
    if (period === "week") {
      return Array.from({ length: 7 }, (_, index) => {
        const bucketStart = addDays(start, index);
        return {
          label: new Intl.DateTimeFormat("es-UY", { weekday: "short" }).format(bucketStart).replace(".", ""),
          start: bucketStart,
          end: addDays(bucketStart, 1),
          work: 0,
          meetings: 0,
          total: 0
        };
      });
    }
    if (period === "year") {
      return Array.from({ length: 12 }, (_, index) => {
        const bucketStart = new Date(start.getFullYear(), index, 1);
        return {
          label: new Intl.DateTimeFormat("es-UY", { month: "short" }).format(bucketStart).replace(".", ""),
          start: bucketStart,
          end: new Date(start.getFullYear(), index + 1, 1),
          work: 0,
          meetings: 0,
          total: 0
        };
      });
    }
    const buckets = [];
    const daysInMonth = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day += 7) {
      const bucketStart = new Date(start.getFullYear(), start.getMonth(), day);
      const bucketEnd = new Date(start.getFullYear(), start.getMonth(), Math.min(day + 7, daysInMonth + 1));
      const lastDay = Math.min(day + 6, daysInMonth);
      buckets.push({ label: `${day}–${lastDay}`, start: bucketStart, end: bucketEnd, work: 0, meetings: 0, total: 0 });
    }
    return buckets;
  }

  function incrementStatisticsBucket(buckets, date, kind) {
    const bucket = buckets.find((item) => date >= item.start && date < item.end);
    if (!bucket) return;
    bucket[kind] += 1;
    bucket.total += 1;
  }

  function parseLocalDateKey(key) {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day, 12);
  }

  return {
    SCHEMA_VERSION,
    DEFAULT_CONTEXT_ID,
    createInitialState,
    normalizeState,
    buildWeeklyReport,
    buildStatistics,
    linkifyText,
    isManualActivityType,
    transitionManualActivityType,
    getWeekStart,
    addDays,
    toDateKey
  };
});
