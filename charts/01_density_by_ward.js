export function render(root, d3) {

// ── palette (same as the notebook) ─────────────────────────
const ACCENT = "#111111", ACCENT_LIGHT = "#555555";
const GRAY = "#888888", GRAY_LIGHT = "#dddddd", GRAY_MID = "#aaaaaa";
const INK = "#111111", MUTED = "#666666", GRID = "#dddddd";
// persons per acre — outputs/wards_1855_statecensus.gpkg, wards_1880_ipums.gpkg
const wards = d3.range(1, 23);
const d55 = [46.8,35.0,50.1,215.0,92.3,247.9,116.3,152.3,91.7,236.6,173.7,2.4,230.5,225.2,98.3,95.1,240.8,78.5,9.3,84.7,58.0,12.6];
const d80 = [64.4,9.7,22.7,197.2,67.8,195.9,159.2,160.6,125.2,426.5,216.8,11.1,327.2,274.5,130.4,124.7,374.8,127.4,77.5,152.3,142.8,66.1];
const data = wards.map((w, i) => ({ ward: w, y1855: d55[i], y1880: d80[i] }));
const FOCUS = 6;

const W = 860, H = 860 * 420 / 660, m = { top: 70, right: 20, bottom: 45, left: 45 };
const svg = d3.select(root).append("svg").attr("viewBox", [0, 0, W, H]);

const x0 = d3.scaleBand().domain(wards).range([m.left, W - m.right]).padding(0.2);
const x1 = d3.scaleBand().domain(["y1855", "y1880"]).range([0, x0.bandwidth()]);
const y = d3.scaleLinear().domain([0, d3.max(d80)]).nice().range([H - m.bottom, m.top]);

svg.append("g").attr("class", "grid").attr("transform", `translate(${m.left},0)`)
   .call(d3.axisLeft(y).ticks(8).tickSize(-(W - m.left - m.right)).tickFormat(""));
svg.append("g").attr("class", "axis").attr("transform", `translate(${m.left},0)`)
   .call(d3.axisLeft(y).ticks(8).tickSize(0)).call(g => g.select(".domain").remove());
svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.bottom})`)
   .call(d3.axisBottom(x0).tickSize(0).tickPadding(8));

const color = (key, ward) =>
  ward === FOCUS ? (key === "y1855" ? ACCENT_LIGHT : ACCENT)
                 : (key === "y1855" ? GRAY_LIGHT : GRAY);

svg.append("g").selectAll("g").data(data).join("g")
   .attr("transform", d => `translate(${x0(d.ward)},0)`)
  .selectAll("rect")
  .data(d => ["y1855", "y1880"].map(k => ({ key: k, ward: d.ward, value: d[k] })))
  .join("rect")
   .attr("x", d => x1(d.key)).attr("width", x1.bandwidth())
   .attr("y", d => y(d.value)).attr("height", d => y(0) - y(d.value))
   .attr("fill", d => color(d.key, d.ward))
  .append("title").text(d => `Ward ${d.ward}, ${d.key.slice(1)}: ${d.value} per acre`);

svg.append("text").attr("class", "title").attr("x", m.left).attr("y", 22)
   .text("Population density by ward (persons per acre)");
svg.append("text").attr("class", "muted").attr("x", (m.left + W - m.right) / 2)
   .attr("y", H - 8).attr("text-anchor", "middle").text("Ward");

const legend = [["Ward 6, 1855", ACCENT_LIGHT], ["Ward 6, 1880", ACCENT],
                ["Other wards, 1855", GRAY_LIGHT], ["Other wards, 1880", GRAY]];
const lg = svg.append("g").attr("class", "legend").attr("transform", `translate(${m.left},42)`);
let lx = 0;
legend.forEach(([t, c]) => {
  const g = lg.append("g").attr("transform", `translate(${lx},0)`);
  g.append("rect").attr("width", 22).attr("height", 10).attr("y", -9).attr("fill", c);
  const txt = g.append("text").attr("x", 30).text(t);
  lx += 30 + txt.node().getComputedTextLength() + 26;
});


}
