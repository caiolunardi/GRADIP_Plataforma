/** P4 — tipo visual único para o catálogo; não concede autorização. */
export function pageKindFor(view,catalog){
 const type=catalog?.[view]?.type;
 return typeof type==="string"&&type.trim()?type:"home";
}
