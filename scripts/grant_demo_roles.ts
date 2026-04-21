import { ethers } from "hardhat";
import * as dotenv from "dotenv";

dotenv.config();

async function main(): Promise<void> {
  const [deployer] = await ethers.getSigners();

  const contractAddress = process.env.CONTRACT_ADDRESS;
  if (!contractAddress) {
    throw new Error("CONTRACT_ADDRESS is missing in the root .env file");
  }

  const targetAddress =
    process.env.DEMO_OPERATOR_ADDRESS?.trim() || deployer.address;

  const supplyChain = await ethers.getContractAt("SupplyChain", contractAddress);

  console.log("Granting demo roles to:", targetAddress);

  const distributorRole = await supplyChain.DISTRIBUTOR_ROLE();
  const retailerRole = await supplyChain.RETAILER_ROLE();

  const hasDistributor = await supplyChain.hasRole(distributorRole, targetAddress);
  const hasRetailer = await supplyChain.hasRole(retailerRole, targetAddress);

  if (!hasDistributor) {
    const tx = await supplyChain.grantDistributorRole(targetAddress);
    await tx.wait();
    console.log("Distributor role granted.");
  } else {
    console.log("Distributor role already assigned.");
  }

  if (!hasRetailer) {
    const tx = await supplyChain.grantRetailerRole(targetAddress);
    await tx.wait();
    console.log("Retailer role granted.");
  } else {
    console.log("Retailer role already assigned.");
  }

  console.log("Done.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});