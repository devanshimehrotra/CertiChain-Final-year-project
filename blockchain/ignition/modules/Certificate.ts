import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const CertificateModule = buildModule("CertificateModule", (m) => {
  const certificate = m.contract("Certificate");

  return { certificate };
});

export default CertificateModule;
