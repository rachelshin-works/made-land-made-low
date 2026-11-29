// IPUMS 1880 full count, RACE = 4, Manhattan wards 1–22.
export const counts = [5,0,6,40,7,124,19,23,22,66,32,19,15,31,63,14,74,23,68,21,45,45];
export function render(root, d3) {
  const W = 660, H = 350, baseline = 286;
  const svg = d3.select(root).append('svg').attr('viewBox', [0,0,W,H]);
  svg.append('text').attr('class','title').attr('x',0).attr('y',28)
    .text('Chinese residents by ward, 1880');
  // The selected wards and ellipses follow the Figma comparison; other wards remain in the dataset.
  const selected = [
    {ward:6,x:88,diameter:176}, {ward:17,x:240,diameter:105},
    {ward:10,x:352,diameter:94}, {ward:21,x:455,diameter:67.543},
    {ward:13,x:542,diameter:44}, {ward:2,x:640,diameter:0},
  ];
  for (const item of selected) {
    const value = counts[item.ward - 1];
    if (item.diameter) svg.append('circle').datum({ward:item.ward,value})
      .attr('data-diameter',item.diameter).attr('data-original-x',item.x).attr('cx',item.x).attr('cy',baseline-item.diameter/2).attr('r',item.diameter/2)
      .attr('fill',item.ward===6?'#111':'#aaa').attr('class','chart-bubble')
      .append('title').text(`Ward ${item.ward}: ${value} Chinese residents, 1880`);
    svg.append('text').attr('class','label').attr('data-ward-value',item.ward).attr('data-original-x',item.x).attr('x',item.x)
      .attr('y',item.diameter ? baseline-item.diameter/2+7 : baseline-10)
      .attr('text-anchor','middle').style('fill',item.ward===6?'#fff700':'#111').text(value);
    svg.append('text').attr('class','ward-name').attr('data-original-x',item.x).attr('x',item.x).attr('y',323)
      .attr('text-anchor','middle').text(item.ward);
  }
  [408,501,589].forEach((x,i)=>svg.append('text').attr('class','ward-ellipsis')
    .attr('data-original-x',x).attr('x',x).attr('y',250+i*13).attr('text-anchor','middle').text('…'));
}
