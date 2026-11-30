# Tentativas locais da rodada 148

1. A primeira normalização do nome informado excedeu o limite de profundidade do D1. Foi reduzida aos acentos do português e passou nos cenários focados e na suíte completa de 218 testes.
2. O teste antigo que fornecia id/versão à listagem passou a usar o payload válido para conferir a recusa de acesso. A listagem agora recusa campos desconhecidos antes da autorização; os cenários de leitura indevida continuam presentes.
3. A primeira jornada ampliada atingiu o teste de saída e parou por esperar o botão específico de login do TRT. O portal da equipe corretamente retorna ao acesso comum. Corrigido somente o seletor do teste; a jornada seguinte passou integralmente, conforme CHROMIUM.log.
4. A captura de página inteira de 320 px dessa jornada posicionou elementos sticky durante a rolagem do navegador. Uma tentativa adicional de sincronizar a captura teve timeout na condição de topo; esse roteiro experimental foi descartado. O roteiro publicado foi restaurado byte a byte à versão da jornada PASS. A captura móvel foi conferida em ensaio local isolado do mesmo build, com topo e foco estabilizados, sem alteração do produto.

Os resultados aceitos estão em RESUMO.json e nos logs finais. As tentativas e os dados são locais/sintéticos; não houve operação de Cloudflare, D1 ou Google remotos.
