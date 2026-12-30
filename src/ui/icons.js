import { legacyIcons } from "./legacy-icons.js";
// SVGs simples de interface, alinhados ao vocabulário de ícones Lucide usado no legado.
const p={
 "layout-dashboard":'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
 "clipboard-list":'<rect x="7" y="4" width="14" height="18" rx="2"/><path d="M9 4.5h6M11 2h6v5h-6zM10 11h7M10 15h7M10 19h5"/>',
 "book-open":'<path d="M12 7c-2-2-5-3-9-3v15c4 0 7 1 9 3 2-2 5-3 9-3V4c-4 0-7 1-9 3zm0 0v15"/>',
 "list-x":'<path d="M3 6h12M3 12h10M3 18h9m5-2 5 5m0-5-5 5"/>',
 "calendar-minus":'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M9 16h6"/>',
 "calendar-x":'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18m7 4 5 5m0-5-5 5"/>',
 "graduation-cap":'<path d="m2 10 10-5 10 5-10 5-10-5zm4 2v5c3 3 9 3 12 0v-5m4-2v7"/>',
 "users":'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m8-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm12 13v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
 "clipboard-check":'<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V2h6v4H9m-1 9 3 3 5-6"/>',
 "file-check-2":'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6m-12 8 2 2 5-5"/>',
 "award":'<circle cx="12" cy="8" r="6"/><path d="m8.2 13-2.2 9 6-3 6 3-2.2-9"/>',
 "briefcase-business":'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 12h20m-11 0v2h2v-2"/>',
 "network":'<rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M12 8v4M5 16v-4h14v4"/>',
 "calendar-days":'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M7 14h2m3 0h2m3 0h2M7 18h2m3 0h2"/>',
 "search":'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
 "bell":'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
 "menu":'<path d="M4 6h16M4 12h16M4 18h16"/>',
 "chevron-down":'<path d="m6 9 6 6 6-6"/>',
 "chevron-right":'<path d="m9 18 6-6-6-6"/>',
 "arrow-right":'<path d="M4 12h16m-7-7 7 7-7 7"/>',
 "plus":'<path d="M12 4v16M4 12h16"/>',
 "x":'<path d="M18 6 6 18M6 6l12 12"/>',
 "circle-help":'<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 4h.01"/>',
 "sliders-horizontal":'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="16" cy="17" r="3"/>',
 "file-text":'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8"/>',
 "info":'<circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10h.01"/>',
 "check":'<path d="m4 12 5 5 11-11"/>',
 "filter":'<path d="M4 5h16L14 12v7l-4 2v-9z"/>',
 "layers":'<path d="m12 2 10 6-10 6L2 8zm-10 11 10 6 10-6M2 18l10 5 10-5"/>',
 "moon":'<path d="M20.5 15a8.5 8.5 0 0 1-11.5-11.5A9 9 0 1 0 20.5 15z"/>',
 "refresh-cw":'<path d="M20 7v5h-5M4 17v-5h5m-4.4-3A8 8 0 0 1 19 7m.4 8A8 8 0 0 1 5 17"/>',
 "shield-check":'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
 "building-2":'<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 22v-5h6v5M8 6h2M14 6h2M8 10h2M14 10h2M8 14h2M14 14h2"/>',
 "book-user":'<path d="M4 19V5a2 2 0 0 1 2-2h15v18H6a2 2 0 0 1-2-2zm0-1a2 2 0 0 1 2-2h15"/><circle cx="12.5" cy="8" r="2"/><path d="M8.5 14a4 4 0 0 1 8 0"/>',
 "lock":'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
 "sticky-note":'<path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/>',
 "eye":'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 "send":'<path d="m22 2-7 20-4-9-9-4zM22 2 11 13"/>',
 "clock":'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
 "layers-3":'<path d="m12 2 9 5-9 5-9-5 9-5zm-9 10 9 5 9-5m-18 5 9 5 9-5"/>'
};
const alias={"users":"users-round","briefcase-business":"layout-grid","file-check-2":"circle-check","award":"graduation-cap"};
export function icon(name,size=19) {
 const key=alias[name]||name;
 const original=legacyIcons[key];
 const shape=original||p[key]||p.info;
 return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(original?2:1.8)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+shape+'</svg>';
}
