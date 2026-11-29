// Common observation years; each population series is indexed to its own 1855 value = 100.
export const population = [
  {year:1855,manhattan:629904,ward6:25562},
  {year:1880,manhattan:1164773,ward6:20201},
  {year:1910,manhattan:2333369,ward6:19863},
  {year:2020,manhattan:1694251,ward6:8116},
];
export function render(root,d3) {
  const svg=d3.select(root).append('svg').attr('viewBox',[0,0,1000,320]);
  const x=d3.scalePoint().domain(population.map(row=>row.year)).range([115,935]);
  const y=d3.scaleLinear().domain([0,400]).range([262,70]);
  const legend=[
    {x:280,w:270,fill:'#aaa',ink:'#111',text:'Population of Manhattan'},
    {x:565,w:395,fill:'#fff',ink:'#111',text:'Population of the former Sixth Ward'},
  ];
  for(const item of legend){
    svg.append('rect').attr('class','population-legend-box').attr('x',item.x).attr('y',0)
      .attr('width',item.w).attr('height',30).attr('fill',item.fill);
    svg.append('text').attr('class','population-legend').attr('x',item.x+item.w/2).attr('y',15)
      .attr('dominant-baseline','middle').attr('text-anchor','middle')
      .style('fill',item.ink,'important').text(item.text);
  }
  svg.append('text').attr('class','population-base').attr('x',25).attr('y',25).text('1855 = 100');
  [0,100,200,300,400].forEach(index=>{
    svg.append('line').attr('class','population-rule').attr('x1',75).attr('x2',960)
      .attr('y1',y(index)).attr('y2',y(index)).attr('stroke','#fff')
      .attr('stroke-dasharray','1,3').attr('opacity',index===100?1:.45);
    svg.append('text').attr('class','population-tick').attr('x',62).attr('y',y(index))
      .attr('dominant-baseline','middle').attr('text-anchor','end').text(index);
  });
  population.forEach(row=>svg.append('line').attr('class','population-rule')
    .attr('x1',x(row.year)).attr('x2',x(row.year)).attr('y1',62).attr('y2',276)
    .attr('stroke','#fff').attr('stroke-dasharray','1,3').attr('opacity',.45));
  const series=[{key:'manhattan',name:'Manhattan',fill:'#aaa'},{key:'ward6',name:'Former Sixth Ward',fill:'#fff'}];
  for(const group of series){
    const baseline=population[0][group.key];
    const points=population.map(row=>({year:row.year,value:row[group.key]/baseline*100,population:row[group.key]}));
    svg.append('path').datum(points).attr('fill','none').attr('stroke',group.fill).attr('stroke-width',2)
      .attr('d',d3.line().x(point=>x(point.year)).y(point=>y(point.value)));
    points.forEach((point,i)=>{
      svg.append('circle').datum(point).attr('class','chart-bubble')
        .attr('cx',x(point.year)).attr('cy',y(point.value))
        .attr('r',i===0&&group.key==='ward6'?6:9).attr('fill',group.fill)
        .append('title').text(`${group.name}, ${point.year}: index ${point.value.toFixed(1)} (1855 = 100); population ${d3.format(',')(point.population)}`);
      // Both series share the initial index of 100, so label that common point once.
      if(i!==0||group.key==='manhattan') svg.append('text').attr('class','label')
        .attr('x',x(point.year)).attr('y',y(point.value)+(group.key==='manhattan'?-20:25))
        .attr('text-anchor','middle').text(i===0?'100':d3.format('.1f')(point.value).replace(/\.0$/,''));
      if(i){
        const previous=population[i-1][group.key];
        const percent=Math.round((point.population-previous)/previous*100);
        const middleY=(y(point.value)+y(points[i-1].value))/2;
        svg.append('text').attr('class','population-change')
          .attr('x',(x(point.year)+x(points[i-1].year))/2)
          .attr('y',middleY+(group.key==='manhattan'?-16:20)).attr('text-anchor','middle')
          .style('fill',percent>=0?'#f00':'#00e5ee','important').text(`${percent>=0?'+':''}${percent}%`)
          .append('title').text(`${group.name}, ${points[i-1].year}–${point.year}: ${percent}%`);
      }
    });
  }
  population.forEach(row=>svg.append('text').attr('class','population-year')
    .attr('x',x(row.year)).attr('y',305).attr('text-anchor','middle').text(row.year));
}
