// O semestre da colação é uma referência acadêmica. As datas de inscrição
// podem atravessar semestres e anos sem mudar essa referência.
export function periodoColacao(valor){
 if(typeof valor!=='string')return null;
 const m=/^(\d{4})\s*\/?\s*([12])$/.exec(valor.trim());
 return m&&Number(m[1])>=1900&&Number(m[1])<=2200?m[1]+m[2]:null;
}
export const rotuloColacao=valor=>{const p=periodoColacao(valor);return p?p.slice(0,4)+'/'+p[4]:'';};
export const anoDaColacao=valor=>{const p=periodoColacao(valor);return p?Number(p.slice(0,4)):null;};

export function dadosDoPeriodoColacao(dados,periodo){
 const ano=anoDaColacao(periodo);
 if(!dados||typeof dados!=='object'||Array.isArray(dados)||!Array.isArray(dados.habilitacoes)||ano===null)return dados;
 return {...dados,habilitacoes:dados.habilitacoes.map(h=>h&&typeof h==='object'&&!Array.isArray(h)?{...h,ano:h.situacao==='CONCLUIDA'?ano:null}:h)};
}
