package com.vahanguard.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.vahanguard.model.Challan;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;
import java.util.Base64;

@Service
public class PdfService {

    public byte[] generateChallanPdf(Challan challan) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font titleFont = new Font(Font.HELVETICA, 18, Font.BOLD, new Color(15, 23, 42));
            Font subFont = new Font(Font.HELVETICA, 10, Font.NORMAL, new Color(71, 85, 105));
            Font headerFont = new Font(Font.HELVETICA, 11, Font.BOLD, Color.WHITE);
            Font labelFont = new Font(Font.HELVETICA, 10, Font.BOLD, new Color(30, 41, 59));
            Font valFont = new Font(Font.HELVETICA, 10, Font.NORMAL, new Color(15, 23, 42));

            Paragraph title = new Paragraph("ROADPULSE AI — DIGITAL TRAFFIC E-CHALLAN", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            doc.add(title);

            Paragraph sub = new Paragraph("Erode & Coimbatore NH-544 Smart Traffic Enforcement Notice", subFont);
            sub.setAlignment(Element.ALIGN_CENTER);
            sub.setSpacingAfter(16);
            doc.add(sub);

            PdfPTable table = new PdfPTable(2);
            table.setWidthPercentage(100);
            table.setWidths(new float[]{1.4f, 2.2f});

            PdfPCell hdr = new PdfPCell(new Phrase("CHALLAN NOTICE DETAILS", headerFont));
            hdr.setColspan(2);
            hdr.setBackgroundColor(new Color(15, 23, 42));
            hdr.setPadding(8);
            table.addCell(hdr);

            DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");
            addRow(table, "Challan Number", challan.getChallanNumber(), labelFont, valFont);
            addRow(table, "Vehicle Registration", challan.getPlateNumber(), labelFont, valFont);
            addRow(table, "Owner Name", challan.getOwnerName(), labelFont, valFont);
            addRow(table, "RTO Office", challan.getRtoOffice(), labelFont, valFont);
            addRow(table, "Vehicle Model", challan.getVehicleModel(), labelFont, valFont);
            addRow(table, "Violation", challan.getViolationLabel() + " (" + challan.getLegalSection() + ")", labelFont, valFont);
            addRow(table, "Location & Camera", challan.getLocation() + " [" + challan.getCameraId() + "]", labelFont, valFont);
            addRow(table, "Issued At", challan.getIssuedAt() != null ? challan.getIssuedAt().format(fmt) : "-", labelFont, valFont);
            addRow(table, "Fine Amount", "INR " + challan.getFineAmount(), labelFont, valFont);
            addRow(table, "Payment Status", challan.getStatus() + (challan.getPaymentRef() != null ? " (Ref: " + challan.getPaymentRef() + ")" : ""), labelFont, valFont);
            doc.add(table);

            // QR Code verification
            String qrPayload = "VAHANGUARD|" + challan.getChallanNumber() + "|" + challan.getPlateNumber() + "|INR" + challan.getFineAmount() + "|" + challan.getStatus();
            QRCodeWriter qrWriter = new QRCodeWriter();
            BitMatrix matrix = qrWriter.encode(qrPayload, BarcodeFormat.QR_CODE, 130, 130);
            ByteArrayOutputStream qrOut = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(matrix, "PNG", qrOut);
            Image qrImg = Image.getInstance(qrOut.toByteArray());
            qrImg.setAlignment(Element.ALIGN_CENTER);
            qrImg.setSpacingBefore(14);
            doc.add(qrImg);

            Paragraph qrCaption = new Paragraph("Scan QR to verify challan authenticity · AI Confidence: " + Math.round(challan.getConfidence() * 100) + "%", subFont);
            qrCaption.setAlignment(Element.ALIGN_CENTER);
            doc.add(qrCaption);

            // Embed CCTV evidence if available
            if (challan.getEvidenceImageBase64() != null && challan.getEvidenceImageBase64().contains(",")) {
                try {
                    String b64 = challan.getEvidenceImageBase64().split(",", 2)[1];
                    Image evImg = Image.getInstance(Base64.getDecoder().decode(b64));
                    evImg.scaleToFit(420, 210);
                    evImg.setAlignment(Element.ALIGN_CENTER);
                    evImg.setSpacingBefore(12);
                    doc.add(evImg);
                } catch (Exception ignored) {}
            }

            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("PDF generation failed: " + e.getMessage(), e);
        }
    }

    private void addRow(PdfPTable table, String key, String value, Font kf, Font vf) {
        PdfPCell c1 = new PdfPCell(new Phrase(key, kf));
        c1.setPadding(7);
        c1.setBackgroundColor(new Color(241, 245, 249));
        table.addCell(c1);

        PdfPCell c2 = new PdfPCell(new Phrase(value != null ? value : "-", vf));
        c2.setPadding(7);
        table.addCell(c2);
    }
}
