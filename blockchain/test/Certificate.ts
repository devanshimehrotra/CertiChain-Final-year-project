import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("Certificate", function () {
  async function setup() {
    const [owner, institutionA, institutionB, outsider] =
      await ethers.getSigners();

    const certificate = await ethers.deployContract("Certificate");

    await certificate.setInstitution(institutionA.address, true);
    await certificate.setInstitution(institutionB.address, true);

    return { certificate, owner, institutionA, institutionB, outsider };
  }

  it("Should authorize institutions", async function () {
    const { certificate, institutionA, institutionB } = await setup();

    expect(
      await certificate.authorizedInstitutions(institutionA.address),
    ).to.equal(true);

    expect(
      await certificate.authorizedInstitutions(institutionB.address),
    ).to.equal(true);
  });

  it("Should allow authorized institutions to issue certificates", async function () {
    const { certificate, institutionA } = await setup();

    const hash = ethers.keccak256(ethers.toUtf8Bytes("Certificate A"));

    await certificate.connect(institutionA).issueCertificate(hash);

    const result = await certificate.verifyCertificate(hash);

    expect(result[0]).to.equal(true);
    expect(result[1]).to.equal(institutionA.address);
  });

  it("Should reject unauthorized institutions", async function () {
    const { certificate, outsider } = await setup();

    const hash = ethers.keccak256(ethers.toUtf8Bytes("Certificate B"));

    await expect(
      certificate.connect(outsider).issueCertificate(hash),
    ).to.be.revertedWith("Institution not authorized");
  });

  it("Should prevent another institution from revoking a certificate", async function () {
    const { certificate, institutionA, institutionB } = await setup();

    const hash = ethers.keccak256(ethers.toUtf8Bytes("Certificate C"));

    await certificate.connect(institutionA).issueCertificate(hash);

    await expect(
      certificate.connect(institutionB).revokeCertificate(hash),
    ).to.be.revertedWith("Only issuer can revoke");
  });

  it("Should allow the issuing institution to revoke its certificate", async function () {
    const { certificate, institutionA } = await setup();

    const hash = ethers.keccak256(ethers.toUtf8Bytes("Certificate D"));

    await certificate.connect(institutionA).issueCertificate(hash);
    await certificate.connect(institutionA).revokeCertificate(hash);

    const result = await certificate.verifyCertificate(hash);

    expect(result[0]).to.equal(false);
    expect(result[3]).to.equal(true);
  });
});
