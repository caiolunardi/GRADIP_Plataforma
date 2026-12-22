// O ícone da barra abre e fecha o painel. Não há outra tarefa em segundo plano.
chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true}).catch(()=>{});
