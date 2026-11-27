"use strict";

const byId = id => document.getElementById(id);
const search = byId("search");
const vehicleMaker = byId("vehicle-maker");
const hostMaker = byId("host-maker");
const hostSelect = byId("host");
const statusFilter = byId("status-filter");
const unreleased = byId("unreleased");
const sections = byId("sections");
const filterToggle = byId("toggle-filters");
const reset = byId("reset");
const wrapper = byId("matrix");
const counts = byId("counts");
const message = byId("message");
const details = byId("details");
const legend = byId("legend");
const zoneNames = { C: "Cargo", H: "Hangar" };
const labels = {
  ship: "Naves",
  ground: "Vehículos terrestres",
  other: "Otros",
  yes: "Cabe",
  no: "No cabe",
  conditional: "Cabe con condiciones",
  pending: "Faltan pruebas",
  review: "Por revisar",
  empty: "Sin datos",
};
const fillStates = {
  "#93C47D": "yes",
  "#DD7E6B": "no",
  "#FF9900": "conditional",
  "#E69138": "conditional",
  "#D5A6BD": "pending",
  "#8E7CC3": "pending",
};
const symbols = { yes: "✔", no: "×", conditional: "!", pending: "?", review: "!", empty: "—" };
const collator = new Intl.Collator("es", { numeric: true, sensitivity: "base" });

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function normalize(value) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function matches(item, tokens) {
  const label = normalize([item.name, item.maker, zoneName(item)].filter(Boolean).join(" "));
  return tokens.every(token => label.includes(token));
}

function zoneName(host) {
  return zoneNames[host.zone] ?? host.zone;
}

function stateOf(result) {
  const [value, fill] = result ?? [];
  const state = fillStates[fill];
  if ((state === "yes" && value === "X") || (state === "no" && value === "✔")) return "review";
  if (state) return state;
  if (value === "✔") return "yes";
  if (value === "X") return "no";
  return value ? "review" : "empty";
}

function externalLink(label, href) {
  if (!href) return null;
  let url;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const link = element("a", "reference", label);
  link.href = url.href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function addReference(parent, label, href) {
  const link = externalLink(label, href);
  if (link) parent.append(link);
}

function showDetail(row, host, result) {
  const [value, fill, source] = result ?? [];
  const state = stateOf(result);
  byId("detail-context").textContent = host.unreleased ? "Anfitriona no lanzada" : "Detalle de compatibilidad";
  byId("details-title").textContent = [row.name, host.name, zoneName(host)].filter(Boolean).join(" · ");
  const body = byId("detail-body");
  body.replaceChildren(element("p", "", [labels[state], value].filter(Boolean).join(" · ")));
  if (fill) {
    const line = element("p", "");
    const swatch = element("span", "swatch");
    swatch.style.backgroundColor = fill;
    line.append(swatch, "Relleno en el Excel " + fill);
    body.append(line);
  }
  const note = row.notes?.[host.id];
  if (note) {
    body.append(element("p", "", note));
  } else if (value && value !== "✔" && value !== "X") {
    body.append(element("p", "", "Explicación de este caso pendiente."));
  }
  if (state === "review" && (value === "X" || value === "✔")) {
    body.append(element("p", "", "El color y el símbolo de la hoja indican resultados distintos."));
  }
  if (host.headerInferred) body.append(element("p", "", "El nombre de esta zona se dedujo de las columnas contiguas del Excel."));
  addReference(body, "Fuente de esta compatibilidad", source);
  addReference(body, "Fuente del vehículo", row.source);
  addReference(body, "Fuente de la anfitriona", host.source);
  addReference(body, "Fuente de la zona", host.zoneSource);
  details.showModal();
}

function headerButton(text, pressed, onClick) {
  const button = element("button", "header-button", text);
  button.type = "button";
  button.setAttribute("aria-pressed", String(pressed));
  button.addEventListener("click", onClick);
  return button;
}

function buildTable(rows, hosts, filter, sectionSources, selection) {
  const table = element("table");
  table.setAttribute("aria-labelledby", "matrix-title");
  const header = table.createTHead().insertRow();
  const axis = element("th", "axis", "Nave o vehículo");
  axis.scope = "col";
  header.append(axis);
  for (const host of hosts) {
    const th = element("th");
    th.scope = "col";
    if (host.maker) th.append(element("span", "maker", host.maker));
    const title = [host.name, zoneName(host)].filter(Boolean).join(" · ");
    const button = headerButton(host.name, host.id === selection.host, () => selection.selectHost(host.id));
    button.classList.add("host-name");
    button.setAttribute("aria-label", "Filtrar anfitriona: " + title);
    th.append(button);
    if (host.zone || host.unreleased) {
      const zone = [zoneName(host), host.unreleased ? "No lanzada" : null].filter(Boolean).join(" · ");
      th.append(element("span", "zone", zone));
    }
    if (host.headerInferred) th.title = "Nombre inferido a partir de las columnas contiguas";
    addReference(th, "Fuente", host.zoneSource ?? host.source);
    header.append(th);
  }

  let previous;
  let firstCell = true;
  for (const row of rows) {
    if (row.type !== previous) {
      previous = row.type;
      const body = table.createTBody();
      const group = body.insertRow();
      group.className = "section-row";
      const th = element("th");
      th.colSpan = hosts.length + 1;
      th.scope = "rowgroup";
      const title = element("span", "", labels[row.type]);
      addReference(title, "Fuente", sectionSources[row.type]);
      th.append(title);
      group.append(th);
    }
    const tr = table.tBodies[table.tBodies.length - 1].insertRow();
    const th = element("th", "axis");
    th.scope = "row";
    if (row.maker) th.append(element("span", "maker", row.maker));
    const button = headerButton(row.name, row.id === selection.row, () => selection.selectRow(row.id));
    button.classList.add("row-name");
    button.setAttribute("aria-label", "Filtrar fila: " + row.name);
    th.append(button);
    addReference(th, "Fuente", row.source);
    tr.append(th);
    for (const host of hosts) {
      const td = tr.insertCell();
      const result = row.results[host.id];
      const [value, , source] = result ?? [];
      const state = stateOf(result);
      const label = [labels[state], value].filter(Boolean).join(" · ");
      if (filter && state !== filter) {
        const masked = element("span", "state masked", "·");
        masked.setAttribute("aria-label", "Fuera del filtro");
        td.append(masked);
        continue;
      }
      const button = element("button", "cell-button");
      button.type = "button";
      button.tabIndex = firstCell ? 0 : -1;
      firstCell = false;
      button.dataset.row = row.id;
      button.dataset.host = host.id;
      button.setAttribute("aria-label", [row.name, host.name, zoneName(host), label].filter(Boolean).join(", "));
      button.title = label + (source ? " · con fuente" : "");
      button.append(element("span", "state " + state, value ?? symbols[state]));
      td.append(button);
    }
  }
  return table;
}

function setOptions(select, placeholder, source, labelOf) {
  const previous = select.value;
  const options = source.map(item => new Option(labelOf(item), item.id ?? item));
  select.replaceChildren(new Option(placeholder, ""), ...options);
  select.value = options.some(option => option.value === previous) ? previous : "";
}

function setup(data) {
  const patch = byId("patch");
  patch.textContent = data.patch;
  patch.hidden = false;
  const makers = list => [...new Set(list.map(item => item.maker).filter(Boolean))].sort(collator.compare);
  setOptions(vehicleMaker, "Todos", makers(data.rows), value => value);
  setOptions(hostMaker, "Todos", makers(data.hosts), value => value);
  const availableHosts = () => data.hosts.filter(host =>
    (unreleased.checked || !host.unreleased) && (!hostMaker.value || host.maker === hostMaker.value)
  );
  const updateHostOptions = () => setOptions(
    hostSelect, "Todas", availableHosts(),
    host => [host.name, zoneName(host), host.unreleased ? "No lanzada" : null].filter(Boolean).join(" · ")
  );
  const rowsById = new Map(data.rows.map(row => [String(row.id), row]));
  const hostsById = new Map(data.hosts.map(host => [host.id, host]));
  let selectedRow;
  let headerToFocus;

  function render(animate) {
    const tokens = normalize(search.value).trim().split(/\s+/u).filter(Boolean);
    const section = sections.querySelector(":checked").value;
    const filter = statusFilter.value;
    let rows = data.rows.filter(row =>
      (section === "all" || row.type === section) &&
      (!vehicleMaker.value || row.maker === vehicleMaker.value) &&
      (!selectedRow || row.id === selectedRow)
    );
    let hosts = availableHosts().filter(host => !hostSelect.value || host.id === hostSelect.value);

    if (tokens.length) {
      const matchingRows = rows.filter(row => matches(row, tokens));
      const matchingHosts = hosts.filter(host => matches(host, tokens));
      if (matchingRows.length || !matchingHosts.length) rows = matchingRows;
      if (matchingHosts.length) hosts = matchingHosts;
    }
    if (filter) {
      const compatible = (row, host) => stateOf(row.results[host.id]) === filter;
      rows = rows.filter(row => hosts.some(host => compatible(row, host)));
      hosts = hosts.filter(host => rows.some(row => compatible(row, host)));
    }

    const empty = !rows.length || !hosts.length;
    reset.disabled = !(search.value || section !== "all" || vehicleMaker.value || hostMaker.value || hostSelect.value || selectedRow || filter || unreleased.checked);
    for (const button of legend.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.state === filter));
    }
    counts.textContent = empty ? "Sin resultados" : [
      rows.length + (rows.length === 1 ? " fila" : " filas"),
      hosts.length + (hosts.length === 1 ? " columna" : " columnas"),
    ].join(" · ");
    message.hidden = !empty;
    message.textContent = empty ? "No hay coincidencias con estos filtros." : "";
    wrapper.hidden = empty;
    wrapper.classList.toggle("did-filter", animate);
    if (empty) {
      wrapper.replaceChildren();
    } else {
      wrapper.replaceChildren(buildTable(rows, hosts, filter, data.sectionSources, {
        row: selectedRow,
        host: hostSelect.value,
        selectRow(id) {
          selectedRow = selectedRow === id ? undefined : id;
          headerToFocus = ".row-name";
          scheduleRender();
        },
        selectHost(id) {
          hostSelect.value = hostSelect.value === id ? "" : id;
          headerToFocus = ".host-name";
          scheduleRender();
        },
      }));
    }
    wrapper.scrollTop = 0;
    wrapper.scrollLeft = 0;
    if (headerToFocus) {
      const control = wrapper.querySelector(headerToFocus + '[aria-pressed="true"]') ??
        (headerToFocus === ".host-name" ? hostSelect : search);
      if (control.getClientRects().length) control.focus({ preventScroll: true });
      else search.focus({ preventScroll: true });
      headerToFocus = undefined;
    }
  }

  let queuedFrame;
  function scheduleRender() {
    cancelAnimationFrame(queuedFrame);
    queuedFrame = requestAnimationFrame(() => render(true));
  }

  search.disabled = false;
  filterToggle.addEventListener("click", () => {
    const expanded = filterToggle.getAttribute("aria-expanded") === "true";
    filterToggle.setAttribute("aria-expanded", String(!expanded));
    filterToggle.textContent = expanded ? "Más filtros" : "Ocultar filtros";
  });
  byId("filters").disabled = false;
  sections.disabled = false;
  updateHostOptions();
  render(false);
  for (const control of [hostSelect, statusFilter]) {
    control.addEventListener("change", scheduleRender);
  }
  for (const control of [search, vehicleMaker, sections]) {
    control.addEventListener(control === search ? "input" : "change", () => {
      selectedRow = undefined;
      scheduleRender();
    });
  }
  legend.addEventListener("click", event => {
    const button = event.target.closest("button[data-state]");
    if (!button) return;
    statusFilter.value = statusFilter.value === button.dataset.state ? "" : button.dataset.state;
    scheduleRender();
  });
  wrapper.addEventListener("click", event => {
    const button = event.target.closest(".cell-button");
    if (!button) return;
    const row = rowsById.get(button.dataset.row);
    const host = hostsById.get(button.dataset.host);
    showDetail(row, host, row.results[host.id]);
  });
  wrapper.addEventListener("focusin", event => {
    if (!event.target.matches(".cell-button")) return;
    const previous = wrapper.querySelector('.cell-button[tabindex="0"]');
    if (previous) previous.tabIndex = -1;
    event.target.tabIndex = 0;
  });
  wrapper.addEventListener("keydown", event => {
    if (!event.target.matches(".cell-button")) return;
    const direction = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[event.key];
    if (!direction) return;
    event.preventDefault();
    const [dy, dx] = direction;
    const cell = event.target.closest("td");
    const table = cell.closest("table");
    let rowIndex = cell.parentElement.rowIndex + dy;
    let columnIndex = cell.cellIndex + dx;
    while (rowIndex > 0 && rowIndex < table.rows.length && columnIndex > 0 && columnIndex < table.rows[0].cells.length) {
      const next = table.rows[rowIndex].cells[columnIndex]?.querySelector(".cell-button");
      if (next) {
        next.focus();
        break;
      }
      rowIndex += dy;
      columnIndex += dx;
    }
  });
  for (const control of [hostMaker, unreleased]) {
    control.addEventListener("change", () => {
      updateHostOptions();
      scheduleRender();
    });
  }
  reset.addEventListener("click", () => {
    for (const field of [search, vehicleMaker, hostMaker, hostSelect, statusFilter]) field.value = "";
    unreleased.checked = false;
    selectedRow = undefined;
    sections.querySelector('[value="all"]').checked = true;
    updateHostOptions();
    search.focus();
    scheduleRender();
  });
}

function inferredRepository() {
  const account = location.hostname.match(/^([a-z\d-]+)\.github\.io$/i)?.[1];
  if (!account) return "";
  const project = location.pathname.split("/").filter(Boolean)[0] || account + ".github.io";
  return "https://github.com/" + account + "/" + project;
}

const repository = externalLink("Repositorio en GitHub", globalThis.repositoryUrl || inferredRepository());
if (repository) {
  repository.id = "repository";
  repository.className = "repo";
  byId("repository").replaceWith(repository);
}

try {
  if (!globalThis.shipFittingData) throw new Error("No se encontró el archivo de datos");
  setup(globalThis.shipFittingData);
} catch (error) {
  counts.textContent = "Error de carga";
  message.hidden = false;
  message.textContent = "No se pudo cargar la matriz. Abre index.html desde la carpeta completa del proyecto.";
  console.error(error);
}
