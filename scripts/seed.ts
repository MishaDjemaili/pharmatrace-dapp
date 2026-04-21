import { ethers } from "hardhat";
import * as dotenv from "dotenv";

dotenv.config();

async function main(): Promise<void> {
  const [deployer] = await ethers.getSigners();

  const contractAddress = process.env.CONTRACT_ADDRESS;
  if (!contractAddress) {
    throw new Error("CONTRACT_ADDRESS is missing in the root .env file");
  }

  const manufacturerAddress =
    process.env.MANUFACTURER_ADDRESS && process.env.MANUFACTURER_ADDRESS.trim() !== ""
      ? process.env.MANUFACTURER_ADDRESS.trim()
      : deployer.address;

  console.log("Using deployer:", deployer.address);
  console.log("Using manufacturer:", manufacturerAddress);
  console.log("Connecting to SupplyChain at:", contractAddress);

  const supplyChain = await ethers.getContractAt("SupplyChain", contractAddress);

  const manufacturerRole = await supplyChain.MANUFACTURER_ROLE();

  const hasManufacturerRole = await supplyChain.hasRole(
    manufacturerRole,
    manufacturerAddress
  );

  if (!hasManufacturerRole) {
    console.log("Granting manufacturer role...");
    const grantTx = await supplyChain.grantManufacturerRole(manufacturerAddress);
    await grantTx.wait();
    console.log("Manufacturer role granted.");
  } else {
    console.log("Manufacturer role already assigned.");
  }

  const productId = 1n;

  const alreadyExists = await supplyChain.productExistsById(productId);

  if (!alreadyExists) {
    console.log("Registering product 1...");
    const registerTx = await supplyChain.registerProduct(
      productId,
      "Medicine Batch 1",
      "QmPharmaTraceMetadataHash001"
    );
    await registerTx.wait();
    console.log("Product 1 registered.");
  } else {
    console.log("Product 1 already exists.");
  }

  const currentState = await supplyChain.getProductState(productId);

  if (Number(currentState) === 0) {
    console.log("Marking product 1 as manufactured...");
    const manufacturedTx = await supplyChain.markAsManufactured(productId);
    await manufacturedTx.wait();
    console.log("Product 1 marked as manufactured.");
  } else {
    console.log("Product 1 is already beyond the Registered state.");
  }

  const product = await supplyChain.getProduct(productId);

  console.log("Seed completed successfully.");
  console.log("On-chain product snapshot:");
  console.log({
    productId: product.productId.toString(),
    batchName: product.batchName,
    metadataHash: product.metadataHash,
    manufacturer: product.manufacturer,
    currentOwner: product.currentOwner,
    state: Number(product.state),
    createdAt: product.createdAt.toString(),
    updatedAt: product.updatedAt.toString(),
    exists: product.exists,
  });
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});