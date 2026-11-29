export function render(root, d3) {
  const data = [
    {label:'Irish-born 1850s',ward6:42.43,manhattan:26.72},
    {label:'Irish-born 1880',ward6:21.34,manhattan:16.46},
    {label:'Italian-born 1880',ward6:13.451,manhattan:1},
  ];
  const keys=['ward6','manhattan'];
  const colors={ward6:'#111',manhattan:'#aaa'};
  const W=660,H=300,baseline=268;
  const svg=d3.select(root).append('svg').attr('viewBox',[0,0,W,H]);
  const x=d3.scaleBand().domain(data.map(d=>d.label)).range([0,W]).paddingInner(.22);
  const inner=d3.scaleBand().domain(keys).range([0,x.bandwidth()]);
  const y=d3.scaleLinear().domain([0,45]).range([baseline,4]);
  data.forEach(d=>{
    const group=svg.append('g').attr('transform',`translate(${x(d.label)},0)`);
    for(const key of keys){
      const value=d[key];
      group.append('rect').datum({k:key,v:value}).attr('x',inner(key)).attr('y',y(value))
        .attr('width',inner.bandwidth()).attr('height',baseline-y(value)).attr('fill',colors[key])
        .append('title').text(`${d.label}, ${key==='ward6'?'Ward 6':'Manhattan'}: ${value.toFixed(1)}%`);
      group.append('text').datum({k:key,v:value}).attr('class','label').attr('text-anchor','middle')
        .attr('dominant-baseline','middle').attr('x',inner(key)+inner.bandwidth()/2)
        .attr('y',value>=10?(y(value)+baseline)/2:y(value)-13)
        .style('fill',key==='ward6'?'#a6ff96':'#111')
        .text(`${value===1?'1':value.toFixed(1)}%`);
    }
    svg.append('text').attr('class','birthplace-name').attr('text-anchor','middle')
      .attr('x',x(d.label)+x.bandwidth()/2).attr('y',291).text(d.label);
  });
  const legend=[{x:338,w:125,text:'Ward 6',fill:'#111',ink:'#fff'},{x:471,w:189,text:'Manhattan',fill:'#aaa',ink:'#111'}];
  for(const item of legend){
    svg.append('rect').attr('class','birthplace-legend-box').attr('x',item.x).attr('y',0).attr('width',item.w).attr('height',34).attr('fill',item.fill);
    svg.append('text').attr('class','legend-name').attr('x',item.x+item.w/2).attr('y',17)
      .attr('dominant-baseline','middle').attr('text-anchor','middle').style('fill',item.ink).text(item.text);
  }
  svg.append('text').attr('class','title').text('Birthplace share: Ward 6 vs. Manhattan');
}
