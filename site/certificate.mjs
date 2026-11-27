const ivory = '#F3E6D1';
const wine = '#671F29';
const ink = '#302725';
const copper = '#B77B53';
const width = 840;
const height = 594;
const serif = '"Noto Serif", Georgia, serif';
const sans = '"Manrope Variable", sans-serif';
const pixels = [3508, 2480];
let artwork;

function loadImage(filename) {
  const img = new Image();
  img.src = new URL('../assets/' + filename, import.meta.url).href;
  return img.decode().then(() => img);
}

function loadArtwork() {
  artwork ??= Promise.all([
    loadImage('seal-ivory.png'),
    loadImage('decorative-signature-ivory.png'),
    document.fonts.load('600 38px ' + serif, 'СЕРТИФИКАТ Àg'),
    document.fonts.load('italic 600 32px ' + serif, 'Имя получателя Àg'),
    document.fonts.load('400 16px ' + sans, 'ЧАСТНАЯ ПРАКТИКА Àg'),
  ]).catch(error => {
    artwork = undefined;
    throw error;
  });
  return artwork;
}

export async function drawCertificate(canvas, recipient) {
  const [seal, signature] = await loadArtwork();
  await document.fonts.load('italic 600 32px ' + serif, recipient);
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  ctx.fillStyle = ivory;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = wine;
  ctx.strokeRect(19, 19, 802, 556);
  ctx.strokeStyle = copper;
  ctx.lineWidth = .55;
  ctx.strokeRect(25, 25, 790, 544);

  function line(x1, x2, y) {
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
  }

  function text(value, y, { x = 420, size = 16, family = sans, color = ink, style = '400', spacing = 0 } = {}) {
    ctx.font = style + ' ' + size + 'px ' + family;
    ctx.letterSpacing = spacing + 'px';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(value, x, y);
  }

  const heading = { family: serif, style: '600', color: wine };
  const cursive = { ...heading, style: 'italic 600' };
  text('Марат Биккинин', 78, { ...heading, size: 23 });
  text('ЧАСТНАЯ ОБРАЗОВАТЕЛЬНАЯ ПРАКТИКА', 101, { size: 10, spacing: 1.65 });
  line(375, 465, 121);
  text('СЕРТИФИКАТ', 177, { ...heading, size: 38, spacing: 2.2 });
  text('АБСОЛЮТНОЙ УВЕРЕННОСТИ', 211, { ...heading, size: 19, spacing: .9 });
  text('Настоящим удостоверяется, что', 261);

  let size = 32;
  ctx.letterSpacing = '0px';
  ctx.font = cursive.style + ' ' + size + 'px ' + serif;
  const measured = ctx.measureText(recipient).width;
  size = Math.min(size, Math.floor(size * 440 / Math.max(1, measured)));
  if (size >= 20) {
    text(recipient, 318, { ...cursive, size });
  } else {
    const chars = Array.from(recipient);
    const middle = chars.length / 2;
    const spaces = chars.flatMap((char, index) => char === ' ' ? [index] : []);
    const split = spaces.reduce((best, index) => Math.abs(index - middle) < Math.abs(best - middle) ? index : best,
      spaces[0] ?? Math.floor(middle));
    const rows = [chars.slice(0, split).join('').trim(), chars.slice(split).join('').trim()];
    ctx.font = cursive.style + ' 24px ' + serif;
    size = Math.min(24, Math.floor(24 * 440 / Math.max(...rows.map(row => ctx.measureText(row).width))));
    rows.forEach((row, index) => text(row, 301 + index * 24, { ...cursive, size }));
  }

  line(195, 645, 335);
  text('обладает непоколебимой уверенностью', 379);
  text('в благоприятном исходе обстоятельств.', 402);
  text('Марат Биккинин', 487, { ...cursive, x: 223, size: 19 });
  line(110, 335, 501);
  text('Частная образовательная практика', 520, { x: 223, size: 10 });
  ctx.drawImage(signature, 386, 471, 126, 126 * signature.height / signature.width);
  ctx.drawImage(seal, 662, 416, 124, 124 * seal.height / seal.width);
}

function canvasBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Не удалось сохранить изображение.')), type, quality);
  });
}

// A pHYs chunk records the print resolution without resampling the image.
async function pngAt300Dpi(blob) {
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([112, 72, 89, 115], 4);
  view.setUint32(8, 11811);
  view.setUint32(12, 11811);
  chunk[16] = 1;
  let crc = 0xffffffff;
  for (const byte of chunk.subarray(4, 17)) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  view.setUint32(17, crc ^ 0xffffffff);

  const bytes = new Uint8Array(await blob.arrayBuffer());
  const input = new DataView(bytes.buffer);
  const parts = [bytes.subarray(0, 33), chunk];
  for (let start = 33; start < bytes.length;) {
    const end = start + 12 + input.getUint32(start);
    if (input.getUint32(start + 4) !== 0x70485973) parts.push(bytes.subarray(start, end));
    start = end;
  }
  return new Blob(parts, { type: 'image/png' });
}

function a4Pdf(jpeg) {
  const pageWidth = (297 * 72 / 25.4).toFixed(5);
  const pageHeight = (210 * 72 / 25.4).toFixed(5);
  const draw = `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Artwork Do Q\n`;
  const parts = [];
  const offsets = [0];
  let offset = 0;
  const encoder = new TextEncoder();
  function append(part) {
    parts.push(part);
    offset += typeof part === 'string' ? encoder.encode(part).length : part.size;
  }
  function object(...body) {
    offsets.push(offset);
    append(offsets.length - 1 + ' 0 obj\n');
    body.forEach(append);
    append('\nendobj\n');
  }
  append('%PDF-1.4\n');
  object('<< /Type /Catalog /Pages 2 0 R >>');
  object('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Artwork 4 0 R >> >> /Contents 5 0 R >>`);
  object(`<< /Type /XObject /Subtype /Image /Width ${pixels[0]} /Height ${pixels[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>\nstream\n`, jpeg, '\nendstream');
  object(`<< /Length ${draw.length} >>\nstream\n${draw}endstream`);
  const start = offset;
  append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (const position of offsets.slice(1)) append(String(position).padStart(10, '0') + ' 00000 n \n');
  append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}

export async function exportCertificate(recipient, format, isCurrent) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = pixels;
  await drawCertificate(canvas, recipient);
  const blob = format === 'pdf'
    ? a4Pdf(await canvasBlob(canvas, 'image/jpeg', .98))
    : await pngAt300Dpi(await canvasBlob(canvas, 'image/png'));
  if (!isCurrent()) return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'maratbikkinin-certificate.' + format;
  document.body.append(link);
  link.click();
  link.remove();
  // Mobile browsers may start the file handoff after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

