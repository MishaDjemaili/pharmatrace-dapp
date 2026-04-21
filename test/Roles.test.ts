import { expect } from "chai";
import { ethers } from "hardhat";

describe("RoleManager", function () {
  async function deployRoleManagerFixture() {
    const [admin, manufacturer, distributor, retailer, regulator, outsider] =
      await ethers.getSigners();

    const RoleManager = await ethers.getContractFactory("RoleManager");
    const roleManager = await RoleManager.deploy(admin.address);
    await roleManager.waitForDeployment();

    return {
      roleManager,
      admin,
      manufacturer,
      distributor,
      retailer,
      regulator,
      outsider,
    };
  }

  it("should assign the default admin role to the deploy-time admin", async function () {
    const { roleManager, admin } = await deployRoleManagerFixture();

    expect(await roleManager.isAdmin(admin.address)).to.equal(true);
  });

  it("should allow admin to grant manufacturer role", async function () {
    const { roleManager, manufacturer } = await deployRoleManagerFixture();

    await roleManager.grantManufacturerRole(manufacturer.address);

    expect(await roleManager.isManufacturer(manufacturer.address)).to.equal(true);
  });

  it("should allow admin to grant distributor role", async function () {
    const { roleManager, distributor } = await deployRoleManagerFixture();

    await roleManager.grantDistributorRole(distributor.address);

    expect(await roleManager.isDistributor(distributor.address)).to.equal(true);
  });

  it("should allow admin to grant retailer role", async function () {
    const { roleManager, retailer } = await deployRoleManagerFixture();

    await roleManager.grantRetailerRole(retailer.address);

    expect(await roleManager.isRetailer(retailer.address)).to.equal(true);
  });

  it("should allow admin to grant regulator role", async function () {
    const { roleManager, regulator } = await deployRoleManagerFixture();

    await roleManager.grantRegulatorRole(regulator.address);

    expect(await roleManager.isRegulator(regulator.address)).to.equal(true);
  });

  it("should prevent non-admin users from granting roles", async function () {
    const { roleManager, outsider, manufacturer } = await deployRoleManagerFixture();

    await expect(
      roleManager.connect(outsider).grantManufacturerRole(manufacturer.address)
    ).to.be.revertedWith("Caller is not an admin");
  });

  it("should allow admin to revoke roles", async function () {
    const { roleManager, manufacturer } = await deployRoleManagerFixture();

    await roleManager.grantManufacturerRole(manufacturer.address);
    expect(await roleManager.isManufacturer(manufacturer.address)).to.equal(true);

    await roleManager.revokeManufacturerRole(manufacturer.address);
    expect(await roleManager.isManufacturer(manufacturer.address)).to.equal(false);
  });
});
