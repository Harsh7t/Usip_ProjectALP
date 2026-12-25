// Colours for exported PDF and Word files, matching styles/atelier.css on white paper.
export const EXPORT_COLORS = {
    ink: '#1f1a15',
    accent: '#7b2d1b',
    muted: '#62584d',
    line: '#d3cabb',
    tint: '#ece7dd',
    stripe: '#f6f2ea',
    white: '#ffffff'
};

/** Word wants hex without the leading '#'. */
export const wordColor = (name) => EXPORT_COLORS[name].slice(1).toUpperCase();
