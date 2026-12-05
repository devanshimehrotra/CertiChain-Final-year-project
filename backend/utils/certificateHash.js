import crypto from "crypto";

export const generateCertificateHash = (pdfBuffer) => {
  if (!pdfBuffer || !Buffer.isBuffer(pdfBuffer)) {
    throw new Error("Valid PDF buffer is required");
  }

  return "0x" + crypto.createHash("sha256").update(pdfBuffer).digest("hex");
};

