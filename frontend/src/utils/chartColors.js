// Chart colours for the Atelier look. The order matters: neighbouring colours
// were checked to stay distinguishable for colour-blind readers.
export const CHART_COLORS = ['#a8452c', '#1f7cb0', '#b07d00', '#8e4fa3', '#3d8540'];
export const CHART_MUTED = '#b9ad9c';

// Each category keeps its own colour, even when a filter hides the others.
const CATEGORY_ORDER = [
  ['Journals', 'Conferences', 'Books/Chapters'],
  ['Competitive Exams', 'Higher Education', 'Performance Awards', 'Financial Support'],
  ['Collaborative Activities', 'Research Exchange', 'Functional MoUs', 'Extension & Outreach'],
  ['Research Funding', 'Consultancy', 'Corporate Training'],
  ['Staff Training', 'Professional Training', 'Mentor Support', 'Capability Schemes'],
];

export function withChartColors(data) {
  const order = CATEGORY_ORDER.find((names) => data.length > 0 && data.every((item) => names.includes(item.name)));
  return data.map((item, index) => ({
    ...item,
    color: CHART_COLORS[order ? order.indexOf(item.name) : index] ?? CHART_MUTED,
  }));
}
