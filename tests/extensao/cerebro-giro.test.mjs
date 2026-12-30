// Arrastar o cérebro: a parte da frente acompanha o ponteiro nos dois eixos.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {virar,angulos,arrastar} from '../../extensao/bridge/cerebro.js';

const frente=[0,0,-1],ver=({giro,tomba})=>virar(...frente,angulos(giro,tomba)),inicio={x:100,y:100,giro:0,tomba:0};
test('Cérebro: arrastar leva a frente para o mesmo lado do ponteiro',()=>{
 const [x0,y0,z0]=ver(inicio);assert.ok(z0<0,'o ponto está na frente');
 assert.ok(ver(arrastar(inicio,140,100))[0]>x0,'direita');assert.ok(ver(arrastar(inicio,60,100))[0]<x0,'esquerda');
 // Na tela o y do ponteiro cresce para baixo; a altura do ponto, para cima.
 assert.ok(ver(arrastar(inicio,100,60))[1]>y0,'para cima');assert.ok(ver(arrastar(inicio,100,140))[1]<y0,'para baixo');
});
test('Cérebro: soltar e pegar de novo continua de onde estava, e a vertical tem limite',()=>{
 const a=arrastar(inicio,130,80),b=arrastar({x:10,y:10,...a},10,10);assert.deepEqual(b,a);
 assert.equal(arrastar(inicio,100,-9999).tomba,.85);assert.equal(arrastar(inicio,100,9999).tomba,-.85);
});
