// Regras do módulo ate como SQL, usadas pela guarda (unidade.mjs), pelas
// operações (modulos/ate.mjs) e pela observação do alcance (alcance.mjs).
// Chamados, etapa 1A (CHAMADOS-IMP-1A01): cargos, setor de cada serviço,
// destino e a trava entre a Graduação e a Contabilidade na 2ª via do BUSP.
// Nada aqui concede acesso a pedido: o cargo só autoriza as operações ATE.
import {mestreDaConta} from './portal-politica.mjs';

// Chave da etapa 1A. Ausente ou com outro valor, está desligada: as operações
// ATE recusam, as telas não aparecem, nada é observado e a trava nova de
// ACE.PORTAL.CONFIGURAR não entra. Os registros já feitos ficam guardados.
export const chamados1aLigada=(env={})=>env?.CHAMADOS_1A==='observacao';

export const PESSOA_DA_CONTA='(SELECT pessoa_id FROM ace_identidades WHERE id=$conta)';
const VINCULO="tipo_codigo IN ('SERVIDOR','DOCENTE')";
const LADOS=['GRADUACAO','CONTABILIDADE'];
const OUTRO_LADO={GRADUACAO:'CONTABILIDADE',CONTABILIDADE:'GRADUACAO'};
export const MENU_DO_LADO={GRADUACAO:'gerenciador-busp',CONTABILIDADE:'painel-financeiro'};

// ---- Pessoas e setores ----
export const pessoaVigente=p=>`EXISTS(SELECT 1 FROM pes_pessoas WHERE id=${p} AND incorporada_por_id IS NULL AND arquivada_em IS NULL)`;
export const setorAtivo=u=>`EXISTS(SELECT 1 FROM ins_unidades WHERE id=${u} AND encerrada_em IS NULL)`;
// Vínculo ativo de servidor ou docente no setor; sem setor, em qualquer um.
export const vinculoNoSetor=(p,u=null)=>`(${pessoaVigente(p)} AND EXISTS(SELECT 1 FROM pes_vinculos AS vs JOIN ins_unidades AS us ON us.id=vs.unidade_id WHERE vs.pessoa_id=${p}${u?` AND vs.unidade_id=${u}`:''} AND vs.${VINCULO} AND vs.encerrado_em IS NULL AND us.encerrada_em IS NULL))`;

// ---- Permissão efetiva de uma pessoa num menu ----
// A mesma precedência de portal-politica.mjs, para uma pessoa qualquer em vez
// da conta da sessão: a regra pessoal, inclusive 0, vem antes da herança do
// setor (decisão de 07/12/2026). O papel de mestre fica fora daqui.
export const caminhoDoMenu=menu=>`'$."${menu}"'`;
export const caminhoDaColuna=col=>`'$."'||${col}||'"'`;
export const regraPessoal=(p,c)=>`(SELECT json_extract(rp.regras_json,${c}) FROM ace_portal_acessos AS rp WHERE rp.pessoa_id=${p})`;
// proposta: considera as regras que ACE.PORTAL.CONFIGURAR está gravando
// ($regras, para $pessoa ou $unidade) no lugar das que estão no banco.
export function nivelPorRegra(p,c,{proposta=false}={}){
 const pessoal=proposta?`CASE WHEN ${p}=$pessoa THEN json_extract($regras,${c}) ELSE ${regraPessoal(p,c)} END`:regraPessoal(p,c);
 const doSetor=proposta?`CASE WHEN vr.unidade_id=$unidade THEN json_extract($regras,${c}) ELSE json_extract(rs.regras_json,${c}) END`:`json_extract(rs.regras_json,${c})`;
 return `coalesce(${pessoal},(SELECT max(${doSetor}) FROM pes_vinculos AS vr JOIN ins_unidades AS ur ON ur.id=vr.unidade_id LEFT JOIN ace_portal_acessos AS rs ON rs.unidade_id=vr.unidade_id WHERE vr.pessoa_id=${p} AND vr.${VINCULO} AND vr.encerrado_em IS NULL AND ur.encerrada_em IS NULL),0)`;
}
// Na 2ª via do BUSP o menu sozinho não basta: as operações conferem o perfil
// do lado (GRADUACAO ou CONTABILIDADE), que a regra do setor entrega à conta
// do setor e não às pessoas dele. Sem perfil próprio, a pessoa vê o menu e é
// recusada; por isso não conta como quem edita.
const perfilDoBusp=(p,c)=>`(CASE ${c} ${LADOS.map(l=>`WHEN ${caminhoDoMenu(MENU_DO_LADO[l])} THEN EXISTS(SELECT 1 FROM ace_atribuicoes AS ab WHERE ab.pessoa_id=${p} AND ab.modulo_codigo='busp' AND ab.perfil_codigo='${l}' AND ab.revogada_em IS NULL AND ab.fim_em IS NULL)`).join(' ')} ELSE 1 END)`;
// Edição que vale de fato: menu no nível 2 (ou mestre) e, se a pessoa já tem
// conta, ao menos uma sem bloqueio.
export const contaLiberada=p=>`(NOT EXISTS(SELECT 1 FROM ace_identidades WHERE pessoa_id=${p}) OR EXISTS(SELECT 1 FROM ace_identidades WHERE pessoa_id=${p} AND bloqueada_em IS NULL))`;
export const temEdicao=(p,c)=>`((EXISTS(SELECT 1 FROM ace_mestres WHERE pessoa_id=${p}) OR (${nivelPorRegra(p,c)}>=2 AND ${perfilDoBusp(p,c)})) AND ${contaLiberada(p)})`;

// ---- Assunto restrito (Chamados, etapa 2; arquitetura, 12.3) ----
// Serviço que é assunto restrito: só entra na equipe quem está na lista dele.
// Para qualquer outro serviço, não muda nada. O cargo não passa por aqui: a
// chefia em exercício continua alcançando o que é do setor.
export const naEquipeDoAssunto=(p,servico)=>`(NOT EXISTS(SELECT 1 FROM cha_assuntos AS ras WHERE ras.codigo=${servico} AND ras.restrito=1) OR EXISTS(SELECT 1 FROM cha_assunto_pessoas AS rap WHERE rap.assunto_codigo=${servico} AND rap.pessoa_id=${p} AND rap.fim_em IS NULL))`;
export const editaServico=(p,menu,servico)=>`(${temEdicao(p,caminhoDaColuna(menu))} AND ${naEquipeDoAssunto(p,servico)})`;

// ---- Vigência ----
// Início inclusivo, fim exclusivo. Período vazio (encerrado antes de
// começar) nunca vale.
export const emVigor=(a,t)=>`(${a}.inicio_em<=${t} AND (${a}.fim_em IS NULL OR ${t}<${a}.fim_em))`;
export const aindaVale=(a,t)=>`(${a}.fim_em IS NULL OR (${a}.fim_em>${t} AND ${a}.fim_em>${a}.inicio_em))`;
export const sobrepoe=(a,ini,fim)=>`((${a}.fim_em IS NULL OR ${a}.fim_em>${a}.inicio_em) AND ${a}.inicio_em<coalesce(${fim},'9999') AND ${ini}<coalesce(${a}.fim_em,'9999'))`;

// ---- Trava entre a Graduação e a Contabilidade (CAR-R01, CAR-R11, N-03) ----
// Um setor está num lado quando atende um serviço daquele lado ou quando a
// regra do próprio setor abre o menu exclusivo dele. troca: considera o
// serviço $servico já no setor $setor (ATE.SERVICO.SETOR).
export function setorNoLado(u,lado,{proposta=false,troca=false}={}){
 const c=caminhoDoMenu(MENU_DO_LADO[lado]);
 const dono=troca?'CASE WHEN vl.servico_codigo=$servico THEN $setor ELSE vl.unidade_id END':'vl.unidade_id';
 const regra=`(SELECT json_extract(ru.regras_json,${c}) FROM ace_portal_acessos AS ru WHERE ru.unidade_id=${u})`;
 return `(EXISTS(SELECT 1 FROM ate_vw_servico_setor AS vl JOIN ate_servicos AS sl ON sl.codigo=vl.servico_codigo WHERE sl.lado='${lado}' AND ${dono}=${u}) OR coalesce(${proposta?`CASE WHEN ${u}=$unidade THEN json_extract($regras,${c}) ELSE ${regra} END`:regra},0)>=1)`;
}
// Incompatível: a pessoa teria cargo num setor de um lado e, do outro, o menu
// exclusivo (regra pessoal antes da herança) ou outro cargo no mesmo período.
// outroCargo(alias) diz quais outros cargos contam. O papel de mestre não
// conta como menu exclusivo (decisão do responsável em 27/12/2026).
export function incompativel(p,u,outroCargo,opcoes={}){
 return `(${LADOS.map(l=>`(${setorNoLado(u,l,opcoes)} AND (${setorNoLado(u,OUTRO_LADO[l],opcoes)} OR ${nivelPorRegra(p,caminhoDoMenu(MENU_DO_LADO[OUTRO_LADO[l]]),opcoes)}>=1 OR EXISTS(SELECT 1 FROM ate_chefias AS co WHERE co.pessoa_id=${p} AND ${outroCargo('co')} AND ${setorNoLado('co.unidade_id',OUTRO_LADO[l],opcoes)})))`).join(' OR ')})`;
}

// ---- Bloqueio pessoal no setor (CAR-R05) ----
// Regra pessoal 0 em algum serviço do setor. Impede a indicação e, se vier
// depois dela, suspende a substituição inteira. Só o 0 conta: nível 1 ou falta
// de regra não suspendem.
export const SERVICOS_DO_SETOR=u=>`ate_vw_servico_setor AS v JOIN ate_servicos AS s ON s.codigo=v.servico_codigo WHERE v.unidade_id=${u}`;
export const bloqueadaNoSetor=(p,u)=>`EXISTS(SELECT 1 FROM ${SERVICOS_DO_SETOR(u)} AND ${regraPessoal(p,caminhoDaColuna('s.menu_id'))}=0)`;

// ---- Cargo em exercício e papel da conta no setor ($setor) ----
// Por que uma linha a de ate_chefias, dentro do período dela, não vale no
// instante t; NULL quando vale. É a única definição: a guarda, a pré-checagem,
// as telas e a observação usam esta, a cada uso e com o estado do banco.
//  - SEM_VINCULO: sem vínculo ativo no setor;
//  - CHEFIA_FORA_DO_PERIODO: a substituição não está dentro da vigência de uma
//    titular do mesmo setor (o afastamento da titular não encerra a vigência);
//  - BLOQUEIO_PESSOAL: a substituta tem bloqueio em serviço do setor;
//  - FUNCOES_INCOMPATIVEIS: ganhou o outro lado da 2ª via do BUSP.
// papel, quando já se sabe, só evita SQL que não se aplica à titular.
export function impedimentoDoCargo(a,t,papel=null){
 const daSubstituta=papel==='TITULAR'?'':` WHEN ${a}.papel='SUBSTITUTA' AND NOT EXISTS(SELECT 1 FROM ate_chefias AS ti WHERE ti.id=${a}.titular_chefia_id AND ti.papel='TITULAR' AND ti.unidade_id=${a}.unidade_id AND ${emVigor('ti',t)}) THEN 'CHEFIA_FORA_DO_PERIODO' WHEN ${a}.papel='SUBSTITUTA' AND ${bloqueadaNoSetor(`${a}.pessoa_id`,`${a}.unidade_id`)} THEN 'BLOQUEIO_PESSOAL'`;
 return `(CASE WHEN NOT ${vinculoNoSetor(`${a}.pessoa_id`,`${a}.unidade_id`)} THEN 'SEM_VINCULO'${daSubstituta} WHEN ${incompativel(`${a}.pessoa_id`,`${a}.unidade_id`,x=>emVigor(x,t))} THEN 'FUNCOES_INCOMPATIVEIS' END)`;
}
export const exerceCargo=(p,u,papel,t)=>`EXISTS(SELECT 1 FROM ate_chefias AS ce WHERE ce.unidade_id=${u} AND ce.pessoa_id=${p} AND ce.papel='${papel}' AND ${emVigor('ce',t)} AND ${impedimentoDoCargo('ce',t,papel)} IS NULL)`;
export const papelNoSetor=t=>`(CASE WHEN ${exerceCargo(PESSOA_DA_CONTA,'$setor','TITULAR',t)} THEN 'TITULAR' WHEN ${exerceCargo(PESSOA_DA_CONTA,'$setor','SUBSTITUTA',t)} THEN 'SUBSTITUTA' WHEN ${mestreDaConta} THEN 'MESTRE' END)`;
// Quem pode indicar substituição: a titular em exercício ou o mestre. Quem
// substitui não indica outra pessoa (CAR-R05).
export const papelQueIndica=t=>`(CASE WHEN ${exerceCargo(PESSOA_DA_CONTA,'$setor','TITULAR',t)} THEN 'TITULAR' WHEN ${mestreDaConta} THEN 'MESTRE' END)`;

// ---- Destino previsto de um pedido novo (DIS-R01, DIS-R02, DIS-R09, DIS-R11) ----
// Três modos: a chefia distribui, direto para uma pessoa, e aberto a qualquer
// pessoa do setor, que não depende de chefia para ser atendido.
export const MODOS_DE_DESTINO=['CHEFIA_DISTRIBUI','PESSOA','EQUIPE_DO_SETOR'];
export const abertoAoSetor=f=>f?.modo==='EQUIPE_DO_SETOR';
// Os fatos de um serviço s (linha de ate_servicos com o setor em v) no
// instante t. A decisão é de destinoPrevisto, sem SQL, para poder ser
// conferida sozinha.
const afastada=(p,t)=>`EXISTS(SELECT 1 FROM ate_afastamentos AS af WHERE af.pessoa_id=${p} AND ${emVigor('af',t)})`;
const cobertura=(p,t)=>`(SELECT af.cobertura_pessoa_id FROM ate_afastamentos AS af WHERE af.pessoa_id=${p} AND ${emVigor('af',t)} ORDER BY af.inicio_em DESC,af.id LIMIT 1)`;
export function fatosDoDestinoSql({servico='s.codigo',menu='s.menu_id',setor='v.unidade_id',t,quando=t}){
 const d=`FROM ate_destinos AS dd WHERE dd.unidade_id=${setor} AND dd.servico_codigo=${servico} AND ${emVigor('dd',quando)}`;
 const p=`(SELECT dd.pessoa_id ${d})`;const edita=q=>editaServico(q,menu,servico);const cob=cobertura(p,quando);
 return `json_object('setor',${setor},'modo',(SELECT dd.modo_codigo ${d}),'pessoa',${p},'pessoa_no_setor',${vinculoNoSetor(p,setor)},'pessoa_edita',${edita(p)},'afastada',${afastada(p,quando)},'cobertura',${cob},'cobertura_no_setor',${vinculoNoSetor(cob,setor)},'cobertura_edita',${edita(cob)},'cobertura_afastada',${afastada(cob,quando)},'alguem_edita',CASE WHEN (SELECT dd.modo_codigo ${d})='EQUIPE_DO_SETOR' THEN EXISTS(SELECT 1 FROM pes_vinculos AS ve WHERE ve.unidade_id=${setor} AND ${vinculoNoSetor('ve.pessoa_id',setor)} AND ${edita('ve.pessoa_id')}) END)`;
}
export function destinoPrevisto(f){
 const sem=motivo=>({responsavel:null,motivo});
 if(!f?.setor)return sem('SERVICO_SEM_SETOR');
 if(!f.modo||f.modo==='CHEFIA_DISTRIBUI')return sem('CHEFIA_DISTRIBUI');
 if(abertoAoSetor(f))return sem(f.alguem_edita?'EQUIPE_DO_SETOR':'SETOR_SEM_QUEM_ATENDA');
 if(!f.pessoa||!f.pessoa_no_setor||!f.pessoa_edita)return sem('PESSOA_SEM_ACESSO');
 if(!f.afastada)return {responsavel:f.pessoa,motivo:'DIRETO'};
 if(!f.cobertura)return sem('AFASTADA_SEM_COBERTURA');
 if(!f.cobertura_no_setor||!f.cobertura_edita)return sem('COBERTURA_SEM_ACESSO');
 if(f.cobertura_afastada)return sem('COBERTURA_AFASTADA');
 return {responsavel:f.cobertura,motivo:'COBERTURA'};
}
// A mesma decisão de destinoPrevisto em SQL, para o pedido novo já nascer com
// quem vai atender (chamados, etapa 1B; DIS-R02). Um teste compara as duas em
// todas as combinações. NULL = "Sem responsável".
export function responsavelPrevistoSql({servico,menu,setor,t}){
 const vale=p=>`(${vinculoNoSetor(p,setor)} AND ${editaServico(p,menu,servico)})`;
 return `(SELECT CASE WHEN dd.modo_codigo<>'PESSOA' OR NOT ${vale('dd.pessoa_id')} THEN NULL WHEN NOT ${afastada('dd.pessoa_id',t)} THEN dd.pessoa_id ELSE (SELECT cb.pessoa FROM (SELECT ${cobertura('dd.pessoa_id',t)} AS pessoa) AS cb WHERE cb.pessoa IS NOT NULL AND ${vale('cb.pessoa')} AND NOT ${afastada('cb.pessoa',t)}) END FROM ate_destinos AS dd WHERE dd.unidade_id=${setor} AND dd.servico_codigo=${servico} AND ${emVigor('dd',t)} LIMIT 1)`;
}
