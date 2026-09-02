const test = require("node:test");
const assert = require("node:assert/strict");
const Core = require("../core.js");

const monday = new Date(2026, 7, 17);

function baseState() {
  return {
    ...Core.createInitialState(),
    topics: [
      { id: "compras", name: "Compras" },
      { id: "presupuesto", name: "Presupuesto 2027" }
    ]
  };
}

test("migra registros anteriores sin perder tareas ni actividad", () => {
  const migrated = Core.normalizeState({
    schemaVersion: 1,
    tasks: [{ id: "t1", title: "Revisar", status: "pending" }],
    activity: [{ id: "a1", note: "Revisé el borrador", type: "progress", at: "2026-08-18T15:00:00Z" }]
  });
  assert.equal(migrated.schemaVersion, 5);
  assert.equal(migrated.contexts[0].name, "General");
  assert.equal(migrated.tasks[0].contextId, Core.DEFAULT_CONTEXT_ID);
  assert.equal(migrated.activity[0].contextId, Core.DEFAULT_CONTEXT_ID);
  assert.equal(migrated.tasks.length, 1);
  assert.equal(migrated.activity[0].type, "work");
  assert.deepEqual(migrated.meetings, []);
  assert.deepEqual(migrated.notes, []);
  assert.deepEqual(migrated.resources, []);
  assert.deepEqual(migrated.subtopics, []);
});

test("normaliza recursos y descarta direcciones inseguras", () => {
  const state = baseState();
  state.resources = [
    { id: "web1", title: "Sistema", url: "https://ejemplo.com/ruta", tags: ["uso diario", "uso diario"] },
    { id: "web2", title: "Inseguro", url: "javascript:alert(1)" }
  ];
  const normalized = Core.normalizeState(state);
  assert.equal(normalized.resources.length, 1);
  assert.equal(normalized.resources[0].url, "https://ejemplo.com/ruta");
  assert.deepEqual(normalized.resources[0].tags, ["uso diario"]);
});

test("permite cambiar el estado de una actividad manual en ambos sentidos", () => {
  const transitions = [
    ["in_progress", "work"],
    ["work", "in_progress"],
    ["blocked", "work"],
    ["blocked", "in_progress"],
    ["in_progress", "blocked"]
  ];
  transitions.forEach(([current, next]) => {
    assert.equal(Core.transitionManualActivityType(current, next), next);
  });
  assert.equal(Core.transitionManualActivityType("completed", "work"), null);
});

test("aísla informes y estadísticas por espacio", () => {
  const state = Core.createInitialState();
  state.contexts.push({ id: "personal", name: "Personal" });
  state.activity = [
    { id: "a1", contextId: "general", note: "Trabajo de AGESIC", type: "work", at: "2026-08-18T15:00:00Z" },
    { id: "a2", contextId: "personal", note: "Trámite personal", type: "work", at: "2026-08-19T15:00:00Z" }
  ];
  state.weeklyNotes = [
    { contextId: "general", weekStart: "2026-08-17", highlight: "Hito laboral" },
    { contextId: "personal", weekStart: "2026-08-17", highlight: "Hito privado" }
  ];
  const report = Core.buildWeeklyReport(state, monday, "general");
  assert.match(report.text, /Trabajo de AGESIC/);
  assert.match(report.text, /Hito laboral/);
  assert.doesNotMatch(report.text, /Trámite personal/);
  assert.doesNotMatch(report.text, /Hito privado/);
  const stats = Core.buildStatistics(state, "month", new Date(2026, 7, 21), "personal");
  assert.equal(stats.metrics.workCount, 1);
  assert.equal(stats.metrics.manualWorkCount, 1);
});

test("elimina asociaciones que cruzan espacios", () => {
  const normalized = Core.normalizeState({
    contexts: [{ id: "general", name: "Trabajo" }, { id: "personal", name: "Personal" }],
    topics: [{ id: "privado", contextId: "personal", name: "Casa" }],
    tasks: [{ id: "t1", contextId: "general", title: "No mezclar", topicId: "privado" }]
  });
  assert.equal(normalized.tasks[0].contextId, "general");
  assert.equal(normalized.tasks[0].topicId, null);
});

test("conserva subtemas válidos y descarta asociaciones cruzadas", () => {
  const normalized = Core.normalizeState({
    topics: [{ id: "compras", name: "Compras" }, { id: "rrhh", name: "RRHH" }],
    subtopics: [{ id: "proveedores", topicId: "compras", name: "Proveedores" }],
    tasks: [
      { id: "t1", title: "Alta", topicId: "compras", subtopicId: "proveedores" },
      { id: "t2", title: "Cruce", topicId: "rrhh", subtopicId: "proveedores" }
    ]
  });
  assert.equal(normalized.tasks[0].subtopicId, "proveedores");
  assert.equal(normalized.tasks[1].subtopicId, null);
});

test("mantiene el estado fijado de una nota al normalizar", () => {
  const pinnedAt = "2026-08-21T14:00:00.000Z";
  const normalized = Core.normalizeState({
    notes: [{ id: "n1", title: "Procedimiento", body: "Pasos", pinnedAt }]
  });
  assert.equal(normalized.notes[0].pinnedAt, pinnedAt);
});

test("arma el informe por temas y separa las reuniones", () => {
  const state = baseState();
  state.subtopics = [{ id: "proveedores", topicId: "compras", name: "Proveedores" }];
  state.activity = [
    { id: "a1", topicId: "compras", subtopicId: "proveedores", note: "Revisé el circuito", type: "work", at: "2026-08-18T15:00:00Z" },
    { id: "a2", topicId: "presupuesto", note: "Preparé la comparación", type: "work", at: "2026-08-19T15:00:00Z" }
  ];
  state.meetings = [
    { id: "r1", topicId: "compras", subtopicId: "proveedores", title: "Revisión con Finanzas", date: "2026-08-20", notes: "Esto no debe salir" },
    { id: "r2", topicId: null, title: "Seguimiento general", date: "2026-08-21", notes: "Tampoco debe salir" }
  ];
  const report = Core.buildWeeklyReport(state, monday);
  assert.match(report.text, /Compras \/ Proveedores\n- Revisé el circuito\./);
  assert.match(report.text, /Reuniones:\n\n- 20 ago\. — Compras \/ Proveedores — Revisión con Finanzas/);
  assert.match(report.text, /- 21 ago\. — Sin tema — Seguimiento general/);
  assert.doesNotMatch(report.text, /Esto no debe salir|Tampoco debe salir/);
});

test("respeta semanas de lunes a domingo", () => {
  const state = baseState();
  state.activity = [
    { id: "dentro", note: "Trabajo del domingo", type: "work", at: "2026-08-23T20:00:00-03:00" },
    { id: "fuera", note: "Trabajo del lunes siguiente", type: "work", at: "2026-08-24T09:00:00-03:00" }
  ];
  const report = Core.buildWeeklyReport(state, monday);
  assert.match(report.text, /Trabajo del domingo/);
  assert.doesNotMatch(report.text, /lunes siguiente/);
});

test("una nota no alimenta el informe semanal", () => {
  const state = baseState();
  state.notes = [{ id: "n1", title: "Dato interno", body: "No enviar", topicId: "compras" }];
  const report = Core.buildWeeklyReport(state, monday);
  assert.doesNotMatch(report.text, /Dato interno|No enviar/);
  assert.equal(report.hasContent, false);
});

test("convierte sólo URLs web seguras en enlaces", () => {
  const html = Core.linkifyText('<b>dato</b> https://ejemplo.com?a=1&b=2. javascript:alert(1)');
  assert.match(html, /&lt;b&gt;dato&lt;\/b&gt;/);
  assert.match(html, /href="https:\/\/ejemplo\.com\?a=1&amp;b=2"/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.doesNotMatch(html, /href="javascript:/);
});

test("permite mostrar un texto corto para un enlace", () => {
  const html = Core.linkifyText('[Documento de compras](https://ejemplo.com/ruta/muy/larga?token=123)');
  assert.match(html, />Documento de compras<span/);
  assert.match(html, /href="https:\/\/ejemplo\.com\/ruta\/muy\/larga\?token=123"/);
  assert.doesNotMatch(html, />https:\/\//);
});

test("calcula estadísticas mensuales por actividad, reuniones y temas", () => {
  const state = baseState();
  state.subtopics = [{ id: "proveedores", topicId: "compras", name: "Proveedores" }];
  state.activity = [
    { id: "a1", topicId: "compras", subtopicId: "proveedores", note: "Revisé el circuito", type: "work", at: "2026-08-05T12:00:00-03:00" },
    { id: "a2", topicId: "compras", subtopicId: "proveedores", note: "Completé la revisión", type: "completed", at: "2026-08-18T12:00:00-03:00" },
    { id: "fuera", topicId: "compras", note: "Otro mes", type: "work", at: "2026-07-31T12:00:00-03:00" }
  ];
  state.meetings = [{ id: "r1", topicId: "presupuesto", title: "Planificación", date: "2026-08-20" }];
  state.tasks = [
    { id: "t1", status: "pending", completedAt: null, archivedAt: null },
    { id: "t2", status: "waiting", completedAt: null, archivedAt: null },
    { id: "t3", status: "done", completedAt: "2026-08-18T12:00:00-03:00", archivedAt: null }
  ];
  const stats = Core.buildStatistics(state, "month", new Date(2026, 7, 21));
  assert.deepEqual(stats.metrics, { workCount: 2, manualWorkCount: 1, meetingCount: 1, completedTaskCount: 1, activeTaskCount: 2, daysWithWork: 2 });
  assert.equal(stats.buckets.reduce((sum, item) => sum + item.total, 0), 3);
  assert.deepEqual(stats.topics.map((item) => [item.name, item.total]), [["Compras", 2], ["Presupuesto 2027", 1]]);
  assert.deepEqual(stats.categories.map((item) => [item.label, item.total]), [["Compras · Proveedores", 2], ["Presupuesto 2027 · General", 1]]);
});
