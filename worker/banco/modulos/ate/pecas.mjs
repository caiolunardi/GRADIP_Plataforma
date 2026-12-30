// Peças comuns do módulo `ate`: validação da entrada, pedaços de SQL e leitura
// da resposta. Num arquivo próprio para que as operações das filas e as rotinas
// não dependam da ordem em que os módulos são carregados.
export const MODULO='ate';
export const invalido=campo=>({motivo:'CAMPO_INVALIDO',...(campo?{campo}:{})});
export const exige=(ok,campo)=>ok?null:invalido(campo);
export const primeiro=(...erros)=>erros.find(Boolean)??null;
export const semDados=d=>Object.keys(d).length?invalido():null;
export const lista=(obj,de)=>`(SELECT json_group_array(json(x.o)) FROM (SELECT ${obj} AS o ${de}) AS x)`;
export const nomeDe=p=>`(SELECT nome FROM pes_pessoas WHERE id=${p})`;
export const siglaDe=u=>`(SELECT sigla FROM ins_unidades WHERE id=${u})`;
export const parse=(_db,_id,l)=>l?.[0]?JSON.parse(l[0].dados):null;
export const juntar=(_db,_id,l)=>l?.length?Object.assign({},...l.filter(Boolean).map(x=>JSON.parse(x.dados))):null;
