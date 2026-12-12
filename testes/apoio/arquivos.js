// Arquivos de mentira para os uploads (foto e comprovante), gerados na hora.
const zlib = require('zlib');
function crc32(buf) { let c, crc = 0xffffffff; for (const b of buf) { c = (crc ^ b) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return (crc ^ 0xffffffff) >>> 0; }
function bloco(tipo, dados) { const t = Buffer.from(tipo); const len = Buffer.alloc(4); len.writeUInt32BE(dados.length); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, dados]))); return Buffer.concat([len, t, dados, crc]); }
// PNG vermelho de 40x40
function png(lado = 40) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(lado, 0); ihdr.writeUInt32BE(lado, 4); ihdr[8] = 8; ihdr[9] = 2;
  const linha = Buffer.concat([Buffer.from([0]), Buffer.alloc(lado * 3).map((_, i) => (i % 3 === 0 ? 200 : 30))]);
  const dados = zlib.deflateSync(Buffer.concat(Array(lado).fill(linha)));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', ihdr), bloco('IDAT', dados), bloco('IEND', Buffer.alloc(0))]);
}
const FOTO = { name: 'foto.png', mimeType: 'image/png', buffer: png() };
const PDF = { name: 'comprovante.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF') };
const PDF_GRANDE = { name: 'grande.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(3.5 * 1024 * 1024, 32) };
module.exports = { FOTO, PDF, PDF_GRANDE };
