import { expect } from "chai";
import { ethers } from "hardhat";

describe("SupplyChain - Events", function () {
  async function deployFixture() {
    const [admin, manufacturer, distributor] = await ethers.getSigners();

    const SupplyChain = await ethers.getContractFactory("SupplyChain");
    const supplyChain = await SupplyChain.deploy(admin.address) as any;
    await supplyChain.waitForDeployment();

    await supplyChain.grantManufacturerRole(manufacturer.address);
    await supplyChain.grantDistributorRole(distributor.address);

    return { supplyChain, admin, manufacturer, distributor };
  }

  it("should emit ProductRegistered when a product is created", async function () {
    const { supplyChain, manufacturer } = await deployFixture();

    await expect(
      supplyChain
        .connect(manufacturer)
        .registerProduct(1, "Medicine Batch 1", "QmHash001")
    ).to.emit(supplyChain, "ProductRegistered");
  });

  it("should emit ProductStateChanged when manufacturing is completed", async function () {
    const { supplyChain, manufacturer } = await deployFixture();

    await supplyChain
      .connect(manufacturer)
      .registerProduct(1, "Medicine Batch 1", "QmHash001");

    await expect(
      supplyChain.connect(manufacturer).markAsManufactured(1)
    ).to.emit(supplyChain, "ProductStateChanged");
  });

  it("should emit ProductOwnershipTransferred when shipped to distributor", async function () {
    const { supplyChain, manufacturer, distributor } = await deployFixture();

    await supplyChain
      .connect(manufacturer)
      .registerProduct(1, "Medicine Batch 1", "QmHash001");

    await supplyChain.connect(manufacturer).markAsManufactured(1);

    await expect(
      supplyChain
        .connect(manufacturer)
        .shipToDistributor(1, distributor.address)
    ).to.emit(supplyChain, "ProductOwnershipTransferred");
  });
});