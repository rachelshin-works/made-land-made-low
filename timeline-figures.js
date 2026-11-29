const tabOrder = ['pond', 'five', 'chinatown', 'res1855', 'res1897', 'prison1838', 'prison1902', 'prison1941', 'prison1983', 'prisonNew', 'people17', 'people1820', 'people1850', 'people1880', 'people1965', 'people21'];

export function numberFigures() {
  let number = 0;
  for (const key of tabOrder) {
    const panel = document.querySelector(`[data-detail="${key}"]`);
    if (!panel) continue;
    for (const figure of panel.querySelectorAll('.timeline-chart, .document-image-item')) {
      figure.dataset.figureNumber = String(++number);
      const caption = figure.querySelector('.document-image-caption');
      if (caption) caption.textContent = `fig ${number}`;
      const note = figure.dataset.chart
        ? panel.querySelector(`[data-chart-source="${figure.dataset.chart}"]`)
        : [...panel.querySelectorAll('[data-image-file]')].find(node => node.tagName === 'P' && node.dataset.imageFile === figure.dataset.imageFile);
      if (!note) continue;
      const title = note.querySelector('.image-source-title');
      if (title) {
        title.dataset.title ||= title.textContent.replace(/^fig \d+\. /, '');
        title.textContent = `fig ${number}. ${title.dataset.title}`;
      } else {
        note.dataset.sourceText ||= note.textContent;
        note.textContent = `fig ${number}. ${note.dataset.sourceText}`;
      }
    }
  }
}
