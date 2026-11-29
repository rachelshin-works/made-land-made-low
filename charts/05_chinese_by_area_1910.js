// study_area_1910.csv, chinese_race: 15 in Ward 14 + 2,232 in Ward 6 = 2,247.
export const studyCounts = [5,10,0,33,1,0,2004,194];
export const countyTotal = 3549;
export function render(root, d3) {
  const total = d3.sum(studyCounts), share = total/countyTotal;
  const svg = d3.select(root).append('svg').attr('viewBox',[0,0,320,350]);
  const title = svg.append('text').attr('class','title').attr('x',0).attr('y',20);
  title.append('tspan').attr('x',0).text('Chinese residents');
  title.append('tspan').attr('x',0).attr('dy',22).text('by area, 1910');
  svg.append('circle').datum({value:countyTotal}).attr('class','chart-bubble')
    .attr('cx',160).attr('cy',187).attr('r',134).attr('fill','#111')
    .append('title').text(`New York County (Manhattan + Bronx): ${d3.format(',')(countyTotal)} Chinese residents`);
  svg.append('text').attr('class','label').attr('x',160).attr('y',96).attr('text-anchor','middle')
    .style('fill','#aaa').text(`${Math.round((1-share)*100)}%`);
  svg.append('circle').datum({value:total}).attr('class','chart-bubble')
    .attr('cx',160).attr('cy',217).attr('r',104).attr('fill','var(--color, #fff700)')
    .append('title').text(`Study area: ${d3.format(',')(total)} Chinese residents; ${(share*100).toFixed(1)}% of New York County. Ward 6 portions: 2,232; Ward 14 portions: 15.`);
  svg.append('text').attr('class','area-name').attr('x',160).attr('y',211).attr('text-anchor','middle')
    .text(`Study area: ${Math.round(share*100)}%`);
  svg.append('text').attr('class','label').attr('x',160).attr('y',237).attr('text-anchor','middle')
    .text(d3.format(',')(total));
}
