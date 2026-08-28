(function () {
  "use strict";

  const Core = window.BitacoraCore;
  const STORAGE_KEY = "bitacoraTrabajo.v1";
  const RECOVERY_KEY = "bitacoraTrabajo.recovery.v1";
  const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
  const AUTO_BACKUP_INTERVAL = 15 * 60 * 1000;

  const $ = (selector) => document.querySelector(selector);
  const elements = {
    navButtons: [...document.querySelectorAll("[data-view]")],
    viewPanels: [...document.querySelectorAll("[data-view-panel]")],
    contextSwitcher: $("#contextSwitcher"),
    manageContextsButton: $("#manageContextsButton"),
    contextDialog: $("#contextDialog"),
    closeContextDialogButton: $("#closeContextDialogButton"),
    contextCreateForm: $("#contextCreateForm"),
    contextNameInput: $("#contextNameInput"),
    contextList: $("#contextList"),
    taskFilterButtons: [...document.querySelectorAll("[data-task-filter]")],
    todayLabel: $("#todayLabel"),
    topbarSubtitle: $("#topbarSubtitle"),
    quickCaptureButton: $("#quickCaptureButton"),
    searchInput: $("#searchInput"),
    searchBox: $("#searchInput").closest(".search-box"),
    globalTopicFilter: $("#globalTopicFilter"),
    globalTopicFilterBox: $("#globalTopicFilter").closest(".topic-filter-box"),
    globalSubtopicFilter: $("#globalSubtopicFilter"),
    globalSubtopicFilterBox: $("#globalSubtopicFilter").closest(".subtopic-filter-box"),
    taskForm: $("#taskForm"),
    taskTitleInput: $("#taskTitleInput"),
    taskDueInput: $("#taskDueInput"),
    taskTopicSelect: $("#taskTopicSelect"),
    taskSubtopicSelect: $("#taskSubtopicSelect"),
    taskList: $("#taskList"),
    jumpToActivityButton: $("#jumpToActivityButton"),
    activityForm: $("#activityForm"),
    activityNoteInput: $("#activityNoteInput"),
    activityTaskSelect: $("#activityTaskSelect"),
    activityTopicSelect: $("#activityTopicSelect"),
    activitySubtopicSelect: $("#activitySubtopicSelect"),
    activityDateInput: $("#activityDateInput"),
    activityStatusInput: $("#activityStatusInput"),
    activityList: $("#activityList"),
    showAllActivityButton: $("#showAllActivityButton"),
    currentWeekPill: $("#currentWeekPill"),
    meetingForm: $("#meetingForm"),
    meetingTitleInput: $("#meetingTitleInput"),
    meetingDateInput: $("#meetingDateInput"),
    meetingTopicSelect: $("#meetingTopicSelect"),
    meetingSubtopicSelect: $("#meetingSubtopicSelect"),
    meetingNotesInput: $("#meetingNotesInput"),
    meetingList: $("#meetingList"),
    noteForm: $("#noteForm"),
    noteTitleInput: $("#noteTitleInput"),
    noteTopicSelect: $("#noteTopicSelect"),
    noteSubtopicSelect: $("#noteSubtopicSelect"),
    noteMeetingSelect: $("#noteMeetingSelect"),
    noteBodyInput: $("#noteBodyInput"),
    noteList: $("#noteList"),
    noteFilterButtons: [...document.querySelectorAll("[data-note-filter]")],
    resourceForm: $("#resourceForm"),
    resourceTitleInput: $("#resourceTitleInput"),
    resourceUrlInput: $("#resourceUrlInput"),
    resourceTopicSelect: $("#resourceTopicSelect"),
    resourceSubtopicSelect: $("#resourceSubtopicSelect"),
    resourceTagsInput: $("#resourceTagsInput"),
    resourceDescriptionInput: $("#resourceDescriptionInput"),
    resourceList: $("#resourceList"),
    resourceFilterButtons: [...document.querySelectorAll("[data-resource-filter]")],
    topicForm: $("#topicForm"),
    topicNameInput: $("#topicNameInput"),
    topicList: $("#topicList"),
    statsPeriodButtons: [...document.querySelectorAll("[data-stats-period]")],
    previousStatsPeriodButton: $("#previousStatsPeriodButton"),
    nextStatsPeriodButton: $("#nextStatsPeriodButton"),
    statsRangeLabel: $("#statsRangeLabel"),
    statsWorkCount: $("#statsWorkCount"),
    statsWorkDetail: $("#statsWorkDetail"),
    statsMeetingCount: $("#statsMeetingCount"),
    statsCompletedCount: $("#statsCompletedCount"),
    statsActiveTaskCount: $("#statsActiveTaskCount"),
    statsTrendChart: $("#statsTrendChart"),
    statsTopicChart: $("#statsTopicChart"),
    statsTaskChart: $("#statsTaskChart"),
    previousWeekButton: $("#previousWeekButton"),
    nextWeekButton: $("#nextWeekButton"),
    weekRangeButton: $("#weekRangeButton"),
    weeklySummary: $("#weeklySummary"),
    emptyWeekMessage: $("#emptyWeekMessage"),
    copySummaryButton: $("#copySummaryButton"),
    weekHighlightInput: $("#weekHighlightInput"),
    weekTopicCount: $("#weekTopicCount"),
    weekWorkCount: $("#weekWorkCount"),
    weekMeetingCount: $("#weekMeetingCount"),
    pendingNavCount: $("#pendingNavCount"),
    activityNavCount: $("#activityNavCount"),
    meetingNavCount: $("#meetingNavCount"),
    noteNavCount: $("#noteNavCount"),
    resourceNavCount: $("#resourceNavCount"),
    topicNavCount: $("#topicNavCount"),
    activeCount: $("#activeCount"),
    todayCount: $("#todayCount"),
    waitingCount: $("#waitingCount"),
    doneCount: $("#doneCount"),
    storageStatus: $("#storageStatus"),
    backupStatus: $("#backupStatus"),
    exportButton: $("#exportButton"),
    importButton: $("#importButton"),
    recoverButton: $("#recoverButton"),
    importInput: $("#importInput"),
    importDialog: $("#importDialog"),
    importDialogDescription: $("#importDialogDescription"),
    toast: $("#toast"),
    toastMessage: $("#toastMessage"),
    toastUndoButton: $("#toastUndoButton"),
    linkDialog: $("#linkDialog"),
    linkForm: $("#linkForm"),
    linkTextInput: $("#linkTextInput"),
    linkUrlInput: $("#linkUrlInput"),
    cancelLinkButton: $("#cancelLinkButton")
  };

  let state = loadState();
  let currentView = "activity";
  let currentTaskFilter = "active";
  let currentTopicFilter = "";
  let currentSubtopicFilter = "";
  let expandedTaskId = null;
  let workTaskId = null;
  let expandedMeetingId = null;
  let meetingTaskId = null;
  let expandedNoteId = null;
  let noteWorkId = null;
  let currentNoteFilter = "active";
  let currentResourceFilter = "active";
  let expandedResourceId = null;
  let expandedTopicId = null;
  let expandedSubtopicTopicId = null;
  let expandedSubtopicId = null;
  let expandedActivityId = null;
  let selectedWeekStart = Core.getWeekStart(new Date());
  let statsPeriod = "month";
  let statsAnchor = new Date();
  let showAllActivity = false;
  let undoSnapshot = null;
  let pendingImport = null;
  let toastTimer = null;
  let highlightTimer = null;
  let linkTarget = null;

  init();

  function init() {
    elements.todayLabel.textContent = capitalize(
      new Intl.DateTimeFormat("es-UY", { weekday: "long", day: "numeric", month: "long" }).format(new Date())
    );
    elements.activityDateInput.value = Core.toDateKey(new Date());
    elements.meetingDateInput.value = Core.toDateKey(new Date());
    bindEvents();
    persist(false);
    renderAll();
    verifyStorage();
    window.setInterval(createAutomaticBackup, AUTO_BACKUP_INTERVAL);
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? Core.normalizeState(JSON.parse(raw)) : Core.createInitialState();
    } catch (error) {
      console.error("No se pudo leer el estado guardado", error);
      return Core.createInitialState();
    }
  }

  function bindEvents() {
    elements.contextSwitcher.addEventListener("change", changeContext);
    elements.manageContextsButton.addEventListener("click", openContextDialog);
    elements.closeContextDialogButton.addEventListener("click", () => elements.contextDialog.close());
    elements.contextCreateForm.addEventListener("submit", createContext);
    elements.contextList.addEventListener("submit", handleContextSubmit);
    elements.contextList.addEventListener("click", handleContextClick);
    elements.navButtons.forEach((button) => button.addEventListener("click", () => switchView(button.dataset.view)));
    elements.taskFilterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        currentTaskFilter = button.dataset.taskFilter;
        expandedTaskId = null;
        workTaskId = null;
        renderTasks();
      });
    });
    elements.taskForm.addEventListener("submit", createTask);
    elements.taskList.addEventListener("click", handleTaskClick);
    elements.taskList.addEventListener("submit", handleTaskSubmit);
    elements.activityForm.addEventListener("submit", createWorkLog);
    elements.activityList.addEventListener("click", handleActivityClick);
    elements.activityList.addEventListener("submit", handleActivitySubmit);
    elements.activityTaskSelect.addEventListener("change", inheritTaskTopic);
    elements.meetingForm.addEventListener("submit", createMeeting);
    elements.meetingList.addEventListener("click", handleMeetingClick);
    elements.meetingList.addEventListener("submit", handleMeetingSubmit);
    elements.noteForm.addEventListener("submit", createNote);
    elements.noteList.addEventListener("click", handleNoteClick);
    elements.noteList.addEventListener("submit", handleNoteSubmit);
    elements.noteFilterButtons.forEach((button) => button.addEventListener("click", () => {
      currentNoteFilter = button.dataset.noteFilter;
      expandedNoteId = null;
      noteWorkId = null;
      renderNotes();
    }));
    elements.resourceForm.addEventListener("submit", createResource);
    elements.resourceUrlInput.addEventListener("input", () => elements.resourceUrlInput.setCustomValidity(""));
    elements.resourceList.addEventListener("click", handleResourceClick);
    elements.resourceList.addEventListener("submit", handleResourceSubmit);
    elements.resourceFilterButtons.forEach((button) => button.addEventListener("click", () => {
      currentResourceFilter = button.dataset.resourceFilter;
      expandedResourceId = null;
      renderResources();
    }));
    elements.topicForm.addEventListener("submit", createTopic);
    elements.topicList.addEventListener("click", handleTopicClick);
    elements.topicList.addEventListener("submit", handleTopicSubmit);
    document.addEventListener("change", handleClassificationChange);
    elements.statsPeriodButtons.forEach((button) => button.addEventListener("click", () => {
      statsPeriod = button.dataset.statsPeriod;
      statsAnchor = new Date();
      renderStats();
    }));
    elements.previousStatsPeriodButton.addEventListener("click", () => changeStatsPeriod(-1));
    elements.nextStatsPeriodButton.addEventListener("click", () => changeStatsPeriod(1));
    elements.statsRangeLabel.addEventListener("click", () => { statsAnchor = new Date(); renderStats(); });
    elements.searchInput.addEventListener("input", renderCurrentList);
    elements.globalTopicFilter.addEventListener("change", () => {
      currentTopicFilter = elements.globalTopicFilter.value;
      currentSubtopicFilter = "";
      renderGlobalSubtopicFilter();
      const inheritedTopic = currentTopicFilter === "__none" ? "" : currentTopicFilter;
      if (currentTopicFilter) {
        staticClassificationPairs().forEach(([topicSelect, subtopicSelect]) => {
          topicSelect.value = inheritedTopic;
          setSubtopicOptions(subtopicSelect, inheritedTopic);
        });
      }
      renderCurrentList();
    });
    elements.globalSubtopicFilter.addEventListener("change", () => {
      currentSubtopicFilter = elements.globalSubtopicFilter.value;
      renderCurrentList();
    });
    elements.jumpToActivityButton.addEventListener("click", () => {
      switchView("activity");
      elements.activityNoteInput.focus();
    });
    elements.quickCaptureButton.addEventListener("click", () => {
      switchView("activity");
      elements.activityNoteInput.focus();
    });
    elements.showAllActivityButton.addEventListener("click", () => {
      showAllActivity = !showAllActivity;
      renderActivity();
    });
    elements.previousWeekButton.addEventListener("click", () => changeWeek(-7));
    elements.nextWeekButton.addEventListener("click", () => changeWeek(7));
    elements.weekRangeButton.addEventListener("click", () => {
      selectedWeekStart = Core.getWeekStart(new Date());
      renderWeek();
    });
    elements.copySummaryButton.addEventListener("click", copyWeeklySummary);
    elements.weekHighlightInput.addEventListener("input", saveWeeklyHighlight);
    elements.exportButton.addEventListener("click", exportBackup);
    elements.importButton.addEventListener("click", () => elements.importInput.click());
    elements.importInput.addEventListener("change", prepareImport);
    elements.recoverButton.addEventListener("click", recoverAutomaticBackup);
    elements.importDialog.addEventListener("close", finishImport);
    elements.toastUndoButton.addEventListener("click", undoLastAction);
    document.addEventListener("click", openLinkDialog);
    elements.linkForm.addEventListener("submit", insertLink);
    elements.cancelLinkButton.addEventListener("click", () => elements.linkDialog.close());
    elements.linkUrlInput.addEventListener("input", () => elements.linkUrlInput.setCustomValidity(""));
    elements.linkDialog.addEventListener("close", () => { linkTarget = null; });
    document.addEventListener("keydown", handleKeyboard);
    window.addEventListener("storage", handleExternalStorageChange);
  }

  function changeContext() {
    const context = getContext(elements.contextSwitcher.value);
    if (!context || context.archivedAt || context.id === currentContextId()) return;
    state.settings.activeContextId = context.id;
    resetContextScopedUi();
    persist();
    renderAll();
    showToast(`Espacio cambiado a ${context.name}.`);
  }

  function openContextDialog() {
    renderContexts();
    elements.contextDialog.showModal();
    requestAnimationFrame(() => elements.contextNameInput.focus());
  }

  function createContext(event) {
    event.preventDefault();
    const name = elements.contextNameInput.value.trim();
    if (!name) return;
    if (hasDuplicateContext(name)) { showToast("Ya existe un espacio con ese nombre."); return; }
    snapshotForUndo();
    const now = new Date().toISOString();
    const context = { id: createId(), name: name.slice(0, 80), createdAt: now, updatedAt: now, archivedAt: null };
    state.contexts.push(context);
    state.settings.activeContextId = context.id;
    elements.contextCreateForm.reset();
    resetContextScopedUi();
    persist(); renderAll(); renderContexts();
    showToast(`Espacio ${context.name} creado.`, true);
  }

  function handleContextSubmit(event) {
    if (!event.target.matches(".context-edit-form")) return;
    event.preventDefault();
    const context = getContext(event.target.dataset.contextId);
    if (!context) return;
    const name = String(new FormData(event.target).get("name") || "").trim();
    if (!name) return;
    if (hasDuplicateContext(name, context.id)) { showToast("Ya existe un espacio con ese nombre."); return; }
    snapshotForUndo();
    context.name = name.slice(0, 80);
    context.updatedAt = new Date().toISOString();
    persist(); renderAll(); renderContexts();
    showToast("Espacio actualizado.", true);
  }

  function handleContextClick(event) {
    const button = event.target.closest("button[data-context-action]");
    if (!button) return;
    const context = getContext(button.dataset.contextId);
    if (!context) return;
    const action = button.dataset.contextAction;
    if (action === "switch") {
      state.settings.activeContextId = context.id;
      resetContextScopedUi();
      persist(); renderAll();
      elements.contextDialog.close();
      showToast(`Espacio cambiado a ${context.name}.`);
    } else if (action === "toggle-archive") {
      const active = activeContexts();
      if (!context.archivedAt && active.length === 1) {
        showToast("Necesitás al menos un espacio activo.");
        return;
      }
      snapshotForUndo();
      context.archivedAt = context.archivedAt ? null : new Date().toISOString();
      context.updatedAt = new Date().toISOString();
      if (context.archivedAt && context.id === currentContextId()) {
        state.settings.activeContextId = active.find((item) => item.id !== context.id).id;
        resetContextScopedUi();
      }
      persist(); renderAll(); renderContexts();
      showToast(context.archivedAt ? "Espacio archivado." : "Espacio restaurado.", true);
    }
  }

  function renderContexts() {
    const active = activeContexts().sort((a, b) => a.name.localeCompare(b.name, "es"));
    elements.contextSwitcher.innerHTML = active.map((context) => `<option value="${escapeHtml(context.id)}">${escapeHtml(context.name)}</option>`).join("");
    elements.contextSwitcher.value = currentContextId();
    document.title = `${getContext(currentContextId())?.name || "General"} — Bitácora`;
    const contexts = [...state.contexts].sort((a, b) => Number(Boolean(a.archivedAt)) - Number(Boolean(b.archivedAt)) || a.name.localeCompare(b.name, "es"));
    elements.contextList.innerHTML = contexts.map((context) => {
      const count = contextItemCount(context.id);
      const current = context.id === currentContextId();
      return `<article class="context-row ${context.archivedAt ? "is-archived" : ""}"><form class="context-edit-form" data-context-id="${context.id}"><label><span class="sr-only">Nombre del espacio</span><input name="name" maxlength="80" value="${escapeHtml(context.name)}" required /></label><button class="task-action-button" type="submit">Guardar</button></form><div class="context-row-meta"><span>${context.archivedAt ? "Archivado" : current ? "Espacio actual" : `${count} elemento${count === 1 ? "" : "s"}`}</span><div class="entity-actions">${!context.archivedAt && !current ? `<button class="task-action-button" data-context-action="switch" data-context-id="${context.id}" type="button">Abrir</button>` : ""}<button class="task-action-button" data-context-action="toggle-archive" data-context-id="${context.id}" type="button">${context.archivedAt ? "Restaurar" : "Archivar"}</button></div></div></article>`;
    }).join("");
  }

  function resetContextScopedUi() {
    currentTopicFilter = "";
    currentSubtopicFilter = "";
    currentNoteFilter = "active";
    currentResourceFilter = "active";
    expandedResourceId = null;
    expandedTaskId = null;
    workTaskId = null;
    expandedMeetingId = null;
    meetingTaskId = null;
    expandedNoteId = null;
    noteWorkId = null;
    expandedTopicId = null;
    expandedSubtopicTopicId = null;
    expandedSubtopicId = null;
    expandedActivityId = null;
    elements.searchInput.value = "";
    elements.weekHighlightInput.blur();
    elements.taskForm.reset();
    elements.activityForm.reset();
    elements.meetingForm.reset();
    elements.noteForm.reset();
    elements.resourceForm.reset();
    elements.topicForm.reset();
    elements.activityDateInput.value = Core.toDateKey(new Date());
    elements.meetingDateInput.value = Core.toDateKey(new Date());
  }

  function createTask(event) {
    event.preventDefault();
    const title = elements.taskTitleInput.value.trim();
    if (!title) return;
    snapshotForUndo();
    const now = new Date().toISOString();
    state.tasks.unshift({
      id: createId(), contextId: currentContextId(), title: title.slice(0, 240), description: "", status: "pending",
      dueDate: elements.taskDueInput.value, topicId: elements.taskTopicSelect.value || null,
      subtopicId: selectedSubtopicId(elements.taskTopicSelect.value, elements.taskSubtopicSelect.value),
      meetingId: null, createdAt: now, updatedAt: now, completedAt: null, archivedAt: null
    });
    persist();
    elements.taskForm.reset();
    setSubtopicOptions(elements.taskSubtopicSelect, "");
    renderAll();
    elements.taskTitleInput.focus();
    showToast("Pendiente agregado.", true);
  }

  function handleTaskClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const task = getTask(button.dataset.taskId);
    if (!task) return;
    const action = button.dataset.action;
    if (action === "toggle-details") {
      const opening = expandedTaskId !== task.id;
      expandedTaskId = opening ? task.id : null;
      workTaskId = null;
      renderTasks();
      requestAnimationFrame(() => {
        const selector = opening
          ? `.task-edit-form[data-task-id="${cssEscape(task.id)}"] input[name="title"]`
          : `[data-action="toggle-details"][data-task-id="${cssEscape(task.id)}"]`;
        document.querySelector(selector)?.focus();
      });
    } else if (action === "toggle-work") {
      workTaskId = workTaskId === task.id ? null : task.id;
      expandedTaskId = null;
      renderTasks();
      requestAnimationFrame(() => document.querySelector(`[data-work-input="${cssEscape(task.id)}"]`)?.focus());
    } else if (action === "toggle-done") {
      snapshotForUndo();
      const wasDone = task.status === "done";
      task.status = wasDone ? "pending" : "done";
      task.completedAt = wasDone ? null : new Date().toISOString();
      task.updatedAt = new Date().toISOString();
      addSystemActivity(task, wasDone ? "reopened" : "completed");
      persist(); renderAll(); showToast(wasDone ? "Volvió a pendientes." : "Tarea terminada y registrada.", true);
    } else if (action === "toggle-waiting") {
      snapshotForUndo();
      const wasWaiting = task.status === "waiting";
      task.status = wasWaiting ? "pending" : "waiting";
      task.updatedAt = new Date().toISOString();
      addSystemActivity(task, wasWaiting ? "reopened" : "waiting");
      persist(); renderAll(); showToast(wasWaiting ? "Volvió a pendientes." : "Quedó en espera.", true);
    } else if (action === "archive-task") {
      snapshotForUndo(); task.archivedAt = new Date().toISOString(); task.updatedAt = new Date().toISOString();
      expandedTaskId = null; persist(); renderAll();
      focusAfterRender(null, elements.taskTitleInput);
      showToast("Tarea archivada.", true);
    }
  }

  function handleTaskSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const task = getTask(form.dataset.taskId);
    if (!task) return;
    const data = new FormData(form);
    if (form.matches(".task-edit-form")) {
      const title = String(data.get("title") || "").trim();
      if (!title) return;
      snapshotForUndo();
      task.title = title.slice(0, 240);
      task.description = String(data.get("description") || "").trim().slice(0, 1000);
      task.dueDate = String(data.get("dueDate") || "");
      task.topicId = String(data.get("topicId") || "") || null;
      task.subtopicId = selectedSubtopicId(task.topicId, String(data.get("subtopicId") || ""));
      task.updatedAt = new Date().toISOString();
      expandedTaskId = null; persist(); renderAll();
      focusAfterRender(`[data-action="toggle-details"][data-task-id="${cssEscape(task.id)}"]`, elements.taskTitleInput);
      showToast("Pendiente actualizado.", true);
    } else if (form.matches(".work-inline-form")) {
      const note = String(data.get("note") || "").trim();
      if (!note) return;
      snapshotForUndo();
      state.activity.unshift(newWorkLog(note, task.topicId, task.subtopicId, task.id));
      workTaskId = null; persist(); renderAll(); showToast("Trabajo registrado.", true);
    }
  }

  function createWorkLog(event) {
    event.preventDefault();
    const note = elements.activityNoteInput.value.trim();
    if (!note) return;
    snapshotForUndo();
    const task = getTask(elements.activityTaskSelect.value);
    const topicId = elements.activityTopicSelect.value || null;
    state.activity.unshift({
      id: createId(), contextId: currentContextId(), taskId: task?.id || null, topicId,
      subtopicId: selectedSubtopicId(topicId, elements.activitySubtopicSelect.value),
      at: dateKeyToISO(elements.activityDateInput.value), type: elements.activityStatusInput.value || "work",
      note: note.slice(0, 500), deletedAt: null
    });
    if (task) task.updatedAt = new Date().toISOString();
    persist();
    elements.activityNoteInput.value = "";
    elements.activityTaskSelect.value = "";
    elements.activityTopicSelect.value = "";
    setSubtopicOptions(elements.activitySubtopicSelect, "");
    elements.activityDateInput.value = Core.toDateKey(new Date());
    elements.activityStatusInput.value = "work";
    renderAll(); elements.activityNoteInput.focus(); showToast("Trabajo registrado.", true);
  }

  function handleActivityClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const item = state.activity.find((entry) => entry.id === button.dataset.activityId);
    if (!item) return;
    if (button.dataset.action === "edit-activity" && ["work", "in_progress", "blocked"].includes(item.type)) {
      const opening = expandedActivityId !== item.id;
      expandedActivityId = opening ? item.id : null;
      renderActivity();
      focusAfterRender(
        opening
          ? `[data-activity-edit-input="${cssEscape(item.id)}"]`
          : `[data-action="edit-activity"][data-activity-id="${cssEscape(item.id)}"]`,
        elements.activityNoteInput
      );
    } else if (button.dataset.action === "delete-activity") {
      snapshotForUndo();
      item.deletedAt = new Date().toISOString();
      expandedActivityId = null;
      persist(); renderAll();
      focusAfterRender(null, elements.activityNoteInput);
      showToast("Registro eliminado.", true);
    }
  }

  function handleActivitySubmit(event) {
    if (!event.target.matches(".activity-edit-form")) return;
    event.preventDefault();
    const item = state.activity.find((entry) => entry.id === event.target.dataset.activityId);
    if (!item || item.type !== "work") return;
    const data = new FormData(event.target);
    const note = String(data.get("note") || "").trim();
    if (!note) return;
    snapshotForUndo();
    item.note = note.slice(0, 500);
    item.type = ["work", "in_progress", "blocked"].includes(String(data.get("status"))) ? String(data.get("status")) : "work";
    item.topicId = String(data.get("topicId") || "") || null;
    item.subtopicId = selectedSubtopicId(item.topicId, String(data.get("subtopicId") || ""));
    expandedActivityId = null;
    persist(); renderAll();
    focusAfterRender(`[data-action="edit-activity"][data-activity-id="${cssEscape(item.id)}"]`, elements.activityNoteInput);
    showToast("Trabajo actualizado.", true);
  }

  function inheritTaskTopic() {
    const task = getTask(elements.activityTaskSelect.value);
    if (!task) return;
    elements.activityTopicSelect.value = task?.topicId || "";
    setSubtopicOptions(elements.activitySubtopicSelect, task?.topicId || "", task?.subtopicId || "");
  }

  function createMeeting(event) {
    event.preventDefault();
    const title = elements.meetingTitleInput.value.trim();
    if (!title) return;
    snapshotForUndo();
    const now = new Date().toISOString();
    state.meetings.unshift({
      id: createId(), contextId: currentContextId(), title: title.slice(0, 240), date: elements.meetingDateInput.value,
      topicId: elements.meetingTopicSelect.value || null,
      subtopicId: selectedSubtopicId(elements.meetingTopicSelect.value, elements.meetingSubtopicSelect.value),
      notes: elements.meetingNotesInput.value.trim().slice(0, 5000),
      createdAt: now, updatedAt: now, archivedAt: null
    });
    persist(); elements.meetingForm.reset(); elements.meetingDateInput.value = Core.toDateKey(new Date());
    setSubtopicOptions(elements.meetingSubtopicSelect, "");
    renderAll(); elements.meetingTitleInput.focus(); showToast("Reunión guardada.", true);
  }

  function handleMeetingClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const meeting = getMeeting(button.dataset.meetingId);
    if (!meeting) return;
    const action = button.dataset.action;
    if (action === "toggle-meeting-edit") {
      const opening = expandedMeetingId !== meeting.id;
      expandedMeetingId = opening ? meeting.id : null;
      meetingTaskId = null; renderMeetings();
      focusAfterRender(
        opening
          ? `.meeting-edit-form[data-meeting-id="${cssEscape(meeting.id)}"] input[name="title"]`
          : `[data-action="toggle-meeting-edit"][data-meeting-id="${cssEscape(meeting.id)}"]`,
        elements.meetingTitleInput
      );
    } else if (action === "toggle-meeting-task") {
      meetingTaskId = meetingTaskId === meeting.id ? null : meeting.id;
      expandedMeetingId = null; renderMeetings();
      requestAnimationFrame(() => document.querySelector(`[data-meeting-task-input="${cssEscape(meeting.id)}"]`)?.focus());
    } else if (action === "archive-meeting") {
      snapshotForUndo(); meeting.archivedAt = new Date().toISOString(); meeting.updatedAt = new Date().toISOString();
      expandedMeetingId = null; persist(); renderAll();
      focusAfterRender(null, elements.meetingTitleInput);
      showToast("Reunión eliminada.", true);
    }
  }

  function handleMeetingSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const meeting = getMeeting(form.dataset.meetingId);
    if (!meeting) return;
    const data = new FormData(form);
    if (form.matches(".meeting-edit-form")) {
      const title = String(data.get("title") || "").trim();
      if (!title) return;
      snapshotForUndo();
      meeting.title = title.slice(0, 240);
      meeting.date = String(data.get("date") || meeting.date);
      meeting.topicId = String(data.get("topicId") || "") || null;
      meeting.subtopicId = selectedSubtopicId(meeting.topicId, String(data.get("subtopicId") || ""));
      meeting.notes = String(data.get("notes") || "").trim().slice(0, 5000);
      meeting.updatedAt = new Date().toISOString();
      expandedMeetingId = null; persist(); renderAll();
      focusAfterRender(`[data-action="toggle-meeting-edit"][data-meeting-id="${cssEscape(meeting.id)}"]`, elements.meetingTitleInput);
      showToast("Reunión actualizada.", true);
    } else if (form.matches(".meeting-task-form")) {
      const title = String(data.get("title") || "").trim();
      if (!title) return;
      snapshotForUndo();
      const now = new Date().toISOString();
      state.tasks.unshift({
        id: createId(), contextId: meeting.contextId, title: title.slice(0, 240), description: "", status: "pending",
        dueDate: String(data.get("dueDate") || ""), topicId: meeting.topicId,
        subtopicId: meeting.subtopicId,
        meetingId: meeting.id, createdAt: now, updatedAt: now, completedAt: null, archivedAt: null
      });
      meetingTaskId = null; persist(); renderAll(); showToast("Pendiente asociado a la reunión.", true);
    }
  }

  function createNote(event) {
    event.preventDefault();
    const title = elements.noteTitleInput.value.trim();
    if (!title) return;
    snapshotForUndo();
    const now = new Date().toISOString();
    state.notes.unshift({
      id: createId(), contextId: currentContextId(), title: title.slice(0, 240), body: elements.noteBodyInput.value.trim().slice(0, 10000),
      topicId: elements.noteTopicSelect.value || null,
      subtopicId: selectedSubtopicId(elements.noteTopicSelect.value, elements.noteSubtopicSelect.value),
      meetingId: elements.noteMeetingSelect.value || null,
      createdAt: now, updatedAt: now, pinnedAt: null, archivedAt: null
    });
    persist(); elements.noteForm.reset(); setSubtopicOptions(elements.noteSubtopicSelect, "");
    renderAll(); elements.noteTitleInput.focus(); showToast("Nota guardada.", true);
  }

  function handleNoteClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const note = getNote(button.dataset.noteId);
    if (!note) return;
    const action = button.dataset.action;
    if (action === "copy-note") {
      copyNote(note);
    } else if (action === "toggle-note-pin") {
      snapshotForUndo();
      note.pinnedAt = note.pinnedAt ? null : new Date().toISOString();
      note.updatedAt = new Date().toISOString();
      persist(); renderAll();
      showToast(note.pinnedAt ? "Nota fijada arriba." : "Nota quitada de fijadas.", true);
    } else if (action === "create-task-from-note") {
      snapshotForUndo();
      const now = new Date().toISOString();
      state.tasks.unshift({
        id: createId(), contextId: note.contextId, title: note.title.slice(0, 240), description: note.body.slice(0, 1000), status: "pending",
        dueDate: "", topicId: note.topicId, subtopicId: note.subtopicId,
        meetingId: null, createdAt: now, updatedAt: now, completedAt: null, archivedAt: null
      });
      persist(); renderAll(); showToast("Pendiente creado desde la nota.", true);
    } else if (action === "toggle-note-work") {
      const opening = noteWorkId !== note.id;
      noteWorkId = opening ? note.id : null;
      expandedNoteId = null;
      renderNotes();
      focusAfterRender(opening ? `[data-note-work-input="${cssEscape(note.id)}"]` : `[data-action="toggle-note-work"][data-note-id="${cssEscape(note.id)}"]`, elements.noteTitleInput);
    } else if (action === "toggle-note-edit") {
      const opening = expandedNoteId !== note.id;
      expandedNoteId = opening ? note.id : null; noteWorkId = null; renderNotes();
      focusAfterRender(
        opening
          ? `.note-edit-form[data-note-id="${cssEscape(note.id)}"] input[name="title"]`
          : `[data-action="toggle-note-edit"][data-note-id="${cssEscape(note.id)}"]`,
        elements.noteTitleInput
      );
    } else if (action === "toggle-note-archive") {
      snapshotForUndo(); note.archivedAt = note.archivedAt ? null : new Date().toISOString(); note.updatedAt = new Date().toISOString();
      if (!note.archivedAt && currentNoteFilter === "archived") currentNoteFilter = "active";
      expandedNoteId = null; persist(); renderAll();
      focusAfterRender(null, elements.noteTitleInput);
      showToast(note.archivedAt ? "Nota archivada." : "Nota restaurada.", true);
    }
  }

  function handleNoteSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const note = getNote(form.dataset.noteId);
    if (!note) return;
    const data = new FormData(form);
    if (form.matches(".note-work-form")) {
      const work = String(data.get("note") || "").trim();
      if (!work) return;
      snapshotForUndo();
      state.activity.unshift(newWorkLog(work, note.topicId, note.subtopicId, null));
      noteWorkId = null; persist(); renderAll();
      showToast("Trabajo registrado desde la nota.", true);
      return;
    }
    const title = String(data.get("title") || "").trim();
    if (!title) return;
    snapshotForUndo();
    note.title = title.slice(0, 240);
    note.body = String(data.get("body") || "").trim().slice(0, 10000);
    note.topicId = String(data.get("topicId") || "") || null;
    note.subtopicId = selectedSubtopicId(note.topicId, String(data.get("subtopicId") || ""));
    const relatedMeeting = getMeeting(String(data.get("meetingId") || ""));
    note.meetingId = relatedMeeting?.contextId === note.contextId ? relatedMeeting.id : null;
    note.updatedAt = new Date().toISOString();
    expandedNoteId = null; persist(); renderAll();
    focusAfterRender(`[data-action="toggle-note-edit"][data-note-id="${cssEscape(note.id)}"]`, elements.noteTitleInput);
    showToast("Nota actualizada.", true);
  }

  function createResource(event) {
    event.preventDefault();
    const url = normalizeWebUrl(elements.resourceUrlInput.value);
    const title = elements.resourceTitleInput.value.trim() || resourceHost(url);
    if (!url) {
      elements.resourceUrlInput.setCustomValidity("Ingresá una dirección que empiece con http:// o https://");
      elements.resourceUrlInput.reportValidity();
      return;
    }
    snapshotForUndo();
    const now = new Date().toISOString();
    state.resources.unshift({
      id: createId(), contextId: currentContextId(), title: title.slice(0, 240), url,
      description: elements.resourceDescriptionInput.value.trim().slice(0, 1200),
      topicId: elements.resourceTopicSelect.value || null,
      subtopicId: selectedSubtopicId(elements.resourceTopicSelect.value, elements.resourceSubtopicSelect.value),
      tags: parseTags(elements.resourceTagsInput.value), favoriteAt: null, lastOpenedAt: null,
      createdAt: now, updatedAt: now, archivedAt: null
    });
    persist(); elements.resourceForm.reset(); setSubtopicOptions(elements.resourceSubtopicSelect, "");
    renderAll(); elements.resourceTitleInput.focus(); showToast("Recurso guardado.", true);
  }

  function handleResourceClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const resource = getResource(button.dataset.resourceId);
    if (!resource) return;
    const action = button.dataset.action;
    if (action === "open-resource") {
      window.open(resource.url, "_blank", "noopener,noreferrer");
      resource.lastOpenedAt = new Date().toISOString(); resource.updatedAt = resource.lastOpenedAt;
      persist(); renderResources();
    } else if (action === "copy-resource") {
      copyText(resource.url, "Dirección copiada.");
    } else if (action === "toggle-resource-favorite") {
      snapshotForUndo();
      resource.favoriteAt = resource.favoriteAt ? null : new Date().toISOString();
      resource.updatedAt = new Date().toISOString();
      persist(); renderAll(); showToast(resource.favoriteAt ? "Recurso agregado a favoritos." : "Recurso quitado de favoritos.", true);
    } else if (action === "toggle-resource-edit") {
      const opening = expandedResourceId !== resource.id;
      expandedResourceId = opening ? resource.id : null; renderResources();
      focusAfterRender(opening ? `.resource-edit-form[data-resource-id="${cssEscape(resource.id)}"] input[name="title"]` : `[data-action="toggle-resource-edit"][data-resource-id="${cssEscape(resource.id)}"]`, elements.resourceTitleInput);
    } else if (action === "toggle-resource-archive") {
      snapshotForUndo();
      resource.archivedAt = resource.archivedAt ? null : new Date().toISOString();
      resource.updatedAt = new Date().toISOString(); expandedResourceId = null;
      if (!resource.archivedAt && currentResourceFilter === "archived") currentResourceFilter = "active";
      persist(); renderAll(); showToast(resource.archivedAt ? "Recurso archivado." : "Recurso restaurado.", true);
    }
  }

  function handleResourceSubmit(event) {
    if (!event.target.matches(".resource-edit-form")) return;
    event.preventDefault();
    const resource = getResource(event.target.dataset.resourceId);
    if (!resource) return;
    const data = new FormData(event.target);
    const title = String(data.get("title") || "").trim();
    const url = normalizeWebUrl(data.get("url"));
    const urlInput = event.target.querySelector('input[name="url"]');
    if (!title || !url) {
      urlInput.setCustomValidity("Ingresá una dirección que empiece con http:// o https://"); urlInput.reportValidity(); return;
    }
    snapshotForUndo();
    resource.title = title.slice(0, 240); resource.url = url;
    resource.description = String(data.get("description") || "").trim().slice(0, 1200);
    resource.topicId = String(data.get("topicId") || "") || null;
    resource.subtopicId = selectedSubtopicId(resource.topicId, String(data.get("subtopicId") || ""));
    resource.tags = parseTags(data.get("tags")); resource.updatedAt = new Date().toISOString();
    expandedResourceId = null; persist(); renderAll();
    focusAfterRender(`[data-action="toggle-resource-edit"][data-resource-id="${cssEscape(resource.id)}"]`, elements.resourceTitleInput);
    showToast("Recurso actualizado.", true);
  }

  function createTopic(event) {
    event.preventDefault();
    const name = elements.topicNameInput.value.trim();
    if (!name) return;
    if (state.topics.some((topic) => topic.contextId === currentContextId() && !topic.archivedAt && topic.name.toLocaleLowerCase("es") === name.toLocaleLowerCase("es"))) {
      showToast("Ya existe un tema con ese nombre."); return;
    }
    snapshotForUndo();
    const now = new Date().toISOString();
    state.topics.push({ id: createId(), contextId: currentContextId(), name: name.slice(0, 120), createdAt: now, updatedAt: now, archivedAt: null });
    persist(); elements.topicForm.reset(); renderAll(); elements.topicNameInput.focus(); showToast("Tema creado.", true);
  }

  function handleTopicClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const topic = getTopic(button.dataset.topicId);
    if (!topic) return;
    const action = button.dataset.action;
    if (action === "toggle-subtopic-create") {
      expandedSubtopicTopicId = expandedSubtopicTopicId === topic.id ? null : topic.id;
      expandedSubtopicId = null;
      renderTopics();
      focusAfterRender(`.subtopic-create-form[data-topic-id="${cssEscape(topic.id)}"] input[name="name"]`, elements.topicNameInput);
    } else if (action === "toggle-subtopic-edit") {
      const subtopic = getSubtopic(button.dataset.subtopicId);
      if (!subtopic) return;
      expandedSubtopicId = expandedSubtopicId === subtopic.id ? null : subtopic.id;
      expandedSubtopicTopicId = null;
      renderTopics();
      focusAfterRender(`.subtopic-edit-form[data-subtopic-id="${cssEscape(subtopic.id)}"] input[name="name"]`, elements.topicNameInput);
    } else if (action === "toggle-subtopic-archive") {
      const subtopic = getSubtopic(button.dataset.subtopicId);
      if (!subtopic) return;
      snapshotForUndo();
      subtopic.archivedAt = subtopic.archivedAt ? null : new Date().toISOString();
      subtopic.updatedAt = new Date().toISOString();
      persist(); renderAll();
      showToast(subtopic.archivedAt ? "Subtema archivado." : "Subtema restaurado.", true);
    } else if (action === "toggle-topic-edit") {
      const opening = expandedTopicId !== topic.id;
      expandedTopicId = opening ? topic.id : null; renderTopics();
      focusAfterRender(
        opening
          ? `.topic-edit-form[data-topic-id="${cssEscape(topic.id)}"] input[name="name"]`
          : `[data-action="toggle-topic-edit"][data-topic-id="${cssEscape(topic.id)}"]`,
        elements.topicNameInput
      );
    } else if (action === "toggle-topic-archive") {
      snapshotForUndo();
      topic.archivedAt = topic.archivedAt ? null : new Date().toISOString();
      topic.updatedAt = new Date().toISOString();
      persist(); renderAll();
      focusAfterRender(`[data-action="toggle-topic-archive"][data-topic-id="${cssEscape(topic.id)}"]`, elements.topicNameInput);
      showToast(topic.archivedAt ? "Tema archivado." : "Tema restaurado.", true);
    }
  }

  function handleTopicSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const topic = getTopic(form.dataset.topicId);
    if (!topic) return;
    const name = String(new FormData(form).get("name") || "").trim();
    if (!name) return;
    if (form.matches(".subtopic-create-form")) {
      if (hasDuplicateSubtopic(topic.id, name)) { showToast("Ya existe ese subtema dentro del tema."); return; }
      snapshotForUndo();
      const now = new Date().toISOString();
      state.subtopics.push({ id: createId(), contextId: topic.contextId, topicId: topic.id, name: name.slice(0, 120), createdAt: now, updatedAt: now, archivedAt: null });
      expandedSubtopicTopicId = null; persist(); renderAll();
      showToast("Subtema creado.", true);
    } else if (form.matches(".subtopic-edit-form")) {
      const subtopic = getSubtopic(form.dataset.subtopicId);
      if (!subtopic) return;
      if (hasDuplicateSubtopic(topic.id, name, subtopic.id)) { showToast("Ya existe ese subtema dentro del tema."); return; }
      snapshotForUndo(); subtopic.name = name.slice(0, 120); subtopic.updatedAt = new Date().toISOString();
      expandedSubtopicId = null; persist(); renderAll();
      showToast("Subtema actualizado.", true);
    } else if (form.matches(".topic-edit-form")) {
      if (state.topics.some((item) => item.contextId === currentContextId() && item.id !== topic.id && !item.archivedAt && item.name.toLocaleLowerCase("es") === name.toLocaleLowerCase("es"))) {
        showToast("Ya existe un tema con ese nombre."); return;
      }
      snapshotForUndo(); topic.name = name.slice(0, 120); topic.updatedAt = new Date().toISOString();
      expandedTopicId = null; persist(); renderAll();
      focusAfterRender(`[data-action="toggle-topic-edit"][data-topic-id="${cssEscape(topic.id)}"]`, elements.topicNameInput);
      showToast("Tema actualizado.", true);
    }
  }

  function switchView(view) {
    const allowed = ["tasks", "activity", "meetings", "notes", "resources", "topics", "stats", "week"];
    if (!allowed.includes(view)) return;
    if (currentView !== view) elements.searchInput.value = "";
    currentView = view;
    elements.navButtons.forEach((button) => {
      const active = button.dataset.view === view;
      button.classList.toggle("is-active", active);
      active ? button.setAttribute("aria-current", "page") : button.removeAttribute("aria-current");
    });
    elements.viewPanels.forEach((panel) => {
      const active = panel.dataset.viewPanel === view;
      panel.hidden = !active; panel.classList.toggle("is-active", active);
    });
    const searchable = !["week", "stats"].includes(view);
    elements.searchBox.hidden = !searchable;
    elements.globalTopicFilterBox.hidden = !["tasks", "activity", "meetings", "notes", "resources"].includes(view);
    elements.globalSubtopicFilterBox.hidden = !["tasks", "activity", "meetings", "notes", "resources"].includes(view);
    const labels = {
      tasks: ["Buscar pendientes", "Organizá lo que sigue sin perder de vista lo que ya hiciste."],
      activity: ["Buscar trabajo", "Cada línea que registres hoy te ahorra memoria el viernes."],
      meetings: ["Buscar reuniones", "El informe usa sus títulos; las notas siguen siendo privadas."],
      notes: ["Buscar notas", "Guardá contexto sin mezclarlo con el trabajo informado."],
      resources: ["Buscar recursos", "Encontrá sistemas, documentos y herramientas por nombre, tema o etiqueta."],
      topics: ["Buscar categorías", "Organizá todo por temas amplios y subtemas concretos."],
      stats: ["", "Una lectura del período elegido, sin medir horas."],
      week: ["", "Revisá, copiá y pegá el borrador en tu correo."]
    }[view];
    elements.searchInput.placeholder = labels[0];
    elements.topbarSubtitle.textContent = labels[1];
    renderCurrentList();
  }

  function renderAll() {
    renderContexts();
    renderTopicOptions();
    renderCounts();
    renderTasks();
    renderActivity();
    renderMeetings();
    renderNotes();
    renderResources();
    renderTopics();
    renderStats();
    renderWeek();
    renderBackupStatus();
    renderRecoveryStatus();
  }

  function renderCurrentList() {
    ({ tasks: renderTasks, activity: renderActivity, meetings: renderMeetings, notes: renderNotes, resources: renderResources, topics: renderTopics, stats: renderStats, week: renderWeek }[currentView])();
  }

  function renderTopicOptions() {
    const active = activeTopics().sort((a, b) => a.name.localeCompare(b.name, "es"));
    const simpleOptions = `<option value="">Sin tema</option>${active.map(topicOption).join("")}`;
    staticClassificationPairs().forEach(([topicSelect, subtopicSelect]) => {
      const previousTopic = topicSelect.value;
      const previousSubtopic = subtopicSelect.value;
      topicSelect.innerHTML = simpleOptions;
      if (active.some((topic) => topic.id === previousTopic)) topicSelect.value = previousTopic;
      setSubtopicOptions(subtopicSelect, topicSelect.value, previousSubtopic);
    });
    const previousFilter = currentTopicFilter;
    const contextTopics = state.topics.filter((topic) => topic.contextId === currentContextId());
    elements.globalTopicFilter.innerHTML = `<option value="">Todos</option><option value="__none">Sin tema</option>${contextTopics
      .sort((a, b) => a.name.localeCompare(b.name, "es"))
      .map((topic) => `<option value="${escapeHtml(topic.id)}">${escapeHtml(topic.name)}${topic.archivedAt ? " (archivado)" : ""}</option>`)
      .join("")}`;
    if (["", "__none", ...contextTopics.map((topic) => topic.id)].includes(previousFilter)) {
      elements.globalTopicFilter.value = previousFilter;
    } else {
      currentTopicFilter = "";
      currentSubtopicFilter = "";
    }
    renderGlobalSubtopicFilter();
    renderTaskSelect();
    renderNoteMeetingSelect();
  }

  function renderNoteMeetingSelect() {
    const previous = elements.noteMeetingSelect.value;
    const meetings = visibleMeetings().sort((a, b) => b.date.localeCompare(a.date));
    elements.noteMeetingSelect.innerHTML = `<option value="">Sin reunión</option>${meetings.map((meeting) => `<option value="${escapeHtml(meeting.id)}">${escapeHtml(formatShortDate(meeting.date))} — ${escapeHtml(meeting.title)}</option>`).join("")}`;
    if (meetings.some((meeting) => meeting.id === previous)) elements.noteMeetingSelect.value = previous;
  }

  function renderGlobalSubtopicFilter() {
    const topicId = currentTopicFilter && currentTopicFilter !== "__none" ? currentTopicFilter : "";
    const options = topicId ? state.subtopics
      .filter((subtopic) => subtopic.contextId === currentContextId() && subtopic.topicId === topicId)
      .sort((a, b) => Number(Boolean(a.archivedAt)) - Number(Boolean(b.archivedAt)) || a.name.localeCompare(b.name, "es")) : [];
    elements.globalSubtopicFilter.disabled = !topicId;
    elements.globalSubtopicFilter.innerHTML = `<option value="">Todos los subtemas</option><option value="__none">Sin subtema</option>${options.map((subtopic) => `<option value="${escapeHtml(subtopic.id)}">${escapeHtml(subtopic.name)}${subtopic.archivedAt ? " (archivado)" : ""}</option>`).join("")}`;
    if (topicId && ["", "__none", ...options.map((item) => item.id)].includes(currentSubtopicFilter)) {
      elements.globalSubtopicFilter.value = currentSubtopicFilter;
    } else {
      currentSubtopicFilter = "";
    }
  }

  function renderTaskSelect() {
    const previous = elements.activityTaskSelect.value;
    const tasks = visibleTasks().filter((task) => task.status !== "done").sort(sortByDueDate);
    elements.activityTaskSelect.innerHTML = `<option value="">Sin pendiente relacionado</option>${tasks
      .map((task) => `<option value="${escapeHtml(task.id)}">${escapeHtml(task.title)}</option>`).join("")}`;
    if (tasks.some((task) => task.id === previous)) elements.activityTaskSelect.value = previous;
  }

  function renderCounts() {
    const tasks = visibleTasks();
    const today = Core.toDateKey(new Date());
    const weekStart = Core.getWeekStart(new Date());
    const report = Core.buildWeeklyReport(state, weekStart, currentContextId());
    elements.pendingNavCount.textContent = tasks.filter((task) => task.status !== "done").length;
    elements.activityNavCount.textContent = report.workCount;
    elements.meetingNavCount.textContent = report.meetingCount;
    elements.noteNavCount.textContent = visibleNotes().length;
    elements.resourceNavCount.textContent = visibleResources().length;
    const activeTopicIds = new Set(activeTopics().map((topic) => topic.id));
    elements.topicNavCount.textContent = activeTopicIds.size + state.subtopics.filter((subtopic) => !subtopic.archivedAt && activeTopicIds.has(subtopic.topicId)).length;
    elements.activeCount.textContent = tasks.filter((task) => task.status === "pending").length;
    elements.todayCount.textContent = tasks.filter((task) => task.status === "pending" && task.dueDate === today).length;
    elements.waitingCount.textContent = tasks.filter((task) => task.status === "waiting").length;
    elements.doneCount.textContent = tasks.filter((task) => task.status === "done").length;
  }

  function renderTasks() {
    elements.taskFilterButtons.forEach((button) => {
      const active = button.dataset.taskFilter === currentTaskFilter;
      button.classList.toggle("is-active", active); button.setAttribute("aria-pressed", String(active));
    });
    const query = searchQuery();
    let tasks = visibleTasks().filter((task) => matchesClassification(task.topicId, task.subtopicId) && includesQuery(`${task.title} ${task.description}`, query));
    const today = Core.toDateKey(new Date());
    if (currentTaskFilter === "active") tasks = tasks.filter((task) => task.status === "pending");
    if (currentTaskFilter === "today") tasks = tasks.filter((task) => task.status === "pending" && task.dueDate === today);
    if (currentTaskFilter === "waiting") tasks = tasks.filter((task) => task.status === "waiting");
    if (currentTaskFilter === "done") tasks = tasks.filter((task) => task.status === "done");
    if (!tasks.length) { elements.taskList.innerHTML = emptyState("No hay pendientes para mostrar.", query ? "Probá con otra búsqueda o limpiá el filtro." : "Podés agregar uno arriba en pocos segundos."); return; }
    const groups = groupTasks(tasks, currentTaskFilter);
    elements.taskList.innerHTML = groups.map((group) => `<section class="task-group"><div class="task-group-header">${group.label}</div>${group.tasks.map(renderTaskRow).join("")}</section>`).join("");
  }

  function renderTaskRow(task) {
    const done = task.status === "done";
    const waiting = task.status === "waiting";
    const overdue = task.status === "pending" && task.dueDate && task.dueDate < Core.toDateKey(new Date());
    const topic = getTopic(task.topicId);
    const subtopic = getSubtopic(task.subtopicId);
    const meeting = getMeeting(task.meetingId);
    const topicBadge = topic ? `<span class="topic-badge">${escapeHtml(topic.name)}</span>` : "";
    const origin = meeting ? `<span>Desde: ${escapeHtml(meeting.title)}</span>` : "";
    return `<article class="task-row ${done ? "is-done" : ""} ${overdue ? "is-overdue" : ""}">
      <div class="task-row-main">
        <button class="complete-button" data-action="toggle-done" data-task-id="${task.id}" type="button" aria-label="${done ? "Reabrir" : "Marcar como hecha"}: ${escapeHtml(task.title)}">${done ? "✓" : ""}</button>
        <div class="task-copy"><button class="task-title-button" data-action="toggle-details" data-task-id="${task.id}" type="button">${escapeHtml(task.title)}</button>
          <div class="task-meta">${task.dueDate ? `<span class="${overdue ? "overdue-label" : ""}">${overdue ? "Venció " : "Para "}${formatShortDate(task.dueDate)}</span>` : "<span>Sin fecha</span>"}${topicBadge}${subtopic ? `<span class="subtopic-badge">${escapeHtml(subtopic.name)}</span>` : ""}${origin}${waiting ? '<span class="status-badge waiting">En espera</span>' : ""}${done ? '<span class="status-badge done">Hecha</span>' : ""}</div>${task.description ? `<p class="task-description">${Core.linkifyText(task.description)}</p>` : ""}</div>
        <div class="task-actions">${!done ? `<button class="task-action-button" data-action="toggle-work" data-task-id="${task.id}" type="button">+ Trabajo</button><button class="task-action-button" data-action="toggle-waiting" data-task-id="${task.id}" type="button">${waiting ? "Retomar" : "Esperar"}</button>` : ""}<button class="task-action-button" data-action="toggle-details" data-task-id="${task.id}" type="button">Editar</button></div>
      </div>${workTaskId === task.id ? renderTaskWorkForm(task) : ""}${expandedTaskId === task.id ? renderTaskEditForm(task) : ""}</article>`;
  }

  function renderTaskWorkForm(task) {
    return `<form class="progress-inline-form work-inline-form" data-task-id="${task.id}"><label>¿Qué hiciste en “${escapeHtml(task.title)}”?<textarea data-work-input="${task.id}" name="note" rows="2" maxlength="500" placeholder="Una línea alcanza" required></textarea></label><button class="button button-primary" type="submit">Registrar trabajo</button></form>`;
  }

  function renderTaskEditForm(task) {
    return `<div class="task-row-details"><form class="task-edit-form" data-task-id="${task.id}"><div class="task-edit-fields"><label>Título<input name="title" maxlength="240" value="${escapeHtml(task.title)}" required /></label><div class="field-with-tools"><label>Nota o enlace<textarea name="description" rows="2" maxlength="1000">${escapeHtml(task.description)}</textarea></label><div class="field-tools"><span class="format-hint">También podés escribir <code>[texto](https://...)</code></span><button class="text-button" data-insert-link type="button">Agregar enlace</button></div></div></div><label>Fecha<input name="dueDate" type="date" value="${task.dueDate}" /></label>${classificationFields(task.topicId, task.subtopicId)}<button class="button button-primary" type="submit">Guardar</button></form><div class="detail-actions"><span class="task-meta">Creada ${formatDateTime(task.createdAt)}</span><button class="text-button danger-text-button" data-action="archive-task" data-task-id="${task.id}" type="button">Archivar</button></div></div>`;
  }

  function renderActivity() {
    elements.currentWeekPill.textContent = formatWeekRange(Core.getWeekStart(new Date()));
    elements.showAllActivityButton.textContent = showAllActivity ? "Ver últimas 4 semanas" : "Ver todo";
    const query = searchQuery();
    const cutoff = Core.addDays(new Date(), -28);
    const items = state.activity.filter((item) => item.contextId === currentContextId() && !item.deletedAt && matchesClassification(item.topicId, item.subtopicId) && includesQuery(item.note, query)).filter((item) => showAllActivity || new Date(item.at) >= cutoff).sort((a, b) => new Date(b.at) - new Date(a.at));
    if (!items.length) { elements.activityList.innerHTML = emptyState("Todavía no hay trabajo registrado.", "Cuando anotes lo que hiciste o cierres una tarea, va a aparecer acá."); return; }
    const grouped = groupBy(items, (item) => Core.toDateKey(new Date(item.at)));
    elements.activityList.innerHTML = [...grouped.entries()].map(([date, entries]) => `<section class="timeline-group"><div class="timeline-date">${relativeDateLabel(date)}</div>${entries.map(renderActivityRow).join("")}</section>`).join("");
  }

  function renderActivityRow(item) {
    const labels = { work: ["+", "", "Trabajo realizado"], in_progress: ["↻", "", "En curso"], blocked: ["!", "waiting", "Bloqueado"], completed: ["✓", "completed", "Tarea terminada"], waiting: ["…", "waiting", "En espera"], reopened: ["↗", "", "Tarea retomada"] };
    const [mark, className, label] = labels[item.type] || labels.work;
    const topic = getTopic(item.topicId);
    const subtopic = getSubtopic(item.subtopicId);
    const task = getTask(item.taskId);
    const editable = ["work", "in_progress", "blocked"].includes(item.type);
    return `<article class="activity-row"><span class="activity-marker ${className}" aria-hidden="true">${mark}</span><div><p class="activity-note">${Core.linkifyText(item.note)}</p><div class="activity-meta">${label} · ${formatTime(item.at)}${topic ? ` · ${escapeHtml(topic.name)}` : ""}${subtopic ? ` / ${escapeHtml(subtopic.name)}` : ""}${task ? ` · ${escapeHtml(task.title)}` : ""}</div></div><div class="activity-row-actions">${editable ? `<button class="task-action-button" data-action="edit-activity" data-activity-id="${item.id}" type="button">${expandedActivityId === item.id ? "Cancelar" : "Editar"}</button>` : ""}<button class="task-action-button" data-action="delete-activity" data-activity-id="${item.id}" type="button">Eliminar</button></div>${expandedActivityId === item.id && editable ? renderActivityEditForm(item) : ""}</article>`;
  }

  function renderActivityEditForm(item) {
    return `<form class="activity-edit-form entity-edit-form" data-activity-id="${item.id}"><label class="entity-notes-field">Corregir actividad<textarea data-activity-edit-input="${item.id}" name="note" rows="2" maxlength="500" required>${escapeHtml(item.note)}</textarea></label><label>Estado<select name="status"><option value="work" ${item.type === "work" ? "selected" : ""}>Realizado</option><option value="in_progress" ${item.type === "in_progress" ? "selected" : ""}>En curso</option><option value="blocked" ${item.type === "blocked" ? "selected" : ""}>Bloqueado</option></select></label>${classificationFields(item.topicId, item.subtopicId)}<div class="entity-form-actions"><button class="button button-primary" type="submit">Guardar cambios</button></div></form>`;
  }

  function renderMeetings() {
    const query = searchQuery();
    const meetings = visibleMeetings().filter((meeting) => matchesClassification(meeting.topicId, meeting.subtopicId) && includesQuery(`${meeting.title} ${meeting.notes}`, query)).sort((a, b) => b.date.localeCompare(a.date));
    if (!meetings.length) { elements.meetingList.innerHTML = emptyState("Todavía no registraste reuniones.", "Guardá el título y la fecha; las notas son opcionales."); return; }
    elements.meetingList.innerHTML = meetings.map(renderMeetingCard).join("");
  }

  function renderMeetingCard(meeting) {
    const topic = getTopic(meeting.topicId);
    const subtopic = getSubtopic(meeting.subtopicId);
    const linkedTasks = visibleTasks().filter((task) => task.meetingId === meeting.id);
    return `<article class="entity-card"><div class="entity-card-header"><div><div class="entity-meta"><span>${formatLongDate(meeting.date)}</span>${topic ? `<span class="topic-badge">${escapeHtml(topic.name)}</span>` : ""}${subtopic ? `<span class="subtopic-badge">${escapeHtml(subtopic.name)}</span>` : ""}${linkedTasks.length ? `<span>${linkedTasks.length} pendiente${linkedTasks.length === 1 ? "" : "s"}</span>` : ""}</div><h2>${escapeHtml(meeting.title)}</h2></div><div class="entity-actions"><button class="task-action-button" data-action="toggle-meeting-task" data-meeting-id="${meeting.id}" type="button">+ Pendiente</button><button class="task-action-button" data-action="toggle-meeting-edit" data-meeting-id="${meeting.id}" type="button">Editar</button></div></div>${meeting.notes ? `<p class="entity-body">${Core.linkifyText(meeting.notes)}</p>` : '<p class="entity-body is-empty">Sin notas.</p>'}${meetingTaskId === meeting.id ? renderMeetingTaskForm(meeting) : ""}${expandedMeetingId === meeting.id ? renderMeetingEditForm(meeting) : ""}</article>`;
  }

  function renderMeetingTaskForm(meeting) {
    return `<form class="meeting-task-form entity-inline-form" data-meeting-id="${meeting.id}"><label>Pendiente originado en esta reunión<input data-meeting-task-input="${meeting.id}" name="title" maxlength="240" placeholder="¿Qué quedó por hacer?" required /></label><label>Fecha opcional<input name="dueDate" type="date" /></label><button class="button button-primary" type="submit">Agregar pendiente</button></form>`;
  }

  function renderMeetingEditForm(meeting) {
    return `<form class="meeting-edit-form entity-edit-form" data-meeting-id="${meeting.id}"><label>Título<input name="title" maxlength="240" value="${escapeHtml(meeting.title)}" required /></label><label>Fecha<input name="date" type="date" value="${meeting.date}" required /></label>${classificationFields(meeting.topicId, meeting.subtopicId)}<div class="entity-notes-field field-with-tools"><label>Notas<textarea name="notes" rows="4" maxlength="5000">${escapeHtml(meeting.notes)}</textarea></label><div class="field-tools"><span class="format-hint">También podés escribir <code>[texto](https://...)</code></span><button class="text-button" data-insert-link type="button">Agregar enlace</button></div></div><div class="entity-form-actions"><button class="text-button danger-text-button" data-action="archive-meeting" data-meeting-id="${meeting.id}" type="button">Eliminar</button><button class="button button-primary" type="submit">Guardar cambios</button></div></form>`;
  }

  function renderNotes() {
    elements.noteFilterButtons.forEach((button) => {
      const active = button.dataset.noteFilter === currentNoteFilter;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    const query = searchQuery();
    const notes = state.notes
      .filter((note) => note.contextId === currentContextId())
      .filter((note) => currentNoteFilter === "archived" ? Boolean(note.archivedAt) : !note.archivedAt)
      .filter((note) => matchesClassification(note.topicId, note.subtopicId) && includesQuery(`${note.title} ${note.body}`, query))
      .sort((a, b) => Number(Boolean(b.pinnedAt)) - Number(Boolean(a.pinnedAt)) || new Date(b.updatedAt) - new Date(a.updatedAt));
    if (!notes.length) {
      const emptyCopy = currentNoteFilter === "archived"
        ? ["No hay notas archivadas.", "Cuando archives una nota, va a quedar disponible acá para restaurarla."]
        : ["Todavía no guardaste notas.", "Usalas para conservar información que no debería entrar al informe."];
      elements.noteList.innerHTML = emptyState(...emptyCopy); return;
    }
    elements.noteList.innerHTML = notes.map(renderNoteCard).join("");
  }

  function renderNoteCard(note) {
    const topic = getTopic(note.topicId);
    const subtopic = getSubtopic(note.subtopicId);
    const meeting = getMeeting(note.meetingId);
    if (expandedNoteId === note.id) return `<article class="entity-card note-card">${renderNoteEditForm(note)}</article>`;
    const actions = note.archivedAt
      ? `<button class="task-action-button" data-action="copy-note" data-note-id="${note.id}" type="button">Copiar</button><button class="task-action-button" data-action="toggle-note-archive" data-note-id="${note.id}" type="button">Restaurar</button>`
      : `<button class="task-action-button" data-action="copy-note" data-note-id="${note.id}" type="button">Copiar</button><button class="task-action-button" data-action="create-task-from-note" data-note-id="${note.id}" type="button">+ Pendiente</button><button class="task-action-button" data-action="toggle-note-work" data-note-id="${note.id}" type="button">+ Trabajo</button><button class="task-action-button" data-action="toggle-note-edit" data-note-id="${note.id}" type="button">Editar</button>`;
    return `<article class="entity-card note-card ${note.pinnedAt ? "is-pinned" : ""}"><div class="entity-card-header"><div><div class="entity-meta">${note.pinnedAt ? '<span class="pin-badge">Fijada</span>' : ""}${topic ? `<span class="topic-badge">${escapeHtml(topic.name)}</span>` : ""}${subtopic ? `<span class="subtopic-badge">${escapeHtml(subtopic.name)}</span>` : ""}${meeting ? `<span class="meeting-badge">Reunión: ${escapeHtml(meeting.title)}</span>` : ""}</div><h2>${escapeHtml(note.title)}</h2></div><div class="entity-actions">${!note.archivedAt ? `<button class="task-action-button" data-action="toggle-note-pin" data-note-id="${note.id}" type="button">${note.pinnedAt ? "Desfijar" : "Fijar"}</button>` : ""}${actions}</div></div><p class="entity-body ${note.body ? "" : "is-empty"}">${note.body ? Core.linkifyText(note.body) : "Sin contenido adicional."}</p><div class="entity-meta"><span>${note.archivedAt ? "Archivada" : `Actualizada ${formatDateTime(note.updatedAt)}`}</span></div>${noteWorkId === note.id ? renderNoteWorkForm(note) : ""}</article>`;
  }

  function renderNoteEditForm(note) {
    return `<form class="note-edit-form entity-edit-form" data-note-id="${note.id}"><label>Título<input name="title" maxlength="240" value="${escapeHtml(note.title)}" required /></label>${classificationFields(note.topicId, note.subtopicId)}<label>Reunión relacionada<select name="meetingId"><option value="">Sin reunión</option>${visibleMeetings().map((meeting) => `<option value="${escapeHtml(meeting.id)}" ${meeting.id === note.meetingId ? "selected" : ""}>${escapeHtml(formatShortDate(meeting.date))} — ${escapeHtml(meeting.title)}</option>`).join("")}</select></label><div class="entity-notes-field field-with-tools"><label>Contenido<textarea name="body" rows="7" maxlength="10000">${escapeHtml(note.body)}</textarea></label><div class="field-tools"><span class="format-hint">También podés escribir <code>[texto](https://...)</code></span><button class="text-button" data-insert-link type="button">Agregar enlace</button></div></div><div class="entity-form-actions"><button class="text-button" data-action="toggle-note-archive" data-note-id="${note.id}" type="button">Archivar</button><button class="button button-primary" type="submit">Guardar cambios</button></div></form>`;
  }

  function renderNoteWorkForm(note) {
    return `<form class="note-work-form entity-inline-form" data-note-id="${note.id}"><label>Trabajo realizado<input data-note-work-input="${note.id}" name="note" maxlength="500" value="${escapeHtml(note.title)}" required /></label><span class="form-help">Podés ajustar el texto antes de registrarlo.</span><button class="button button-primary" type="submit">Registrar trabajo</button></form>`;
  }

  function renderResources() {
    elements.resourceFilterButtons.forEach((button) => {
      const active = button.dataset.resourceFilter === currentResourceFilter;
      button.classList.toggle("is-active", active); button.setAttribute("aria-pressed", String(active));
    });
    const query = searchQuery();
    let resources = state.resources.filter((resource) => resource.contextId === currentContextId());
    resources = resources.filter((resource) => currentResourceFilter === "archived" ? Boolean(resource.archivedAt) : !resource.archivedAt);
    if (currentResourceFilter === "favorites") resources = resources.filter((resource) => resource.favoriteAt);
    resources = resources
      .filter((resource) => matchesClassification(resource.topicId, resource.subtopicId))
      .filter((resource) => includesQuery(`${resource.title} ${resource.url} ${resource.description} ${resource.tags.join(" ")}`, query))
      .sort((a, b) => Number(Boolean(b.favoriteAt)) - Number(Boolean(a.favoriteAt)) || new Date(b.lastOpenedAt || b.updatedAt) - new Date(a.lastOpenedAt || a.updatedAt));
    if (!resources.length) {
      const copy = currentResourceFilter === "favorites"
        ? ["Todavía no tenés favoritos.", "Marcá los recursos que usás todos los días para encontrarlos primero."]
        : currentResourceFilter === "archived"
          ? ["No hay recursos archivados.", "Los recursos que archives quedan disponibles acá."]
          : ["Todavía no guardaste recursos.", "Agregá una dirección arriba y después encontrala por nombre, tema o etiqueta."];
      elements.resourceList.innerHTML = emptyState(...copy); return;
    }
    elements.resourceList.innerHTML = resources.map(renderResourceCard).join("");
  }

  function renderResourceCard(resource) {
    if (expandedResourceId === resource.id) return `<article class="entity-card resource-card">${renderResourceEditForm(resource)}</article>`;
    const topic = getTopic(resource.topicId);
    const subtopic = getSubtopic(resource.subtopicId);
    const host = resourceHost(resource.url);
    const tags = resource.tags.map((tag) => `<span class="tag-badge">${escapeHtml(tag)}</span>`).join("");
    const secondaryActions = resource.archivedAt
      ? `<button class="task-action-button" data-action="toggle-resource-archive" data-resource-id="${resource.id}" type="button">Restaurar</button>`
      : `<button class="task-action-button" data-action="copy-resource" data-resource-id="${resource.id}" type="button">Copiar</button><button class="task-action-button" data-action="toggle-resource-edit" data-resource-id="${resource.id}" type="button">Editar</button>`;
    return `<article class="entity-card resource-card ${resource.favoriteAt ? "is-favorite" : ""}"><div class="entity-card-header"><div><div class="entity-meta">${resource.favoriteAt ? '<span class="favorite-badge">Favorito</span>' : ""}${topic ? `<span class="topic-badge">${escapeHtml(topic.name)}</span>` : ""}${subtopic ? `<span class="subtopic-badge">${escapeHtml(subtopic.name)}</span>` : ""}</div><h2>${escapeHtml(resource.title)}</h2><span class="resource-host">${escapeHtml(host)}</span></div><div class="entity-actions">${!resource.archivedAt ? `<button class="task-action-button" data-action="toggle-resource-favorite" data-resource-id="${resource.id}" type="button">${resource.favoriteAt ? "Quitar favorito" : "Favorito"}</button><button class="button button-primary resource-open-button" data-action="open-resource" data-resource-id="${resource.id}" type="button">Abrir</button>` : ""}${secondaryActions}</div></div>${resource.description ? `<p class="entity-body">${Core.linkifyText(resource.description)}</p>` : ""}${tags ? `<div class="resource-tags">${tags}</div>` : ""}<div class="entity-meta resource-footer"><span>${resource.archivedAt ? "Archivado" : resource.lastOpenedAt ? `Abierto ${formatDateTime(resource.lastOpenedAt)}` : `Guardado ${formatDateTime(resource.createdAt)}`}</span>${!resource.archivedAt ? `<button class="text-button danger-text-button" data-action="toggle-resource-archive" data-resource-id="${resource.id}" type="button">Archivar</button>` : ""}</div></article>`;
  }

  function renderResourceEditForm(resource) {
    return `<form class="resource-edit-form entity-edit-form" data-resource-id="${resource.id}"><label>Nombre<input name="title" maxlength="240" value="${escapeHtml(resource.title)}" required /></label><label class="resource-edit-url">Dirección<input name="url" type="url" maxlength="2000" value="${escapeHtml(resource.url)}" required /></label>${classificationFields(resource.topicId, resource.subtopicId)}<label class="resource-edit-tags">Etiquetas<input name="tags" maxlength="300" value="${escapeHtml(resource.tags.join(", "))}" /></label><label class="entity-notes-field">Descripción<textarea name="description" rows="4" maxlength="1200">${escapeHtml(resource.description)}</textarea></label><div class="entity-form-actions"><button class="text-button danger-text-button" data-action="toggle-resource-archive" data-resource-id="${resource.id}" type="button">Archivar</button><button class="button button-primary" type="submit">Guardar cambios</button></div></form>`;
  }

  function renderTopics() {
    const query = searchQuery();
    const topics = state.topics.filter((topic) => topic.contextId === currentContextId()).filter((topic) => includesQuery(`${topic.name} ${state.subtopics.filter((item) => item.topicId === topic.id).map((item) => item.name).join(" ")}`, query)).sort((a, b) => Number(Boolean(a.archivedAt)) - Number(Boolean(b.archivedAt)) || a.name.localeCompare(b.name, "es"));
    if (!topics.length) { elements.topicList.innerHTML = emptyState("Todavía no creaste temas.", "Podés trabajar sin ellos y agregarlos cuando realmente te ayuden."); return; }
    elements.topicList.innerHTML = topics.map(renderTopicCard).join("");
  }

  function renderTopicCard(topic) {
    const counts = topicCounts(topic.id);
    const subtopics = state.subtopics.filter((item) => item.topicId === topic.id).sort((a, b) => Number(Boolean(a.archivedAt)) - Number(Boolean(b.archivedAt)) || a.name.localeCompare(b.name, "es"));
    const heading = expandedTopicId === topic.id
      ? `<form class="topic-edit-form" data-topic-id="${topic.id}"><label>Nombre del tema<input name="name" maxlength="120" value="${escapeHtml(topic.name)}" required /></label><button class="button button-primary" type="submit">Guardar</button></form>`
      : `<div><div class="entity-meta">${topic.archivedAt ? "Archivado" : "Tema activo"}</div><h2>${escapeHtml(topic.name)}</h2><p>${counts.work} registros · ${counts.meetings} reuniones · ${counts.tasks} pendientes · ${counts.notes} notas · ${counts.resources} recursos</p></div><div class="entity-actions"><button class="task-action-button" data-action="toggle-topic-edit" data-topic-id="${topic.id}" type="button">Editar</button><button class="task-action-button" data-action="toggle-topic-archive" data-topic-id="${topic.id}" type="button">${topic.archivedAt ? "Restaurar" : "Archivar"}</button></div>`;
    return `<article class="topic-card ${topic.archivedAt ? "is-archived" : ""}"><div class="topic-card-main">${heading}</div><div class="subtopic-section"><div class="subtopic-section-header"><div><strong>Subtemas</strong><span>${subtopics.length ? `${subtopics.filter((item) => !item.archivedAt).length} activos` : "Sin subtemas"}</span></div>${!topic.archivedAt ? `<button class="task-action-button" data-action="toggle-subtopic-create" data-topic-id="${topic.id}" type="button">+ Subtema</button>` : ""}</div>${expandedSubtopicTopicId === topic.id ? `<form class="subtopic-create-form" data-topic-id="${topic.id}"><label>Nuevo subtema<input name="name" maxlength="120" placeholder="Ej. Reportes mensuales" required /></label><button class="button button-primary" type="submit">Agregar</button></form>` : ""}<div class="subtopic-list">${subtopics.map((subtopic) => renderSubtopicRow(topic, subtopic)).join("") || '<p class="subtopic-empty">Creá subtemas cuando el tema te quede demasiado amplio.</p>'}</div></div></article>`;
  }

  function renderSubtopicRow(topic, subtopic) {
    if (expandedSubtopicId === subtopic.id) {
      return `<form class="subtopic-edit-form" data-topic-id="${topic.id}" data-subtopic-id="${subtopic.id}"><label>Nombre<input name="name" maxlength="120" value="${escapeHtml(subtopic.name)}" required /></label><button class="button button-primary" type="submit">Guardar</button></form>`;
    }
    const count = subtopicUsageCount(subtopic.id);
    return `<div class="subtopic-row ${subtopic.archivedAt ? "is-archived" : ""}"><div><strong>${escapeHtml(subtopic.name)}</strong><span>${subtopic.archivedAt ? "Archivado" : `${count} elemento${count === 1 ? "" : "s"}`}</span></div><div class="entity-actions"><button class="task-action-button" data-action="toggle-subtopic-edit" data-topic-id="${topic.id}" data-subtopic-id="${subtopic.id}" type="button">Editar</button><button class="task-action-button" data-action="toggle-subtopic-archive" data-topic-id="${topic.id}" data-subtopic-id="${subtopic.id}" type="button">${subtopic.archivedAt ? "Restaurar" : "Archivar"}</button></div></div>`;
  }

  function renderStats() {
    const stats = Core.buildStatistics(state, statsPeriod, statsAnchor, currentContextId());
    elements.statsPeriodButtons.forEach((button) => {
      const active = button.dataset.statsPeriod === statsPeriod;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    elements.statsRangeLabel.textContent = formatStatsRange(stats);
    elements.statsWorkCount.textContent = stats.metrics.workCount;
    const automaticCount = stats.metrics.workCount - stats.metrics.manualWorkCount;
    elements.statsWorkDetail.textContent = `${stats.metrics.manualWorkCount} registro${stats.metrics.manualWorkCount === 1 ? "" : "s"} manual${stats.metrics.manualWorkCount === 1 ? "" : "es"}${automaticCount ? ` · ${automaticCount} cierre${automaticCount === 1 ? "" : "s"}` : ""}`;
    elements.statsMeetingCount.textContent = stats.metrics.meetingCount;
    elements.statsCompletedCount.textContent = stats.metrics.completedTaskCount;
    elements.statsActiveTaskCount.textContent = stats.metrics.activeTaskCount;
    renderTrendChart(stats.buckets);
    renderTopicStats(stats.categories);
    renderTaskStateStats(stats.taskStates);
  }

  function renderTrendChart(buckets) {
    const maximum = Math.max(1, ...buckets.map((item) => item.total));
    const total = buckets.reduce((sum, item) => sum + item.total, 0);
    elements.statsTrendChart.setAttribute("role", "img");
    elements.statsTrendChart.setAttribute("aria-label", total ? `Actividad registrada: ${total} elementos en el período.` : "No hay actividad registrada en el período.");
    elements.statsTrendChart.innerHTML = buckets.map((item) => {
      const workHeight = (item.work / maximum) * 100;
      const meetingHeight = (item.meetings / maximum) * 100;
      return `<div class="bar-column" title="${escapeHtml(item.label)}: ${item.work} trabajo, ${item.meetings} reuniones"><span class="bar-value">${item.total || ""}</span><div class="bar-track" aria-hidden="true">${item.work ? `<span class="bar-segment bar-work" style="height:${workHeight}%"></span>` : ""}${item.meetings ? `<span class="bar-segment bar-meeting" style="height:${meetingHeight}%"></span>` : ""}</div><span class="bar-label">${escapeHtml(item.label)}</span></div>`;
    }).join("");
  }

  function renderTopicStats(categories) {
    if (!categories.length) {
      elements.statsTopicChart.innerHTML = emptyState("Sin actividad por categoría.", "Registrá trabajo o reuniones para ver la distribución.");
      return;
    }
    const visible = categories.slice(0, 6);
    const maximum = Math.max(...visible.map((item) => item.total), 1);
    elements.statsTopicChart.innerHTML = visible.map((item) => `<div class="topic-chart-row"><div class="topic-chart-heading"><span>${escapeHtml(item.label)}</span><strong>${item.total}</strong></div><div class="topic-chart-track" aria-hidden="true"><span style="width:${(item.total / maximum) * 100}%"></span></div><div class="topic-chart-detail">${item.work} trabajo · ${item.meetings} reunión${item.meetings === 1 ? "" : "es"}</div></div>`).join("");
  }

  function renderTaskStateStats(states) {
    const total = states.pending + states.waiting + states.done;
    if (!total) {
      elements.statsTaskChart.innerHTML = emptyState("No hay pendientes todavía.", "Cuando agregues tareas, vas a ver acá su situación actual.");
      return;
    }
    const pieces = [
      ["pending", "Activas", states.pending],
      ["waiting", "En espera", states.waiting],
      ["done", "Hechas", states.done]
    ];
    elements.statsTaskChart.innerHTML = `<div class="task-state-track" role="img" aria-label="${states.pending} activas, ${states.waiting} en espera y ${states.done} hechas">${pieces.filter(([, , count]) => count).map(([key, , count]) => `<span class="task-state-segment ${key}" style="width:${(count / total) * 100}%"></span>`).join("")}</div><div class="task-state-list">${pieces.map(([key, label, count]) => `<div><span><i class="task-state-dot ${key}" aria-hidden="true"></i>${label}</span><strong>${count}</strong></div>`).join("")}</div>`;
  }

  function changeStatsPeriod(amount) {
    if (statsPeriod === "week") statsAnchor = Core.addDays(statsAnchor, amount * 7);
    if (statsPeriod === "month") statsAnchor = new Date(statsAnchor.getFullYear(), statsAnchor.getMonth() + amount, 1);
    if (statsPeriod === "year") statsAnchor = new Date(statsAnchor.getFullYear() + amount, 0, 1);
    renderStats();
  }

  function formatStatsRange(stats) {
    if (stats.period === "week") return formatWeekRange(stats.start);
    if (stats.period === "year") return String(stats.start.getFullYear());
    return capitalize(new Intl.DateTimeFormat("es-UY", { month: "long", year: "numeric" }).format(stats.start));
  }

  function renderWeek() {
    const report = Core.buildWeeklyReport(state, selectedWeekStart, currentContextId());
    const range = formatWeekRange(selectedWeekStart);
    elements.weekRangeButton.textContent = range;
    elements.weeklySummary.innerHTML = formatWeeklySummary(report.text);
    elements.emptyWeekMessage.hidden = report.hasContent;
    elements.copySummaryButton.disabled = !report.hasContent;
    elements.weekTopicCount.textContent = report.topicCount;
    elements.weekWorkCount.textContent = report.workCount;
    elements.weekMeetingCount.textContent = report.meetingCount;
    const weekKey = Core.toDateKey(selectedWeekStart);
    const note = state.weeklyNotes.find((item) => item.contextId === currentContextId() && item.weekStart === weekKey);
    if (document.activeElement !== elements.weekHighlightInput) elements.weekHighlightInput.value = note?.highlight || "";
  }

  function formatWeeklySummary(text) {
    const lines = String(text || "").split("\n");
    let inWorkSection = false;
    return lines.map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return "";
      const isBullet = trimmed.startsWith("-");
      const isHeader = ["Hola,", "Esta semana estuve trabajando en:", "Reuniones:", "Para destacar:", "Saludos,"].includes(trimmed);
      if (trimmed === "Esta semana estuve trabajando en:") inWorkSection = true;
      if (["Reuniones:", "Para destacar:", "Saludos,"].includes(trimmed)) inWorkSection = false;
      const isCategory = inWorkSection && !isBullet && !isHeader;
      const safe = escapeHtml(line);
      return isCategory ? `<strong>${safe}</strong>` : safe;
    }).join("\n");
  }

  function saveWeeklyHighlight() {
    clearTimeout(highlightTimer);
    const weekKey = Core.toDateKey(selectedWeekStart);
    const contextId = currentContextId();
    const value = elements.weekHighlightInput.value.trim().slice(0, 800);
    highlightTimer = setTimeout(() => {
      let note = state.weeklyNotes.find((item) => item.contextId === contextId && item.weekStart === weekKey);
      if (!note && value) { note = { contextId, weekStart: weekKey, highlight: "", updatedAt: new Date().toISOString() }; state.weeklyNotes.push(note); }
      if (note) { note.highlight = value; note.updatedAt = new Date().toISOString(); persist(); }
      renderWeek();
    }, 250);
  }

  async function copyWeeklySummary() {
    const text = Core.buildWeeklyReport(state, selectedWeekStart, currentContextId()).text;
    try { await navigator.clipboard.writeText(text); showToast("Resumen copiado."); }
    catch { elements.weeklySummary.focus(); showToast("No se pudo copiar automáticamente. Seleccioná el texto manualmente."); }
  }

  async function copyNote(note) {
    const text = [note.title, note.body].filter(Boolean).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      showToast("Nota copiada.");
    } catch {
      const field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      showToast(copied ? "Nota copiada." : "No se pudo copiar automáticamente.");
    }
  }

  async function copyText(text, successMessage) {
    try { await navigator.clipboard.writeText(text); showToast(successMessage); }
    catch { showToast("No se pudo copiar automáticamente."); }
  }

  function changeWeek(days) { selectedWeekStart = Core.addDays(selectedWeekStart, days); renderWeek(); }

  function addSystemActivity(task, type) {
    const notes = { completed: `Completé “${task.title}”.`, waiting: `Dejé “${task.title}” en espera.`, reopened: `Retomé “${task.title}”.` };
    state.activity.unshift({ id: createId(), contextId: task.contextId, taskId: task.id, topicId: task.topicId, subtopicId: task.subtopicId, at: new Date().toISOString(), type, note: notes[type], deletedAt: null });
  }

  function newWorkLog(note, topicId, subtopicId, taskId) {
    return { id: createId(), contextId: currentContextId(), taskId: taskId || null, topicId: topicId || null, subtopicId: subtopicId || null, at: new Date().toISOString(), type: "work", note: note.slice(0, 500), deletedAt: null };
  }

  function handleKeyboard(event) {
    const activeElement = document.activeElement;
    const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(activeElement?.tagName) || Boolean(activeElement?.isContentEditable);
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z" && !typing) { event.preventDefault(); undoLastAction(); return; }
    if (event.key === "Escape" && document.activeElement === elements.searchInput && elements.searchInput.value) { elements.searchInput.value = ""; renderCurrentList(); return; }
    if (typing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "/") { event.preventDefault(); if (["week", "stats"].includes(currentView)) switchView("activity"); elements.searchInput.focus(); }
    const key = event.key.toLowerCase();
    const captureShortcuts = {
      t: ["activity", elements.activityNoteInput],
      p: ["tasks", elements.taskTitleInput],
      r: ["meetings", elements.meetingTitleInput],
      n: ["notes", elements.noteTitleInput],
      l: ["resources", elements.resourceTitleInput],
      c: ["topics", elements.topicNameInput]
    };
    if (captureShortcuts[key]) {
      event.preventDefault();
      const [view, target] = captureShortcuts[key];
      switchView(view);
      target.focus();
      return;
    }
    if (key === "s") {
      event.preventDefault();
      openContextDialog();
      return;
    }
    if (key === "g") {
      event.preventDefault();
      exportBackup();
      return;
    }
    const navigationShortcuts = { e: "stats", m: "week", "1": "tasks", "2": "activity", "3": "meetings", "4": "notes", "5": "week" };
    if (navigationShortcuts[key]) {
      event.preventDefault();
      switchView(navigationShortcuts[key]);
    }
  }

  function handleExternalStorageChange(event) {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      const incoming = Core.normalizeState(JSON.parse(event.newValue));
      if (incoming.revision > state.revision) { state = incoming; renderAll(); showToast("Datos actualizados desde otra pestaña."); }
    } catch (error) { console.error("Actualización externa inválida", error); }
  }

  function exportBackup() {
    const now = new Date();
    state.settings.lastBackupAt = now.toISOString(); persist();
    const payload = { format: "bitacora-trabajo-local", schemaVersion: Core.SCHEMA_VERSION, exportedAt: now.toISOString(), data: state };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = `bitacora-${Core.toDateKey(now)}.json`;
    document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
    renderBackupStatus(); showToast("Respaldo descargado.");
  }

  async function prepareImport(event) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) { showToast("El archivo es demasiado grande."); return; }
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.format !== "bitacora-trabajo-local" || ![1, 2, 3, 4, 5].includes(parsed.schemaVersion) || !parsed.data || typeof parsed.data !== "object") throw new Error("Formato inválido");
      pendingImport = Core.normalizeState(parsed.data);
      elements.importDialogDescription.textContent = `El respaldo contiene ${pendingImport.contexts.length} espacios, ${pendingImport.tasks.length} tareas, ${pendingImport.meetings.length} reuniones, ${pendingImport.notes.length} notas y ${pendingImport.resources.length} recursos. Los datos actuales serán reemplazados.`;
      elements.importDialog.showModal();
    } catch (error) { console.error("No se pudo importar", error); pendingImport = null; showToast("Ese archivo no es un respaldo válido de Bitácora."); }
  }

  function finishImport() {
    if (elements.importDialog.returnValue !== "confirm" || !pendingImport) { pendingImport = null; return; }
    try { localStorage.setItem(RECOVERY_KEY, JSON.stringify(state)); } catch {}
    const previousRevision = state.revision; snapshotForUndo(); state = pendingImport;
    state.revision = Math.max(previousRevision, state.revision) + 1; pendingImport = null;
    persist(false); renderAll(); showToast("Respaldo restaurado.", true);
  }

  function snapshotForUndo() { undoSnapshot = JSON.stringify(state); }
  function undoLastAction() {
    if (!undoSnapshot) return;
    const previousRevision = state.revision;
    state = Core.normalizeState(JSON.parse(undoSnapshot)); undoSnapshot = null;
    state.revision = Math.max(previousRevision, state.revision) + 1;
    persist(false); renderAll(); showToast("Acción deshecha.");
  }

  function persist(increment = true) {
    if (increment) state.revision += 1;
    state.schemaVersion = Core.SCHEMA_VERSION;
    state.settings.lastSavedAt = new Date().toISOString();
    try {
      const previous = localStorage.getItem(STORAGE_KEY);
      if (previous) localStorage.setItem(RECOVERY_KEY, previous);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      elements.storageStatus.textContent = `Guardado ${formatTime(state.settings.lastSavedAt)}`;
      renderRecoveryStatus();
    }
    catch (error) { console.error("No se pudo guardar", error); elements.storageStatus.textContent = "No se pudo guardar"; showToast("No pudimos guardar. Descargá un respaldo antes de cerrar."); }
  }

  function verifyStorage() {
    try { const key = `${STORAGE_KEY}.test`; localStorage.setItem(key, "ok"); localStorage.removeItem(key); }
    catch { elements.storageStatus.textContent = "Almacenamiento bloqueado"; showToast("El navegador está bloqueando el guardado local."); }
  }

  function renderBackupStatus() {
    elements.backupStatus.textContent = state.settings.lastBackupAt ? `Último respaldo: ${formatDateTime(state.settings.lastBackupAt)}.` : "Todavía no hiciste un respaldo.";
  }

  function renderRecoveryStatus() {
    try { elements.recoverButton.disabled = !localStorage.getItem(RECOVERY_KEY); }
    catch { elements.recoverButton.disabled = true; }
  }

  function createAutomaticBackup() {
    try {
      localStorage.setItem(RECOVERY_KEY, JSON.stringify(state));
      renderRecoveryStatus();
    } catch (error) { console.error("No se pudo crear el guardado automático", error); }
  }

  function recoverAutomaticBackup() {
    try {
      const raw = localStorage.getItem(RECOVERY_KEY);
      if (!raw || !window.confirm("Esto reemplazará los datos actuales por el último guardado automático. ¿Continuar?")) return;
      snapshotForUndo();
      state = Core.normalizeState(JSON.parse(raw));
      state.revision += 1;
      persist(false); renderAll(); showToast("Guardado automático recuperado.", true);
    } catch { showToast("No se pudo recuperar el guardado automático."); }
  }

  function showToast(message, canUndo = false) {
    clearTimeout(toastTimer); elements.toastMessage.textContent = message;
    elements.toastUndoButton.hidden = !canUndo || !undoSnapshot; elements.toast.hidden = false;
    toastTimer = setTimeout(() => { elements.toast.hidden = true; }, canUndo ? 8000 : 4000);
  }

  function openLinkDialog(event) {
    const button = event.target.closest("button[data-insert-link]");
    if (!button) return;
    const target = button.dataset.target
      ? document.getElementById(button.dataset.target)
      : button.closest(".field-with-tools")?.querySelector("textarea");
    if (!target) return;
    linkTarget = target;
    const selected = target.value.slice(target.selectionStart, target.selectionEnd).trim();
    elements.linkTextInput.value = /^https?:\/\//i.test(selected) ? "" : selected;
    elements.linkUrlInput.value = /^https?:\/\//i.test(selected) ? selected : "";
    elements.linkUrlInput.setCustomValidity("");
    elements.linkDialog.showModal();
    requestAnimationFrame(() => (elements.linkTextInput.value ? elements.linkUrlInput : elements.linkTextInput).focus());
  }

  function insertLink(event) {
    event.preventDefault();
    if (!linkTarget) return;
    const label = elements.linkTextInput.value.trim();
    const url = elements.linkUrlInput.value.trim();
    try {
      const parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Unsupported protocol");
    } catch {
      elements.linkUrlInput.setCustomValidity("Usá una dirección que empiece con http:// o https://");
      elements.linkUrlInput.reportValidity();
      return;
    }
    const start = linkTarget.selectionStart;
    const end = linkTarget.selectionEnd;
    const target = linkTarget;
    target.setRangeText(`[${label}](${url})`, start, end, "end");
    target.dispatchEvent(new Event("input", { bubbles: true }));
    elements.linkDialog.close();
    target.focus();
    showToast("Enlace agregado.");
  }

  function currentContextId() { return state.settings.activeContextId; }
  function activeContexts() { return state.contexts.filter((context) => !context.archivedAt); }
  function getContext(id) { return state.contexts.find((context) => context.id === id) || null; }
  function visibleTasks() { return state.tasks.filter((task) => task.contextId === currentContextId() && !task.archivedAt); }
  function visibleMeetings() { return state.meetings.filter((meeting) => meeting.contextId === currentContextId() && !meeting.archivedAt); }
  function visibleNotes() { return state.notes.filter((note) => note.contextId === currentContextId() && !note.archivedAt); }
  function visibleResources() { return state.resources.filter((resource) => resource.contextId === currentContextId() && !resource.archivedAt); }
  function activeTopics() { return state.topics.filter((topic) => topic.contextId === currentContextId() && !topic.archivedAt); }
  function activeSubtopics(topicId) { return state.subtopics.filter((subtopic) => subtopic.contextId === currentContextId() && subtopic.topicId === topicId && !subtopic.archivedAt); }
  function getTask(id) { return state.tasks.find((task) => task.id === id) || null; }
  function getMeeting(id) { return state.meetings.find((meeting) => meeting.id === id) || null; }
  function getNote(id) { return state.notes.find((note) => note.id === id) || null; }
  function getResource(id) { return state.resources.find((resource) => resource.id === id) || null; }
  function getTopic(id) { return state.topics.find((topic) => topic.id === id) || null; }
  function getSubtopic(id) { return state.subtopics.find((subtopic) => subtopic.id === id) || null; }

  function contextItemCount(contextId) {
    return state.tasks.filter((item) => item.contextId === contextId && !item.archivedAt).length
      + state.meetings.filter((item) => item.contextId === contextId && !item.archivedAt).length
      + state.notes.filter((item) => item.contextId === contextId && !item.archivedAt).length
      + state.resources.filter((item) => item.contextId === contextId && !item.archivedAt).length
      + state.activity.filter((item) => item.contextId === contextId && !item.deletedAt).length
      + state.topics.filter((item) => item.contextId === contextId && !item.archivedAt).length
      + state.subtopics.filter((item) => item.contextId === contextId && !item.archivedAt).length;
  }

  function hasDuplicateContext(name, ignoredId = "") {
    const normalized = name.toLocaleLowerCase("es");
    return state.contexts.some((context) => context.id !== ignoredId && context.name.toLocaleLowerCase("es") === normalized);
  }

  function topicCounts(topicId) {
    return {
      tasks: visibleTasks().filter((item) => item.topicId === topicId && item.status !== "done").length,
      meetings: visibleMeetings().filter((item) => item.topicId === topicId).length,
      notes: visibleNotes().filter((item) => item.topicId === topicId).length,
      resources: visibleResources().filter((item) => item.topicId === topicId).length,
      work: state.activity.filter((item) => !item.deletedAt && item.topicId === topicId && ["work", "in_progress", "blocked", "completed"].includes(item.type)).length
    };
  }

  function subtopicUsageCount(subtopicId) {
    return visibleTasks().filter((item) => item.subtopicId === subtopicId).length
      + visibleMeetings().filter((item) => item.subtopicId === subtopicId).length
      + visibleNotes().filter((item) => item.subtopicId === subtopicId).length
      + visibleResources().filter((item) => item.subtopicId === subtopicId).length
      + state.activity.filter((item) => !item.deletedAt && item.subtopicId === subtopicId).length;
  }

  function matchesClassification(topicId, subtopicId) {
    if (!currentTopicFilter) return true;
    if (currentTopicFilter === "__none") return !topicId;
    if (topicId !== currentTopicFilter) return false;
    if (!currentSubtopicFilter) return true;
    if (currentSubtopicFilter === "__none") return !subtopicId;
    return subtopicId === currentSubtopicFilter;
  }

  function searchQuery() { return elements.searchInput.value.trim().toLocaleLowerCase("es"); }
  function includesQuery(text, query) { return !query || String(text).toLocaleLowerCase("es").includes(query); }

  function topicOptions(selectedId) {
    const options = state.topics.filter((topic) => topic.contextId === currentContextId() && (!topic.archivedAt || topic.id === selectedId)).sort((a, b) => a.name.localeCompare(b.name, "es"));
    return `<option value="">Sin tema</option>${options.map((topic) => `<option value="${topic.id}" ${topic.id === selectedId ? "selected" : ""}>${escapeHtml(topic.name)}${topic.archivedAt ? " (archivado)" : ""}</option>`).join("")}`;
  }
  function topicOption(topic) { return `<option value="${escapeHtml(topic.id)}">${escapeHtml(topic.name)}</option>`; }

  function subtopicOptions(topicId, selectedId) {
    if (!topicId) return '<option value="">Elegí un tema primero</option>';
    const options = state.subtopics.filter((subtopic) => subtopic.contextId === currentContextId() && subtopic.topicId === topicId && (!subtopic.archivedAt || subtopic.id === selectedId)).sort((a, b) => a.name.localeCompare(b.name, "es"));
    return `<option value="">Sin subtema</option>${options.map((subtopic) => `<option value="${subtopic.id}" ${subtopic.id === selectedId ? "selected" : ""}>${escapeHtml(subtopic.name)}${subtopic.archivedAt ? " (archivado)" : ""}</option>`).join("")}`;
  }

  function classificationFields(topicId, subtopicId) {
    return `<label>Tema<select name="topicId" data-controls-subtopic>${topicOptions(topicId)}</select></label><label>Subtema<select name="subtopicId" data-subtopic-select ${topicId ? "" : "disabled"}>${subtopicOptions(topicId, subtopicId)}</select></label>`;
  }

  function staticClassificationPairs() {
    return [
      [elements.taskTopicSelect, elements.taskSubtopicSelect],
      [elements.activityTopicSelect, elements.activitySubtopicSelect],
      [elements.meetingTopicSelect, elements.meetingSubtopicSelect],
      [elements.noteTopicSelect, elements.noteSubtopicSelect],
      [elements.resourceTopicSelect, elements.resourceSubtopicSelect]
    ];
  }

  function setSubtopicOptions(select, topicId, selectedId = "") {
    select.innerHTML = subtopicOptions(topicId, selectedId);
    select.disabled = !topicId;
    if (selectedSubtopicId(topicId, selectedId)) select.value = selectedId;
  }

  function selectedSubtopicId(topicId, subtopicId) {
    const subtopic = getSubtopic(subtopicId);
    return topicId && subtopic?.topicId === topicId ? subtopic.id : null;
  }

  function handleClassificationChange(event) {
    const topicSelect = event.target.closest("select[data-controls-subtopic]") || staticClassificationPairs().find(([select]) => select === event.target)?.[0];
    if (!topicSelect) return;
    const staticPair = staticClassificationPairs().find(([select]) => select === topicSelect);
    const subtopicSelect = staticPair?.[1] || topicSelect.closest("form")?.querySelector("select[data-subtopic-select]");
    if (subtopicSelect) setSubtopicOptions(subtopicSelect, topicSelect.value);
  }

  function hasDuplicateSubtopic(topicId, name, ignoredId = "") {
    const normalized = name.toLocaleLowerCase("es");
    return state.subtopics.some((subtopic) => subtopic.topicId === topicId && subtopic.id !== ignoredId && !subtopic.archivedAt && subtopic.name.toLocaleLowerCase("es") === normalized);
  }

  function groupTasks(tasks, filter) {
    const sorted = [...tasks].sort(sortByDueDate);
    if (filter !== "active") return [{ label: { today: "Para hoy", waiting: "En espera", done: "Terminadas" }[filter], tasks: sorted }];
    const today = Core.toDateKey(new Date());
    return [
      { label: "Vencidas", tasks: sorted.filter((task) => task.dueDate && task.dueDate < today) },
      { label: "Hoy", tasks: sorted.filter((task) => task.dueDate === today) },
      { label: "Próximas", tasks: sorted.filter((task) => task.dueDate > today) },
      { label: "Sin fecha", tasks: sorted.filter((task) => !task.dueDate) }
    ].filter((group) => group.tasks.length);
  }

  function sortByDueDate(a, b) {
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    if (a.dueDate) return -1; if (b.dueDate) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  }

  function groupBy(items, keyFn) {
    const map = new Map();
    items.forEach((item) => { const key = keyFn(item); if (!map.has(key)) map.set(key, []); map.get(key).push(item); });
    return map;
  }

  function normalizeWebUrl(value) {
    try {
      const parsed = new URL(String(value || "").trim());
      return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "";
    } catch { return ""; }
  }

  function parseTags(value) {
    return [...new Set(String(value || "").split(",").map((tag) => tag.trim()).filter(Boolean).map((tag) => tag.slice(0, 40)))].slice(0, 12);
  }

  function resourceHost(url) {
    try { return new URL(url).hostname.replace(/^www\./, ""); }
    catch { return url; }
  }

  function emptyState(title, copy) { return `<div class="empty-state"><div><span class="empty-state-mark" aria-hidden="true">·</span><strong>${escapeHtml(title)}</strong><p>${escapeHtml(copy)}</p></div></div>`; }
  function createId() { return crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`; }
  function dateKeyToISO(key) { const [year, month, day] = key.split("-").map(Number); const now = new Date(); return new Date(year, month - 1, day, now.getHours(), now.getMinutes()).toISOString(); }
  function parseDateKey(key) { const [year, month, day] = key.split("-").map(Number); return new Date(year, month - 1, day, 12); }
  function formatShortDate(key) { return new Intl.DateTimeFormat("es-UY", { day: "numeric", month: "short" }).format(parseDateKey(key)); }
  function formatLongDate(key) { return capitalize(new Intl.DateTimeFormat("es-UY", { weekday: "long", day: "numeric", month: "long" }).format(parseDateKey(key))); }
  function formatDateTime(value) { return new Intl.DateTimeFormat("es-UY", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value)); }
  function formatTime(value) { return new Intl.DateTimeFormat("es-UY", { hour: "2-digit", minute: "2-digit" }).format(new Date(value)); }
  function formatWeekRange(start) { const end = Core.addDays(start, 6); return `${formatShortDate(Core.toDateKey(start))} — ${formatShortDate(Core.toDateKey(end))}`; }
  function relativeDateLabel(key) { const today = Core.toDateKey(new Date()); const yesterday = Core.toDateKey(Core.addDays(new Date(), -1)); if (key === today) return "Hoy"; if (key === yesterday) return "Ayer"; return formatLongDate(key); }
  function capitalize(value) { return value ? value.charAt(0).toLocaleUpperCase("es") + value.slice(1) : value; }
  function cssEscape(value) { return window.CSS?.escape ? window.CSS.escape(value) : String(value).replace(/[^a-zA-Z0-9_-]/g, "\\$&"); }
  function focusAfterRender(selector, fallback) {
    requestAnimationFrame(() => {
      const target = (selector ? document.querySelector(selector) : null) || fallback;
      target?.focus();
    });
  }
  function escapeHtml(value) { return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;"); }
})();
