import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

const uploadDirectory = path.resolve("uploads", "certificates");

export const saveCertificateFile = async (pdfBuffer) => {
  if (
    !Buffer.isBuffer(pdfBuffer) ||
    pdfBuffer.subarray(0, 5).toString() !== "%PDF-"
  ) {
    throw new Error("Invalid PDF file");
  }

  await fs.mkdir(uploadDirectory, { recursive: true });

  const fileName = `${randomUUID()}.pdf`;

  const filePath = path.join(uploadDirectory, fileName);

  await fs.writeFile(filePath, pdfBuffer);

  return {
    fileName,
    fileUrl: `/uploads/certificates/${fileName}`,
  };
};
