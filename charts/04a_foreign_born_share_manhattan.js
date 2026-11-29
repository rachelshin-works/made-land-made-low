// manhattan_baseline_by_year.csv: percent of Manhattan population, not percent of foreign-born residents.
export const years = [1850,1880,1910,1950];
export const series = [
  {name:'Ireland',color:'#111',values:[26.72,16.46,6.13,2.53]},
  {name:'Germany',color:'#aaa',values:[11.03,13.35,5.60,3.38]},
  {name:'Italy',color:'#d8d8d8',values:[0.15,1.00,8.19,3.20]},
];
// Original Figma silhouettes and their intrinsic export dimensions, ordered by year within each origin.
const figures = [
  [{id:0,w:116.971,h:188.943,x:67.4},{id:1,w:71.7778,h:115.943,x:323.4},{id:2,w:52.958,h:85.5432,x:535.1},{id:3,w:34.0138,h:54.9425,x:762.3}],
  [{id:5,w:50.3738,h:77.474,x:190.6},{id:4,w:63,h:96.8928,x:398.5},{id:6,w:50.8427,h:78.1951,x:590.5},{id:7,w:45.5559,h:70.0641,x:799}],
  [{id:9,w:21,h:23.1189,x:245.4},{id:8,w:23,h:25.3207,x:459.1},{id:10,w:84.6984,h:93.2443,x:636.2},{id:11,w:57.5139,h:63.3173,x:839.9}],
];
export function render(root,d3) {
  const svg=d3.select(root).append('svg').attr('viewBox',[61,0,884,316]);
  const baseline=270.5;
  const boundaries=[61,303,536,769,945];
  const centers=years.map((_, i)=>(boundaries[i]+boundaries[i+1])/2);
  // Use one linear height scale for all percentages, with a visible minimum for tiny shares.
  const plotted = figures.map((origin, i) => origin.map((figure, j) => {
    const height = Math.max(14, 188.943 * series[i].values[j] / 26.72);
    return {...figure, h: height, w: figure.w * height / figure.h};
  }));
  years.forEach((_, year) => {
    const group = plotted.map(origin => origin[year]);
    const gap = 12;
    const width = group.reduce((total, figure) => total + figure.w, 0) + gap * 2;
    let x = centers[year] - width / 2;
    for (const figure of group) { figure.x = x; x += figure.w + gap; }
  });
  svg.append('text').attr('class','title').attr('x',61).attr('y',16).text('Foreign-born share, Manhattan');
  series.forEach((origin,i)=>{
    const legend = [{x:705,w:76},{x:791,w:92},{x:893,w:52}][i];
    svg.append('rect').attr('class','legend-swatch').attr('x',legend.x).attr('y',10).attr('width',legend.w).attr('height',32).attr('fill',origin.color);
    svg.append('text').attr('class','origin-name').attr('x',legend.x+legend.w/2).attr('y',26)
      .attr('dominant-baseline','middle').attr('text-anchor','middle')
      .style('fill',i===0?'#fff':'#111').text(origin.name);
    plotted[i].forEach((figure,j)=>{
      const value=origin.values[j];
      svg.append('image').datum({year:years[j],value})
        .attr('href',`./assets/charts/foreign-born-${figure.id}.svg`)
        .attr('x',figure.x).attr('y',baseline-figure.h).attr('width',figure.w).attr('height',figure.h)
        .attr('class','population-figure').attr('preserveAspectRatio','xMidYMax meet')
        .append('title').text(`${origin.name}-born, ${years[j]}: ${value.toFixed(0)}% of Manhattan residents`);
      svg.append('text').attr('class','label').attr('x',figure.x+figure.w/2).attr('y',baseline-figure.h-12)
        .attr('text-anchor','middle').text(`${value.toFixed(0)}%`);
    });
  });
  boundaries.forEach(x=>svg.append('line').attr('x1',x).attr('x2',x)
    .attr('y1',62).attr('y2',312).attr('stroke','#111').attr('stroke-width',.7).attr('stroke-dasharray','1,2'));
  svg.append('line').attr('x1',61).attr('x2',945).attr('y1',baseline).attr('y2',baseline)
    .attr('stroke','#111').attr('stroke-width',.7).attr('stroke-dasharray','1,2');
  centers.forEach((x,i)=>svg.append('text').attr('class','year-name')
    .attr('x',x).attr('y',302).attr('text-anchor','middle').text(years[i]));
}
