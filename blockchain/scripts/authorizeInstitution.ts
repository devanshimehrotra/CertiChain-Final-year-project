import { network } from "hardhat";

const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;

async function main() {
  if (!CONTRACT_ADDRESS) {
    throw new Error("CONTRACT_ADDRESS is missing from blockchain/.env");
  }

  const { ethers } = await network.create();

  const signers = await ethers.getSigners();

  const admin = signers[0];
  const institution = signers[1];

  if (!admin || !institution) {
    throw new Error("Admin or institution signer is missing.");
  }

  const INSTITUTION_ADDRESS = await institution.getAddress();

  const certificate = await ethers.getContractAt(
    "Certificate",
    CONTRACT_ADDRESS,
    admin,
  );

  const owner = await certificate.owner();

  if (owner.toLowerCase() !== admin.address.toLowerCase()) {
    throw new Error("Connected wallet is not the contract owner!");
  }

  console.log("Admin wallet:", admin.address);
  console.log("Institution A wallet:", INSTITUTION_ADDRESS);
  console.log("Authorizing Institution A...");

  const tx = await certificate.setInstitution(INSTITUTION_ADDRESS, true);

  console.log("Transaction sent:", tx.hash);

  await tx.wait();

  const isAuthorized = await certificate.authorizedInstitutions(
    INSTITUTION_ADDRESS,
  );

  console.log("Institution A authorized:", isAuthorized);
  console.log("Institution A authorized successfully!");
}

main().catch(console.error);
