const $ = (id) => document.getElementById(id);
const PAGE_SIZE = 8;
let allRecords = [];
let visibleCount = PAGE_SIZE;
let networkChart = null;
let searchTimer = null;

const notice = (message, type = "success") => {
  const element = $("notice");
  element.textContent = message;
  element.className = `notice ${type}`;
};
const hideNotice = () => $("notice").classList.add("hidden");

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function formatDate(value) {
  const raw = String(value ?? "").trim();
  if (/^\d{8}$/.test(raw)) {
    return `${raw.slice(4, 6)}/${raw.slice(6, 8)}/${raw.slice(0, 4)}`;
  }
  return raw || "Date not provided";
}

function classificationClass(value) {
  const normalized = String(value || "UNKNOWN").toUpperCase();
  if (normalized === "CLASS I") return "class-i";
  if (normalized === "CLASS II") return "class-ii";
  if (normalized === "CLASS III") return "class-iii";
  return "";
}

function renderSummary(summary = {}) {
  const counts = summary.classification_counts || {};
  $("total").textContent = summary.total_records ?? allRecords.length;
  $("class1").textContent = counts["CLASS I"] || 0;
  $("class2").textContent = counts["CLASS II"] || 0;
  $("class3").textContent = counts["CLASS III"] || 0;
}

function getFilteredRecords() {
  const query = $("search").value.trim().toLowerCase();
  const classification = $("classification").value.toUpperCase();
  const sortOrder = $("sortOrder").value;

  const filtered = allRecords.filter((record) => {
    const matchesQuery = !query || Object.values(record).some((value) =>
      String(value ?? "").toLowerCase().includes(query)
    );
    const matchesClass = !classification || String(record.classification || "UNKNOWN").toUpperCase() === classification;
    return matchesQuery && matchesClass;
  });

  if (sortOrder === "oldest") {
    filtered.sort((a, b) => String(a.report_date || "").localeCompare(String(b.report_date || "")));
  } else if (sortOrder === "class") {
    const order = { "CLASS I": 1, "CLASS II": 2, "CLASS III": 3, "UNKNOWN": 4 };
    filtered.sort((a, b) => (order[String(a.classification || "UNKNOWN").toUpperCase()] || 5) - (order[String(b.classification || "UNKNOWN").toUpperCase()] || 5));
  } else {
    filtered.sort((a, b) => String(b.report_date || "").localeCompare(String(a.report_date || "")));
  }
  return filtered;
}

function renderRecords() {
  const records = getFilteredRecords();
  const visible = records.slice(0, visibleCount);
  $("recordCount").textContent = `${records.length.toLocaleString()} matching record${records.length === 1 ? "" : "s"}`;

  const activeBits = [];
  if ($("search").value.trim()) activeBits.push(`Search: ${$("search").value.trim()}`);
  if ($("classification").value) activeBits.push($("classification").value);
  const activeFilter = $("activeFilter");
  activeFilter.textContent = activeBits.join(" · ");
  activeFilter.classList.toggle("hidden", activeBits.length === 0);

  if (!visible.length) {
    $("recordGrid").innerHTML = '<div class="empty-state">No matching recalls. Try another keyword or reset the filters.</div>';
    $("loadMore").classList.add("hidden");
    return;
  }

  $("recordGrid").innerHTML = visible.map((record) => {
    const classification = String(record.classification || "UNKNOWN").toUpperCase();
    const recallNumber = record.recall_number || "Recall number unavailable";
    return `
      <article class="record-card">
        <div class="record-top">
          <span class="class-pill ${classificationClass(classification)}">${escapeHtml(classification)}</span>
          <span class="record-date">${escapeHtml(formatDate(record.report_date))}</span>
        </div>
        <h3 class="record-title">${escapeHtml(record.product_description || "Product description unavailable")}</h3>
        <p class="record-reason">${escapeHtml(record.reason_for_recall || "No recall reason supplied.")}</p>
        <div class="record-bottom">
          <span class="record-firm" title="${escapeHtml(record.recalling_firm || "")}">${escapeHtml(record.recalling_firm || "Recalling firm not listed")}</span>
          <span class="record-status">${escapeHtml(record.status || "Status unknown")}</span>
        </div>
        <details class="record-details">
          <summary>Open case details</summary>
          <div class="details-grid">
            <div class="detail-item"><small>RECALL NUMBER</small><strong>${escapeHtml(recallNumber)}</strong></div>
            <div class="detail-item"><small>COUNTRY</small><strong>${escapeHtml(record.country || "Not provided")}</strong></div>
            <div class="detail-item"><small>REPORT DATE</small><strong>${escapeHtml(formatDate(record.report_date))}</strong></div>
            <div class="detail-item"><small>STATUS</small><strong>${escapeHtml(record.status || "Not provided")}</strong></div>
            <div class="detail-item" style="grid-column:1/-1"><small>FULL RECALL REASON</small><strong>${escapeHtml(record.reason_for_recall || "Not provided")}</strong></div>
          </div>
        </details>
      </article>`;
  }).join("");

  const loadMore = $("loadMore");
  loadMore.classList.toggle("hidden", visibleCount >= records.length);
  loadMore.textContent = `Show ${Math.min(PAGE_SIZE, records.length - visibleCount)} more records ↓`;
}

function shorten(value, maxLength = 34) {
  const text = String(value || "Unknown").replace(/\s+/g, " ").trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

function buildNetwork(records) {
  const firmCounts = new Map();
  const reasonCounts = new Map();
  const firmReason = new Map();
  const reasonClass = new Map();

  records.forEach((record) => {
    const firm = String(record.recalling_firm || "Unknown manufacturer").trim();
    const reason = String(record.reason_for_recall || "Reason not provided").trim();
    const classification = String(record.classification || "UNKNOWN").toUpperCase();
    firmCounts.set(firm, (firmCounts.get(firm) || 0) + 1);
    reasonCounts.set(reason, (reasonCounts.get(reason) || 0) + 1);
    const frKey = `${firm}\u0000${reason}`;
    const rcKey = `${reason}\u0000${classification}`;
    firmReason.set(frKey, (firmReason.get(frKey) || 0) + 1);
    reasonClass.set(rcKey, (reasonClass.get(rcKey) || 0) + 1);
  });

  const topFirms = [...firmCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7);
  const topReasons = [...reasonCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7);
  const firmSet = new Set(topFirms.map(([name]) => name));
  const reasonSet = new Set(topReasons.map(([name]) => name));
  const nodes = [];
  const links = [];
  const categories = [
    { name: "Manufacturer", itemStyle: { color: "#21834d" } },
    { name: "Recall reason", itemStyle: { color: "#54a9a0" } },
    { name: "Classification", itemStyle: { color: "#d5a24b" } }
  ];

  topFirms.forEach(([name, count]) => nodes.push({
    id: `firm:${name}`, name: shorten(name, 25), fullName: name, value: count,
    category: 0, symbolSize: Math.min(48, 22 + count * 1.5),
    label: { show: true, position: "right", color: "#42634d", fontSize: 10 }
  }));

  topReasons.forEach(([name, count]) => nodes.push({
    id: `reason:${name}`, name: shorten(name, 28), fullName: name, value: count,
    category: 1, symbolSize: Math.min(42, 18 + count * 1.2),
    label: { show: true, position: "right", color: "#527c76", fontSize: 9 }
  }));

  const classes = ["CLASS I", "CLASS II", "CLASS III", "UNKNOWN"];
  const classCounts = new Map();
  records.forEach((record) => {
    const value = String(record.classification || "UNKNOWN").toUpperCase();
    classCounts.set(value, (classCounts.get(value) || 0) + 1);
  });
  classes.filter((name) => classCounts.has(name)).forEach((name) => nodes.push({
    id: `class:${name}`, name, value: classCounts.get(name), category: 2,
    symbolSize: Math.min(44, 20 + classCounts.get(name) * 1.1),
    label: { show: true, position: "right", color: "#8b6a35", fontSize: 10, fontWeight: 700 }
  }));

  firmReason.forEach((count, key) => {
    const [firm, reason] = key.split("\u0000");
    if (firmSet.has(firm) && reasonSet.has(reason)) {
      links.push({ source: `firm:${firm}`, target: `reason:${reason}`, value: count, lineStyle: { width: Math.min(5, 1 + count * .7), opacity: .34 } });
    }
  });
  reasonClass.forEach((count, key) => {
    const [reason, classification] = key.split("\u0000");
    if (reasonSet.has(reason) && classCounts.has(classification)) {
      links.push({ source: `reason:${reason}`, target: `class:${classification}`, value: count, lineStyle: { width: Math.min(5, 1 + count * .7), opacity: .34 } });
    }
  });

  return { nodes, links, categories };
}

function renderNetwork(records) {
  const container = $("networkChart");
  if (!records.length) {
    if (networkChart) {
      networkChart.dispose();
      networkChart = null;
    }
    container.innerHTML = '<div class="chart-placeholder"><strong>Your recall network is waiting.</strong><small>Sync FDA data to build connections between firms, reasons and classifications.</small></div>';
    return;
  }
  if (!window.echarts) {
    container.innerHTML = '<div class="chart-placeholder"><strong>Graph library could not load.</strong><small>Check your internet connection and refresh the page.</small></div>';
    return;
  }
  if (!networkChart) networkChart = echarts.init(container);
  const graph = buildNetwork(records);

  if (!graph.nodes.length) return;
  networkChart.setOption({
    animationDuration: 850,
    animationEasingUpdate: "quinticInOut",
    tooltip: {
      trigger: "item",
      backgroundColor: "#173b2e",
      borderWidth: 0,
      textStyle: { color: "#ffffff", fontFamily: "Figtree", fontSize: 11 },
      formatter: (params) => {
        if (params.dataType === "edge") return `${params.data.source.replace(/^(firm|reason|class):/, "")} → ${params.data.target.replace(/^(firm|reason|class):/, "")}<br><b>${params.data.value} linked record(s)</b>`;
        const node = params.data;
        const group = graph.categories[node.category]?.name || "Recall node";
        return `<b>${escapeHtml(node.fullName || node.name)}</b><br>${group}<br>${node.value} record(s)`;
      }
    },
    series: [{
      type: "graph",
      layout: "force",
      data: graph.nodes,
      links: graph.links,
      categories: graph.categories,
      roam: true,
      draggable: true,
      focusNodeAdjacency: true,
      scaleLimit: { min: .55, max: 2.5 },
      force: { repulsion: 390, gravity: .08, edgeLength: [65, 145], layoutAnimation: true },
      edgeSymbol: ["none", "arrow"],
      edgeSymbolSize: 5,
      lineStyle: { color: "source", curveness: .13 },
      emphasis: { focus: "adjacency", lineStyle: { width: 3, opacity: .75 } },
      label: { show: true, color: "#456b52", fontSize: 9 },
      itemStyle: { borderColor: "#ffffff", borderWidth: 2, shadowBlur: 8, shadowColor: "rgba(31,79,49,.10)" }
    }]
  }, true);

  networkChart.off("click");
  networkChart.on("click", (params) => {
    if (params.dataType !== "node") return;
    const node = params.data;
    if (node.id.startsWith("firm:")) {
      $("search").value = node.fullName;
      $("classification").value = "";
      $("networkInsight").innerHTML = `<span class="insight-icon">✳</span><span>Filtering records for manufacturer: <strong>${escapeHtml(node.fullName)}</strong></span>`;
    } else if (node.id.startsWith("reason:")) {
      $("search").value = node.fullName;
      $("classification").value = "";
      $("networkInsight").innerHTML = `<span class="insight-icon">✳</span><span>Filtering records for recall reason: <strong>${escapeHtml(shorten(node.fullName, 90))}</strong></span>`;
    } else if (node.id.startsWith("class:")) {
      $("search").value = "";
      $("classification").value = node.name;
      $("networkInsight").innerHTML = `<span class="insight-icon">✳</span><span>Filtering records by FDA classification: <strong>${escapeHtml(node.name)}</strong></span>`;
    }
    visibleCount = PAGE_SIZE;
    renderRecords();
    $("recalls").scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

async function loadRecords() {
  try {
    const response = await fetch("/api/recalls");
    if (!response.ok) throw new Error("Unable to load stored FDA records.");
    const data = await response.json();
    allRecords = Array.isArray(data.records) ? data.records : [];
    renderSummary(data.summary || {});
    renderNetwork(allRecords);
    renderRecords();
  } catch (error) {
    notice(error.message, "error");
    $("recordGrid").innerHTML = '<div class="empty-state">Could not connect to the PharmaWatch server. Make sure Flask is running and refresh.</div>';
  }
}

$("syncBtn").addEventListener("click", async () => {
  const button = $("syncBtn");
  button.disabled = true;
  button.innerHTML = '<span class="button-icon">↻</span> Syncing FDA…';
  hideNotice();
  try {
    const response = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ limit: Number($("limit").value) })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "FDA sync failed.");
    notice(`Sync complete: fetched ${data.fetched}, validated ${data.valid}, inserted ${data.inserted}; rejected/duplicate ${data.rejected_or_duplicate}.`, "success");
    await loadRecords();
  } catch (error) {
    notice(error.message, "error");
  } finally {
    button.disabled = false;
    button.innerHTML = '<span class="button-icon">↻</span> Sync FDA data';
  }
});

$("queryForm").addEventListener("submit", (event) => {
  event.preventDefault();
  visibleCount = PAGE_SIZE;
  renderRecords();
});
$("search").addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { visibleCount = PAGE_SIZE; renderRecords(); }, 180);
});
$("classification").addEventListener("change", () => { visibleCount = PAGE_SIZE; renderRecords(); });
$("sortOrder").addEventListener("change", () => { visibleCount = PAGE_SIZE; renderRecords(); });
$("clearSearch").addEventListener("click", () => {
  $("search").value = "";
  $("classification").value = "";
  $("sortOrder").value = "newest";
  $("networkInsight").innerHTML = '<span class="insight-icon">✳</span><span>Click a manufacturer, reason or classification node to filter the recall explorer below.</span>';
  visibleCount = PAGE_SIZE;
  renderRecords();
});
$("resetGraph").addEventListener("click", () => {
  if (networkChart) networkChart.dispatchAction({ type: "restore" });
  $("search").value = "";
  $("classification").value = "";
  $("networkInsight").innerHTML = '<span class="insight-icon">✳</span><span>Graph view reset. Select a node to investigate its recall records.</span>';
  visibleCount = PAGE_SIZE;
  renderRecords();
});
$("loadMore").addEventListener("click", () => {
  visibleCount += PAGE_SIZE;
  renderRecords();
});
window.addEventListener("resize", () => { if (networkChart) networkChart.resize(); });

loadRecords();
