// Grade 2027/1 da planilha preenchida pelos departamentos. O responsável a declarou
// oficial em 24/12/2026. Só campos acadêmicos selecionados, nunca administrativos.
// Usada pela prévia (enquanto nada foi publicado) e por GH.GRADE.CARREGAR, que a leva ao banco.
// Ordem: código, nome, natureza (O/E/L), semestre, dia (0=seg), início, fim, aba, docente(s), créditos, sala.
const registros=[
["PSE1141","Etologia","O",1,0,"08:00","12:00","PSE","Patricia Izar Mauro, Ronara de Souza Ferreira Châline, Briseida Dogo de Resende",4,""],
["MAE0116","Noções de Estatística","O",1,1,"08:00","12:00","Outras Unidades","",4,""],
["PSA1200","Psicologia da Aprendizagem","O",1,1,"14:30","17:30","PSA","",3,""],
["PSC1120","Introdução à Psicologia Clínica: História e Fundamentos","O",1,2,"08:00","10:00","PSC","Gabriel Inticher Binkowski, Miriam Debieux Rosa",2,""],
["FSL0118","Sociologia da Saúde","O",1,2,"14:00","18:00","Outras Unidades","",4,""],
["BIO0121","Genética Humana","O",1,3,"08:30","11:30","Outras Unidades","",3,""],
["BIO0123","Evolução Humana","O",1,3,"13:30","16:30","Outras Unidades","",3,""],
["PSE1140","História e Filosofia da Psicologia","O",1,4,"09:00","11:00","PSE","Danilo Silva Guimarães, Rafael Alves Lima",2,""],
["PST3273","Mudanças Climáticas e Participação Social","L",2,2,"13:30","16:30","PST","Alessandro de Oliveira dos Santos",3,""],
["PSA1302","Psicologia da Personalidade: Fundamentos","O",3,0,"09:00","12:00","PSA","",3,""],
["PSA1301","Psicologia do Desenvolvimento I","O",3,1,"10:00","12:00","PSA","",2,""],
["PSE1343","Análise Experimental do Comportamento II - Processos Complexos no Ser Humano","O",3,1,"14:00","18:00","PSE","Paula Debert, Miriam Garcia Mijares",4,""],
["PST1360","Psicologia Social I","O",3,2,"09:00","12:00","PST","Bernardo Parodi Svartman, Gustavo Martineli Massola",3,""],
["0420131","Neurociência II","O",3,2,"14:00","18:00","Outras Unidades","",4,""],
["PST5260","Introdução ao Estudo do Ethos Humano: Lugar, Subjetividade, Comportamento","L",3,3,"09:00","12:00","PST","Sandra Maria Patricio Ribeiro",3,""],
["FLF0477","Epistemologia das Ciências Humanas","O",3,3,"14:00","16:00","Outras Unidades","",2,""],
["PSA5113","Política e Organização do Ensino de Psicologia (LICENCIATURA)","O",3,3,"14:00","17:00","PSA","",3,""],
["PSC1322","Introdução à Psicopatologia","O",3,4,"08:30","11:30","PSC","Andrés Eduardo Aguirre Antúnez, Christian Ingo Lenz Dunker, Francisco Lotufo Neto",3,""],
["PSA5100","As Explicações do Fracasso Escolar: Ciência e Ideologia","L",3,4,"14:00","17:00","PSA","Lineu Norió Kohatsu",3,""],
["PSC2532","Psicologia Hospitalar","E",5,0,"08:00","10:00","PSC","Maria Livia Tourinho Moretto, Mayra Moreira Xavier Castellani",2,""],
["PSC2531","Psicanálise e Intersubjetividade","E",5,0,"10:00","12:00","PSC","Daniel Kupermann, Danielly Passos de Oliveira, Marina Ferreira da Rosa Ribeiro, Pablo de Carvalho Godoy Castanho, Isabel Cristina Gomes",2,""],
["PSA1505","Avaliação da Inteligência","O",5,1,"08:00","10:00","PSA","",2,""],
["PSA1506","Sujeito, Educação e Sociedade","O",5,1,"10:00","12:00","PSA","",2,""],
["PSE1545","Psicologia Sensorial","O",5,1,"14:00","18:00","PSE","Daniela Maria Oliveira Bonci, Marcelo Fernandes da Costa",4,""],
["PST1563","Psicologia das Relações Humanas I","O",5,2,"09:00","12:00","PST","Sandra Maria Patricio Ribeiro",3,""],
["PSA3512","Psicologia da Morte","L",5,2,"14:00","17:00","PSA","",3,""],
["PSE2555","Comportamento Animal","L",5,2,"14:00","17:00","PSE","Nicolas Gerard Chaline",3,""],
["PST3575","Psicologia Histórico-Cultural e a Psicologia Social Latino-Americana: uma perspectiva Materialista Histórica e Dialética","L",5,2,"14:00","16:00","PST","Antonio Euzébios Filho",2,""],
["PST1564","Psicologia Social, Percepção e Ambiente","O",5,3,"09:00","12:00","PST","Arley Andriolo, Gustavo Martineli Massola",3,""],
["4701582","Diferenças, Construção Social e Constituição Subjetiva.","O",5,3,"13:30","15:30","Interdepartamentais","Luis Guilherme Galeao da Silva, Aline Souza Martins",2,""],
["PST2471","Psicologia Social Comunitária","E",5,3,"15:30","17:30","PST","Bernardo Parodi Svartman, Luis Guilherme Galeao da Silva",2,""],
["PSC1525","Terapias Comportamentais","O",5,4,"08:00","11:00","PSC","Claudia Kami Bastos Oshiro Clemente, Renatha El Rafihi Ferreira",3,""],
["PST3671","Psicologia Social: Intercultura e Raça-Etnia","L",6,1,"13:30","16:30","PST","Alessandro de Oliveira dos Santos",3,""],
["PSC1728","Introdução ao Rorschach e Métodos projetivos, perceptivos e expressivos","O",7,0,"10:00","12:00","PSC","Andrés Eduardo Aguirre Antúnez",2,""],
["PSA2811","Psicologia Escolar e Práticas Institucionais","E",7,0,"13:30","17:30","PSA","Adriana Marcondes Machado",4,""],
["PSA1709","Aconselhamento Psicológico (PARTE TEÓRICA)","O",7,1,"08:00","10:00","PSA","",2,""],
["4701783","Ética Profissional em Psicologia","O",7,1,"10:00","12:00","Interdepartamentais","Sandra Maria Patricio Ribeiro",2,""],
["PST3573","Psicologia e Políticas Públicas de Assistência Social","L",7,2,"13:30","16:30","PST","Mariana Prioli Cordeiro",3,""],
["PST2971","Prevenção e Promoção da Saúde no Campo da Sexualidade I","E",7,2,"14:00","17:00","PST","Gabriela Junqueira Calazans",3,""],
["PSC1727","Atendimento Clínico: o Processo Diagnóstico","O",7,3,"08:00","12:00","PSC","Mayra Moreira Xavier Castellani, Márcia Helena da Silva Mélo",4,""],
["PSE3752","Cultura, Biologia e Evolução","L",7,3,"14:00","17:00","PSE","Eduardo Benedicto Ottoni",3,""],
["PSA1710","Psicologia Institucional","O",7,4,"09:00","12:00","PSA","Marco Aurélio de Lima",3,""],
["PSE3756","Popularização da ciência em Psicologia","L",7,4,"14:00","17:00","PSE","Nicolas Gerard Chaline",3,""],
["PST3774","A Psicologia do Impossível: Arte Mágica, Ilusão e Processos Psicossociais da Percepção e da Crença","L",7,4,"14:00","16:00","PST","Wellington Zangari",2,""],
["PSC2733","Atendimento Clínico","E",8,3,"08:00","12:00","PSC","Mayra Moreira Xavier Castellani, Claudia Kami Bastos Oshiro Clemente",4,""],
["PSC3934","Introdução à Terapia Comportamental Cognitiva e à Terapia Interpessoal","L",9,1,"08:00","10:00","PSC","Francisco Lotufo Neto",2,""],
["PST2871","Orientação Profissional II","E",9,1,"08:00","12:00","PST","Marcelo Afonso Ribeiro",4,""],
["PSC3932","Psicoterapia Comportamental e Contextual para Insônia","L",9,2,"14:00","16:00","PSC","Renatha El Rafihi Ferreira",2,""],
["PSC2836","Atendimento Clínico II: Psicoterapias e/ou Psicanálise","E",9,3,"08:00","12:00","PSC","Mayra Moreira Xavier Castellani, Claudia Kami Bastos Oshiro Clemente",4,""],
["4701980","Metodologia do Ensino de Psicologia","O",9,3,"14:00","18:00","Interdepartamentais","",4,""],
["PST3971","Psicologia Social e desafios digitais: trabalho digital, IA e jogos digitais","L",9,4,"14:00","16:00","PST","Daniel Viana Abs da Cruz",2,""],
["PSC2939","Atendimento Clínico III: Psicoterapias e/ou Psicanálise","E",10,3,"08:00","12:00","PSC","Mayra Moreira Xavier Castellani, Claudia Kami Bastos Oshiro Clemente",4,""]
];
const dias=["Segunda","Terça","Quarta","Quinta","Sexta"];
const tipos={O:"Obrigatória",E:"Eletiva",L:"Livre"};
export const grade2027=registros.map(([codigo,nome,tipo,semestre,dia,inicio,fim,aba,docentes,creditos,sala])=>({
 codigo,nome,tipo:tipos[tipo],semestre,dia:dias[dia],inicio,fim,aba,docentes,creditos,sala,
 fonte:"planilha-fornecida"
}));
export const grade2027Meta=Object.freeze({semestre:"2027/1",total:registros.length,origem:"Planilha fornecida pelo responsável",oficial:false,
 exclusoes:["Outros Cursos","oferta diferente de SIM","modalidade prática","dia/horário incompleto"],camposPublicos:["código","nome","natureza","semestre ideal","dia","início","fim","departamento","docentes","créditos-aula","sala"]});
