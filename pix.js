// Pix da igreja: gera o "Pix copia e cola" (BR Code estático do Banco Central) e o QR code.
// Usado pela página pública pix.html. Não passa por nenhum serviço: tudo é montado aqui no celular.
const PIX_IGREJA = {
  chave: '50959252000110',            // CNPJ da igreja (PagBank)
  chaveMostrar: '50.959.252/0001-10',
  tipo: 'CNPJ',
  banco: 'PagBank',
  nome: 'MIN CRISTAO SOMOS UM',       // até 25 letras, sem acento (regra do Pix)
  cidade: 'COLOMBO',                  // até 15 letras, sem acento
};

function pixCampo(id, valor) { return id + String(valor.length).padStart(2, '0') + valor; }

// CRC16-CCITT (0xFFFF, polinômio 0x1021), exigido no fim do código Pix
function pixCrc(txt) {
  let crc = 0xFFFF;
  for (let i = 0; i < txt.length; i++) {
    crc ^= txt.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

// valor: número em reais (opcional). Sem valor, quem paga digita no banco.
function pixCopiaECola(valor) {
  const conta = pixCampo('00', 'br.gov.bcb.pix') + pixCampo('01', PIX_IGREJA.chave);
  let txt = pixCampo('00', '01') + pixCampo('26', conta) + pixCampo('52', '0000') + pixCampo('53', '986');
  if (valor > 0) txt += pixCampo('54', valor.toFixed(2));
  txt += pixCampo('58', 'BR') + pixCampo('59', PIX_IGREJA.nome) + pixCampo('60', PIX_IGREJA.cidade) + pixCampo('62', pixCampo('05', '***'));
  txt += '6304';
  return txt + pixCrc(txt);
}
