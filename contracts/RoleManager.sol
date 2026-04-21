// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title RoleManager
 * @dev Access-control layer for the PharmaTrace supply-chain DApp.
 */
contract RoleManager is AccessControl {
    bytes32 public constant MANUFACTURER_ROLE = keccak256("MANUFACTURER_ROLE");
    bytes32 public constant DISTRIBUTOR_ROLE = keccak256("DISTRIBUTOR_ROLE");
    bytes32 public constant RETAILER_ROLE = keccak256("RETAILER_ROLE");
    bytes32 public constant REGULATOR_ROLE = keccak256("REGULATOR_ROLE");

    event RoleGrantedByAdmin(
        bytes32 indexed role,
        address indexed account,
        address indexed admin
    );

    event RoleRevokedByAdmin(
        bytes32 indexed role,
        address indexed account,
        address indexed admin
    );

    constructor(address admin) {
        require(admin != address(0), "Invalid admin address");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    modifier onlyAdmin() {
        require(hasRole(DEFAULT_ADMIN_ROLE, msg.sender), "Caller is not an admin");
        _;
    }

    function grantManufacturerRole(address account) external onlyAdmin {
        require(account != address(0), "Invalid account");
        grantRole(MANUFACTURER_ROLE, account);
        emit RoleGrantedByAdmin(MANUFACTURER_ROLE, account, msg.sender);
    }

    function grantDistributorRole(address account) external onlyAdmin {
        require(account != address(0), "Invalid account");
        grantRole(DISTRIBUTOR_ROLE, account);
        emit RoleGrantedByAdmin(DISTRIBUTOR_ROLE, account, msg.sender);
    }

    function grantRetailerRole(address account) external onlyAdmin {
        require(account != address(0), "Invalid account");
        grantRole(RETAILER_ROLE, account);
        emit RoleGrantedByAdmin(RETAILER_ROLE, account, msg.sender);
    }

    function grantRegulatorRole(address account) external onlyAdmin {
        require(account != address(0), "Invalid account");
        grantRole(REGULATOR_ROLE, account);
        emit RoleGrantedByAdmin(REGULATOR_ROLE, account, msg.sender);
    }

    function revokeManufacturerRole(address account) external onlyAdmin {
        revokeRole(MANUFACTURER_ROLE, account);
        emit RoleRevokedByAdmin(MANUFACTURER_ROLE, account, msg.sender);
    }

    function revokeDistributorRole(address account) external onlyAdmin {
        revokeRole(DISTRIBUTOR_ROLE, account);
        emit RoleRevokedByAdmin(DISTRIBUTOR_ROLE, account, msg.sender);
    }

    function revokeRetailerRole(address account) external onlyAdmin {
        revokeRole(RETAILER_ROLE, account);
        emit RoleRevokedByAdmin(RETAILER_ROLE, account, msg.sender);
    }

    function revokeRegulatorRole(address account) external onlyAdmin {
        revokeRole(REGULATOR_ROLE, account);
        emit RoleRevokedByAdmin(REGULATOR_ROLE, account, msg.sender);
    }

    function isAdmin(address account) external view returns (bool) {
        return hasRole(DEFAULT_ADMIN_ROLE, account);
    }

    function isManufacturer(address account) external view returns (bool) {
        return hasRole(MANUFACTURER_ROLE, account);
    }

    function isDistributor(address account) external view returns (bool) {
        return hasRole(DISTRIBUTOR_ROLE, account);
    }

    function isRetailer(address account) external view returns (bool) {
        return hasRole(RETAILER_ROLE, account);
    }

    function isRegulator(address account) external view returns (bool) {
        return hasRole(REGULATOR_ROLE, account);
    }
}
