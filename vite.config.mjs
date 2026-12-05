import {defineConfig} from 'vite';
import {prepararOcr} from './scripts/preparar-ocr.mjs';
prepararOcr();
export default defineConfig({});
