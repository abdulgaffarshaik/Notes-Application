import { jsPDF } from 'jspdf';
import { formatDateTime, getImageFromIDB } from './storage';
function hexToRgb(hex) { // Converts hex color string to RGB array
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return Number.isNaN(r) ? null : [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return Number.isNaN(r) ? null : [r, g, b];
  }
  return null;
}
function parseRgbString(colorStr) {// Extracts RGB values from a CSS rgb() string
  if (!colorStr) return null;
  if (colorStr.startsWith('#')) return hexToRgb(colorStr);
  const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (match) {
    return [Number(match[1]), Number(match[2]), Number(match[3])];
  }
  return null;
}
function getImageFormat(dataUrl) { // Detects image format (PNG/JPEG) from a data URL
  if (dataUrl.startsWith('data:image/png')) return 'PNG';
  if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
  return 'JPEG';
}
function loadImageElement(src) { // Loads an image URL into an HTMLImageElement
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
async function convertWebpToPngIfNeeded(dataUrl) {
  if (!dataUrl.startsWith('data:image/webp')) {
    return { dataUrl, format: getImageFormat(dataUrl) };
  }
  const img = await loadImageElement(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || 400;
  canvas.height = img.naturalHeight || 300;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    format: 'PNG',
  };
}
function collectStyledRuns(node, inherited = {}) {
  const style = {
    bold: inherited.bold || false,
    italic: inherited.italic || false,
    underline: inherited.underline || false,
    fontSize: inherited.fontSize || 11,
    color: inherited.color || [36, 33, 45],
  };
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent;
    if (!text) return [];
    return [{ text, ...style }];
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return [];
  const tag = node.tagName.toLowerCase();
  if (tag === 'br') return [{ text: '\n', ...style }];
  if (tag === 'strong' || tag === 'b') style.bold = true;
  if (tag === 'em' || tag === 'i') style.italic = true;
  if (tag === 'u') style.underline = true;
  if (tag === 'a') style.color = [103, 80, 164];
  if (node.style?.fontSize) {
    const px = parseFloat(node.style.fontSize);
    if (!Number.isNaN(px)) {
      style.fontSize = Math.max(8, Math.min(26, Math.round(px * 0.72)));
    }
  }
  if (node.style?.color) {
    const parsed = parseRgbString(node.style.color);
    if (parsed) style.color = parsed;
  }
  const runs = [];
  node.childNodes.forEach((child) => {
    runs.push(...collectStyledRuns(child, style));
  });
  return runs;
}
export async function exportNoteToPDF(note) { // Converts notes coontent and images into a downloadable pdf
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;
  let y = 52;
  const ensureSpace = (neededHeight) => { // Adds a new PDF page if remaining vertical space is too small
    if (y + neededHeight > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(103, 80, 164);
  doc.text('NoteSpace', margin, y);
  y += 22;
  const titleText = (note.title || 'Untitled Note').trim();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(36, 33, 45);
  const titleLines = doc.splitTextToSize(titleText, contentWidth);
  titleLines.forEach((line) => {
    ensureSpace(26);
    doc.text(line, margin, y);
    y += 24;
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(110, 105, 125);
  ensureSpace(18);
  doc.text(
    `Created: ${formatDateTime(note.createdAt)}   |   Updated: ${formatDateTime(note.updatedAt)}`,
    margin,
    y
  );
  y += 14;
  doc.setDrawColor(220, 214, 236);
  doc.setLineWidth(1);
  doc.line(margin, y, pageWidth - margin, y);
  y += 20;
  const parser = new DOMParser();
  const parsedDoc = parser.parseFromString(note.content || '', 'text/html');
  const blocks = Array.from(parsedDoc.body.children);
  const renderRuns = (runs, startX, maxWidth, align = 'left') => { 
    // Renders styled text runs with word wrapping and alignment
    if (!runs.length) {
      y += 14;
      return;
    }
    const tokens = [];
    runs.forEach((run) => {
      if (run.text === '\n') {
        tokens.push({ ...run, text: '\n' });
        return;
      }
      const parts = run.text.split(/(\s+)/);
      parts.forEach((part) => {
        if (part.length > 0) {
          tokens.push({ ...run, text: part });
        }
      });
    });
    const lines = [];
    let currentLine = [];
    let currentWidth = 0;
    // Measures width of a word/token for PDF line wrapping
    const measureToken = (token) => {
      const fontStyle =
        token.bold && token.italic
          ? 'bolditalic'
          : token.bold
          ? 'bold'
          : token.italic
          ? 'italic'
          : 'normal';
      doc.setFont('helvetica', fontStyle);
      doc.setFontSize(token.fontSize);
      return doc.getTextWidth(token.text);
    };
    tokens.forEach((token) => {
      if (token.text === '\n') {
        lines.push(currentLine);
        currentLine = [];
        currentWidth = 0;
        return;
      }
      const w = measureToken(token);
      if (currentWidth + w > maxWidth && currentLine.length > 0 && token.text.trim() !== '') {
        lines.push(currentLine);
        currentLine = [];
        currentWidth = 0;
      }
      if (currentLine.length === 0 && token.text.trim() === '') {
        return;
      }
      currentLine.push({ ...token, width: w });
      currentWidth += w;
    });
    if (currentLine.length > 0) {
      lines.push(currentLine);
    }
    lines.forEach((lineTokens) => {
      const maxFs = lineTokens.reduce((m, t) => Math.max(m, t.fontSize), 11);
      const lineHeight = maxFs * 1.45;
      ensureSpace(lineHeight);
      const lineWidth = lineTokens.reduce((sum, t) => sum + t.width, 0);
      let cursorX = startX;
      if (align === 'center') {
        cursorX = startX + Math.max(0, (maxWidth - lineWidth) / 2);
      } else if (align === 'right') {
        cursorX = startX + Math.max(0, maxWidth - lineWidth);
      }
      lineTokens.forEach((token) => {
        const fontStyle =
          token.bold && token.italic
            ? 'bolditalic'
            : token.bold
            ? 'bold'
            : token.italic
            ? 'italic'
            : 'normal';
        doc.setFont('helvetica', fontStyle);
        doc.setFontSize(token.fontSize);
        doc.setTextColor(...token.color);
        doc.text(token.text, cursorX, y);

        if (token.underline && token.text.trim()) {
          doc.setDrawColor(...token.color);
          doc.setLineWidth(0.7);
          doc.line(cursorX, y + 2, cursorX + token.width, y + 2);
        }
        cursorX += token.width;
      });
      y += lineHeight;
    });
  };
  const renderImageElement = async (imgEl) => { 
    // Scales and draws an embedded image into the PDF
    const rawSrc = imgEl.getAttribute('src');
    if (!rawSrc) return;
    const resolved = await getImageFromIDB(rawSrc);
    if (!resolved) return;
    try {
      const { dataUrl, format } = await convertWebpToPngIfNeeded(resolved);
      const imgObj = await loadImageElement(dataUrl);
      const naturalW = imgObj.naturalWidth || 400;
      const naturalH = imgObj.naturalHeight || 300;
      const attrWidth = parseFloat(imgEl.getAttribute('width') || imgEl.style?.width || '0');
      const targetMaxW = attrWidth > 0 ? Math.min(contentWidth, attrWidth * 0.75) : contentWidth * 0.85;
      const ratio = naturalH / naturalW;
      let drawW = Math.min(targetMaxW, contentWidth);
      let drawH = drawW * ratio;
      const maxPageImgH = pageHeight - margin * 2 - 20;
      if (drawH > maxPageImgH) {
        drawH = maxPageImgH;
        drawW = drawH / ratio;
      }
      ensureSpace(drawH + 14);
      doc.addImage(dataUrl, format, margin, y, drawW, drawH);
      y += drawH + 14;
    } catch {
    }
  };
  // Parses HTML block elements (headings, lists, paragraphs) for PDF layout
  const processBlock = async (el, prefix = '', indent = 0) => {
    const tag = el.tagName?.toLowerCase();
    if (!tag) return;
    if (tag === 'img') {
      await renderImageElement(el);
      return;
    }
    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.children).filter((c) => c.tagName.toLowerCase() === 'li');
      for (let idx = 0; idx < items.length; idx += 1) {
        const bullet = tag === 'ul' ? '• ' : `${idx + 1}. `;
        await processBlock(items[idx], bullet, indent + 16);
      }
      y += 4;
      return;
    }
    if (tag === 'li') {
      const align = el.style?.textAlign || 'left';
      const imgs = Array.from(el.querySelectorAll('img'));
      const runs = collectStyledRuns(el);
      if (prefix) {
        runs.unshift({
          text: prefix,
          bold: true,
          italic: false,
          underline: false,
          fontSize: 11,
          color: [103, 80, 164],
        });
      }
      if (runs.length > 0) {
        renderRuns(runs, margin + indent, contentWidth - indent, align);
      }
      for (const imgEl of imgs) {
        await renderImageElement(imgEl);
      }
      return;
    }
    const nestedImages = Array.from(el.querySelectorAll('img'));
    const align = el.style?.textAlign || 'left';
    const baseSize = tag === 'h1' ? 17 : tag === 'h2' ? 14 : tag === 'h3' ? 12.5 : 11;
    const baseBold = tag === 'h1' || tag === 'h2' || tag === 'h3';
    const runs = collectStyledRuns(el, { fontSize: baseSize, bold: baseBold });
    if (runs.length > 0) {
      renderRuns(runs, margin + indent, contentWidth - indent, align);
      y += 6;
    }
    for (const imgEl of nestedImages) {
      await renderImageElement(imgEl);
    }
  };
  if (blocks.length === 0) {
    const fallbackText = parsedDoc.body.textContent?.trim();
    if (fallbackText) {
      renderRuns(
        [{ text: fallbackText, bold: false, italic: false, underline: false, fontSize: 11, color: [36, 33, 45] }],
        margin,
        contentWidth
      );
    }
  } else {
    for (const block of blocks) {
      await processBlock(block);
    }
  }
  const safeFilename = (titleText || 'notespace-note')
    .replace(/[^a-z0-9\-_\s]/gi, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 50) || 'notespace-note';

  doc.save(`${safeFilename}.pdf`);
}
