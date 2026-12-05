import { network } from "hardhat";

const { ethers } = await network.create();

const [wallet] = await ethers.getSigners();

console.log("Deployment wallet:", wallet.address);
