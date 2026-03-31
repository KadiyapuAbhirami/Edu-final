const PDFDocument = require('pdfkit');
const fs = require('fs');

function generatePDF(data) {
  const doc = new PDFDocument({ margin: 30 });

  doc.pipe(fs.createWriteStream('final.pdf'));

  // ✅ CASE 1: Full content string (BEST)
  if (typeof data === "string") {
    doc.fontSize(12).text(data, {
      align: 'left'
    });

  } else if (Array.isArray(data)) {

    // ✅ CASE 2: Units structure
    data.forEach((unit, uIndex) => {

      doc.fontSize(18).text(`UNIT ${unit.num || uIndex + 1}`, {
        underline: true
      });

      doc.moveDown();

      if (unit.topics && unit.topics.length > 0) {
        unit.topics.forEach((topic, tIndex) => {

          doc.fontSize(14).text(`Topic ${tIndex + 1}: ${topic}`, {
            underline: true
          });

          doc.moveDown(0.5);

          // 👉 IMPORTANT: Replace dummy with real content if available
          if (unit.contents && unit.contents[topic]) {
            doc.fontSize(11).text(unit.contents[topic]);
          } else {
            doc.fontSize(11).text(
              `Detailed explanation of ${topic} including definition, explanation, examples, and applications.`
            );
          }

          doc.moveDown();
        });
      }

      doc.addPage();
    });

  }

  doc.end();
}

module.exports = generatePDF;