// Guarda lerArquivo/formato copiada sem alterar a logica de envio_ensaio.html em 5c8376c (blob 47bbdb330a1decb67d1da9e3b72429f4fef68703).
(bytes => {
 const mensagens=[];
 const linha=o=>mensagens.push(o);
 const document={getElementById:()=>({files:[{arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}]})};
    const formato = (u8) => (u8[0] === 0x25 && u8[1] === 0x50 && u8[2] === 0x44 && u8[3] === 0x46 ? 'PDF' : u8[0] === 0x89 && u8[1] === 0x50 ? 'PNG' : u8[0] === 0xff && u8[1] === 0xd8 ? 'JPEG' : null);
    async function lerArquivo() {
      const f = document.getElementById('arquivo').files[0];
      if (!f) { linha({ erro: 'escolha um arquivo fictício' }); return null; }
      const u8 = new Uint8Array(await f.arrayBuffer());
      if (!formato(u8) || u8.length > 10 * 1024 * 1024) { linha({ erro: 'PDF, PNG ou JPEG de até 10 MiB' }); return null; }
      return u8;
    }

 return lerArquivo().then(u8=>({aceito:u8!==null,tamanho_bytes:u8?u8.length:null,mensagens}));
})

