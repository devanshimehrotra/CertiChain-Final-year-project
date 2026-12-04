import { network } from "hardhat";

const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;
const CERTIFICATE_HASH = process.env.CERTIFICATE_HASH;

async function main() {
  if (!CONTRACT_ADDRESS || !CERTIFICATE_HASH) {
    throw new Error("CONTRACT_ADDRESS or CERTIFICATE_HASH is missing.");
  }

  const { ethers } = await network.create();

  // Institution A is the second configured signer
  const signers = await ethers.getSigners();
  const institutionA = signers[1];

  if (!institutionA) {
    throw new Error("Institution signer is missing.");
  }

  const certificate = await ethers.getContractAt(
    "Certificate",
    CONTRACT_ADDRESS,
    institutionA,
  );

  console.log("Issuing from Institution A:", await institutionA.getAddress());

  const tx = await certificate.issueCertificate(CERTIFICATE_HASH);

  console.log("Transaction sent:", tx.hash);

  await tx.wait();

  console.log("Certificate issued successfully!");
}

main().catch(console.error);
