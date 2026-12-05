import { network } from "hardhat";

const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;
const CERTIFICATE_HASH = process.env.CERTIFICATE_HASH;

async function main() {
  if (!CONTRACT_ADDRESS || !CERTIFICATE_HASH) {
    throw new Error("CONTRACT_ADDRESS or CERTIFICATE_HASH is missing.");
  }

  const { ethers } = await network.create();

  const certificate = await ethers.getContractAt(
    "Certificate",
    CONTRACT_ADDRESS,
  );

  const result = await certificate.verifyCertificate(CERTIFICATE_HASH);

  console.log("Certificate valid:", result[0]);
  console.log("Issued by:", result[1]);

  console.log(
    "Issued at:",
    new Date(Number(result[2]) * 1000).toLocaleString(),
  );

  console.log("Revoked:", result[3]);
}

main().catch(console.error);
