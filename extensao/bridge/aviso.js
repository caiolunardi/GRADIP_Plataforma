// Clicou no ícone na tela de login do Júpiter: abre a janela depois do login.
const [aba]=await chrome.tabs.query({active:true,currentWindow:true});
if(aba)await chrome.storage.session.set({['janela-'+aba.id]:{}});
