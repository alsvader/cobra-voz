import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import PDFDocument from "pdfkit";
import drawSvg from "svg-to-pdfkit";
import { qrMatrix, qrSvgPath } from "@/lib/qr";
import {
  COUNTER_TEST_QR_NOTICE,
  POSTER_SITE,
  POSTER_SITE_URL,
  POSTER_STEPS,
} from "./poster-copy";

const INK = "#172d32";
const TEAL = "#107b75";
const FINANCIAL = "#214d4b";
const BORDER = "#b6d2ca";
const SECONDARY = "#506369";

export async function createCounterPosterPdf({
  merchantName,
  payload,
  simulated,
}: {
  merchantName: string;
  payload: string;
  simulated: boolean;
}): Promise<Uint8Array<ArrayBuffer>> {
  const qr = qrSvgPath(qrMatrix(payload));
  const regularPath = path.join(
    process.cwd(),
    "brand/fonts/DMSans-Regular.woff",
  );
  const [logo, regular, bold] = await Promise.all([
    readFile(
      path.join(process.cwd(), "public/brand/logos/cobravoz-logo-primary.svg"),
      "utf8",
    ),
    readFile(regularPath),
    readFile(path.join(process.cwd(), "brand/fonts/DMSans-Bold.woff")),
  ]);

  const pdf = new PDFDocument({
    size: "LETTER",
    margin: 0,
    font: regularPath,
    bufferPages: true,
    info: { Title: "QR de mostrador · CobraVoz" },
  });
  pdf.registerFont("regular", regular).registerFont("bold", bold);

  pdf.lineWidth(0.8).roundedRect(45, 43, 522, 706, 17).stroke(BORDER);
  pdf.save().roundedRect(45, 43, 522, 706, 17).clip();
  pdf.rect(45, 43, 522, 4.5).fill(TEAL).restore();
  pdf
    .save()
    .translate(73, 65)
    .scale(113 / 1015);
  drawSvg(pdf, logo, 0, 0, { width: 1015, height: 300 });
  pdf.restore();
  pdf.roundedRect(443, 72, 95, 20, 10).stroke(BORDER);
  pdf.font("bold").fontSize(10).fillColor(TEAL);
  pdf.text("Pago con CoDi", 443, 77, { width: 95, align: "center" });
  pdf.moveTo(73, 106).lineTo(539, 106).stroke(BORDER);

  const lead = "Escanea y ";
  const action = "paga aquí";
  pdf.fontSize(40);
  const leadX = (pdf.page.width - pdf.widthOfString(lead + action)) / 2;
  pdf.fillColor(INK).text(lead, leadX, 127, { lineBreak: false });
  pdf
    .fillColor(TEAL)
    .text(action, leadX + pdf.widthOfString(lead), 127, { lineBreak: false });
  const merchantLayout = { width: 466, align: "center" as const };
  pdf.font("regular").fontSize(17).fillColor(SECONDARY);
  if (pdf.heightOfString(merchantName, merchantLayout) > 45) pdf.fontSize(12);
  pdf.text(merchantName, 73, 174, merchantLayout);

  pdf.lineWidth(1).roundedRect(160, 225, 292, 292, 14).stroke(TEAL);
  pdf
    .save()
    .translate(173, 238)
    .scale(266 / qr.size);
  pdf.rect(0, 0, qr.size, qr.size).fill("white");
  pdf.path(qr.path).fill("black").restore();
  if (simulated) {
    pdf.font("bold").fontSize(9).fillColor(SECONDARY);
    pdf.text(COUNTER_TEST_QR_NOTICE, 73, 524, { width: 466, align: "center" });
  }

  pdf.moveTo(73, 557).lineTo(539, 557).stroke(BORDER);
  POSTER_STEPS.forEach(([title, detail], index) => {
    const width = 466 / POSTER_STEPS.length;
    const x = 73 + index * width;
    if (index > 0) pdf.moveTo(x, 557).lineTo(x, 621).stroke(BORDER);
    pdf.font("bold").fontSize(12).fillColor(INK);
    pdf.text(`${index + 1}  ${title}`, x, 569, { width, align: "center" });
    pdf.font("regular").fontSize(10).fillColor(SECONDARY);
    pdf.text(detail, x + 12, 591, { width: width - 24, align: "center" });
  });

  pdf.roundedRect(73, 650, 466, 71, 10).fill(FINANCIAL);
  pdf.font("bold").fontSize(10).fillColor("white");
  pdf.text("¿Tienes un negocio?", 87, 660, { lineBreak: false });
  pdf.fontSize(17).text("Prueba CobraVoz", 87, 675, { lineBreak: false });
  pdf.font("regular").fontSize(10.7);
  pdf.text("Cobra con tu voz y recibe pagos por QR.", 87, 698, {
    lineBreak: false,
  });
  pdf.lineWidth(0.8).roundedRect(371, 671, 154, 28, 7).stroke("white");
  pdf
    .font("bold")
    .fontSize(11)
    .text(POSTER_SITE, 371, 679, { width: 154, align: "center" });
  pdf.link(371, 671, 154, 28, POSTER_SITE_URL);

  if (pdf.bufferedPageRange().count !== 1) {
    throw new Error("El cartel de mostrador debe ocupar una sola página.");
  }
  pdf.end();
  const chunks: Buffer[] = [];
  for await (const chunk of pdf) chunks.push(chunk);
  return new Uint8Array(Buffer.concat(chunks));
}
