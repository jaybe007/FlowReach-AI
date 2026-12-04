const { EventEmitter } = require('events');

class MockPDFDocument extends EventEmitter {
  constructor() {
    super();
    this.page = { width: 595.28, height: 841.89, margins: { top: 50, bottom: 50, left: 50, right: 50 } };
    this.y = 50;
  }

  font() { return this; }
  fontSize() { return this; }
  fillColor() { return this; }
  strokeColor() { return this; }
  lineWidth() { return this; }
  moveTo() { return this; }
  lineTo() { return this; }
  stroke() { return this; }
  rect() { return this; }
  roundedRect() { return this; }
  fill() { return this; }
  fillAndStroke() { return this; }
  text() { return this; }
  moveDown() { return this; }
  addPage() { return this; }
  image() { return this; }
  save() { return this; }
  restore() { return this; }
  opacity() { return this; }

  end() {
    this.emit('data', Buffer.from('%PDF-1.4\n%MockPDF\n%%EOF'));
    this.emit('end');
  }
}

module.exports = MockPDFDocument;
module.exports.default = MockPDFDocument;
