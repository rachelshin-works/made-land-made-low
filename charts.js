var test = [2, 5, 3, 4];

var margin = { top: 20, right: 20, bottom: 30, left: 40 },
  width = 400 - margin.left - margin.right,
  height = 300 - margin.top - margin.bottom;

var svg = d3
  .select("#born-chart")
  .append("svg")
  .attr("width", width + margin.left + margin.right)
  .attr("height", height + margin.top + margin.bottom)
  .append("g")
  .attr("transform", "translate(" + margin.left + "," + margin.top + ")");

// x: one band per array index
var x = d3
  .scaleBand()
  .domain(
    test.map(function (d, i) {
      return i;
    }),
  )
  .range([0, width])
  .padding(0.2);

// y: 0 to max value
var y = d3
  .scaleLinear()
  .domain([0, d3.max(test)])
  .nice()
  .range([height, 0]);

// bars
svg
  .selectAll(".bar")
  .data(test)
  .enter()
  .append("rect")
  .attr("class", "bar")
  .attr("x", function (d, i) {
    return x(i);
  })
  .attr("y", function (d) {
    return y(d);
  })
  .attr("width", x.bandwidth())
  .attr("height", function (d) {
    return height - y(d);
  });

// value labels above bars
svg
  .selectAll(".label")
  .data(test)
  .enter()
  .append("text")
  .attr("class", "label")
  .attr("x", function (d, i) {
    return x(i) + x.bandwidth() / 2;
  })
  .attr("y", function (d) {
    return y(d) - 5;
  })
  .attr("text-anchor", "middle")
  .text(function (d) {
    return d;
  });

// axes
svg
  .append("g")
  .attr("class", "axis")
  .attr("transform", "translate(0," + height + ")")
  .call(d3.axisBottom(x));

svg.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(5));
