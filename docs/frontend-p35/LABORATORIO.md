# Laboratório visual V3 — inspeção em localhost

**Entrada local:** `design-lab.html` na raiz do projeto. É um **showroom estático de desenvolvimento**, não uma nova rota do aluno ou do servidor, não usa o catálogo real, não armazena dados e não faz API calls. Foi incluído na raiz para o dev server do Vite servir a página independentemente do portal. Os builds Vite atuais devem continuar gerando a SPA a partir de `index.html`; verificar esta premissa no build real.

## Como abrir no PC de casa

```powershell
cd "$HOME\Projetos\GRADIP_Plataforma"
git fetch origin
git switch feat/p35-design-system-v3-20261113
git pull --ff-only
npm install --package-lock=false
npm run dev:servidores
```

Abra **http://localhost:5173/design-lab.html** no navegador. Os controles **Aparência** e **Comparar** permitem alternar `Sistema / Claro / Escuro` e `Design V3 / Base anterior` apenas nesse laboratório. Comparar desativa/reaplica o opt-in da camada CSS V3; é uma comparação **ilustrativa de estilo**, não screenshot certificada da produção P2/P3. **Não** modifica o tema salvo do portal nem grava estado em `localStorage`.

Depois de inspecionar o showroom, abra o portal P3.5 real em **http://localhost:5173/**. Navegue pelas áreas de Servidores. Para experimentar o Aluno, encerre o servidor com Ctrl+C e execute `npm run dev:aluno`.

## Percurso visual sugerido

1. **Shell institucional:** sidebar, IPUSP, USP, marca GRADIP e informação de prévia, antes de olhar detalhes estéticos.
2. **Contexto:** verificar h1, rótulo de área e distinção entre ação e informação.
3. **Cards e métricas:** analisar ritmo, borda, espaços, contraste e foco.
4. **Tokens:** alternar claro/escuro/Sistema e distinguir superfícies, primário, borda e foco.
5. **Botões e status:** experimentar botões de exemplo; nada deve sugerir envio real.
6. **Formulários:** deixar requeridos vazios e validar; erro deve ficar associado ao campo e foco ir para primeiro inválido; limpar recupera o estado inicial.
7. **Tabela:** pesquisar nome/protocolo com e sem acento e até não haver resultado; a coluna não deve ficar ilegível nem causar scroll da página.
8. **Especializados:** Grade de exemplo e Auditoria de exemplo na mesma linguagem, sem confundir registro fictício com oficial.
9. **Responsivo:** ajustar largura da janela para 320/360/390/480/768/1024/1440; zoom 200/400, teclado.
10. **Duas paletas:** repetir pontos relevantes com Claro, Escuro e Sistema, verificando a troca do SO em Sistema.

## Importante

- O showroom **não substitui** o funcionamento das telas reais, pois usa amostras estáticas com interações locais próprias.
- Os dados de exemplo não representam alunos ou docentes e não devem ser confundidos com o snapshot acadêmico 2027/1.
- O laboratório não mede automaticamente a experiência visual, Core Web Vitals ou WCAG. Registrar impressões como **avaliação humana** e resultados de testes como **evidências técnicas** separadas.
- Não publicar a branch diretamente em Workers; P3.5 ainda depende de integração sequencial da P3 e aceite visual.
