import { network } from "hardhat";

async function main() {
  const { ethers } = await network.create();

  const signers = await ethers.getSigners();

  console.log("Admin wallet:", await signers[0].getAddress());
  console.log("Institution A wallet:", await signers[1].getAddress());
}

main().catch(console.error);
