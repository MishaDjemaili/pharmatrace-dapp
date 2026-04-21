import { expect } from "chai";
import { ethers } from "hardhat";

describe("SupplyChain - Product Flow", function () {
  async function deployFixture() {
    const [admin, manufacturer, distributor, retailer, regulator, outsider] =
      await ethers.getSigners();

    const SupplyChain = await ethers.getContractFactory("SupplyChain");
    const supplyChain = (await SupplyChain.deploy(admin.address)) as any;
    await supplyChain.waitForDeployment();

    await supplyChain.grantManufacturerRole(manufacturer.address);
    await supplyChain.grantDistributorRole(distributor.address);
    await supplyChain.grantRetailerRole(retailer.address);
    await supplyChain.grantRegulatorRole(regulator.address);

    return {
      supplyChain,
      admin,
      manufacturer,
      distributor,
      retailer,
      regulator,
      outsider,
    };
  }

  it("should allow a manufacturer to register a product", async function () {
    const { supplyChain, manufacturer } = await deployFixture();

    await supplyChain
      .connect(manufacturer)
      .registerProduct(1, "Medicine Batch 1", "QmHash001");

    const product = await supplyChain.getProduct(1);

    expect(product.productId).to.equal(1n);
    expect(product.batchName).to.equal("Medicine Batch 1");
    expect(product.manufacturer).to.equal(manufacturer.address);
    expect(product.currentOwner).to.equal(manufacturer.address);
    expect(product.exists).to.equal(true);
  });

  it("should move a product from registered to manufactured", async function () {
    const { supplyChain, manufacturer } = await deployFixture();

    await supplyChain
      .connect(manufacturer)
      .registerProduct(1, "Medicine Batch 1", "QmHash001");

    await supplyChain.connect(manufacturer).markAsManufactured(1);

    const state = await supplyChain.getProductState(1);
    expect(Number(state)).to.equal(1);
  });

  it("should allow a manufacturer to ship to a distributor", async function () {
    const { supplyChain, manufacturer, distributor } = await deployFixture();

    await supplyChain
      .connect(manufacturer)
      .registerProduct(1, "Medicine Batch 1", "QmHash001");

    await supplyChain.connect(manufacturer).markAsManufactured(1);
    await supplyChain
      .connect(manufacturer)
      .shipToDistributor(1, distributor.address);

    const product = await supplyChain.getProduct(1);
    const state = await supplyChain.getProductState(1);

    expect(product.currentOwner).to.equal(distributor.address);
    expect(Number(state)).to.equal(2);
  });

  it("should allow a distributor to deliver to a retailer", async function () {
    const { supplyChain, manufacturer, distributor, retailer } = await deployFixture();

    await supplyChain
      .connect(manufacturer)
      .registerProduct(1, "Medicine Batch 1", "QmHash001");

    await supplyChain.connect(manufacturer).markAsManufactured(1);
    await supplyChain
      .connect(manufacturer)
      .shipToDistributor(1, distributor.address);

    await supplyChain
      .connect(distributor)
      .deliverToRetailer(1, retailer.address);

    const product = await supplyChain.getProduct(1);
    const state = await supplyChain.getProductState(1);

    expect(product.currentOwner).to.equal(retailer.address);
    expect(Number(state)).to.equal(3);
  });

  it("should allow a retailer to mark the product as sold", async function () {
    const { supplyChain, manufacturer, distributor, retailer } = await deployFixture();

    await supplyChain
      .connect(manufacturer)
      .registerProduct(1, "Medicine Batch 1", "QmHash001");

    await supplyChain.connect(manufacturer).markAsManufactured(1);
    await supplyChain
      .connect(manufacturer)
      .shipToDistributor(1, distributor.address);

    await supplyChain
      .connect(distributor)
      .deliverToRetailer(1, retailer.address);

    await supplyChain.connect(retailer).markAsSold(1);

    const state = await supplyChain.getProductState(1);
    expect(Number(state)).to.equal(4);
  });

  it("should allow a regulator to recall a product", async function () {
    const { supplyChain, manufacturer, regulator } = await deployFixture();

    await supplyChain
      .connect(manufacturer)
      .registerProduct(1, "Medicine Batch 1", "QmHash001");

    await supplyChain.connect(regulator).recallProduct(1);

    const state = await supplyChain.getProductState(1);
    expect(Number(state)).to.equal(5);
  });

  it("should reject registration by a non-manufacturer", async function () {
    const { supplyChain, outsider } = await deployFixture();

    await expect(
      supplyChain
        .connect(outsider)
        .registerProduct(1, "Medicine Batch 1", "QmHash001")
    ).to.be.revertedWith("Caller is not a manufacturer");
  });

  it("should reject invalid state transitions", async function () {
    const { supplyChain, manufacturer, distributor } = await deployFixture();

    await supplyChain
      .connect(manufacturer)
      .registerProduct(1, "Medicine Batch 1", "QmHash001");

    await expect(
      supplyChain
        .connect(manufacturer)
        .shipToDistributor(1, distributor.address)
    ).to.be.revertedWith("Product must be manufactured first");
  });

  it("should reject delivery by the wrong distributor", async function () {
    const { supplyChain, manufacturer, distributor, retailer, outsider } =
      await deployFixture();

    await supplyChain
      .connect(manufacturer)
      .registerProduct(1, "Medicine Batch 1", "QmHash001");

    await supplyChain.connect(manufacturer).markAsManufactured(1);
    await supplyChain
      .connect(manufacturer)
      .shipToDistributor(1, distributor.address);

    await expect(
      supplyChain.connect(outsider).deliverToRetailer(1, retailer.address)
    ).to.be.revertedWith("Caller is not a distributor");
  });
});