export function render(root, d3) {

// ── palette (same as the notebook) ─────────────────────────
const ACCENT = "#111111", ACCENT_LIGHT = "#555555";
const GRAY = "#888888", GRAY_LIGHT = "#dddddd", GRAY_MID = "#aaaaaa";
const INK = "#111111", MUTED = "#666666", GRID = "#dddddd";
const data = [
  { year: "1850", pop: 515630 },
  { year: "1855", pop: 629904 },
  { year: "1880", pop: 1164773 },
  { year: "1910", pop: 2333369 },
  { year: "1950", pop: 1972542 },
  { year: "2020", pop: 1694251 },
];
const TITLE = "Population of Manhattan, 1850–2020";

const W = 760, H = 460, m = { top: 50, right: 30, bottom: 70, left: 30 };
const svg = d3.select(root).append("svg").attr("viewBox", [0, 0, W, H]);

const x = d3.scaleBand().domain(data.map(d => d.year)).range([m.left, W - m.right]).padding(0.4);
const ymax = d3.max(data, d => d.pop);
const y = d3.scaleLinear().domain([0, ymax * 1.35]).range([H - m.bottom, m.top]);

svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.bottom})`)
   .call(d3.axisBottom(x).tickSize(0).tickPadding(10))
   .selectAll("text").style("font-size", "13px");

svg.append("g").selectAll("rect").data(data).join("rect")
   .attr("x", d => x(d.year)).attr("width", x.bandwidth())
   .attr("y", d => y(d.pop)).attr("height", d => y(0) - y(d.pop)).attr("fill", ACCENT);
svg.append("g").selectAll("text").data(data).join("text")
   .attr("class", "label").attr("text-anchor", "middle").style("font-size", "12px")
   .attr("x", d => x(d.year) + x.bandwidth() / 2).attr("y", d => y(d.pop) - 7)
   .text(d => d3.format(",")(d.pop));

// % change between consecutive bars
const step = x.step();
data.slice(1).forEach((cur, i) => {
  const prev = data[i];
  const pct = (cur.pop - prev.pop) / prev.pop * 100;
  const cx = x(cur.year) + x.bandwidth() / 2 - step / 2;
  const cy = y(Math.max(prev.pop, cur.pop) + ymax * 0.12);
  const t = svg.append("text").attr("x", cx).attr("y", cy).attr("text-anchor", "middle")
     .attr("fill", pct >= 0 ? "#111111" : "#666666").style("font-size", "11px");
  t.append("tspan").attr("x", cx).text(`${pct >= 0 ? "+" : ""}${pct.toFixed(0)}%`);
  t.append("tspan").attr("x", cx).attr("dy", 14).text(`(${prev.year}–${cur.year})`);
});

svg.append("text").attr("class", "title").attr("x", m.left).attr("y", 22).text(TITLE);


}
