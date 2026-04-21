import { ethers } from "hardhat";

async function main(): Promise<void> {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying contracts with account:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Deployer balance:", ethers.formatEther(balance), "ETH");

  const SupplyChain = await ethers.getContractFactory("SupplyChain");
  const supplyChain = await SupplyChain.deploy(deployer.address);
  await supplyChain.waitForDeployment();

  const contractAddress = await supplyChain.getAddress();

  console.log("SupplyChain deployed to:", contractAddress);
  console.log("Admin address set to:", deployer.address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
